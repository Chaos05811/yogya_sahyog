"""Detect which specialist models to run from the farmer's question.

Dialogue rules (chat pipeline):
1. Drive the farmer into farming conversation (guided greeting).
2. Planning flow: ask budget first → if crop known in context, unlock plan;
   if crop missing, ask which crop to harvest → then unlock plan.
3. Other turns: use backend farm fields + recent messages for continuity.
4. Serve only farming intents; reject everything else.
"""

from __future__ import annotations

import re
from typing import Any

from main.llm_client import generate, parse_json_object

KNOWN_INTENTS = ("disease", "advisory", "best_crop", "knowledge", "greeting", "irrelevant", "planning")

IRRELEVANT_REPLY = (
    "This topic is outside what I can help with. "
    "Please ask about your farm — crops, fertilizer, yield, budget, soil, "
    "plant disease, irrigation, weather for the field, crop plans, or farm schemes."
)

GREETING_REPLY = (
    "Namaste — I am Yogya Sahyog, your farm guide. "
    "I can help with crop choice, fertilizer, plant disease (send a leaf photo), "
    "irrigation and field how-to, yield and cost estimates, your crop plan, "
    "and government farm schemes. "
    "Tell me what you need for your field today, or say “make a crop plan”."
)

BUDGET_ASK_REPLY = (
    "Before we build your crop plan, I need your available budget. "
    "How much money can you spend on this season’s crop (in rupees)? "
    "For example: 50000 or 1 lakh."
)

CROP_ASK_REPLY = (
    "I have your budget. Which crop do you want to harvest this season? "
    "For example: wheat, rice, cotton, or mustard."
)

PLAN_READY_REPLY = (
    "Thanks — I have your budget. "
    "I can now build a practical crop plan for your farm from this chat. "
    "Tap **Create crop plan** below, or tell me if you want to change the crop or budget first."
)

KNOWN_WANTS = (
    "fertilizer",
    "yield",
    "budget",
    "suitability",
    "groundwater",
    "weather",
    "warnings",
    "disease",
    "best_crop",
    "knowledge",
    "planning",
    "full",
)

DIALOGUE_STAGES = (
    "open",
    "awaiting_budget",
    "awaiting_crop",
    "plan_ready",
    "farming",
    "off_topic",
)

SYSTEM = (
    "You route farmer questions for an Indian farm advisor (Uttar Pradesh and Gujarat). "
    "Use farm fields and recent chat for continuity. Reply with JSON only. No markdown."
)

PROMPT = """Classify this farmer request using the current question, saved farm fields, AND recent conversation.

Question: {question}
Has leaf image attached: {has_image}
Provided farm fields: {provided}
Dialogue hint (from history rules): {dialogue_hint}
Recent conversation (oldest first):
{history}

Return JSON with this shape:
{{
  "intents": ["disease"|"advisory"|"best_crop"|"knowledge"|"greeting"|"irrelevant"|"planning"],
  "wants": ["fertilizer"|"yield"|"budget"|"suitability"|"groundwater"|"weather"|"warnings"|"disease"|"best_crop"|"knowledge"|"planning"|"full"],
  "needs_cnn": true/false,
  "needs_prediction": true/false,
  "needs_rag": true/false,
  "prediction_mode": "advisory"|"best_crop"|"none",
  "dialogue": "open"|"awaiting_budget"|"awaiting_crop"|"plan_ready"|"farming"|"off_topic",
  "extracted": {{
    "state": null,
    "district": null,
    "town": null,
    "crop": null,
    "acres": null,
    "temp": null,
    "humidity": null,
    "rain": null,
    "budget": null
  }},
  "reason": "short why"
}}

Rules:
- Serve ONLY farming intents. Movies, cricket, coding, recipes, politics, homework → irrelevant alone.
- greeting: hi/hello/namaste/thanks with no farming ask. Never combine with irrelevant.
- Classify THIS question on its own. A new farm topic (weather, groundwater, fertilizer, disease, yield, schemes) ALWAYS beats an old crop-plan handshake.
- planning: ONLY if they ask to make / create a crop plan or field plan. Never infer planning from a weather, groundwater, fertilizer, or general farm question.
- If dialogue hint is awaiting_budget, continue planning ONLY when the question is a money amount. If they asked weather / fertilizer / groundwater / disease, set dialogue farming and answer that topic.
- If dialogue hint is awaiting_crop, continue planning ONLY when they name a crop and are not asking another topic. If they ask to suggest / recommend / which crop to grow, do NOT keep awaiting_crop — use best_crop and recommend one.
- If they explicitly ask for a crop plan and no budget is in recent chat or extracted, set dialogue awaiting_budget. Otherwise never awaiting_budget.
- disease: leaf photo, blight, spots, wilt, pest, plant health.
- advisory: fertilizer, NPK, yield, profit, suitability, soil, groundwater / water-table / borewell for the farmer's saved place (not full crop-plan creation).
- If they ask groundwater, water table, borewell depth, or water level: intents include advisory, wants include groundwater, needs_prediction true, prediction_mode advisory. Do NOT mark greeting, planning, or knowledge-only.
- If they ask weather, forecast, temperature, humidity, or rainfall: intents ["knowledge"], wants ["weather"], needs_prediction false, dialogue farming. Use saved farm weather. NEVER planning or awaiting_budget.
- best_crop: which / best / suggest / recommend a crop when they have not named one. intents ["best_crop"], wants ["best_crop"], needs_prediction true, prediction_mode best_crop, dialogue farming. Never awaiting_crop.
- knowledge: schemes, how-to, irrigation method, weather for farming, process steps, short follow-ups. Groundwater numbers come from advisory, not knowledge-only.
- Follow-ups: if recent chat is farming and the question is only a short continuer (how / how to / tell me more / what next / हाँ / कैसे / આ રીતે / apply it), DO NOT mark irrelevant. Prefer knowledge. Inherit prior wants. Set prediction_mode none unless they ask a new specialist topic.
- If leaf image attached: needs_cnn true, include disease, never irrelevant.
- Fill extracted only when clearly present in the question (including budget like 50000, 50k, 1 lakh and crop names).
- wants lists only asked topics. Use ["full"] only for a complete farm report ask.
"""

