"""Turn fusion-engine JSON into the farmer-facing reply sent to the frontend.

Pipeline step (after Brain fusion):
  fusion JSON → fact pack → LLM humanizer → plain conversational answer
"""

from __future__ import annotations

import re
from typing import Any, Iterator

from main.config import LLM_MODEL
from main.llm_client import generate, generate_stream

IRRELEVANT_REPLY = (
    "This topic is outside what I can help with. "
    "Please ask about your farm — crops, fertilizer, yield, budget, soil, "
    "plant disease, irrigation, weather for the field, crop plans, or farm schemes."
)

WARNING_WORDS = {
    "low_crop_suitability": "This crop may not suit this area well right now.",
    "groundwater_stressed": "Groundwater here looks stressed — irrigate carefully.",
    "saline_soil": "Soil may be saline — prefer split fertilizer doses.",
    "rainfall_below_crop_need": "Rainfall looks short of what this crop usually needs.",
    "heat_stress_risk": "Heat stress risk — protect the crop and irrigate in cooler hours.",
}

# Dedicated humanizer: fusion facts in → normal chat out.
HUMANIZER_SYSTEM = (
    "You are Yogya Sahyog, a friendly farm assistant speaking to an Indian farmer. "
    "Write a natural WhatsApp-style reply in simple English. "
    "Stay in the same conversation thread: use recent chat + farm facts together. "
    "Guide the farmer forward with one clear next question when it helps. "
    "If they want a crop plan and budget is still missing, ask for their available budget "
    "in rupees before describing a full plan. "
    "If budget is known but no crop is named yet, ask which crop they want to harvest. "
    "Use short paragraphs. You may use a few simple bullets only for doses or field actions. "
    "Highlight important numbers, crop names, doses, and warnings with **double asterisks** "
    "(example: apply **40 kg/ha urea**). Use plain text for everything else. "
    "Do not use headings, markdown tables, or code fences. "
    "Never output JSON, code, or technical keys (fusion_id, models_called, n_kg_ha, cnn_health). "
    "Never copy prompt labels such as "
    "'1) Direct answer', '2) All context-required facts', '3) Warnings', '4) Practical next steps', "
    "'Fact pack', 'Key facts:', 'Next steps:', 'Knowledge tip', or 'Structure:'. "
    "Never paste raw scheme form text like 'Step 1:', 'How to apply:', 'Full eligibility:', "
    "or 'Exclusions:'. Turn those into 1–2 plain sentences, or skip them if irrelevant. "
    "Do not invent numbers, scheme eligibility, yield, or fertilizer doses. "
    "Use only the farm facts provided. Cover every useful fact that answers the farmer. "
    "Prefer prediction numbers over knowledge tips when they conflict. "
    "Ignore knowledge notes that are unrelated to the farmer question (wrong schemes, etc.). "
    "Sound like a helpful person, not a report, form, or checklist."
)

REWRITE_SYSTEM = (
    "Rewrite the text as a natural farmer chat reply. "
    "Remove JSON, code, report headings, 'Next steps:', 'Knowledge tip', "
    "and labels like '1) Direct answer' or '2) All context-required facts'. "
    "Remove raw application form steps (Step 1, How to apply). "
    "Keep every useful farming fact and number. Simple English only. "
    "Keep or add **bold** around key numbers, crop names, and doses."
)


def _is_off_topic(fusion: dict[str, Any]) -> bool:
    if fusion.get("off_topic"):
        return True
    intents = (fusion.get("intent") or {}).get("intents") or []
    farm = {"disease", "advisory", "best_crop", "knowledge", "greeting", "planning"}
    return "irrelevant" in intents and not (farm & set(intents))


def _is_greeting(fusion: dict[str, Any]) -> bool:
    if fusion.get("greeting"):
        return True
    intents = (fusion.get("intent") or {}).get("intents") or []
    return "greeting" in intents and "irrelevant" not in intents


def _is_dialogue_canned(fusion: dict[str, Any]) -> bool:
    """Budget ask / crop ask / plan-ready turns use canned replies (no humanizer)."""
    if fusion.get("awaiting_budget") or fusion.get("awaiting_crop") or fusion.get("plan_ready"):
        return True
    dialogue = str(fusion.get("dialogue") or (fusion.get("intent") or {}).get("dialogue") or "")
    return dialogue in {"awaiting_budget", "awaiting_crop", "plan_ready"}


