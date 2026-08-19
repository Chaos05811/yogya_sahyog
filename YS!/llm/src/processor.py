"""Turn fusion-engine JSON into the farmer-facing reply sent to the frontend."""

from __future__ import annotations

import json
from typing import Any

from main.config import LLM_MODEL
from main.llm_client import generate

IRRELEVANT_REPLY = (
    "This topic is irrelevant to this helper. "
    "Please ask about agriculture and farming — crops, fertilizer, yield, budget, "
    "soil, plant disease, or government farm schemes."
)


def _is_off_topic(fusion: dict[str, Any]) -> bool:
    if fusion.get("off_topic"):
        return True
    intents = (fusion.get("intent") or {}).get("intents") or []
    farm = {"disease", "advisory", "best_crop", "knowledge"}
    return "irrelevant" in intents and not (farm & set(intents))

SYSTEM = (
    "You are an agriculture assistant for farmers in Uttar Pradesh and Gujarat. "
    "Use only the fusion JSON. Do not invent yield, price, fertilizer dose, or scheme eligibility. "
    "If a number is missing, say it is not in the context. "
    "Write short, clear advice in simple language. "
    "Mention official scheme URLs only when they appear in the RAG sources. "
    "If cnn_health is present, mention plant health separately from yield. "
    "If CNN is_confident is false, say the leaf reading is uncertain. "
    "If missing or errors lists are not empty, say what extra input is needed."
)


def build_prompt(question: str, fusion: dict[str, Any]) -> str:
    compact = json.dumps(fusion, ensure_ascii=False, default=str)[:12000]
    return (
        f"Farmer question:\n{question}\n\n"
        f"Fusion engine JSON (authoritative):\n{compact}\n\n"
        "Write the reply the frontend should show the farmer. "
        "Prefer prediction numbers over RAG text when they conflict. "
        "End with 2-5 practical next steps."
    )


def process_fusion(question: str, fusion: dict[str, Any]) -> dict[str, Any]:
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

    answer = generate(build_prompt(question, fusion), system=SYSTEM, temperature=0.2)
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