KEYWORD_CNN = re.compile(
    r"\b(disease|blight|leaf|leaves|leaf[- ]spot|wilt|rust|mosaic|pest|insect|"
    r"yellowing|curl|rot|mildew|plant health|photo|image|picture|"
    r"रोग|पत्ती|कीट|बीमारी|રોગ|પાંદડા)\b",
    re.I,
)
KEYWORD_FERT = re.compile(
    r"\b(fertilizer|fertiliser|npk|urea|dap|manure|dose|nutrient|top[- ]?dress|basal|"
    r"खाद|उर्वरक|ખાતર)\b",
    re.I,
)
KEYWORD_YIELD = re.compile(
    r"\b(yield|harvest|quintal|profit|income|earn|पैदावार|ઉપજ)\b",
    re.I,
)
KEYWORD_BUDGET = re.compile(
    r"\b(budget|cost|expense|spend|investment|बजट|खर्च|બજેટ|ખર્ચ)\b",
    re.I,
)
KEYWORD_SUIT = re.compile(r"\b(suitab|can i grow|should i grow|good crop)\b", re.I)
KEYWORD_GW = re.compile(
    r"\b(groundwater|ground[- ]water|water[- ]table|water table|water level|"
    r"borewell|bore[- ]well|aquifer|भूजल|जल स्तर|ભૂગર્ભ|પાણીનું સ્તર)\b",
    re.I,
)
KEYWORD_WEATHER = re.compile(
    r"\b(weather|forecast|temperature|humidity|rainfall|\brain\b|मौसम|बारिश|"
    r"तापमान|हवामान|હવામાન|વરસાદ)\b",
    re.I,
)
KEYWORD_BEST = re.compile(
    r"\b("
    r"which crop|what crop|best crops?|"
    r"recommend.{0,20}crops?|"
    r"suggest.{0,20}crops?|"
    r"crop suggestion|"
    r"what (should|can) i (grow|sow|plant)|"
    r"कौन सी फसल|કયો પાક"
    r")\b",
    re.I,
)
KEYWORD_PLAN = re.compile(
    r"\b(crop plan|make (a |my )?plan|create (a |my )?(crop )?plan|field plan|"
    r"working plan|planning|plan for (my |the )?(crop|farm|field)|"
    r"योजना|फसल योजना|યોજના|પાક યોજના)\b",
    re.I,
)
KEYWORD_KNOW = re.compile(
    r"\b(scheme|subsidy|pm[- ]?kisan|insurance|how (to|do|can)|how\?|what next|"
    r"tell me more|explain|apply|application|process|steps?|irrigat|spray|"
    r"weather|rainfall|humid|sow|sowing|transplant|"
    r"कैसे|क्या करूँ|મારે શું|કેવી રીતે|સિંચાઈ)\b",
    re.I,
)
KEYWORD_GREETING = re.compile(
    r"^\s*(hi|hello|hey|namaste|namaskar|good\s*(morning|afternoon|evening)|"
    r"start|begin|thanks?|thank you|ok|okay|नमस्ते|નમસ્તે)\s*[!.?]*\s*$",
    re.I,
)
KEYWORD_FOLLOWUP = re.compile(
    r"^\s*(how(\s+to(\s+do(\s+it)?)?)?|how\?|what next|tell me more|explain|"
    r"and then|apply (it|this|that)|when|why|ok|okay|yes|continue|"
    r"कैसे|यह कैसे|मैं यह कैसे|हाँ|हां|ठीक|"
    r"કેમ|કેવી રીતે|હા|ઠીક|આગળ)\b",
    re.I,
)
KEYWORD_FARM = re.compile(
    r"\b(farm|farmer|farming|agriculture|agronomy|crop|crops|wheat|rice|maize|"
    r"cotton|tomato|barley|mustard|groundnut|sugarcane|millet|pulse|tobacco|"
    r"soil|fertiliz|fertilis|manure|npk|urea|dap|yield|harvest|acre|irrigation|"
    r"irrigate|groundwater|kharif|rabi|blight|leaf|leaves|pest|scheme|subsidy|"
    r"kisan|msp|sow|plant|grow|seed|rain|rainfall|humidity|weather|disease|"
    r"spray|dose|nutrient|field|land|tractor|compost|organic|livestock|cattle|"
    r"how to|apply|plan|crop report|working plan|stage photo|"
    r"फसल|खेत|कृषि|सिंचाई|પાક|ખેતર|કૃષિ)\b",
    re.I,
)
# Budget amounts: 50000, 50,000, 50k, 1 lakh, ₹50000, 1.5 लाख
BUDGET_AMOUNT = re.compile(
    r"(?:₹|rs\.?\s*|inr\s*)?(\d{1,3}(?:,\d{3})+|\d{4,8}|\d+(?:\.\d+)?)\s*"
    r"(k|thousand|lakh|lac|लाख|લાખ)?\b",
    re.I,
)
ASKED_BUDGET = re.compile(
    r"(available budget|your budget|how much (money|can you spend)|"
    r"budget.*(rupees|₹|rs)|before we build your crop plan|"
    r"बजट बता|બજેટ)",
    re.I,
)
ASKED_CROP = re.compile(
    r"which crop do you want to harvest|"
    r"i have your budget.*which crop|"
    r"which crop do you want to (harvest|grow|sow|plant) this season",
    re.I,
)
# Named crops that count as "crop specified" in farmer context memory.
CROP_NAME = re.compile(
    r"\b("
    r"wheat|rice|paddy|maize|corn|cotton|mustard|groundnut|peanut|sugarcane|"
    r"bajra|pearl\s*millet|jowar|sorghum|barley|tomato|potato|onion|"
    r"chill(?:i|y)|soybean|soya(?:bean)?|gram|chickpea|tur|arhar|pigeon\s*pea|"
    r"moong|urad|sesame|til|tobacco|castor|banana|mango|guava|lentil|masoor|"
    r"sunflower|safflower|cumin|jeera|fennel|coriander|millet|pulse|"
    r"गेह[ूु]ं|धान|चावल|मक्का|कपास|सरसों|मूंगफली|गन्ना|"
    r"ઘઉં|ડાંગર|મકાઈ|કપાસ|રાઈ"
    r")\b",
    re.I,
)