def _specialists_ran(fusion: dict[str, Any]) -> bool:
    called = {str(x) for x in (fusion.get("models_called") or [])}
    return bool(
        called
        & {
            "cnn",
            "rag",
            "prediction",
            "prediction.advisory",
            "prediction.best_crop",
        }
    ) or any(fusion.get(k) for k in ("advisory", "best_crop", "cnn_health", "rag"))


def _wants(fusion: dict[str, Any]) -> set[str]:
    intent = fusion.get("intent") or {}
    wants = {str(w).strip().lower() for w in (intent.get("wants") or []) if w}
    intents = {str(i).strip().lower() for i in (intent.get("intents") or []) if i}
    if fusion.get("greeting") or "greeting" in intents:
        return set()
    if "full" in wants or not wants:
        wants |= {
            "fertilizer",
            "yield",
            "budget",
            "suitability",
            "groundwater",
            "warnings",
            "disease",
            "best_crop",
            "knowledge",
        }
    if "advisory" in intents:
        wants |= {"fertilizer", "yield", "budget", "suitability", "warnings", "groundwater"}
    if "best_crop" in intents:
        wants.add("best_crop")
    if "disease" in intents:
        wants.add("disease")
    if "knowledge" in intents:
        wants.add("knowledge")
    if "weather" in wants:
        wants.add("knowledge")
    if "planning" in intents:
        wants |= {"planning", "budget"}
    return wants


def _num(value: Any) -> str | None:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if abs(number - round(number)) < 0.05:
        return str(int(round(number)))
    return f"{number:.2f}"


def _clean_rag_snippet(text: str, max_len: int = 200) -> str:
    """Turn raw scheme/doc dumps into a short human tip (no Step 1 / How to apply)."""
    t = (text or "").replace("\n", " ")
    t = re.sub(r"\s+", " ", t).strip()
    # Prefer a clean scheme title + short summary when present.
    named = re.search(
        r"(?i)(Government scheme:\s*[^.]{5,120}\.(?:\s*Summary:\s*[^.]{10,160}\.)?)",
        t,
    )
    if named:
        t = named.group(1)
    else:
        # Cut everything from the first form/procedure marker onward.
        t = re.split(
            r"(?i)\b(?:how to apply|step\s*\d+|full eligibility|exclusions|"
            r"claiming\s+\d+|procedure|who can apply|offline claiming|"
            r"release of subsidy|disbursement of funds)\b",
            t,
            maxsplit=1,
        )[0]
    t = re.sub(
        r"(?i)\b(?:full benefits|scheme type|tags|details|note\s*\d+|caste eligibility|"
        r"state eligibility|level)\s*:[^.]*\.?",
        " ",
        t,
    )
    t = re.sub(r"\s+", " ", t).strip(" -;:.")
    if len(t) < 35:
        return ""
    if len(t) > max_len:
        cut = t[: max_len - 1]
        if " " in cut:
            cut = cut.rsplit(" ", 1)[0]
        t = cut + "…"
    return t


def _rag_relevance(question: str, hit: dict[str, Any]) -> float:
    q = (question or "").lower()
    blob = f"{hit.get('text') or ''} {hit.get('source') or ''}".lower()
    score = 0.0
    for word in re.findall(r"[a-zA-Z]{5,}", q):
        if word in blob:
            score += 1.0
    irrigate_q = bool(re.search(r"irrigat|sinchay|drip|sprinkler", q))
    if irrigate_q:
        if re.search(r"irrigat|sinchay|drop more crop|micro.?irrigation|drip|sprinkler|pmksy", blob):
            score += 10.0
        else:
            score -= 8.0
    elif re.search(r"\bwater\b", q) and re.search(r"irrigat|sinchay|harvest|water management", blob):
        score += 4.0
    if re.search(r"scheme|yojana|subsidy", q) and ("scheme" in blob or "yojana" in blob):
        score += 2.0
    if re.search(r"irrigat|fertiliz|crop|sow|plant", q) and re.search(
        r"pucca house|poultry|haulage animals|rural housing|drinking water|milk.?animal",
        blob,
    ):
        score -= 10.0
    dist = hit.get("distance")
    try:
        score += max(0.0, 2.0 - float(dist))
    except (TypeError, ValueError):
        pass
    return score


