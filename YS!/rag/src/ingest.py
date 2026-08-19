"""Build the farm knowledge base and store it in the local Chroma vector DB."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))

from chunking import chunk_text, read_text_file  # noqa: E402
from config import KNOWLEDGE_DIR, PREDICTION_LOOKUPS, SCHEMES_INDEX  # noqa: E402
from vectordb import get_collection, upsert_documents  # noqa: E402


def _add(ids, docs, metas, doc_id: str, text: str, meta: dict) -> None:
    for i, chunk in enumerate(chunk_text(text)):
        ids.append(f"{doc_id}::{i}")
        docs.append(chunk)
        item = dict(meta)
        item["chunk"] = i
        metas.append(item)


def load_markdown_knowledge() -> tuple[list[str], list[str], list[dict]]:
    ids, docs, metas = [], [], []
    if not KNOWLEDGE_DIR.exists():
        return ids, docs, metas
    for path in sorted(KNOWLEDGE_DIR.glob("*.md")):
        _add(
            ids,
            docs,
            metas,
            f"md:{path.stem}",
            read_text_file(path),
            {"source": str(path.name), "type": "knowledge"},
        )
    return ids, docs, metas


def load_schemes() -> tuple[list[str], list[str], list[dict]]:
    ids, docs, metas = [], [], []
    if not SCHEMES_INDEX.exists():
        return ids, docs, metas
    df = pd.read_csv(SCHEMES_INDEX)
    for _, row in df.iterrows():
        name = str(row.get("scheme_name", "")).strip().strip('"')
        slug = str(row.get("slug", "")).strip()
        url = str(row.get("source_url", "")).strip()
        if not name:
            continue
        text = (
            f"Government scheme: {name}. "
            f"Catalogue slug: {slug}. "
            f"Official page: {url}. "
            "Tell the farmer to verify eligibility on the official MyScheme URL. "
            "Do not claim the farmer is already approved."
        )
        _add(
            ids,
            docs,
            metas,
            f"scheme:{slug or name[:40]}",
            text,
            {"source": url or "index.csv", "type": "scheme", "scheme_name": name[:200]},
        )
    return ids, docs, metas


def load_crop_profile() -> tuple[list[str], list[str], list[dict]]:
    ids, docs, metas = [], [], []
    path = PREDICTION_LOOKUPS / "crop_profile.csv"
    if not path.exists():
        return ids, docs, metas
    df = pd.read_csv(path)
    for _, row in df.iterrows():
        crop = str(row["Crop"])
        text = (
            f"Crop profile for {crop} ({row.get('Typical_Crop_Category')}, season {row.get('Typical_Crop_Season')}). "
            f"Typical required N {row.get('Required_Nitrogen'):.1f}, P {row.get('Required_Phosphorus'):.1f}, "
            f"K {row.get('Required_Potassium'):.1f}. Temperature {row.get('Required_Temperature_C'):.1f} C, "
            f"humidity {row.get('Required_Humidity_Percent'):.1f}%, rainfall {row.get('Required_Rainfall_mm'):.1f} mm, "
            f"pH {row.get('Required_pH'):.2f}. "
            f"ICAR NPK kg/ha: {row.get('ICAR_Standard_N_Dose_kg_per_ha')}/"
            f"{row.get('ICAR_Standard_P2O5_Dose_kg_per_ha')}/{row.get('ICAR_Standard_K2O_Dose_kg_per_ha')}. "
            f"Typical yield {row.get('Typical_Yield_Quintal_per_Acre')} q/acre, "
            f"market price {row.get('Typical_Market_Price_INR_per_Quintal')} INR/quintal, "
            f"MSP {row.get('Typical_MSP_INR_per_Quintal')} INR/quintal, "
            f"typical cost {row.get('Typical_Total_Cost_INR_per_Acre')} INR/acre."
        )
        _add(ids, docs, metas, f"profile:{crop}", text, {"source": "crop_profile.csv", "type": "crop_profile", "crop": crop})
    return ids, docs, metas


def load_weather_schema() -> tuple[list[str], list[str], list[dict]]:
    ids, docs, metas = [], [], []
    path = PREDICTION_LOOKUPS / "weather_api_schema.json"
    if not path.exists():
        return ids, docs, metas
    payload = json.loads(path.read_text(encoding="utf-8"))
    text = "Weather API mapping for the farm models: " + json.dumps(payload)
    _add(ids, docs, metas, "weather:schema", text, {"source": "weather_api_schema.json", "type": "schema"})
    return ids, docs, metas


def ingest(reset: bool = True) -> dict:
    get_collection(reset=reset)
    loaders = [load_markdown_knowledge, load_schemes, load_crop_profile, load_weather_schema]
    total = 0
    counts = {}
    for loader in loaders:
        ids, docs, metas = loader()
        if ids:
            upsert_documents(ids, docs, metas)
        counts[loader.__name__] = len(ids)
        total += len(ids)
    from config import VECTOR_DIR

    return {"chunks": total, "by_source": counts, "vector_dir": str(VECTOR_DIR)}


def main() -> None:
    stats = ingest(reset=True)
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