CROP_ALIASES = {
    "paddy": "Rice",
    "corn": "Maize",
    "peanut": "Groundnut",
    "pearl millet": "Bajra",
    "sorghum": "Jowar",
    "soya": "Soybean",
    "soyabean": "Soybean",
    "chickpea": "Gram",
    "arhar": "Tur",
    "pigeon pea": "Tur",
    "chili": "Chilli",
    "chilly": "Chilli",
    "jeera": "Cumin",
    "masoor": "Lentil",
    "धान": "Rice",
    "चावल": "Rice",
    "गेहूं": "Wheat",
    "गेहुं": "Wheat",
    "मक्का": "Maize",
    "कपास": "Cotton",
    "सरसों": "Mustard",
    "मूंगफली": "Groundnut",
    "गन्ना": "Sugarcane",
    "ઘઉં": "Wheat",
    "ડાંગર": "Rice",
    "મકાઈ": "Maize",
    "કપાસ": "Cotton",
    "રાઈ": "Mustard",
}


def is_irrelevant(intent: dict[str, Any] | None) -> bool:
    intents = (intent or {}).get("intents") or []
    return "irrelevant" in intents and not any(
        i in intents for i in ("disease", "advisory", "best_crop", "knowledge", "greeting", "planning")
    )


def is_greeting(intent: dict[str, Any] | None) -> bool:
    intents = (intent or {}).get("intents") or []
    return "greeting" in intents and "irrelevant" not in intents


def is_awaiting_budget(intent: dict[str, Any] | None) -> bool:
    return (intent or {}).get("dialogue") == "awaiting_budget"


def is_awaiting_crop(intent: dict[str, Any] | None) -> bool:
    return (intent or {}).get("dialogue") == "awaiting_crop"


