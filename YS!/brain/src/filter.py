"""Keep only the fusion fields that match what the farmer asked for."""

from __future__ import annotations

from typing import Any

ALWAYS = (
    "fusion_id",
    "generated_at",
    "question",
    "intent",
    "inputs",
    "models_called",
    "errors",
    "output_path",
    "off_topic",
    "greeting",
    "awaiting_budget",
    "awaiting_crop",
    "plan_ready",
    "can_create_plan",
    "dialogue",
    "canned_reply",
    "notes",
    "missing",
)

FIELD_GROUPS = {
    "fertilizer": ("fertilizer", "nutrient_gaps"),
    "yield": ("yield_q_per_acre", "price", "profit_inr_per_acre", "profit_inr_total"),
    "budget": ("budget",),
    "suitability": ("suitability",),
    "groundwater": ("groundwater",),
    "weather": (),
    "warnings": ("warnings",),
    "disease": ("cnn_health",),
    "best_crop": ("best_crop", "ranked_crops", "also", "ranking_rule"),
    "knowledge": ("rag",),
    "full": (),
}

ADVISORY_KEYS = (
    "suitability",
    "fertilizer",
    "nutrient_gaps",
    "budget",
    "yield_q_per_acre",
    "price",
    "profit_inr_per_acre",
    "profit_inr_total",
    "groundwater",
    "warnings",
    "crop",
    "season",
)


def _wanted_keys(wants: list[str]) -> set[str] | None:
    if not wants or "full" in wants:
        return None
    keys: set[str] = set()
    for want in wants:
        keys.update(FIELD_GROUPS.get(want, ()))
    return keys


def _filter_advisory(advisory: dict[str, Any] | None, keys: set[str] | None) -> dict[str, Any] | None:
    if not advisory:
        return advisory
    if keys is None:
        return advisory
    keep = {k: v for k, v in advisory.items() if k in keys or k in {"inputs", "generated_at", "crop"}}
    if "crop" not in keep and advisory.get("inputs", {}).get("crop"):
        keep["crop"] = advisory["inputs"]["crop"]
    return keep or advisory


def _filter_best(best: dict[str, Any] | None, keys: set[str] | None) -> dict[str, Any] | None:
    if not best:
        return best
    if keys is None or "best_crop" in (keys or set()) or not keys:
        ranked = list(best.get("ranked_crops") or [])
        trimmed = dict(best)
        trimmed["ranked_crops"] = ranked[:5]
        return trimmed
    keep = {k: v for k, v in best.items() if k in keys or k in {"inputs", "generated_at"}}
    if "ranked_crops" in keep and isinstance(keep["ranked_crops"], list):
        keep["ranked_crops"] = keep["ranked_crops"][:5]
    return keep or {"best_crop": best.get("best_crop")}


def _filter_rag(rag: dict[str, Any] | None, keys: set[str] | None) -> dict[str, Any] | None:
    if not rag:
        return rag
    sources = []
    for hit in rag.get("sources") or []:
        meta = hit.get("metadata") or {}
        sources.append(
            {
                "id": hit.get("id"),
                "text": (hit.get("text") or "")[:1200],
                "source": meta.get("source"),
                "type": meta.get("type"),
                "distance": hit.get("distance"),
            }
        )
    out = {
        "question": rag.get("question"),
        "sources": sources,
        "answer": rag.get("answer"),
        "model": rag.get("model"),
    }
    if keys is not None and "rag" not in keys and "knowledge" not in (keys or set()):
        return None
    return out


def filter_fusion(doc: dict[str, Any], wants: list[str]) -> dict[str, Any]:
    keys = _wanted_keys(wants)
    filtered = {k: doc.get(k) for k in ALWAYS if k in doc}

    if "advisory" in doc:
        filtered["advisory"] = _filter_advisory(doc.get("advisory"), keys)
    if "best_crop" in doc:
        if keys is None or "best_crop" in (keys or set()) or "best_crop" in wants or "full" in wants:
            filtered["best_crop"] = _filter_best(doc.get("best_crop"), keys)
    if "cnn_health" in doc:
        if keys is None or "cnn_health" in (keys or set()) or "disease" in wants:
            filtered["cnn_health"] = doc.get("cnn_health")
    rag = _filter_rag(doc.get("rag"), keys if keys is not None else None)
    if rag is not None and (keys is None or "rag" in keys or "knowledge" in wants or "full" in wants or doc.get("intent", {}).get("needs_rag")):
        filtered["rag"] = rag

    for extra in ("missing", "notes"):
        if extra in doc:
            filtered[extra] = doc[extra]
    return filtered