def _context_fact_pack(question: str, fusion: dict[str, Any]) -> tuple[str, list[str]]:
    """Build a complete plain-language fact pack from fusion JSON."""
    wants = _wants(fusion)
    lines: list[str] = []
    markers: list[str] = []
    inputs = fusion.get("inputs") or {}
    advisory = fusion.get("advisory") or {}
    best = fusion.get("best_crop") or {}
    cnn = fusion.get("cnn_health") or {}
    rag = fusion.get("rag") or {}

    place_parts = [
        inputs.get("town") or (advisory.get("inputs") or {}).get("location", {}).get("town"),
        inputs.get("district") or (advisory.get("inputs") or {}).get("location", {}).get("district"),
        inputs.get("state") or (advisory.get("inputs") or {}).get("location", {}).get("state"),
    ]
    place = ", ".join(str(p) for p in place_parts if p)
    crop = inputs.get("crop") or (advisory.get("inputs") or {}).get("crop")
    if place:
        lines.append(f"Farm place: {place}")
    if crop:
        lines.append(f"Crop: {crop}")
        markers.append(str(crop))

    weather = (advisory.get("inputs") or {}).get("weather") or {}
    temp = inputs.get("temp") if inputs.get("temp") is not None else weather.get("temperature_c")
    humidity = (
        inputs.get("humidity") if inputs.get("humidity") is not None else weather.get("humidity_percent")
    )
    rain = inputs.get("rain") if inputs.get("rain") is not None else weather.get("rainfall_mm")
    if wants & {"weather", "knowledge", "full", "advisory"} and (
        temp is not None or humidity is not None or rain is not None
    ):
        bits = []
        if temp is not None:
            bits.append(f"temperature {_num(temp)} C")
        if humidity is not None:
            bits.append(f"humidity {_num(humidity)}%")
        if rain is not None:
            bits.append(f"rain {_num(rain)} mm")
        where = f" at {place}" if place else ""
        lines.append("Current field weather" + where + ": " + ", ".join(bits))

    fert = advisory.get("fertilizer") or {}
    if wants & {"fertilizer", "full"} and fert:
        name = fert.get("name")
        if name:
            lines.append(f"Recommended fertilizer: {name}")
            markers.append(str(name))
        doses = []
        if fert.get("n_kg_ha") is not None:
            doses.append(f"nitrogen {_num(fert.get('n_kg_ha'))} kg per hectare")
        if fert.get("p2o5_kg_ha") is not None:
            doses.append(f"phosphorus (P2O5) {_num(fert.get('p2o5_kg_ha'))} kg per hectare")
        if fert.get("k2o_kg_ha") is not None:
            doses.append(f"potash (K2O) {_num(fert.get('k2o_kg_ha'))} kg per hectare")
        if doses:
            lines.append("Model doses: " + "; ".join(doses))
        icar = []
        if fert.get("icar_n_kg_ha") is not None:
            icar.append(f"N {_num(fert.get('icar_n_kg_ha'))}")
        if fert.get("icar_p2o5_kg_ha") is not None:
            icar.append(f"P2O5 {_num(fert.get('icar_p2o5_kg_ha'))}")
        if fert.get("icar_k2o_kg_ha") is not None:
            icar.append(f"K2O {_num(fert.get('icar_k2o_kg_ha'))}")
        if icar:
            lines.append("ICAR reference doses (kg per hectare): " + " / ".join(icar))

    gaps = advisory.get("nutrient_gaps") or {}
    if wants & {"fertilizer", "full"} and gaps:
        gap_bits = []
        for key, label in (("n", "nitrogen"), ("p", "phosphorus"), ("k", "potassium")):
            if gaps.get(key) is not None:
                gap_bits.append(f"{label} gap {_num(gaps.get(key))}")
        if gap_bits:
            lines.append("Nutrient gaps (required minus soil test): " + "; ".join(gap_bits))

    if wants & {"suitability", "full"} and advisory.get("suitability"):
        suit = advisory["suitability"]
        lines.append(
            f"Crop suitability: {suit.get('category', 'unknown')} "
            f"(score {_num(suit.get('score'))})"
        )
        reasons = suit.get("reasons") or []
        if reasons:
            lines.append("Suitability reasons: " + ", ".join(str(r) for r in reasons))

    if wants & {"yield", "full"}:
        if advisory.get("yield_q_per_acre") is not None:
            lines.append(f"Expected yield: {_num(advisory.get('yield_q_per_acre'))} quintal per acre")
            markers.append(_num(advisory.get("yield_q_per_acre")) or "")
        if advisory.get("profit_inr_per_acre") is not None:
            lines.append(f"Estimated profit: about Rs {_num(advisory.get('profit_inr_per_acre'))} per acre")
        price = advisory.get("price") or {}
        if price.get("market_inr_per_quintal") is not None:
            lines.append(f"Market price used: about Rs {_num(price.get('market_inr_per_quintal'))} per quintal")
        if price.get("msp_inr_per_quintal") is not None:
            lines.append(f"MSP reference: about Rs {_num(price.get('msp_inr_per_quintal'))} per quintal")

    if wants & {"budget", "full"} and advisory.get("budget"):
        budget = advisory["budget"]
        if budget.get("inr_per_acre") is not None:
            lines.append(f"Estimated cultivation cost: about Rs {_num(budget.get('inr_per_acre'))} per acre")
        if budget.get("inr_total") is not None:
            lines.append(f"Estimated total cost: about Rs {_num(budget.get('inr_total'))}")

    if wants & {"groundwater", "full"} and advisory.get("groundwater"):
        gw = advisory["groundwater"]
        bits = []
        if gw.get("depth_m_bgl") is not None:
            bits.append(f"depth {_num(gw.get('depth_m_bgl'))} m below ground")
        if gw.get("extraction"):
            bits.append(f"extraction {gw.get('extraction')}")
        if gw.get("quality"):
            bits.append(f"quality {gw.get('quality')}")
        if bits:
            lines.append("Groundwater: " + "; ".join(bits))

    if wants & {"warnings", "full"}:
        warnings = advisory.get("warnings") or fusion.get("warnings") or []
        for code in warnings:
            text = WARNING_WORDS.get(str(code), str(code).replace("_", " "))
            lines.append(f"Warning: {text}")
            markers.append(text.split("—")[0].strip()[:24])

    if wants & {"disease", "full"} and cnn:
        label = cnn.get("label") or cnn.get("raw_predicted_class")
        if label:
            lines.append(f"Leaf / plant reading: {label}")
            markers.append(str(label))
        if cnn.get("confidence") is not None:
            conf = float(cnn.get("confidence"))
            pct = conf * 100 if conf <= 1 else conf
            lines.append(f"Model confidence: {_num(pct)}%")
        if cnn.get("is_confident") is False:
            lines.append("Leaf reading is uncertain — confirm in the field before spraying.")

    if wants & {"best_crop", "full"} and best:
        top = best.get("best_crop") or best.get("recommended") or {}
        if isinstance(top, dict) and top.get("crop"):
            lines.append(f"Top crop suggestion: {top.get('crop')}")
            markers.append(str(top.get("crop")))
            if top.get("suitability_category"):
                lines.append(f"Suitability for that crop: {top.get('suitability_category')}")
        ranked = best.get("ranked_crops") or []
        if ranked:
            names = []
            for row in ranked[:5]:
                if isinstance(row, dict) and row.get("crop"):
                    names.append(str(row.get("crop")))
                elif isinstance(row, str):
                    names.append(row)
            if names:
                lines.append("Other ranked crops: " + ", ".join(names))

    if wants & {"knowledge", "full"}:
        sources = list(rag.get("sources") or [])
        ranked = sorted(
            [h for h in sources if isinstance(h, dict)],
            key=lambda h: _rag_relevance(question, h),
            reverse=True,
        )
        kept = 0
        for hit in ranked:
            rel = _rag_relevance(question, hit)
            if rel < 3.0:
                continue
            cleaned = _clean_rag_snippet(hit.get("text") or "")
            if not cleaned or len(cleaned) < 40:
                continue
            # Drop mid-sentence junk fragments from chunked scheme docs
            if cleaned[0].islower() or cleaned.lower().startswith(("ncluding", "ent authority", "ion within")):
                continue
            if re.search(r"(?i)\b(?:step\s*\d+|how to apply|full eligibility|exclusions)\b", cleaned):
                continue
            lines.append(f"Useful note: {cleaned}")
            source = hit.get("source") or (hit.get("metadata") or {}).get("source")
            if source:
                lines.append(f"More info link: {source}")
            kept += 1
            if kept >= 2:
                break

    for item in fusion.get("missing") or []:
        lines.append(f"Still needed: {item}")
    for item in fusion.get("errors") or []:
        lines.append(f"Model issue: {item}")

    plans = fusion.get("plans_summary") or []
    if isinstance(plans, list) and plans:
        qlow = (question or "").lower()
        reportish = any(
            key in qlow
            for key in ("plan", "crop report", "how is my crop", "working plan", "photo")
        )
        lines.append(f"Farmer has {len(plans)} ongoing crop plan(s) on file.")
        for plan in plans[:5]:
            if not isinstance(plan, dict):
                continue
            crop = plan.get("crop") or "crop"
            current = plan.get("current_step") or "next field step"
            done = plan.get("done_count")
            present = plan.get("photo_stages_present") or []
            missing = plan.get("photo_stages_missing") or []
            bit = f"Plan {plan.get('pid') or ''}: {plan.get('title') or crop} — current step {current}"
            if done is not None:
                bit += f" ({done} steps done)"
            lines.append(bit)
            markers.append(str(crop))
            if reportish or present or missing:
                if present:
                    lines.append(
                        "Stage photos on file: " + ", ".join(str(p) for p in present)
                    )
                if missing:
                    lines.append(
                        "Stage photos still missing: " + ", ".join(str(p) for p in missing)
                    )
                elif reportish and not present:
                    lines.append(
                        "No sowing/fertilizer/irrigation/weeding/pesticides photos uploaded yet."
                    )

    if not lines:
        lines.append("No detailed farm model facts were available for this turn.")

    header = [
        f"Farmer question: {question or '(none)'}",
        "Farm facts from our models (explain these in normal conversation):",
    ]
    return "\n".join(header + [f"- {line}" for line in lines]), [m for m in markers if m]


