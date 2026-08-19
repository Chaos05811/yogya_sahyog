"""Rank every crop for a location + weather and pick the best one for the farmer.

Does not require --crop. Reuses the trained advisory models.

Example:
    python src/best_crop/predict_best_crop.py --state "Uttar Pradesh" --district Agra --town Fatehabad --temp 22 --humidity 58 --rain 45 --acres 2
    (run from the prediction model folder)
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd

SRC_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SRC_DIR))

from paths import (  # noqa: E402
    BEST_CROP_DIR,
    LOOKUP_CROP,
    LOOKUP_DISTRICT_CROP,
    LOOKUP_LOCATION,
    META_PATH,
)
from predict_farm_advisory import (  # noqa: E402
    evaluate_crop,
    load_models,
    lookup_history,
    lookup_location,
)


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Recommend the best crop for this location and weather.")
    p.add_argument("--state", required=True)
    p.add_argument("--district", required=True)
    p.add_argument("--town", required=True)
    p.add_argument("--temp", type=float, required=True)
    p.add_argument("--humidity", type=float, required=True)
    p.add_argument("--rain", type=float, required=True)
    p.add_argument("--acres", type=float, default=None)
    p.add_argument(
        "--season",
        default=None,
        help="If set (Rabi/Kharif/Annual), score every crop as that season. Otherwise each crop uses its typical season.",
    )
    p.add_argument("--year", type=int, default=None)
    p.add_argument("--out", type=Path, default=None)
    return p.parse_args()


def minmax_scale(values: list[float]) -> list[float]:
    lo, hi = min(values), max(values)
    if hi - lo < 1e-9:
        return [50.0 for _ in values]
    return [100.0 * (v - lo) / (hi - lo) for v in values]


def rank_crops(rows: list[dict]) -> list[dict]:
    suits = [r["suitability"]["score"] for r in rows]
    profits = [r["profit_inr_per_acre"] for r in rows]
    profit_scaled = minmax_scale(profits)

    ranked = []
    for i, row in enumerate(rows):
        farmer_score = round(0.65 * row["suitability"]["score"] + 0.35 * profit_scaled[i], 2)
        ranked.append(
            {
                "rank": 0,
                "crop": row["inputs"]["crop"],
                "season": row["inputs"]["season"],
                "crop_category": row.get("crop_category"),
                "suitability_score": row["suitability"]["score"],
                "suitability_category": row["suitability"]["category"],
                "reasons": row["suitability"]["reasons"],
                "farmer_score": farmer_score,
                "yield_q_per_acre": row["yield_q_per_acre"],
                "budget_inr_per_acre": row["budget"]["inr_per_acre"],
                "profit_inr_per_acre": row["profit_inr_per_acre"],
                "fertilizer": row["fertilizer"],
                "warnings": row["warnings"],
            }
        )

    ranked.sort(key=lambda r: (-r["suitability_score"], -r["farmer_score"], -r["profit_inr_per_acre"]))
    for i, item in enumerate(ranked, start=1):
        item["rank"] = i
        item["is_best"] = i == 1
    return ranked


def print_table(ranked: list[dict], best: dict) -> None:
    print("\nCrop ranking for this location + weather")
    print("-" * 96)
    print(f"{'Rank':<5} {'Crop':<14} {'Season':<8} {'Suit':>6} {'Fit':<8} {'Farmer':>7} {'Yield':>8} {'Profit/acre':>14}")
    print("-" * 96)
    for r in ranked:
        mark = " <<" if r["is_best"] else ""
        print(
            f"{r['rank']:<5} {r['crop']:<14} {str(r['season']):<8} "
            f"{r['suitability_score']:>6.1f} {r['suitability_category']:<8} "
            f"{r['farmer_score']:>7.1f} {r['yield_q_per_acre']:>8.2f} "
            f"{r['profit_inr_per_acre']:>14,.0f}{mark}"
        )
    print("-" * 96)
    print(
        f"BEST crop: {best['crop']}  "
        f"(suitability={best['suitability_score']} {best['suitability_category']}, farmer_score={best['farmer_score']})"
    )


def run_best_crop(
    *,
    state: str,
    district: str,
    town: str,
    temp: float,
    humidity: float,
    rain: float,
    acres: float | None = None,
    season: str | None = None,
    year: int | None = None,
    save: bool = True,
    out: Path | None = None,
) -> dict:
    """Fusion entrypoint: rank every crop for this location + weather."""
    bundle = joblib.load(META_PATH)
    meta = bundle["meta"]
    fert_encoder = bundle["fertilizer_encoder"]
    feature_map = meta["feature_map"]
    cat_levels = meta["cat_levels"]

    loc = pd.read_csv(LOOKUP_LOCATION)
    crop_df = pd.read_csv(LOOKUP_CROP)
    hist = pd.read_csv(LOOKUP_DISTRICT_CROP)

    loc_row, loc_level = lookup_location(loc, state, district, town)
    year = year or datetime.now().year
    acres = acres if acres is not None else float(loc_row.get("CultivationBudget_Land_Area_Acres", 1.0))
    models = load_models(feature_map)

    details = []
    for _, crop_row in crop_df.iterrows():
        crop_season = season or crop_row.get("Typical_Crop_Season", "Kharif")
        hist_row = lookup_history(hist, state, district, str(crop_row["Crop"]))
        report = evaluate_crop(
            loc_row=loc_row,
            crop_row=crop_row,
            hist_row=hist_row,
            state=state,
            district=district,
            town=town,
            loc_level=loc_level,
            season=str(crop_season),
            year=year,
            acres=acres,
            temp=temp,
            humidity=humidity,
            rain=rain,
            models=models,
            fert_encoder=fert_encoder,
            feature_map=feature_map,
            cat_levels=cat_levels,
        )
        report["crop_category"] = crop_row.get("Typical_Crop_Category")
        details.append(report)

    ranked = rank_crops(details)
    best = ranked[0]
    best_farmer = max(ranked, key=lambda r: r["farmer_score"])
    best_profit = max(ranked, key=lambda r: r["profit_inr_per_acre"])

    out_doc = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "inputs": {
            "location": {
                "state": state,
                "district": district,
                "town": town,
                "matched_level": loc_level,
            },
            "weather": {
                "temperature_c": temp,
                "humidity_percent": humidity,
                "rainfall_mm": rain,
            },
            "acres": acres,
            "season_filter": season,
            "year": year,
        },
        "ranking_rule": "best_crop = highest suitability_score for this location + weather; farmer_score = 0.65*suitability + 0.35*minmax(profit) is shown as extra",
        "best_crop": {
            "crop": best["crop"],
            "farmer_score": best["farmer_score"],
            "suitability_score": best["suitability_score"],
            "suitability_category": best["suitability_category"],
            "reasons": best["reasons"],
            "yield_q_per_acre": best["yield_q_per_acre"],
            "profit_inr_per_acre": best["profit_inr_per_acre"],
            "budget_inr_per_acre": best["budget_inr_per_acre"],
            "fertilizer": best["fertilizer"],
        },
        "also": {
            "best_farmer_score": {
                "crop": best_farmer["crop"],
                "farmer_score": best_farmer["farmer_score"],
                "suitability_score": best_farmer["suitability_score"],
            },
            "best_profit": {
                "crop": best_profit["crop"],
                "profit_inr_per_acre": best_profit["profit_inr_per_acre"],
                "suitability_score": best_profit["suitability_score"],
            },
        },
        "ranked_crops": ranked,
    }

    if save:
        BEST_CROP_DIR.mkdir(parents=True, exist_ok=True)
        path = out or BEST_CROP_DIR / "latest_best_crop.json"
        path.write_text(json.dumps(out_doc, indent=2, default=str), encoding="utf-8")
        out_doc["_saved_to"] = str(path)
    return out_doc


def main() -> None:
    args = parse_args()
    out_doc = run_best_crop(
        state=args.state,
        district=args.district,
        town=args.town,
        temp=args.temp,
        humidity=args.humidity,
        rain=args.rain,
        acres=args.acres,
        season=args.season,
        year=args.year,
        save=True,
        out=args.out,
    )
    print_table(out_doc["ranked_crops"], out_doc["ranked_crops"][0])
    if out_doc.get("_saved_to"):
        print(f"\nSaved {out_doc['_saved_to']}")


if __name__ == "__main__":
    main()
