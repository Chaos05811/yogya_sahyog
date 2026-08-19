"""Detect which specialist models to run from the farmer's question."""

from __future__ import annotations

import re
from typing import Any

from main.llm_client import generate, parse_json_object

KNOWN_INTENTS = ("disease", "advisory", "best_crop", "knowledge", "irrelevant")

IRRELEVANT_REPLY = (
    "This topic is irrelevant to this helper. "
    "Please ask about agriculture and farming — crops, fertilizer, yield, budget, "
    "soil, plant disease, or government farm schemes."
)
KNOWN_WANTS = (
    "fertilizer",
    "yield",
    "budget",
    "suitability",
    "groundwater",
    "warnings",
    "disease",
    "best_crop",
    "knowledge",
    "full",
)

SYSTEM = (
    "You route farmer questions for an Indian farm advisor covering Uttar Pradesh and Gujarat. "
    "Reply with JSON only. No markdown. No extra keys."
)

PROMPT = """Classify this farmer request.

Question: {question}
Has leaf image attached: {has_image}
Provided fields: {provided}

Return JSON with this shape:
{{
  "intents": ["disease"|"advisory"|"best_crop"|"knowledge"|"irrelevant"],
  "wants": ["fertilizer"|"yield"|"budget"|"suitability"|"groundwater"|"warnings"|"disease"|"best_crop"|"knowledge"|"full"],
  "needs_cnn": true/false,
  "needs_prediction": true/false,
  "needs_rag": true/false,
  "prediction_mode": "advisory"|"best_crop"|"none",
  "extracted": {{
    "state": null,
    "district": null,
    "town": null,
    "crop": null,
    "acres": null,
    "temp": null,
    "humidity": null,
    "rain": null
  }},
  "reason": "short why"
}}

Rules:
- disease: leaf photo, blight, spots, wilt, pest on plant, tomato disease, plant health.
- advisory: fertilizer, NPK, yield, profit, farm budget, suitability, or advice for a named crop.
- best_crop: which crop to grow, recommend a crop, no crop named.
- knowledge: farm schemes, subsidy, agronomy explanation, how-to for crops or soil.
- irrelevant: the question is NOT about agriculture, farming, crops, fertilizer, soil, irrigation, livestock on a farm, plant disease, farm budget/yield, or government farm schemes. Examples: movies, cricket, coding, recipes, politics, general trivia, jokes, homework unrelated to farming.
- If intents include irrelevant, it must be the ONLY intent. Set needs_cnn, needs_prediction, needs_rag all false and prediction_mode to none.
- A farming request can have multiple intents (not together with irrelevant).
- If a leaf image is attached, this is farming: needs_cnn must be true and intents must include disease. Never mark a leaf-photo request irrelevant.
- If they name a crop and ask farm numbers, prediction_mode is advisory.
- If they ask what to grow and do not name a crop, prediction_mode is best_crop.
- needs_rag is true whenever they need explanation, schemes, or treatment advice.
- wants lists only the topics they asked for. Use ["full"] if they want a complete report.
- Fill extracted from the question when the value is clearly present. Otherwise null.
"""

KEYWORD_CNN = re.compile(
    r"\b(disease|blight|leaf|leaves|leaf[- ]spot|wilt|rust|mosaic|pest|insect|"
    r"yellowing|curl|rot|mildew|plant health|photo|image|picture)\b",
    re.I,
)
KEYWORD_FERT = re.compile(r"\b(fertilizer|fertiliser|npk|urea|dap|manure|dose|nutrient)\b", re.I)
KEYWORD_YIELD = re.compile(r"\b(yield|harvest|quintal|profit|income|earn)\b", re.I)
KEYWORD_BUDGET = re.compile(r"\b(budget|cost|expense|spend|investment)\b", re.I)
KEYWORD_SUIT = re.compile(r"\b(suitab|can i grow|should i grow|good crop)\b", re.I)
KEYWORD_BEST = re.compile(
    r"\b(which crop|what crop|best crop|recommend( a)? crop|what (should|can) i (grow|sow|plant))\b",
    re.I,
)
KEYWORD_KNOW = re.compile(r"\b(scheme|subsidy|pm[- ]?kisan|insurance)\b", re.I)
KEYWORD_FARM = re.compile(
    r"\b(farm|farmer|farming|agriculture|agronomy|crop|crops|wheat|rice|maize|"
    r"cotton|tomato|barley|mustard|groundnut|sugarcane|soil|fertiliz|fertilis|"
    r"manure|npk|urea|dap|yield|harvest|acre|irrigation|groundwater|kharif|rabi|"
    r"blight|leaf|leaves|pest|scheme|subsidy|kisan|msp|sow|plant|grow|seed|"
    r"rain|rainfall|humidity|weather|disease)\b",
    re.I,
)


