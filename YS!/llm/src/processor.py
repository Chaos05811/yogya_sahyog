"""Turn fusion-engine JSON into the farmer-facing reply sent to the frontend."""

from __future__ import annotations

import re
from typing import Any

from main.config import LLM_MODEL
from main.llm_client import generate

IRRELEVANT_REPLY = (
    "This topic is irrelevant to this helper. "
    "Please ask about agriculture and farming — crops, fertilizer, yield, budget, "
    "soil, plant disease, weather for the farm, or government farm schemes."
)

WARNING_WORDS = {
    "low_crop_suitability": "This crop may not suit this area well right now.",
    "groundwater_stressed": "Groundwater here looks stressed — irrigate carefully.",
    "saline_soil": "Soil may be saline — prefer split fertilizer doses.",
    "rainfall_below_crop_need": "Rainfall looks short of what this crop usually needs.",
    "heat_stress_risk": "Heat stress risk — protect the crop and irrigate in cooler hours.",
}

SYSTEM = (
    "You are an agriculture assistant for farmers in Uttar Pradesh and Gujarat. "
    "Write plain language only. Never output JSON, code fences, curly-brace data objects, "
    "or raw field names like n_kg_ha, is_confident, models_called, or fusion_id. "
    "Use only the fact pack. Do not invent yield, price, fertilizer dose, or scheme eligibility. "
    "You must cover every fact listed in the fact pack that relates to the farmer question — "
    "do not omit numbers or warnings that are listed. "
    "Prefer prediction numbers over RAG tips when they conflict. "
    "If a value is listed as not available, say so simply."
)

REWRITE_SYSTEM = (
    "Rewrite the text as clear farmer advice in plain language. "
    "Remove any JSON, code, or technical field names. Keep every farming fact and number."
)


def _is_off_topic(fusion: dict[str, Any]) -> bool:
    if fusion.get("off_topic"):
        return True
    intents = (fusion.get("intent") or {}).get("intents") or []
    farm = {"disease", "advisory", "best_crop", "knowledge", "greeting"}
    return "irrelevant" in intents and not (farm & set(intents))


def _is_greeting(fusion: dict[str, Any]) -> bool:
    if fusion.get("greeting"):
        return True
    intents = (fusion.get("intent") or {}).get("intents") or []
    return "greeting" in intents and "irrelevant" not in intents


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
    return wants


def _num(value: Any) -> str | None:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if abs(number - round(number)) < 0.05:
        return str(int(round(number)))
    return f"{number:.2f}"


def _context_fact_pack(question: str, fusion: dict[str, Any]) -> tuple[str, list[str]]:
    """Build a complete plain-language fact pack. Returns (text, required_markers)."""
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
    if weather.get("temperature_c") is not None:
        lines.append(
            "Weather used: "
            f"temperature {_num(weather.get('temperature_c'))} C, "
            f"humidity {_num(weather.get('humidity_percent'))}%, "
            f"rain {_num(weather.get('rainfall_mm'))} mm"
        )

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
            lines.append(f"Model confidence: {_num(float(cnn.get('confidence')) * 100 if float(cnn.get('confidence')) <= 1 else cnn.get('confidence'))}%")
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
        sources = rag.get("sources") or []
        for idx, hit in enumerate(sources[:5], start=1):
            text = (hit.get("text") or "").strip().replace("\n", " ")
            source = hit.get("source") or (hit.get("metadata") or {}).get("source")
            if text:
                lines.append(f"Knowledge tip {idx}: {text[:320]}")
            if source:
                lines.append(f"Source {idx}: {source}")

    missing = fusion.get("missing") or []
    for item in missing:
        lines.append(f"Still needed: {item}")
    errors = fusion.get("errors") or []
    for item in errors:
        lines.append(f"Model issue: {item}")

    if not lines:
        lines.append("No detailed farm model facts were available for this turn.")

    header = [
        f"Farmer question: {question or '(none)'}",
        "Fact pack (cover every item that answers the question):",
    ]
    return "\n".join(header + [f"- {line}" for line in lines]), [m for m in markers if m]


def build_prompt(question: str, fusion: dict[str, Any], conversation_history: list[dict[str, Any]] | None = None) -> str:
    pack, _markers = _context_fact_pack(question, fusion)
    history_lines = []
    for turn in (conversation_history or [])[-6:]:
        role = turn.get("role") or "user"
        content = str(turn.get("content") or "").strip().replace("\n", " ")
        if content:
            history_lines.append(f"{role}: {content[:300]}")
    history_block = "\n".join(history_lines) if history_lines else "(none)"
    return (
        f"{pack}\n\n"
        f"Recent conversation:\n{history_block}\n\n"
        "Write the reply the farmer should see.\n"
        "Structure:\n"
        "1) Direct answer to the question\n"
        "2) All context-required facts and numbers from the fact pack in plain words\n"
        "3) Warnings or uncertainty\n"
        "4) 2-5 practical next steps\n"
        "Do not omit listed fertilizer doses, yield, budget, warnings, disease result, "
        "or knowledge tips when they appear in the fact pack."
    )


