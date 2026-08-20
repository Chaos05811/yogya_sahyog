"""Run intent detection, call specialist models, filter, and save JSON."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from clients import ServiceError, call_advisory, call_best_crop, call_cnn, call_rag
from config import OUTPUTS_DIR
from filter import filter_fusion
from intent import GREETING_REPLY, IRRELEVANT_REPLY, detect_intent, is_greeting, is_irrelevant

LOCATION_KEYS = ("state", "district", "town")
WEATHER_KEYS = ("temp", "humidity", "rain")
META_FIELD_KEYS = ("conversation_history", "conversation_id")


def _merge_inputs(body: dict[str, Any], extracted: dict[str, Any]) -> dict[str, Any]:
    merged: dict[str, Any] = {}
    for key in (*LOCATION_KEYS, "crop", "acres", *WEATHER_KEYS, "season", "year"):
        val = body.get(key)
        if val in (None, ""):
            val = extracted.get(key)
        if val not in (None, ""):
            merged[key] = val
    return merged


def _has_all(data: dict[str, Any], keys: tuple[str, ...]) -> bool:
    return all(data.get(k) not in (None, "") for k in keys)


def _prediction_payload(inputs: dict[str, Any]) -> dict[str, Any]:
    payload = {
        "state": inputs["state"],
        "district": inputs["district"],
        "town": inputs["town"],
        "temp": float(inputs["temp"]),
        "humidity": float(inputs["humidity"]),
        "rain": float(inputs["rain"]),
    }
    if inputs.get("acres") is not None:
        payload["acres"] = float(inputs["acres"])
    if inputs.get("season"):
        payload["season"] = inputs["season"]
    if inputs.get("year"):
        payload["year"] = int(inputs["year"])
    return payload


def _prediction_context(advisory: dict | None, best: dict | None, cnn: dict | None) -> dict[str, Any]:
    ctx: dict[str, Any] = {}
    if advisory:
        ctx["advisory"] = {
            k: advisory[k]
            for k in (
                "inputs",
                "suitability",
                "fertilizer",
                "budget",
                "yield_q_per_acre",
                "profit_inr_per_acre",
                "warnings",
                "groundwater",
            )
            if k in advisory
        }
    if best:
        ctx["best_crop"] = {
            "best_crop": best.get("best_crop"),
            "ranked_crops": (best.get("ranked_crops") or [])[:5],
        }
    if cnn:
        ctx["cnn_health"] = {
            "label": cnn.get("label"),
            "confidence": cnn.get("confidence"),
            "is_confident": cnn.get("is_confident"),
            "raw_predicted_class": cnn.get("raw_predicted_class"),
        }
    return ctx


def _save_fusion(raw: dict[str, Any], wants: list[str] | None) -> dict[str, Any]:
    # None → full farmer view; explicit [] keeps greeting/off-topic payloads lean.
    filtered = filter_fusion(raw, ["full"] if wants is None else wants)
    OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    fusion_id = filtered.get("fusion_id") or uuid4().hex[:12]
    path = OUTPUTS_DIR / f"{stamp}_{fusion_id}.json"
    latest = OUTPUTS_DIR / "latest.json"
    filtered["output_path"] = str(path)
    payload = json.dumps(filtered, indent=2, ensure_ascii=False, default=str)
    path.write_text(payload, encoding="utf-8")
    latest.write_text(payload, encoding="utf-8")
    return filtered


def fuse(
    *,
    question: str,
    image_bytes: bytes | None = None,
    image_name: str = "leaf.jpg",
    **fields: Any,
) -> dict[str, Any]:
    history = fields.get("conversation_history")
    if not isinstance(history, list):
        history = None
    provided = {
        k: v
        for k, v in fields.items()
        if v not in (None, "") and k not in META_FIELD_KEYS
    }
    intent = detect_intent(
        question,
        has_image=bool(image_bytes),
        provided=provided,
        conversation_history=history,
    )
    inputs = _merge_inputs(provided, intent.get("extracted") or {})
    models_called: list[str] = ["intent"]
    errors: list[str] = []
    missing: list[str] = []
    notes: list[str] = []

    if is_irrelevant(intent):
        notes.append("off_topic: skipped CNN, prediction, RAG, and answer LLM")
        return _save_fusion(
            {
                "fusion_id": uuid4().hex[:12],
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "question": question,
                "intent": intent,
                "inputs": inputs,
                "models_called": models_called,
                "errors": errors,
                "missing": missing,
                "notes": notes,
                "off_topic": True,
                "canned_reply": IRRELEVANT_REPLY,
            },
            wants=[],
        )

    if is_greeting(intent):
        notes.append("greeting: skipped CNN, prediction, and RAG")
        place = ", ".join(
            str(inputs[k]) for k in ("town", "district", "state") if inputs.get(k)
        )
        crop = inputs.get("crop")
        welcome_bits = [GREETING_REPLY]
        if place:
            welcome_bits.append(f"Your saved farm area looks like {place}.")
        if crop:
            welcome_bits.append(f"I see crop context: {crop}.")
        welcome_bits.append("What would you like help with on your farm today?")
        return _save_fusion(
            {
                "fusion_id": uuid4().hex[:12],
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "question": question,
                "intent": intent,
                "inputs": inputs,
                "models_called": models_called,
                "errors": errors,
                "missing": missing,
                "notes": notes,
                "greeting": True,
                "canned_reply": " ".join(welcome_bits),
            },
            wants=[],
        )

    advisory = None
    best = None
    cnn = None
    rag = None

    if intent["needs_cnn"]:
        if image_bytes:
            try:
                cnn = call_cnn(image_bytes, image_name)
                models_called.append("cnn")
                if cnn.get("is_confident") is False:
                    notes.append(
                        "CNN confidence is below the fixed threshold; treat the disease label as uncertain."
                    )
            except ServiceError as exc:
                errors.append(str(exc))
        else:
            missing.append("leaf image is required for disease / plant-health intent")

    mode = intent.get("prediction_mode") or "none"
    if intent["needs_prediction"]:
        loc_ok = _has_all(inputs, LOCATION_KEYS)
        weather_ok = _has_all(inputs, WEATHER_KEYS)
        if not loc_ok:
            missing.append("state, district, and town are required for prediction")
        if not weather_ok:
            missing.append("temp, humidity, and rain are required for prediction")
        if loc_ok and weather_ok:
            payload = _prediction_payload(inputs)
            try:
                want_best = mode == "best_crop" or (mode == "advisory" and not inputs.get("crop"))
                if want_best:
                    best = call_best_crop(payload)
                    models_called.append("prediction.best_crop")
                    if not inputs.get("crop") and (best.get("best_crop") or {}).get("crop"):
                        inputs["crop"] = best["best_crop"]["crop"]
                        notes.append("No crop was given; used the top ranked crop from the prediction model.")

                want_advisory = mode == "advisory" or (
                    mode == "best_crop" and "advisory" in intent["intents"]
                )
                if want_advisory:
                    if inputs.get("crop"):
                        advisory = call_advisory({**payload, "crop": inputs["crop"]})
                        models_called.append("prediction.advisory")
                    else:
                        missing.append("crop is required for a named-crop advisory")
            except ServiceError as exc:
                errors.append(str(exc))

    if intent["needs_rag"]:
        rag_question = question or "Give practical farm advice from the knowledge base."
        try:
            rag = call_rag(
                rag_question,
                prediction_context=_prediction_context(advisory, best, cnn) or None,
                generate_answer=False,
            )
            models_called.append("rag")
        except ServiceError as exc:
            errors.append(str(exc))

    fusion_id = uuid4().hex[:12]
    generated_at = datetime.now(timezone.utc).isoformat()
    raw = {
        "fusion_id": fusion_id,
        "generated_at": generated_at,
        "question": question,
        "intent": intent,
        "inputs": inputs,
        "models_called": models_called,
        "errors": errors,
        "missing": missing,
        "notes": notes,
    }
    if cnn is not None:
        raw["cnn_health"] = cnn
        if advisory is not None:
            advisory = dict(advisory)
            advisory["cnn_health"] = {
                "label": cnn.get("label"),
                "confidence": cnn.get("confidence"),
                "is_confident": cnn.get("is_confident"),
            }
    if advisory is not None:
        raw["advisory"] = advisory
    if best is not None:
        raw["best_crop"] = best
    if rag is not None:
        raw["rag"] = rag

    return _save_fusion(raw, intent.get("wants") or ["full"])
