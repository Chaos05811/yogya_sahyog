"""HTTP API so the fusion orchestrator can call RAG later.

    uvicorn src.api:app --app-dir rag --host 127.0.0.1 --port 8001
"""

from __future__ import annotations

import re
import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))

from config import LLM_BASE_URL, LLM_MODEL, TOP_K  # noqa: E402
from ingest import ingest  # noqa: E402
from query import query_rag  # noqa: E402
from vectordb import get_documents, query_collection  # noqa: E402

app = FastAPI(title="Farm RAG", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryBody(BaseModel):
    question: str
    prediction_context: dict[str, Any] | None = None
    top_k: int = Field(default=TOP_K, ge=1, le=20)
    generate_answer: bool = True


class SchemesBody(BaseModel):
    state: str
    caste: str | None = None
    top_k: int = Field(default=80, ge=1, le=200)
    generate_answer: bool = False


class SchemeSearchBody(BaseModel):
    question: str
    top_k: int = Field(default=24, ge=1, le=60)


def _norm(value: str | None) -> str:
    return " ".join(str(value or "").strip().lower().split())


def _scheme_name(meta: dict[str, Any], text: str) -> str:
    name = str(meta.get("scheme_name") or "").strip()
    if name:
        return name
    if text.lower().startswith("government scheme:"):
        rest = text.split(".", 1)[0]
        return rest.split(":", 1)[-1].strip() or "Government scheme"
    source = str(meta.get("source") or "").strip()
    if source and source != "index.csv" and not source.startswith("http"):
        return source
    slug = str(meta.get("slug") or "").strip()
    if slug:
        return slug.replace("-", " ").title()
    return "Government scheme"


def _brief(value: Any, limit: int = 220) -> str:
    text = " ".join(str(value or "").split())
    if len(text) > limit:
        return text[: limit - 1].rstrip() + "…"
    return text


def _is_national(scheme_state: str) -> bool:
    scheme = _norm(scheme_state)
    return not scheme or scheme in {"all", "national", "india", "all india", "central", "nan"}


def _scheme_card(doc_id: Any, meta: dict[str, Any], text: str) -> dict[str, Any]:
    """Build a farmer-facing scheme card from a vector-store document."""
    url = str(meta.get("source") or "").strip()
    display_name, full_name = _friendly_name(meta, text)
    scheme_state = str(meta.get("state") or "all")
    slug = str(meta.get("slug") or doc_id).strip().lower() or str(doc_id)
    return {
        "id": doc_id,
        "name": display_name,
        "fullName": full_name,
        "url": url if url.startswith("http") else "",
        "text": _brief(meta.get("summary") or text or "", 320),
        "summary": _brief(meta.get("summary"), 320),
        "benefit": _brief(meta.get("benefit"), 180),
        "eligibility": _brief(meta.get("eligibility"), 220),
        "details": _brief(meta.get("details"), 2500),
        "benefitsFull": _brief(meta.get("benefits_full"), 1800),
        "eligibilityFull": _brief(meta.get("eligibility_full"), 1800),
        "exclusions": _brief(meta.get("exclusions"), 1200),
        "application": _brief(meta.get("application"), 1200),
        "level": _brief(meta.get("level"), 80),
        "schemeType": _brief(meta.get("scheme_type"), 120),
        "tags": _brief(meta.get("tags"), 240),
        "type": "scheme",
        "scope": "national" if _is_national(scheme_state) else "state",
        "state": scheme_state,
        "caste": str(meta.get("caste") or "all"),
        "_slug": slug,
        "_chunk": int(meta.get("chunk") or 0),
        "_popularity": _popularity(full_name, slug, str(meta.get("tags") or "")),
    }


def _finalize_scheme_cards(cards: list[dict[str, Any]]) -> list[dict[str, Any]]:
    for item in cards:
        item.pop("_slug", None)
        item.pop("_chunk", None)
        item.pop("_popularity", None)
        item.pop("_score", None)
    return cards


# Popular farm schemes farmers recognize by short names.
_POPULAR_SCHEMES: list[tuple[re.Pattern[str], str, int]] = [
    (re.compile(r"pm-?kisan|samman\s+nidhi", re.I), "PM-KISAN", 100),
    (re.compile(r"pmfby|fasal\s+bima", re.I), "PM Fasal Bima (PMFBY)", 98),
    (re.compile(r"kisan\s+credit\s+card|\bkcc\b", re.I), "Kisan Credit Card (KCC)", 96),
    (re.compile(r"kisan\s+maandhan|pmkm", re.I), "PM Kisan Maandhan", 94),
    (re.compile(r"pm\s*kisan\s*sampada|pmksy\b|micro\s*irrigation", re.I), "PMKSY / Irrigation", 92),
    (re.compile(r"ayushman|pmjay|jan\s+arogya", re.I), "Ayushman Bharat (PM-JAY)", 90),
    (re.compile(r"e-?nam|national\s+agriculture\s+market", re.I), "e-NAM", 88),
    (re.compile(r"soil\s+health\s+card", re.I), "Soil Health Card", 86),
    (re.compile(r"national\s+agriculture\s+insurance|\bnais\b", re.I), "Crop Insurance (NAIS)", 84),
    (re.compile(r"mudra", re.I), "PM Mudra", 82),
    (re.compile(r"\batmanirbhar\s+bharat\s+agri|agri(?:culture)?\s*infra(?:structure)?\s*fund|\baif\b", re.I), "Agri Infra Fund", 80),
    (re.compile(r"\bpm\s*svanidhi|street\s+vendor", re.I), "PM SVANidhi", 79),
    (re.compile(r"pm\s*formalisation|micro\s*food|\bpmfme\b", re.I), "PMFME", 78),
]


def _popularity(name: str, slug: str = "", tags: str = "") -> int:
    blob = f"{name} {slug} {tags}"
    best = 0
    for pattern, _label, score in _POPULAR_SCHEMES:
        if pattern.search(blob):
            best = max(best, score)
    # Prefer schemes that already carry a short PM / acronym label.
    if re.search(r"\bPM[-\s]?[A-Z]", name) or re.search(r"\(([A-Z]{2,}[A-Z0-9\-]*)\)", name):
        best = max(best, 70)
    return best


def _friendly_name(meta: dict[str, Any], text: str) -> tuple[str, str]:
    """Return (display_name, full_name) with farmer-friendly short titles."""
    full = _scheme_name(meta, text)
    slug = str(meta.get("slug") or "")
    tags = str(meta.get("tags") or "")
    blob = f"{full} {slug} {tags}"

    for pattern, label, _score in _POPULAR_SCHEMES:
        if pattern.search(blob):
            if label.lower() in full.lower() or full.lower() in label.lower():
                return label, full
            return f"{label} — {full}", full

    # Prefer acronym in parentheses: "… (PM-KISAN)" → "PM-KISAN — …"
    match = re.search(r"\(([A-Z][A-Z0-9\-]{1,20})\)", full)
    if match:
        short = match.group(1)
        long_name = re.sub(r"\s*\([^)]*\)\s*", " ", full).strip(" -–—")
        if long_name and long_name.lower() != short.lower():
            return f"{short} — {long_name}", full
        return short, full

    # "Pradhan Mantri …" → keep full but shorten leading phrase for display
    pm = re.match(r"(?i)pradhan\s+mantri\s+(.+)", full)
    if pm:
        rest = pm.group(1).strip()
        return f"PM {rest}", full

    return full, full


def _state_matches(scheme_state: str, farmer_state: str) -> bool:
    scheme = _norm(scheme_state)
    farmer = _norm(farmer_state)
    if not scheme or scheme in {"all", "national", "india", "all india", "nan"}:
        return True
    if not farmer:
        return False
    return scheme == farmer or scheme in farmer or farmer in scheme


def _caste_matches(scheme_caste: str, farmer_caste: str | None) -> bool:
    scheme = _norm(scheme_caste).replace(" ", "")
    farmer = _norm(farmer_caste).replace(" ", "")
    if not scheme or scheme in {"all", "any", "general", "open", "nan"}:
        return True
    # No caste on profile → only open / general schemes.
    if not farmer or farmer in {"general", "none", "prefer_not"}:
        return False
    parts = {p for p in re.split(r"[,/|]+", scheme) if p}
    if farmer in parts:
        return True
    if "scst" in parts and farmer in {"sc", "st"}:
        return True
    return False


def schemes_for_farmer(
    state: str,
    caste: str | None = None,
    top_k: int = 80,
) -> dict[str, Any]:
    """Return only catalogue schemes eligible for this state (+ optional caste).

    RAG-only path: never mixes knowledge / crop_profile / schema chunks.
    """
    state = (state or "").strip()
    caste_value = (caste or "").strip() or None
    question = (
        f"Government farm schemes, subsidies, crop insurance, irrigation and "
        f"farmer support available in {state}, India"
        + (f" for {caste_value.upper()} farmers" if caste_value else "")
        + "."
    )
    if not state:
        return {
            "state": "",
            "caste": caste_value or "",
            "question": question,
            "schemes": [],
            "sources": [],
        }

    try:
        raw = get_documents(where={"type": "scheme"})
    except Exception:
        raw = {"ids": [], "documents": [], "metadatas": []}

    ids = raw.get("ids") or []
    docs = raw.get("documents") or []
    metas = raw.get("metadatas") or []

    by_slug: dict[str, dict[str, Any]] = {}
    for i, doc_id in enumerate(ids):
        meta = metas[i] if i < len(metas) else {}
        if str(meta.get("type") or "") != "scheme":
            continue
        if not _state_matches(str(meta.get("state") or ""), state):
            continue
        if not _caste_matches(str(meta.get("caste") or ""), caste_value):
            continue
        slug = str(meta.get("slug") or doc_id).strip().lower() or str(doc_id)
        chunk = int(meta.get("chunk") or 0)
        # Prefer the first chunk of each scheme (richest structured metadata).
        existing = by_slug.get(slug)
        if existing is not None and int(existing.get("_chunk") or 0) <= chunk:
            continue
        text = docs[i] if i < len(docs) else ""
        by_slug[slug] = _scheme_card(doc_id, meta, text)

    eligible = list(by_slug.values())

    # India-level first, then state; within each, top/popular schemes first.
    eligible.sort(
        key=lambda item: (
            0 if item.get("scope") == "national" else 1,
            -int(item.get("_popularity") or 0),
            str(item.get("name") or "").lower(),
        )
    )
    _finalize_scheme_cards(eligible)

    # Keep both national and state schemes in the returned top list.
    limit = max(1, int(top_k or 60))
    national = [item for item in eligible if item.get("scope") == "national"]
    state_items = [item for item in eligible if item.get("scope") != "national"]
    national_cap = min(len(national), max(18, limit // 2))
    state_cap = min(len(state_items), max(0, limit - national_cap))
    if state_cap + national_cap < limit and len(national) > national_cap:
        national_cap = min(len(national), limit - state_cap)
    eligible = national[:national_cap] + state_items[:state_cap]

    return {
        "state": state,
        "caste": caste_value or "",
        "question": question,
        "schemes": eligible,
        "sources": eligible,
    }


def search_schemes(question: str, top_k: int = 24) -> dict[str, Any]:
    """Search the full schemes catalogue (not limited to farmer-eligible top list)."""
    q = (question or "").strip()
    limit = max(1, min(int(top_k or 24), 60))
    if not q:
        return {"question": "", "schemes": []}

    by_slug: dict[str, dict[str, Any]] = {}

    # 1) Semantic retrieve across scheme chunks.
    try:
        raw = query_collection(q, top_k=min(max(limit * 4, 24), 80), where={"type": "scheme"})
    except Exception:
        raw = {}
    docs = (raw.get("documents") or [[]])[0] or []
    metas = (raw.get("metadatas") or [[]])[0] or []
    dists = (raw.get("distances") or [[]])[0] or []
    ids = (raw.get("ids") or [[]])[0] or []
    for i, doc_id in enumerate(ids):
        meta = metas[i] if i < len(metas) else {}
        if str(meta.get("type") or "") != "scheme":
            continue
        text = docs[i] if i < len(docs) else ""
        card = _scheme_card(doc_id, meta, text)
        slug = str(card.get("_slug") or "")
        distance = dists[i] if i < len(dists) and isinstance(dists[i], (int, float)) else 1.0
        # Lower distance = better; convert to a positive score.
        card["_score"] = max(0.0, 2.0 - float(distance)) + (int(card.get("_popularity") or 0) / 200.0)
        existing = by_slug.get(slug)
        if existing is None or float(card.get("_score") or 0) > float(existing.get("_score") or 0):
            by_slug[slug] = card

    # 2) Keyword / name boost so short queries like "PM-KISAN" still hit.
    needle_parts = [p for p in re.split(r"\s+", _norm(q)) if p]
    try:
        catalogue = get_documents(where={"type": "scheme"})
    except Exception:
        catalogue = {"ids": [], "documents": [], "metadatas": []}
    cat_ids = catalogue.get("ids") or []
    cat_docs = catalogue.get("documents") or []
    cat_metas = catalogue.get("metadatas") or []
    for i, doc_id in enumerate(cat_ids):
        meta = cat_metas[i] if i < len(cat_metas) else {}
        if str(meta.get("type") or "") != "scheme":
            continue
        # First chunk only — richest metadata, avoids scanning every split.
        if int(meta.get("chunk") or 0) > 0:
            continue
        text = cat_docs[i] if i < len(cat_docs) else ""
        hay = _norm(
            " ".join(
                [
                    str(meta.get("scheme_name") or ""),
                    str(meta.get("slug") or ""),
                    str(meta.get("tags") or ""),
                    str(meta.get("summary") or ""),
                    str(meta.get("benefit") or ""),
                    str(text or "")[:500],
                ]
            )
        )
        if not needle_parts or not all(part in hay for part in needle_parts):
            continue
        card = _scheme_card(doc_id, meta, text)
        slug = str(card.get("_slug") or "")
        # Exact-ish name matches rank above pure vector hits.
        name_hit = all(part in _norm(str(card.get("name") or "")) for part in needle_parts)
        card["_score"] = 3.5 if name_hit else 2.4
        card["_score"] += int(card.get("_popularity") or 0) / 200.0
        existing = by_slug.get(slug)
        if existing is None or float(card.get("_score") or 0) > float(existing.get("_score") or 0):
            by_slug[slug] = card

    ranked = sorted(
        by_slug.values(),
        key=lambda item: (
            -float(item.get("_score") or 0),
            0 if item.get("scope") == "national" else 1,
            str(item.get("name") or "").lower(),
        ),
    )[:limit]
    schemes = _finalize_scheme_cards(ranked)
    return {"question": q, "schemes": schemes}


# Back-compat alias
def schemes_for_state(state: str, top_k: int = 40) -> dict[str, Any]:
    return schemes_for_farmer(state, caste=None, top_k=top_k)


@app.get("/health")
def health():
    return {
        "ok": True,
        "llm_base_url": LLM_BASE_URL,
        "llm_model": LLM_MODEL,
        "role": "rag",
    }


@app.post("/ingest")
def ingest_endpoint(reset: bool = True):
    return ingest(reset=reset)


@app.post("/query")
def query_endpoint(body: QueryBody):
    return query_rag(
        body.question,
        prediction_context=body.prediction_context,
        top_k=body.top_k,
        generate_answer=body.generate_answer,
    )


@app.post("/schemes")
def schemes_endpoint(body: SchemesBody):
    """Standalone schemes endpoint — RAG catalogue only (no LLM / brain / CNN)."""
    state = (body.state or "").strip()
    if not state:
        return {"state": "", "caste": "", "question": "", "schemes": [], "sources": []}
    return schemes_for_farmer(state, caste=body.caste, top_k=body.top_k)


@app.post("/schemes/search")
def schemes_search_endpoint(body: SchemeSearchBody):
    """Search any scheme in the catalogue by name / topic (full DB, not only eligible tops)."""
    return search_schemes(body.question, top_k=body.top_k)