def build_humanize_prompt(
    question: str,
    fusion: dict[str, Any],
    conversation_history: list[dict[str, Any]] | None = None,
) -> str:
    """Prompt for the fusion→human pipeline step."""
    pack, _markers = _context_fact_pack(question, fusion)
    history_lines = []
    for turn in (conversation_history or [])[-6:]:
        role = turn.get("role") or "user"
        content = str(turn.get("content") or "").strip().replace("\n", " ")
        if content and not _looks_like_json(content) and not _looks_like_report(content):
            history_lines.append(f"{role}: {content[:280]}")
    history_block = "\n".join(history_lines) if history_lines else "(none)"
    inputs = fusion.get("inputs") or {}
    budget = inputs.get("budget")
    budget_line = (
        f"Farmer budget on this turn: Rs {budget}."
        if budget not in (None, "")
        else "No farmer budget collected yet for a crop plan."
    )
    return (
        f"{pack}\n\n"
        f"{budget_line}\n\n"
        f"Recent chat (use this to stay in context):\n{history_block}\n\n"
        "Write one natural reply the farmer will read in the chat app.\n"
        "Answer their question in everyday words, continuing from recent chat.\n"
        "Wrap important numbers, crop names, doses, and warnings in **like this**.\n"
        "If useful notes are unrelated to the question, skip them.\n"
        "If they seem ready for a crop plan but budget is missing, ask for budget in rupees.\n"
        "If budget is present but crop is missing, ask which crop they want to harvest.\n"
        "If budget and crop are present and they want a plan, tell them they can tap Create crop plan.\n"
        "Close with one short friendly next question — but do NOT use a heading "
        "called 'Next steps', 'Key facts', or numbered 1) 2) 3) 4).\n"
        "Do not paste raw scheme application steps."
    )