def is_plan_ready(intent: dict[str, Any] | None) -> bool:
    return (intent or {}).get("dialogue") == "plan_ready"


def _irrelevant_result(reason: str, via: str) -> dict[str, Any]:
    return {
        "intents": ["irrelevant"],
        "wants": [],
        "needs_cnn": False,
        "needs_prediction": False,
        "needs_rag": False,
        "prediction_mode": "none",
        "dialogue": "off_topic",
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
        "dialogue": "open",
        "extracted": {},
        "reason": reason,
        "via": via,
        "greeting": True,
    }


def _budget_ask_result(reason: str, via: str, extracted: dict[str, Any] | None = None) -> dict[str, Any]:
    return {
        "intents": ["planning"],
        "wants": ["planning", "budget"],
        "needs_cnn": False,
        "needs_prediction": False,
        "needs_rag": False,
        "prediction_mode": "none",
        "dialogue": "awaiting_budget",
        "extracted": extracted or {},
        "reason": reason,
        "via": via,
        "awaiting_budget": True,
    }


def _crop_ask_result(
    reason: str,
    via: str,
    *,
    budget: float | None = None,
    extracted: dict[str, Any] | None = None,
) -> dict[str, Any]:
    out_extracted = dict(extracted or {})
    if budget is not None:
        out_extracted["budget"] = budget
    return {
        "intents": ["planning"],
        "wants": ["planning", "budget"],
        "needs_cnn": False,
        "needs_prediction": False,
        "needs_rag": False,
        "prediction_mode": "none",
        "dialogue": "awaiting_crop",
        "extracted": out_extracted,
        "reason": reason,
        "via": via,
        "awaiting_crop": True,
        "can_create_plan": False,
    }