def _looks_like_json(text: str) -> bool:
    stripped = (text or "").strip()
    if not stripped:
        return True
    if stripped.startswith("{") or stripped.startswith("["):
        return True
    if "```" in stripped and ("fusion" in stripped or "n_kg_ha" in stripped):
        return True
    if re.search(r'"n_kg_ha"|models_called|fusion_id', stripped):
        return True
    return False


def _append_missing_facts(answer: str, fusion: dict[str, Any], question: str) -> str:
    pack, markers = _context_fact_pack(question, fusion)
    missing_bits = []
    lower = answer.lower()
    for marker in markers:
        if marker and marker.lower() not in lower:
            missing_bits.append(marker)
    if not missing_bits:
        return answer
    # Append a short plain section from the pack lines that contain missing markers.
    extra = []
    for line in pack.splitlines():
        if not line.startswith("- "):
            continue
        body = line[2:]
        if any(m.lower() in body.lower() for m in missing_bits):
            extra.append(body)
    if not extra:
        return answer
    return answer.rstrip() + "\n\nAlso note:\n" + "\n".join(f"- {item}" for item in extra[:8])


def _template_from_pack(question: str, fusion: dict[str, Any]) -> str:
    pack, _ = _context_fact_pack(question, fusion)
    facts = [line[2:] for line in pack.splitlines() if line.startswith("- ")]
    parts = [
        f"Here is what I found for your question: {question or 'your farm question'}.",
        "",
        "Key facts:",
        *[f"- {fact}" for fact in facts],
        "",
        "Next steps:",
        "- Confirm these numbers with a local agriculture officer or soil test when possible.",
        "- Ask me how to apply any fertilizer or treatment step by step if you need that.",
    ]
    return "\n".join(parts)


def process_fusion(
    question: str,
    fusion: dict[str, Any],
    conversation_history: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    if _is_off_topic(fusion):
        answer = fusion.get("canned_reply") or IRRELEVANT_REPLY
        return {
            "answer": answer,
            "model": "off_topic_guard",
            "fusion_id": fusion.get("fusion_id"),
            "intents": (fusion.get("intent") or {}).get("intents") or ["irrelevant"],
            "models_called": fusion.get("models_called") or ["intent"],
            "sources": [],
            "fusion": fusion,
        }

    if _is_greeting(fusion):
        answer = (fusion.get("canned_reply") or "").strip()
        if not answer or _looks_like_json(answer):
            inputs = fusion.get("inputs") or {}
            place = ", ".join(
                str(inputs[k]) for k in ("town", "district", "state") if inputs.get(k)
            )
            bits = [
                "Welcome. I can help with crops, fertilizer, plant disease, farm weather, "
                "irrigation and field how-to, yield and budget estimates, and government farm schemes."
            ]
            if place:
                bits.append(f"Your saved farm area looks like {place}.")
            if inputs.get("crop"):
                bits.append(f"I see crop context: {inputs.get('crop')}.")
            bits.append("What would you like help with on your farm today?")
            answer = " ".join(bits)
        return {
            "answer": answer,
            "model": "greeting_canned",
            "fusion_id": fusion.get("fusion_id"),
            "intents": (fusion.get("intent") or {}).get("intents") or ["greeting"],
            "models_called": fusion.get("models_called") or ["intent"],
            "sources": [],
            "fusion": fusion,
        }

    prompt = build_prompt(question, fusion, conversation_history)
    try:
        answer = generate(prompt, system=SYSTEM, temperature=0.2)
    except Exception:
        answer = _template_from_pack(question, fusion)

    if _looks_like_json(answer):
        try:
            answer = generate(
                f"Rewrite this into plain farmer advice. Keep every farming fact.\n\n{answer}",
                system=REWRITE_SYSTEM,
                temperature=0.1,
            )
        except Exception:
            answer = _template_from_pack(question, fusion)
    if _looks_like_json(answer):
        answer = _template_from_pack(question, fusion)

    answer = _append_missing_facts(answer, fusion, question)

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
        "models_called": fusion.get("models_called") or [],
        "sources": sources,
        "fusion": fusion,
    }