def is_irrelevant(intent: dict[str, Any] | None) -> bool:
    intents = (intent or {}).get("intents") or []
    return "irrelevant" in intents and not any(
        i in intents for i in ("disease", "advisory", "best_crop", "knowledge")
    )


def _irrelevant_result(reason: str, via: str) -> dict[str, Any]:
    return {
        "intents": ["irrelevant"],
        "wants": [],
        "needs_cnn": False,
        "needs_prediction": False,
        "needs_rag": False,
        "prediction_mode": "none",
        "extracted": {},
        "reason": reason,
        "via": via,
        "off_topic": True,
    }


def _norm_list(values: Any, allowed: tuple[str, ...]) -> list[str]:
    if isinstance(values, str):
        values = [values]
    if not isinstance(values, list):
        return []
    out = []
    for item in values:
        key = str(item).strip().lower()
        if key in allowed and key not in out:
            out.append(key)
    return out


def _clean_extracted(raw: Any) -> dict[str, Any]:
    raw = raw if isinstance(raw, dict) else {}
    keys = ("state", "district", "town", "crop", "acres", "temp", "humidity", "rain")
    out: dict[str, Any] = {}
    for key in keys:
        val = raw.get(key)
        if val in (None, "", "null"):
            continue
        if key in {"acres", "temp", "humidity", "rain"}:
            try:
                out[key] = float(val)
            except (TypeError, ValueError):
                continue
        else:
            out[key] = str(val).strip()
    return out


def fallback_intent(question: str, has_image: bool, provided: dict[str, Any] | None = None) -> dict[str, Any]:
    q = question or ""
    provided = provided or {}
    wants: list[str] = []
    intents: list[str] = []
    crop_named = bool(provided.get("crop"))
    farmish = bool(has_image or KEYWORD_FARM.search(q))

    if not farmish:
        return _irrelevant_result("no farming keywords", "fallback")

    if has_image or KEYWORD_CNN.search(q):
        intents.append("disease")
        wants.append("disease")
    if KEYWORD_BEST.search(q) and not provided.get("crop"):
        intents.append("best_crop")
        wants.append("best_crop")
    if KEYWORD_FERT.search(q):
        intents.append("advisory")
        wants.append("fertilizer")
    if KEYWORD_YIELD.search(q):
        intents.append("advisory")
        wants.append("yield")
    if KEYWORD_BUDGET.search(q):
        intents.append("advisory")
        wants.append("budget")
    if KEYWORD_SUIT.search(q):
        intents.append("advisory")
        wants.append("suitability")
    if KEYWORD_KNOW.search(q):
        intents.append("knowledge")
        wants.append("knowledge")

    loc_ready = all(provided.get(k) for k in ("state", "district", "town"))
    weather_ready = all(provided.get(k) is not None for k in ("temp", "humidity", "rain"))

    if loc_ready and weather_ready and crop_named and "advisory" not in intents and "best_crop" not in intents:
        intents.append("advisory")
        wants.append("full")
    if loc_ready and weather_ready and not crop_named and "best_crop" not in intents and "advisory" not in intents:
        if re.search(r"\b(grow|sow|plant|crop|farm)\b", q, re.I):
            intents.append("best_crop")
            wants.append("best_crop")

    if not intents:
        intents.append("knowledge")
        wants.append("knowledge")

    if "advisory" in intents or "best_crop" in intents:
        if "knowledge" not in intents:
            intents.append("knowledge")

    intents = _norm_list(intents, KNOWN_INTENTS)
    wants = _norm_list(wants, KNOWN_WANTS) or ["full"]

    prediction_mode = "none"
    if "best_crop" in intents and not crop_named:
        prediction_mode = "best_crop"
    elif "advisory" in intents or crop_named:
        prediction_mode = "advisory"

    return {
        "intents": intents,
        "wants": wants,
        "needs_cnn": has_image or "disease" in intents,
        "needs_prediction": prediction_mode != "none",
        "needs_rag": "knowledge" in intents or "disease" in intents or prediction_mode != "none",
        "prediction_mode": prediction_mode,
        "extracted": {},
        "reason": "keyword fallback",
        "via": "fallback",
    }