def _plan_ready_result(
    reason: str,
    via: str,
    *,
    budget: float | None = None,
    crop: str | None = None,
    extracted: dict[str, Any] | None = None,
) -> dict[str, Any]:
    out_extracted = dict(extracted or {})
    if budget is not None:
        out_extracted["budget"] = budget
    if crop:
        out_extracted["crop"] = crop
    return {
        "intents": ["planning"],
        "wants": ["planning", "budget"],
        "needs_cnn": False,
        "needs_prediction": False,
        "needs_rag": False,
        "prediction_mode": "none",
        "dialogue": "plan_ready",
        "extracted": out_extracted,
        "reason": reason,
        "via": via,
        "plan_ready": True,
        "can_create_plan": True,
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
    keys = ("state", "district", "town", "crop", "acres", "temp", "humidity", "rain", "budget")
    out: dict[str, Any] = {}
    for key in keys:
        val = raw.get(key)
        if val in (None, "", "null"):
            continue
        if key in {"acres", "temp", "humidity", "rain", "budget"}:
            try:
                number = float(val)
            except (TypeError, ValueError):
                continue
            if key == "acres" and number <= 0:
                continue
            if key == "budget" and number <= 0:
                continue
            out[key] = number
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


def _assistant_texts(history: list[dict[str, Any]] | None) -> list[str]:
    if not history:
        return []
    out = []
    for turn in history:
        role = str(turn.get("role") or "").lower()
        if role in {"assistant", "llm", "bot"}:
            content = str(turn.get("content") or "").strip()
            if content:
                out.append(content)
    return out


def _history_is_farming(history: list[dict[str, Any]] | None) -> bool:
    return bool(KEYWORD_FARM.search(_history_text(history)))


def _history_has_budget(history: list[dict[str, Any]] | None) -> bool:
    if not history:
        return False
    for turn in history:
        role = str(turn.get("role") or "").lower()
        content = str(turn.get("content") or "")
        if role in {"user", "farmer"} and parse_budget_amount(content) is not None:
            return True
        if "budget" in content.lower() and parse_budget_amount(content) is not None:
            return True
    return False


def _last_assistant_asked_budget(history: list[dict[str, Any]] | None) -> bool:
    texts = _assistant_texts(history)
    if not texts:
        return False
    return bool(ASKED_BUDGET.search(texts[-1]))


def _last_assistant_asked_crop(history: list[dict[str, Any]] | None) -> bool:
    texts = _assistant_texts(history)
    if not texts:
        return False
    return bool(ASKED_CROP.search(texts[-1]))


def _normalize_crop_name(raw: str) -> str:
    key = re.sub(r"\s+", " ", (raw or "").strip().lower())
    if key in CROP_ALIASES:
        return CROP_ALIASES[key]
    return key.title()


def extract_crop_name(text: str) -> str | None:
    match = CROP_NAME.search(text or "")
    if not match:
        return None
    return _normalize_crop_name(match.group(1))


def resolve_crop_from_context(
    provided: dict[str, Any] | None,
    history: list[dict[str, Any]] | None,
    question: str = "",
    extracted: dict[str, Any] | None = None,
) -> str | None:
    """Prefer saved farm crop, then extracted, then current question, then chat memory."""
    provided = provided or {}
    extracted = extracted or {}
    for source in (
        provided.get("crop"),
        extracted.get("crop"),
        extract_crop_name(question or ""),
    ):
        if source not in (None, ""):
            return _normalize_crop_name(str(source))
    if not history:
        return None
    for turn in reversed(history):
        role = str(turn.get("role") or "").lower()
        if role not in {"user", "farmer"}:
            continue
        found = extract_crop_name(str(turn.get("content") or ""))
        if found:
            return found
    return None


def _budget_from_context(
    question: str,
    history: list[dict[str, Any]] | None,
    provided: dict[str, Any] | None = None,
) -> float | None:
    amount = parse_budget_amount(question or "")
    if amount is not None:
        return amount
    provided = provided or {}
    raw = provided.get("budget")
    if raw not in (None, ""):
        try:
            value = float(raw)
            if value > 0:
                return value
        except (TypeError, ValueError):
            pass
    if not history:
        return None
    for turn in reversed(history):
        role = str(turn.get("role") or "").lower()
        if role not in {"user", "farmer"}:
            continue
        amount = parse_budget_amount(str(turn.get("content") or ""))
        if amount is not None:
            return amount
    return None


def _planning_after_budget(
    reason: str,
    via: str,
    *,
    budget: float | None,
    crop: str | None,
    extracted: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """With budget known: unlock plan if crop is known, else ask which crop to harvest."""
    if crop:
        return _plan_ready_result(
            reason if "crop" in reason.lower() else f"{reason}; crop={crop}",
            via,
            budget=budget,
            crop=crop,
            extracted=extracted,
        )
    return _crop_ask_result(reason, via, budget=budget, extracted=extracted)


def parse_budget_amount(text: str) -> float | None:
    """Parse a farmer budget reply into rupees."""
    q = (text or "").strip()
    if not q:
        return None
    # Pure number replies while awaiting budget
    pure = re.fullmatch(r"\s*(?:₹|rs\.?\s*|inr\s*)?(\d{1,3}(?:,\d{3})+|\d{3,8})\s*", q, re.I)
    if pure:
        try:
            return float(pure.group(1).replace(",", ""))
        except ValueError:
            return None
    match = BUDGET_AMOUNT.search(q)
    if not match:
        return None
    raw = match.group(1).replace(",", "")
    try:
        value = float(raw)
    except ValueError:
        return None
    unit = (match.group(2) or "").lower()
    if unit in {"k", "thousand"}:
        value *= 1000
    elif unit in {"lakh", "lac", "लाख", "લાખ"}:
        value *= 100000
    if value < 100:  # ignore tiny numbers that are not budgets
        return None
    return value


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
    if KEYWORD_GW.search(text):
        wants.append("groundwater")
    if KEYWORD_WEATHER.search(text):
        wants.append("weather")
    if KEYWORD_CNN.search(text):
        wants.append("disease")
    if KEYWORD_BEST.search(text):
        wants.append("best_crop")
    if KEYWORD_PLAN.search(text):
        wants.append("planning")
    if KEYWORD_KNOW.search(text) or wants:
        wants.append("knowledge")
    return _norm_list(wants, KNOWN_WANTS)


def _prior_farming_intents(history: list[dict[str, Any]] | None) -> list[str]:
    text = _history_text(history)
    intents: list[str] = []
    if KEYWORD_CNN.search(text):
        intents.append("disease")
    if KEYWORD_BEST.search(text):
        intents.append("best_crop")
    if (
        KEYWORD_FERT.search(text)
        or KEYWORD_YIELD.search(text)
        or KEYWORD_SUIT.search(text)
        or KEYWORD_GW.search(text)
    ):
        intents.append("advisory")
    if KEYWORD_WEATHER.search(text):
        intents.append("knowledge")
    if KEYWORD_PLAN.search(text):
        intents.append("planning")
    if KEYWORD_KNOW.search(text) or intents:
        intents.append("knowledge")
    return _norm_list(intents, KNOWN_INTENTS)


def _has_specialist_ask(question: str) -> bool:
    q = question or ""
    return bool(
        KEYWORD_FERT.search(q)
        or KEYWORD_YIELD.search(q)
        or KEYWORD_BUDGET.search(q)
        or KEYWORD_SUIT.search(q)
        or KEYWORD_BEST.search(q)
        or KEYWORD_GW.search(q)
        or KEYWORD_WEATHER.search(q)
        or KEYWORD_CNN.search(q)
        or KEYWORD_PLAN.search(q)
    )


def _has_new_topic(question: str) -> bool:
    """True when this turn is a fresh farm ask, not a plan-handshake answer."""
    q = question or ""
    return bool(
        KEYWORD_WEATHER.search(q)
        or KEYWORD_GW.search(q)
        or KEYWORD_FERT.search(q)
        or KEYWORD_CNN.search(q)
        or KEYWORD_YIELD.search(q)
        or KEYWORD_SUIT.search(q)
        or KEYWORD_BEST.search(q)
        or (KEYWORD_KNOW.search(q) and not KEYWORD_PLAN.search(q))
    )


def _is_answering_plan_ask(question: str, history: list[dict[str, Any]] | None) -> bool:
    q = question or ""
    if _has_new_topic(q):
        return False
    if _last_assistant_asked_budget(history) and parse_budget_amount(q) is not None:
        return True
    if _last_assistant_asked_crop(history) and extract_crop_name(q):
        return True
    return False


def _dialogue_hint(history: list[dict[str, Any]] | None, question: str) -> str:
    if _has_new_topic(question or ""):
        return "normal; answer this new farm topic, do not continue a crop-plan handshake"
    if _last_assistant_asked_crop(history):
        crop = extract_crop_name(question or "")
        if crop:
            return f"awaiting_crop; user likely named crop={crop}"
        return "awaiting_crop; assistant asked which crop to harvest"
    if _last_assistant_asked_budget(history):
        amount = parse_budget_amount(question)
        if amount is not None:
            return f"awaiting_budget; user likely gave budget={amount}"
        return "awaiting_budget; assistant asked for budget; wait for rupee amount"
    if KEYWORD_PLAN.search(question or "") and not _history_has_budget(history):
        return "planning_request_without_budget"
    if _has_new_topic(question or "") or _has_specialist_ask(question or ""):
        return "normal"
    if _history_is_farming(history) and (
        KEYWORD_FOLLOWUP.search(question or "") or len((question or "").strip()) <= 48
    ):
        return "farming_followup_use_history"
    return "normal"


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
    specialist = _has_specialist_ask(q)
    followup = (not specialist) and (
        bool(KEYWORD_FOLLOWUP.search(q)) or (len(q.strip()) <= 40 and history_farm)
    )
    farmish = bool(has_image or KEYWORD_FARM.search(q) or (followup and history_farm))
    budget_amount = parse_budget_amount(q)

    if not q.strip() and not has_image:
        return _greeting_result("empty opener", "fallback")

    if KEYWORD_GREETING.search(q) and not has_image and not KEYWORD_FARM.search(q):
        if not history_farm or len(q.strip()) < 24:
            return _greeting_result("greeting opener", "fallback")

    # Planning: budget → crop (from context memory) → unlock create-plan
    crop = resolve_crop_from_context(provided, conversation_history, q)
    context_budget = _budget_from_context(q, conversation_history, provided)

    if _is_answering_plan_ask(q, conversation_history) and _last_assistant_asked_crop(conversation_history) and crop:
        return _plan_ready_result(
            "crop received after ask",
            "fallback",
            budget=context_budget,
            crop=crop,
            extracted={"crop": crop, **({"budget": context_budget} if context_budget else {})},
        )

    if _is_answering_plan_ask(q, conversation_history) and _last_assistant_asked_budget(conversation_history) and (
        budget_amount is not None or context_budget is not None
    ):
        use_budget = budget_amount if budget_amount is not None else context_budget
        return _planning_after_budget(
            "budget received after ask",
            "fallback",
            budget=use_budget,
            crop=crop,
            extracted={
                **({"budget": use_budget} if use_budget is not None else {}),
                **({"crop": crop} if crop else {}),
            },
        )

    if KEYWORD_PLAN.search(q) and not has_image and not _has_new_topic(q):
        if budget_amount is not None or _history_has_budget(conversation_history) or context_budget is not None:
            use_budget = budget_amount if budget_amount is not None else context_budget
            return _planning_after_budget(
                "planning with budget",
                "fallback",
                budget=use_budget,
                crop=crop,
                extracted={
                    **({"budget": use_budget} if use_budget is not None else {}),
                    **({"crop": crop} if crop else {}),
                },
            )
        return _budget_ask_result(
            "planning needs budget first",
            "fallback",
            extracted={"crop": crop} if crop else {},
        )

    if not farmish:
        # Bare budget number with no farming context → still off-topic unless awaiting.
        return _irrelevant_result("no farming keywords", "fallback")

    if followup and history_farm:
        intents.extend(_prior_farming_intents(conversation_history) or ["knowledge"])
        if "knowledge" not in intents:
            intents.append("knowledge")
        wants.extend(_wants_from_history(conversation_history) or ["knowledge"])

    if has_image or KEYWORD_CNN.search(q):
        intents.append("disease")
        wants.append("disease")
    if KEYWORD_BEST.search(q):
        intents.append("best_crop")
        wants.append("best_crop")
    if KEYWORD_FERT.search(q):
        intents.append("advisory")
        wants.append("fertilizer")
    if KEYWORD_YIELD.search(q):
        intents.append("advisory")
        wants.append("yield")
    if KEYWORD_BUDGET.search(q) and not KEYWORD_PLAN.search(q):
        intents.append("advisory")
        wants.append("budget")
    if KEYWORD_SUIT.search(q):
        intents.append("advisory")
        wants.append("suitability")
    if KEYWORD_GW.search(q):
        intents.append("advisory")
        wants.append("groundwater")
    if KEYWORD_WEATHER.search(q):
        intents.append("knowledge")
        wants.append("weather")
    if KEYWORD_KNOW.search(q):
        intents.append("knowledge")
        wants.append("knowledge")

    loc_ready = all(provided.get(k) for k in ("state", "district", "town"))
    weather_ready = all(provided.get(k) is not None for k in ("temp", "humidity", "rain"))

    if loc_ready and weather_ready and crop_named and "advisory" not in intents and "best_crop" not in intents:
        if not followup and not KEYWORD_PLAN.search(q):
            intents.append("advisory")
            wants.append("full")
    if loc_ready and weather_ready and not crop_named and "best_crop" not in intents and "advisory" not in intents:
        if re.search(r"\b(grow|sow|plant|crop|farm)\b", q, re.I):
            intents.append("best_crop")
            wants.append("best_crop")

    if not intents:
        intents.append("knowledge")
        wants.append("knowledge")

    if ("advisory" in intents or "best_crop" in intents) and "knowledge" not in intents:
        intents.append("knowledge")

    intents = [
        i
        for i in _norm_list(intents, KNOWN_INTENTS)
        if i not in {"irrelevant", "greeting"}
    ]
    wants = _norm_list(wants, KNOWN_WANTS) or ["knowledge"]

    prediction_mode = "none"
    # Follow-ups stay in-context with RAG; do not re-fire prediction.
    if followup and history_farm and not specialist:
        prediction_mode = "none"
        if "knowledge" not in intents:
            intents.append("knowledge")
    elif "best_crop" in intents and not crop_named:
        prediction_mode = "best_crop"
    elif "advisory" in intents:
        prediction_mode = "advisory"

    extracted: dict[str, Any] = {}
    if budget_amount is not None:
        extracted["budget"] = budget_amount

    return {
        "intents": intents,
        "wants": wants,
        "needs_cnn": has_image or "disease" in intents,
        "needs_prediction": prediction_mode != "none",
        "needs_rag": "knowledge" in intents or "disease" in intents or prediction_mode != "none",
        "prediction_mode": prediction_mode,
        "dialogue": "farming",
        "extracted": extracted,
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

    # Skip the intent LLM only for a true greeting, off-topic, or a plan-handshake answer.
    if is_greeting(fallback) and not has_image and not _has_new_topic(question or ""):
        return fallback
    if _is_answering_plan_ask(question or "", history) and (
        is_awaiting_budget(fallback) or is_awaiting_crop(fallback) or is_plan_ready(fallback)
    ):
        return fallback
    if is_irrelevant(fallback) and not has_image and not _history_is_farming(history):
        return fallback

    dialogue_hint = _dialogue_hint(history, question)
    try:
        raw = generate(
            PROMPT.format(
                question=question or "(no text)",
                has_image=str(has_image).lower(),
                provided=provided or {},
                dialogue_hint=dialogue_hint,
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
    budget_amount = extracted.get("budget")
    if budget_amount is None:
        budget_amount = parse_budget_amount(question or "")
        if budget_amount is not None:
            extracted["budget"] = budget_amount

    crop = resolve_crop_from_context(provided, history, question or "", extracted)
    if crop:
        extracted["crop"] = crop

    dialogue = str(parsed.get("dialogue") or "").strip().lower()
    if dialogue not in DIALOGUE_STAGES:
        dialogue = "farming"

    # Continue a crop-plan handshake only when THIS turn answers that ask.
    if _is_answering_plan_ask(question or "", history) and _last_assistant_asked_crop(history) and crop and not has_image:
        hist_budget = budget_amount
        if hist_budget is None:
            for turn in reversed(history):
                role = str(turn.get("role") or "").lower()
                if role in {"user", "farmer"}:
                    hist_budget = parse_budget_amount(str(turn.get("content") or ""))
                    if hist_budget is not None:
                        break
        return _plan_ready_result(
            str(parsed.get("reason") or "crop received"),
            "llm",
            budget=float(hist_budget) if hist_budget is not None else None,
            crop=crop,
            extracted=extracted,
        )
    if (
        _is_answering_plan_ask(question or "", history)
        and _last_assistant_asked_budget(history)
        and budget_amount is not None
        and not has_image
    ):
        return _planning_after_budget(
            str(parsed.get("reason") or "budget received"),
            "llm",
            budget=float(budget_amount),
            crop=crop,
            extracted=extracted,
        )
    if (
        not _has_new_topic(question or "")
        and (KEYWORD_PLAN.search(question or "") or ("planning" in intents and not _has_specialist_ask(question or "")))
        and not has_image
        and budget_amount is None
        and not _history_has_budget(history)
    ):
        return _budget_ask_result(str(parsed.get("reason") or "ask budget first"), "llm", extracted)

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
            KEYWORD_FOLLOWUP.search(question or "")
            or farm_fallback
            or len((question or "").strip()) <= 48
        ):
            intents = [i for i in fallback["intents"] if i != "irrelevant"] or ["knowledge"]
            wants = fallback.get("wants") or wants or ["knowledge"]
            dialogue = "farming"
        elif farm_fallback:
            intents = [i for i in fallback["intents"] if i != "irrelevant"] or fallback["intents"]
            wants = fallback.get("wants") or wants
            dialogue = "farming"
        else:
            return _irrelevant_result(str(parsed.get("reason") or "off_topic"), "llm")

    if not intents:
        if is_irrelevant(fallback) and not has_image:
            return _irrelevant_result("no farming intent", "llm")
        intents = fallback["intents"]
    if not wants and not is_irrelevant({"intents": intents}) and not is_greeting({"intents": intents}):
        wants = fallback["wants"] or ["knowledge"]

    if is_irrelevant({"intents": intents}) and not has_image:
        return _irrelevant_result(str(parsed.get("reason") or "off_topic"), "llm")

    if is_greeting({"intents": intents}):
        return _greeting_result(str(parsed.get("reason") or "greeting"), "llm")

    if "planning" in intents and budget_amount is not None and not _has_new_topic(question or ""):
        return _planning_after_budget(
            str(parsed.get("reason") or "planning ready"),
            "llm",
            budget=float(budget_amount),
            crop=crop,
            extracted=extracted,
        )

    if (
        dialogue == "awaiting_crop"
        and not has_image
        and not _has_new_topic(question or "")
        and _last_assistant_asked_crop(history)
    ):
        return _crop_ask_result(
            str(parsed.get("reason") or "ask crop after budget"),
            "llm",
            budget=float(budget_amount) if budget_amount is not None else None,
            extracted=extracted,
        )

    mode = str(parsed.get("prediction_mode") or "none").strip().lower()
    if mode not in {"advisory", "best_crop", "none"}:
        mode = fallback["prediction_mode"]
    if "best_crop" in intents and mode == "none":
        mode = "best_crop"
    if "advisory" in intents and mode == "none":
        mode = "advisory"

    if KEYWORD_GW.search(question or ""):
        if "advisory" not in intents:
            intents.append("advisory")
        if "groundwater" not in wants:
            wants.append("groundwater")
        intents = [i for i in intents if i not in {"greeting", "planning"}]
        if "irrelevant" in intents and any(i != "irrelevant" for i in intents):
            intents = [i for i in intents if i != "irrelevant"]
        mode = "advisory"
        dialogue = "farming"

    if KEYWORD_WEATHER.search(question or ""):
        if "knowledge" not in intents:
            intents.append("knowledge")
        if "weather" not in wants:
            wants.append("weather")
        intents = [i for i in intents if i not in {"greeting", "planning", "irrelevant"}] or ["knowledge"]
        wants = [w for w in wants if w != "planning"]
        if "weather" not in wants:
            wants.append("weather")
        mode = "none"
        dialogue = "farming"

    if KEYWORD_BEST.search(question or "") and not extract_crop_name(question or ""):
        if "best_crop" not in intents:
            intents.append("best_crop")
        if "best_crop" not in wants:
            wants.append("best_crop")
        intents = [i for i in intents if i not in {"greeting", "planning", "irrelevant"}] or ["best_crop"]
        wants = [w for w in wants if w != "planning"]
        mode = "best_crop"
        dialogue = "farming"

    # Short farming follow-ups: stay in context with RAG; skip re-prediction.
    if (
        history_farm
        and not _has_specialist_ask(question or "")
        and (
            KEYWORD_FOLLOWUP.search(question or "")
            or dialogue_hint == "farming_followup_use_history"
        )
        and not has_image
    ):
        if "knowledge" not in intents:
            intents.append("knowledge")
        if "knowledge" not in wants:
            wants.append("knowledge")
        mode = "none"
        dialogue = "farming"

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
        "dialogue": dialogue if dialogue in DIALOGUE_STAGES else "farming",
        "extracted": extracted,
        "reason": str(parsed.get("reason") or "llm"),
        "via": "llm",
        "can_create_plan": False,
    }