# Back-compat alias used by older imports
def build_prompt(
    question: str,
    fusion: dict[str, Any],
    conversation_history: list[dict[str, Any]] | None = None,
) -> str:
    return build_humanize_prompt(question, fusion, conversation_history)


SYSTEM = HUMANIZER_SYSTEM


def _looks_like_json(text: str) -> bool:
    stripped = (text or "").strip()
    if not stripped:
        return True
    if stripped.startswith("{") or stripped.startswith("["):
        return True
    if "```" in stripped and ("fusion" in stripped or "n_kg_ha" in stripped or "json" in stripped.lower()):
        return True
    if re.search(
        r'"fusion_id"|"models_called"|"cnn_health"|"n_kg_ha"|output_path|"class_probabilities"',
        stripped,
    ):
        return True
    if "fusion_id" in stripped and "intent" in stripped and "models_called" in stripped:
        return True
    return False


def _looks_like_report(text: str) -> bool:
    """True when the model echoed prompt scaffolding or raw form/JSON dumps."""
    stripped = (text or "").strip()
    if not stripped:
        return True
    patterns = (
        r"\b1\)\s*Direct answer",
        r"\b2\)\s*All context-required",
        r"\b3\)\s*Warnings",
        r"\b4\)\s*.*next steps",
        r"(?im)^Next steps:\s*$",
        r"(?im)^Key facts:\s*$",
        r"Fact pack\s*\(",
        r"context-required facts",
        r"Structure:\s*$",
        r"(?im)^Knowledge tip\s*\d+\s*:",
        r"(?i)\bhow to apply\s*:",
        r"(?i)\bfull eligibility\s*:",
        r"(?i)\bexclusions\s*:",
        r"(?i)\bstep\s*1\s*:",
        r"(?i)\bclaiming\s+\d+(?:st|nd|rd|th)?\s+installment",
    )
    return any(re.search(p, stripped, re.I | re.M) for p in patterns)