def detect_intent(
    question: str,
    *,
    has_image: bool = False,
    provided: dict[str, Any] | None = None,
) -> dict[str, Any]:
    provided = {k: v for k, v in (provided or {}).items() if v not in (None, "")}
    fallback = fallback_intent(question, has_image, provided)
    try:
        raw = generate(
            PROMPT.format(
                question=question or "(no text)",
                has_image=str(has_image).lower(),
                provided=provided or {},
            ),
            system=SYSTEM,
            temperature=0.0,
        )
        parsed = parse_json_object(raw)
    except Exception as exc:
        fallback["reason"] = f"llm_intent_failed: {exc}"
        return fallback

    intents = _norm_list(parsed.get("intents"), KNOWN_INTENTS)
    wants = _norm_list(parsed.get("wants"), KNOWN_WANTS)
    extracted = _clean_extracted(parsed.get("extracted"))

    if has_image and "disease" not in intents:
        intents.insert(0, "disease")
        if "disease" not in wants:
            wants.insert(0, "disease")
        intents = [i for i in intents if i != "irrelevant"]

    farm_fallback = not is_irrelevant(fallback)
    if "irrelevant" in intents:
        if has_image:
            intents = [i for i in intents if i != "irrelevant"] or ["disease"]
        elif farm_fallback:
            intents = [i for i in fallback["intents"] if i != "irrelevant"] or fallback["intents"]
            wants = fallback.get("wants") or wants
        else:
            return _irrelevant_result(str(parsed.get("reason") or "off_topic"), "llm")

    if not intents:
        if is_irrelevant(fallback) and not has_image:
            return _irrelevant_result("no farming intent", "llm")
        intents = fallback["intents"]
    if not wants and not is_irrelevant({"intents": intents}):
        wants = fallback["wants"] or ["full"]

    if is_irrelevant({"intents": intents}) and not has_image:
        return _irrelevant_result(str(parsed.get("reason") or "off_topic"), "llm")

    mode = str(parsed.get("prediction_mode") or "none").strip().lower()
    if mode not in {"advisory", "best_crop", "none"}:
        mode = fallback["prediction_mode"]
    if "best_crop" in intents and mode == "none":
        mode = "best_crop"
    if "advisory" in intents and mode == "none":
        mode = "advisory"

    needs_cnn = bool(parsed.get("needs_cnn")) or has_image or "disease" in intents
    needs_prediction = bool(parsed.get("needs_prediction")) or mode != "none"
    needs_rag = bool(parsed.get("needs_rag"))
    if "knowledge" in intents or needs_prediction or needs_cnn:
        needs_rag = True

    return {
        "intents": intents,
        "wants": wants,
        "needs_cnn": needs_cnn,
        "needs_prediction": needs_prediction,
        "needs_rag": needs_rag,
        "prediction_mode": mode if needs_prediction else "none",
        "extracted": extracted,
        "reason": str(parsed.get("reason") or "llm"),
        "via": "llm",
    }
