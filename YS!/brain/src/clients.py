"""HTTP clients for CNN, RAG, and the prediction model."""

from __future__ import annotations

from typing import Any

import httpx

from config import CLIENT_TIMEOUT_S, CNN_URL, PREDICTION_URL, RAG_URL


class ServiceError(RuntimeError):
    def __init__(self, service: str, detail: str):
        super().__init__(f"{service}: {detail}")
        self.service = service
        self.detail = detail


def ping(url: str) -> dict[str, Any]:
    try:
        r = httpx.get(f"{url}/health", timeout=5.0)
        r.raise_for_status()
        data = r.json()
        data["reachable"] = True
        return data
    except Exception as exc:
        return {"reachable": False, "error": str(exc), "url": url}


def call_rag(
    question: str,
    *,
    prediction_context: dict[str, Any] | None = None,
    top_k: int = 6,
    generate_answer: bool = False,
) -> dict[str, Any]:
    try:
        r = httpx.post(
            f"{RAG_URL}/query",
            json={
                "question": question,
                "prediction_context": prediction_context,
                "top_k": top_k,
                "generate_answer": generate_answer,
            },
            timeout=CLIENT_TIMEOUT_S,
        )
        r.raise_for_status()
        return r.json()
    except Exception as exc:
        raise ServiceError("rag", str(exc)) from exc


def call_advisory(payload: dict[str, Any]) -> dict[str, Any]:
    try:
        r = httpx.post(f"{PREDICTION_URL}/advisory", json=payload, timeout=CLIENT_TIMEOUT_S)
        r.raise_for_status()
        return r.json()
    except Exception as exc:
        raise ServiceError("prediction", str(exc)) from exc


def call_best_crop(payload: dict[str, Any]) -> dict[str, Any]:
    try:
        r = httpx.post(f"{PREDICTION_URL}/best-crop", json=payload, timeout=CLIENT_TIMEOUT_S)
        r.raise_for_status()
        return r.json()
    except Exception as exc:
        raise ServiceError("prediction", str(exc)) from exc


def call_cnn(image_bytes: bytes, filename: str = "leaf.jpg") -> dict[str, Any]:
    try:
        r = httpx.post(
            f"{CNN_URL}/predict",
            files={"image": (filename, image_bytes, "application/octet-stream")},
            timeout=CLIENT_TIMEOUT_S,
        )
        r.raise_for_status()
        return r.json()
    except Exception as exc:
        raise ServiceError("cnn", str(exc)) from exc