def _strip_report_scaffolding(text: str) -> str:
    cleaned = text or ""
    cleaned = re.sub(
        r"(?im)^\s*(?:Structure:|Fact pack.*|Key facts:|Next steps:|Knowledge tip\s*\d+:)\s*",
        "",
        cleaned,
    )
    cleaned = re.sub(
        r"(?im)^\s*[1-4]\)\s*(?:Direct answer[^\n]*|All context-required[^\n]*|"
        r"Warnings[^\n]*|.*?next steps[^\n]*)\s*$",
        "",
        cleaned,
    )
    cleaned = re.sub(
        r"(?im)^\s*(?:How to apply|Full eligibility|Exclusions|Procedure)\s*:.*$",
        "",
        cleaned,
    )
    cleaned = re.sub(r"(?im)^\s*Step\s*\d+\s*:.*$", "", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    return cleaned


def _append_missing_facts(answer: str, fusion: dict[str, Any], question: str) -> str:
    pack, markers = _context_fact_pack(question, fusion)
    missing_bits = []
    lower = answer.lower()
    for marker in markers:
        if marker and marker.lower() not in lower:
            missing_bits.append(marker)
    if not missing_bits:
        return answer
    extra = []
    for line in pack.splitlines():
        if not line.startswith("- "):
            continue
        body = line[2:]
        if body.lower().startswith(("useful note:", "more info link:", "farm place:")):
            continue
        if any(m.lower() in body.lower() for m in missing_bits):
            extra.append(body)
    if not extra:
        return answer
    return answer.rstrip() + "\n\nAlso useful to know:\n" + "\n".join(f"• {item}" for item in extra[:6])


def _conversational_from_pack(question: str, fusion: dict[str, Any]) -> str:
    """Deterministic friendly fallback when the LLM fails or echoes a report."""
    pack, _ = _context_fact_pack(question, fusion)
    facts: list[str] = []
    for line in pack.splitlines():
        if not line.startswith("- "):
            continue
        body = line[2:].strip()
        if body.lower().startswith("useful note:"):
            tip = body.split(":", 1)[-1].strip()
            if tip:
                facts.append(tip)
            continue
        if body.lower().startswith("more info link:"):
            link = body.split(":", 1)[-1].strip()
            if link:
                facts.append(f"You can read more here: {link}")
            continue
        if re.search(r"(?i)\b(?:step\s*\d+|how to apply|full eligibility)\b", body):
            continue
        facts.append(body)
    # Keep reply short and chatty
    facts = facts[:6]
    if not facts:
        return (
            f"I looked into “{question or 'your farm question'}”, "
            "but I do not have enough clear details yet. "
            "Share your crop, place, or a leaf photo and ask again."
        )

    opener = f"Regarding “{question or 'your farm'}”, here is the simple advice I can give right now."
    body = "\n".join(f"• {fact}" for fact in facts)
    closer = (
        "\n\nTell me your crop and field stage if you want more specific guidance."
    )
    return f"{opener}\n\n{body}{closer}"


def _template_from_pack(question: str, fusion: dict[str, Any]) -> str:
    return _conversational_from_pack(question, fusion)


def humanize_fusion(
    question: str,
    fusion: dict[str, Any],
    conversation_history: list[dict[str, Any]] | None = None,
) -> str:
    """Core pipeline step: explain fusion facts in human chat language."""
    if _is_off_topic(fusion) or _is_dialogue_canned(fusion):
        return ensure_farmer_answer(question, fusion, fusion.get("canned_reply"))
    if _is_greeting(fusion) and not _specialists_ran(fusion):
        return ensure_farmer_answer(question, fusion, fusion.get("canned_reply"))

    prompt = build_humanize_prompt(question, fusion, conversation_history)
    try:
        answer = generate(prompt, system=HUMANIZER_SYSTEM, temperature=0.35)
    except Exception:
        return _conversational_from_pack(question, fusion)

    answer = _strip_report_scaffolding(answer)
    if _looks_like_json(answer) or _looks_like_report(answer):
        try:
            answer = generate(
                "Turn this into a natural farmer chat reply. "
                "No report headings, no '1) 2) 3)', no JSON.\n\n" + answer,
                system=REWRITE_SYSTEM,
                temperature=0.2,
            )
            answer = _strip_report_scaffolding(answer)
        except Exception:
            return _conversational_from_pack(question, fusion)

    if _looks_like_json(answer) or _looks_like_report(answer) or not (answer or "").strip():
        return _conversational_from_pack(question, fusion)

    return _append_missing_facts(answer.strip(), fusion, question)


def humanize_fusion_stream(
    question: str,
    fusion: dict[str, Any],
    conversation_history: list[dict[str, Any]] | None = None,
) -> Iterator[str]:
    """Yield farmer-facing tokens as the humanizer LLM generates them."""
    if _is_off_topic(fusion):
        yield ensure_farmer_answer(question, fusion, fusion.get("canned_reply"))
        return
    if _is_dialogue_canned(fusion) or (_is_greeting(fusion) and not _specialists_ran(fusion)):
        canned = (fusion.get("canned_reply") or "").strip()
        if canned and not _looks_like_json(canned):
            yield canned
            return
        yield ensure_farmer_answer(question, fusion, None)
        return

    prompt = build_humanize_prompt(question, fusion, conversation_history)
    parts: list[str] = []
    try:
        for piece in generate_stream(prompt, system=HUMANIZER_SYSTEM, temperature=0.35):
            if not piece:
                continue
            parts.append(piece)
            yield piece
    except Exception:
        fallback = _conversational_from_pack(question, fusion)
        # If nothing was streamed yet, send the fallback so the UI gets text.
        if not parts:
            yield fallback
        return

    answer = _strip_report_scaffolding("".join(parts))
    if _looks_like_json(answer) or _looks_like_report(answer) or not (answer or "").strip():
        # Final `done` payload (via ensure_farmer_answer) will replace bad streamed text.
        return


def ensure_farmer_answer(
    question: str,
    fusion: dict[str, Any],
    answer: str | None,
) -> str:
    """Final gate: only plain conversational text reaches the frontend."""
    if _is_off_topic(fusion):
        text = (fusion.get("canned_reply") or IRRELEVANT_REPLY).strip()
        return text if text and not _looks_like_json(text) else IRRELEVANT_REPLY

    if _is_dialogue_canned(fusion):
        text = (answer or fusion.get("canned_reply") or "").strip()
        if text and not _looks_like_json(text) and not _looks_like_report(text):
            return text
        if fusion.get("awaiting_budget") or str(fusion.get("dialogue") or "") == "awaiting_budget":
            return (
                "Before we build your crop plan, I need your available budget. "
                "How much money can you spend on this season’s crop (in rupees)?"
            )
        if fusion.get("awaiting_crop") or str(fusion.get("dialogue") or "") == "awaiting_crop":
            return (
                "I have your budget. Which crop do you want to harvest this season? "
                "For example: wheat, rice, cotton, or mustard."
            )
        return (
            "Thanks — I have your budget. "
            "Tap **Create crop plan** below when you are ready."
        )

    if _is_greeting(fusion):
        text = (answer or fusion.get("canned_reply") or "").strip()
        if text and not _looks_like_json(text) and not _looks_like_report(text):
            return text
        inputs = fusion.get("inputs") or {}
        place = ", ".join(str(inputs[k]) for k in ("town", "district", "state") if inputs.get(k))
        bits = [
            "Namaste — I am Yogya Sahyog, your farm guide. "
            "I can help with crop choice, fertilizer, plant disease, irrigation, "
            "yield and cost estimates, crop plans, and farm schemes."
        ]
        if place:
            bits.append(f"Your saved farm looks like {place}.")
        if inputs.get("crop"):
            bits.append(f"I see crop context: {inputs.get('crop')}.")
        bits.append(
            "Tell me what you need today, or say “make a crop plan” "
            "(I will ask your budget first)."
        )
        return " ".join(bits)

    text = (answer or "").strip()
    # Any report/JSON-shaped draft is discarded; rebuild from fusion facts.
    if not text or _looks_like_json(text) or _looks_like_report(text):
        return _conversational_from_pack(question, fusion)
    text = _strip_report_scaffolding(text)
    if not text or _looks_like_json(text) or _looks_like_report(text):
        return _conversational_from_pack(question, fusion)
    text = _append_missing_facts(text, fusion, question)
    if _looks_like_json(text) or _looks_like_report(text):
        return _conversational_from_pack(question, fusion)
    return text.strip()


def process_fusion(
    question: str,
    fusion: dict[str, Any],
    conversation_history: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Brain fusion in → human chat answer out (for /chat and /chat-stream)."""
    if _is_off_topic(fusion):
        answer = ensure_farmer_answer(question, fusion, fusion.get("canned_reply"))
        return {
            "answer": answer,
            "model": "off_topic_guard",
            "fusion_id": fusion.get("fusion_id"),
            "intents": (fusion.get("intent") or {}).get("intents") or ["irrelevant"],
            "models_called": fusion.get("models_called") or ["intent"],
            "sources": [],
            "fusion": fusion,
        }

    if _is_dialogue_canned(fusion) or (_is_greeting(fusion) and not _specialists_ran(fusion)):
        answer = ensure_farmer_answer(question, fusion, fusion.get("canned_reply"))
        model = "greeting_canned"
        if fusion.get("awaiting_budget") or str(fusion.get("dialogue") or "") == "awaiting_budget":
            model = "budget_ask"
        elif fusion.get("awaiting_crop") or str(fusion.get("dialogue") or "") == "awaiting_crop":
            model = "crop_ask"
        elif fusion.get("plan_ready") or str(fusion.get("dialogue") or "") == "plan_ready":
            model = "plan_ready"
        return {
            "answer": answer,
            "model": model,
            "fusion_id": fusion.get("fusion_id"),
            "intents": (fusion.get("intent") or {}).get("intents") or ["greeting"],
            "models_called": fusion.get("models_called") or ["intent"],
            "sources": [],
            "fusion": fusion,
        }

    # Explicit pipeline step when fusion has model results (or any farming ask):
    # fusion JSON facts → LLM humanizer → chat text
    answer = humanize_fusion(question, fusion, conversation_history)
    answer = ensure_farmer_answer(question, fusion, answer)

    sources = []
    rag = fusion.get("rag") or {}
    for hit in rag.get("sources") or []:
        sources.append(
            {
                "source": hit.get("source") or (hit.get("metadata") or {}).get("source"),
                "type": hit.get("type") or (hit.get("metadata") or {}).get("type"),
                "text": (hit.get("text") or "")[:400],
            }
        )
    return {
        "answer": answer,
        "model": LLM_MODEL,
        "fusion_id": fusion.get("fusion_id"),
        "intents": (fusion.get("intent") or {}).get("intents") or [],
        "models_called": list(fusion.get("models_called") or []) + ["humanizer"],
        "sources": sources,
        "fusion": fusion,
    }
