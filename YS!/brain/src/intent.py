"""Detect which specialist models to run from the farmer's question."""

from __future__ import annotations

import re
from typing import Any

from main.llm_client import generate, parse_json_object

KNOWN_INTENTS = ("disease", "advisory", "best_crop", "knowledge", "greeting", "irrelevant")

IRRELEVANT_REPLY = (
    "This topic is irrelevant to this helper. "
    "Please ask about agriculture and farming — crops, fertilizer, yield, budget, "
    "soil, plant disease, weather for the farm, or government farm schemes."
)

GREETING_REPLY = (
    "Welcome. I can help with crops, fertilizer, plant disease, farm weather, "
    "irrigation and field how-to, yield and budget estimates, and government farm schemes. "
    "Ask about your field and I will guide you step by step."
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

PROMPT = """Classify this farmer request using the current question AND recent conversation.

Question: {question}
Has leaf image attached: {has_image}
Provided farm fields: {provided}
Recent conversation (oldest first):
{history}

Return JSON with this shape:
{{
  "intents": ["disease"|"advisory"|"best_crop"|"knowledge"|"greeting"|"irrelevant"],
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
- greeting: hi, hello, namaste, hey, good morning, thanks for starting, or empty opener with no farming ask. Greeting must NOT be combined with irrelevant. Set needs_cnn, needs_prediction, needs_rag false and prediction_mode none.
- disease: leaf photo, blight, spots, wilt, pest on plant, tomato disease, plant health.
- advisory: fertilizer, NPK, yield, profit, farm budget, suitability, or advice for a named crop.
- best_crop: which crop to grow, recommend a crop, no crop named.
- knowledge: farm schemes, subsidy, agronomy explanation, how-to for crops/soil/irrigation/weather for farming, process steps.
- Agriculture includes (case-insensitive): weather for farming, irrigation, sowing, spraying, applying fertilizer, harvest process, soil, livestock on a farm, schemes.
- Follow-ups: if recent conversation is about farming and the question is short (how / how to do it / tell me more / what next / when / apply it), DO NOT mark irrelevant. Prefer knowledge and inherit prior wants (e.g. fertilizer) from history.
- irrelevant: ONLY when the topic is clearly NOT agriculture and history does not make it a farming follow-up. Examples: movies, cricket scores, coding, recipes, politics, homework unrelated to farming.
- If intents include irrelevant, it must be the ONLY intent. Set needs_cnn, needs_prediction, needs_rag all false and prediction_mode to none.
- A farming request can have multiple intents (not together with irrelevant or alone with greeting unless greeting only).
- If a leaf image is attached, this is farming: needs_cnn must be true and intents must include disease. Never mark a leaf-photo request irrelevant.
- If they name a crop and ask farm numbers, prediction_mode is advisory.
- If they ask what to grow and do not name a crop, prediction_mode is best_crop.
- needs_rag is true whenever they need explanation, schemes, treatment, or how-to advice.
- wants lists only the topics they asked for. Use ["full"] if they want a complete report.
- Fill extracted from the question when the value is clearly present. Otherwise null.
"""

KEYWORD_CNN = re.compile(
    r"\b(disease|blight|leaf|leaves|leaf[- ]spot|wilt|rust|mosaic|pest|insect|"
    r"yellowing|curl|rot|mildew|plant health|photo|image|picture)\b",
    re.I,
)
KEYWORD_FERT = re.compile(
    r"\b(fertilizer|fertiliser|npk|urea|dap|manure|dose|nutrient|top[- ]?dress|basal)\b",
    re.I,
)
KEYWORD_YIELD = re.compile(r"\b(yield|harvest|quintal|profit|income|earn)\b", re.I)
KEYWORD_BUDGET = re.compile(r"\b(budget|cost|expense|spend|investment)\b", re.I)
KEYWORD_SUIT = re.compile(r"\b(suitab|can i grow|should i grow|good crop)\b", re.I)
KEYWORD_BEST = re.compile(
    r"\b(which crop|what crop|best crop|recommend( a)? crop|what (should|can) i (grow|sow|plant))\b",
    re.I,
)
KEYWORD_KNOW = re.compile(
    r"\b(scheme|subsidy|pm[- ]?kisan|insurance|how (to|do|can)|how\?|what next|"
    r"tell me more|explain|apply|application|process|steps?|irrigat|spray|"
    r"weather|rainfall|humid|sow|sowing|transplant)\b",
    re.I,
)
KEYWORD_GREETING = re.compile(
    r"^\s*(hi|hello|hey|namaste|namaskar|good\s*(morning|afternoon|evening)|"
    r"start|begin|thanks?|thank you|ok|okay)\s*[!.?]*\s*$",
    re.I,
)
KEYWORD_FOLLOWUP = re.compile(
    r"^\s*(how(\s+to(\s+do(\s+it)?)?)?|how\?|what next|tell me more|explain|"
    r"and then|apply (it|this|that)|when|why|ok|okay|yes|continue)\b",
    re.I,
)
KEYWORD_FARM = re.compile(
    r"\b(farm|farmer|farming|agriculture|agronomy|crop|crops|wheat|rice|maize|"
    r"cotton|tomato|barley|mustard|groundnut|sugarcane|millet|pulse|tobacco|"
    r"soil|fertiliz|fertilis|manure|npk|urea|dap|yield|harvest|acre|irrigation|"
    r"irrigate|groundwater|kharif|rabi|blight|leaf|leaves|pest|scheme|subsidy|"
    r"kisan|msp|sow|plant|grow|seed|rain|rainfall|humidity|weather|disease|"
    r"spray|dose|nutrient|field|land|tractor|compost|organic|livestock|cattle|"
    r"how to|apply)\b",
    re.I,
)


def is_irrelevant(intent: dict[str, Any] | None) -> bool:
    intents = (intent or {}).get("intents") or []
    return "irrelevant" in intents and not any(
        i in intents for i in ("disease", "advisory", "best_crop", "knowledge", "greeting")
    )


def is_greeting(intent: dict[str, Any] | None) -> bool:
    intents = (intent or {}).get("intents") or []
    return "greeting" in intents and "irrelevant" not in intents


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


def _greeting_result(reason: str, via: str) -> dict[str, Any]:
    return {
        "intents": ["greeting"],
        "wants": [],
        "needs_cnn": False,
        "needs_prediction": False,
        "needs_rag": False,
        "prediction_mode": "none",
        "extracted": {},
        "reason": reason,
        "via": via,
        "greeting": True,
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


def _format_history(history: list[dict[str, Any]] | None) -> str:
    if not history:
        return "(none)"
    lines = []
    for turn in history[-8:]:
        role = str(turn.get("role") or "user").strip()
        content = str(turn.get("content") or "").strip().replace("\n", " ")
        if not content:
            continue
        lines.append(f"- {role}: {content[:400]}")
    return "\n".join(lines) if lines else "(none)"


def _history_text(history: list[dict[str, Any]] | None) -> str:
    if not history:
        return ""
    return " ".join(str(t.get("content") or "") for t in history)


def _history_is_farming(history: list[dict[str, Any]] | None) -> bool:
    return bool(KEYWORD_FARM.search(_history_text(history)))


def _wants_from_history(history: list[dict[str, Any]] | None) -> list[str]:
    text = _history_text(history)
    wants: list[str] = []
    if KEYWORD_FERT.search(text):
        wants.append("fertilizer")
    if KEYWORD_YIELD.search(text):
        wants.append("yield")
    if KEYWORD_BUDGET.search(text):
        wants.append("budget")
    if KEYWORD_SUIT.search(text):
        wants.append("suitability")
    if KEYWORD_CNN.search(text):
        wants.append("disease")
    if KEYWORD_BEST.search(text):
        wants.append("best_crop")
    if KEYWORD_KNOW.search(text) or wants:
        wants.append("knowledge")
    return _norm_list(wants, KNOWN_WANTS)


def fallback_intent(
    question: str,
    has_image: bool,
    provided: dict[str, Any] | None = None,
    conversation_history: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    q = question or ""
    provided = provided or {}
    wants: list[str] = []
    intents: list[str] = []
    crop_named = bool(provided.get("crop"))
    history_farm = _history_is_farming(conversation_history)
    followup = bool(KEYWORD_FOLLOWUP.search(q)) or (len(q.strip()) <= 40 and history_farm)
    farmish = bool(has_image or KEYWORD_FARM.search(q) or (followup and history_farm))

    if not q.strip() and not has_image:
        return _greeting_result("empty opener", "fallback")

    if KEYWORD_GREETING.search(q) and not has_image and not KEYWORD_FARM.search(q):
        if not history_farm or len(q.strip()) < 24:
            return _greeting_result("greeting opener", "fallback")

    if not farmish:
        return _irrelevant_result("no farming keywords", "fallback")

    if followup and history_farm:
        intents.append("knowledge")
        wants.extend(_wants_from_history(conversation_history) or ["knowledge"])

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
        if not followup:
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

    intents = [i for i in _norm_list(intents, KNOWN_INTENTS) if i not in {"irrelevant", "greeting"}]
    wants = _norm_list(wants, KNOWN_WANTS) or ["full"]

    prediction_mode = "none"
    if "best_crop" in intents and not crop_named:
        prediction_mode = "best_crop"
    elif "advisory" in intents or (crop_named and not followup):
        prediction_mode = "advisory"
    if followup and history_farm and prediction_mode == "advisory" and "advisory" not in intents:
        # How-to follow-up: prefer RAG over re-running full prediction unless they ask numbers.
        prediction_mode = "none"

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
    conversation_history: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    provided = {k: v for k, v in (provided or {}).items() if v not in (None, "")}
    history = conversation_history if isinstance(conversation_history, list) else []
    fallback = fallback_intent(question, has_image, provided, history)
    # Fast path: clear greeting / off-topic — skip Ollama intent (keeps "hello" snappy).
    if is_greeting(fallback) and not has_image:
        return fallback
    if is_irrelevant(fallback) and not has_image and not _history_is_farming(history):
        return fallback
    try:
        raw = generate(
            PROMPT.format(
                question=question or "(no text)",
                has_image=str(has_image).lower(),
                provided=provided or {},
                history=_format_history(history),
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

    if "greeting" in intents and not has_image:
        farming_bits = [i for i in intents if i not in {"greeting", "irrelevant"}]
        if not farming_bits and not KEYWORD_FARM.search(question or ""):
            return _greeting_result(str(parsed.get("reason") or "greeting"), "llm")
        intents = [i for i in intents if i != "greeting"]

    farm_fallback = not is_irrelevant(fallback)
    history_farm = _history_is_farming(history)
    if "irrelevant" in intents:
        if has_image:
            intents = [i for i in intents if i != "irrelevant"] or ["disease"]
        elif history_farm and (
            KEYWORD_FOLLOWUP.search(question or "") or farm_fallback or len((question or "").strip()) <= 48
        ):
            intents = [i for i in fallback["intents"] if i != "irrelevant"] or ["knowledge"]
            wants = fallback.get("wants") or wants or ["knowledge"]
        elif farm_fallback:
            intents = [i for i in fallback["intents"] if i != "irrelevant"] or fallback["intents"]
            wants = fallback.get("wants") or wants
        else:
            return _irrelevant_result(str(parsed.get("reason") or "off_topic"), "llm")

    if not intents:
        if is_irrelevant(fallback) and not has_image:
            return _irrelevant_result("no farming intent", "llm")
        intents = fallback["intents"]
    if not wants and not is_irrelevant({"intents": intents}) and not is_greeting({"intents": intents}):
        wants = fallback["wants"] or ["full"]

    if is_irrelevant({"intents": intents}) and not has_image:
        return _irrelevant_result(str(parsed.get("reason") or "off_topic"), "llm")

    if is_greeting({"intents": intents}):
        return _greeting_result(str(parsed.get("reason") or "greeting"), "llm")

    mode = str(parsed.get("prediction_mode") or "none").strip().lower()
    if mode not in {"advisory", "best_crop", "none"}:
        mode = fallback["prediction_mode"]
    if "best_crop" in intents and mode == "none":
        mode = "best_crop"
    if "advisory" in intents and mode == "none":
        mode = "advisory"
    # Short farming follow-ups: RAG how-to, skip re-prediction unless numbers asked.
    if (
        history_farm
        and KEYWORD_FOLLOWUP.search(question or "")
        and not KEYWORD_YIELD.search(question or "")
        and not KEYWORD_BUDGET.search(question or "")
        and not KEYWORD_FERT.search(question or "")
    ):
        if "knowledge" not in intents:
            intents.append("knowledge")
        if "knowledge" not in wants:
            wants.append("knowledge")
        mode = "none"

    needs_cnn = bool(parsed.get("needs_cnn")) or has_image or "disease" in intents
    needs_prediction = bool(parsed.get("needs_prediction")) or mode != "none"
    if mode == "none":
        needs_prediction = False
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
