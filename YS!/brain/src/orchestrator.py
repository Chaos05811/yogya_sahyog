"""Run intent detection, call specialist models, filter, and save JSON."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from clients import ServiceError, call_advisory, call_best_crop, call_cnn, call_rag
from config import OUTPUTS_DIR
from filter import filter_fusion
from intent import (
    BUDGET_ASK_REPLY,
    CROP_ASK_REPLY,
    GREETING_REPLY,
    IRRELEVANT_REPLY,
    PLAN_READY_REPLY,
    detect_intent,
    is_awaiting_budget,
    is_awaiting_crop,
    is_greeting,
    is_irrelevant,
    is_plan_ready,
)

LOCATION_KEYS = ("state", "district", "town")
WEATHER_KEYS = ("temp", "humidity", "rain")
META_FIELD_KEYS = ("conversation_history", "conversation_id", "uuid", "latitude", "longitude", "locationSource", "plans_summary", "image_base64", "image_name")
OTHER_CLASS_ALIASES = {"other", "others"}


def _is_other_class_name(name: Any) -> bool:
    normalized = str(name or "").strip().lower().replace("_", " ").replace("-", " ")
    return normalized in OTHER_CLASS_ALIASES or normalized.startswith("other ")


def _cnn_is_other(cnn: dict[str, Any] | None) -> bool:
    if not cnn:
        return False
    if cnn.get("is_other") is True:
        return True
    return _is_other_class_name(cnn.get("label")) or _is_other_class_name(
        cnn.get("raw_predicted_class")
    )


def _merge_inputs(body: dict[str, Any], extracted: dict[str, Any]) -> dict[str, Any]:
    merged: dict[str, Any] = {}
    for key in (*LOCATION_KEYS, "crop", "acres", *WEATHER_KEYS, "season", "year", "budget"):
        val = body.get(key)
        if val in (None, ""):
            val = extracted.get(key)
        if val not in (None, ""):
            merged[key] = val
    return merged


def _place_line(inputs: dict[str, Any]) -> str:
    return ", ".join(str(inputs[k]) for k in ("town", "district", "state") if inputs.get(k))


def _drive_greeting(inputs: dict[str, Any]) -> str:
    bits = [GREETING_REPLY]
    place = _place_line(inputs)
    if place:
        bits.append(f"Your saved farm looks like {place}.")
    if inputs.get("crop"):
        bits.append(f"I already see crop context: {inputs.get('crop')}.")
    if inputs.get("acres") is not None:
        bits.append(f"Land size on file: {inputs.get('acres')} acres.")
    bits.append(
        "You can ask about fertilizer, which crop to grow, a leaf disease photo, "
        "irrigation, schemes — or say “make a crop plan” (I will ask your budget first)."
    )
    return " ".join(bits)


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
                "dialogue": "off_topic",
                "canned_reply": IRRELEVANT_REPLY,
            },
            wants=[],
        )

    if is_greeting(intent):
        notes.append("greeting: drive farmer into conversation; skip specialists")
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
                "dialogue": "open",
                "canned_reply": _drive_greeting(inputs),
            },
            wants=[],
        )

    if is_awaiting_budget(intent):
        notes.append("planning: ask budget before building plan")
        place = _place_line(inputs)
        ask = BUDGET_ASK_REPLY
        if place or inputs.get("crop"):
            bits = [ask]
            if place:
                bits.append(f"Farm on file: {place}.")
            if inputs.get("crop"):
                bits.append(f"Crop context: {inputs.get('crop')}.")
            ask = " ".join(bits)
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
                "awaiting_budget": True,
                "dialogue": "awaiting_budget",
                "can_create_plan": False,
                "canned_reply": ask,
            },
            wants=[],
        )

    if is_awaiting_crop(intent):
        notes.append("planning: budget known; ask which crop to harvest")
        place = _place_line(inputs)
        ask = CROP_ASK_REPLY
        budget = inputs.get("budget")
        bits = [ask]
        if budget is not None:
            try:
                bits.insert(0, f"Got it — budget about ₹{int(float(budget)):,}.")
            except (TypeError, ValueError):
                bits.insert(0, f"Got it — budget about ₹{budget}.")
        if place:
            bits.append(f"Farm on file: {place}.")
        ask = " ".join(bits)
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
                "awaiting_crop": True,
                "dialogue": "awaiting_crop",
                "can_create_plan": False,
                "canned_reply": ask,
            },
            wants=[],
        )

    if is_plan_ready(intent):
        notes.append("planning: budget and crop ready; unlock create-plan")
        budget = inputs.get("budget")
        reply = PLAN_READY_REPLY
        if budget is not None:
            reply = (
                f"Got it — budget about ₹{int(float(budget)):,}. "
                + PLAN_READY_REPLY
            )
        place = _place_line(inputs)
        if place:
            reply += f" Location used: {place}."
        if inputs.get("crop"):
            reply += f" Crop: {inputs.get('crop')}."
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
                "plan_ready": True,
                "dialogue": "plan_ready",
                "can_create_plan": True,
                "canned_reply": reply,
            },
            wants=["planning", "budget"],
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
                if not _cnn_is_other(cnn) and cnn.get("is_confident") is False:
                    notes.append(
                        "CNN confidence is below the fixed threshold; treat the disease label as uncertain."
                    )
            except ServiceError as exc:
                errors.append(str(exc))
        else:
            missing.append("leaf image is required for disease / plant-health intent")

    if _cnn_is_other(cnn):
        notes.append("CNN class other: skipped prediction, RAG, and answer LLM")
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
                "cnn_health": cnn,
                "off_topic": True,
                "dialogue": "off_topic",
                "canned_reply": IRRELEVANT_REPLY,
            },
            wants=[],
        )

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
