"""Call the local LLM (Ollama native + OpenAI-compatible fallback)."""

from __future__ import annotations

import json
import re
from typing import Any

import httpx

from main.config import LLM_BASE_URL, LLM_MODEL, LLM_TIMEOUT_S

THINK_RE = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)
JSON_RE = re.compile(r"\{.*\}", re.DOTALL)


def strip_think(text: str) -> str:
    return THINK_RE.sub("", text or "").strip()


def generate(prompt: str, system: str | None = None, temperature: float = 0.2) -> str:
    messages: list[dict[str, str]] = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    errors: list[str] = []
    openai_url = f"{LLM_BASE_URL}/v1/chat/completions"
    try:
        r = httpx.post(
            openai_url,
            json={
                "model": LLM_MODEL,
                "messages": messages,
                "stream": False,
                "temperature": temperature,
            },
            timeout=LLM_TIMEOUT_S,
        )
        r.raise_for_status()
        content = r.json()["choices"][0]["message"]["content"]
        return strip_think(content)
    except Exception as exc:
        errors.append(f"openai-compat {openai_url}: {exc}")

    native_url = f"{LLM_BASE_URL}/api/chat"
    try:
        r = httpx.post(
            native_url,
            json={"model": LLM_MODEL, "messages": messages, "stream": False},
            timeout=LLM_TIMEOUT_S,
        )
        r.raise_for_status()
        content = r.json().get("message", {}).get("content", "")
        return strip_think(content)
    except Exception as exc:
        errors.append(f"ollama-native {native_url}: {exc}")

    raise RuntimeError(
        "Could not reach the local LLM at "
        f"{LLM_BASE_URL} model={LLM_MODEL}. "
        "Set LLM_BASE_URL in the root .env (example http://localhost:11434). Details: "
        + " | ".join(errors)
    )


def parse_json_object(text: str) -> dict[str, Any]:
    raw = strip_think(text)
    raw = raw.strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?", "", raw, count=1, flags=re.IGNORECASE).strip()
        raw = re.sub(r"```$", "", raw).strip()
    try:
        data = json.loads(raw)
        if isinstance(data, dict):
            return data
    except json.JSONDecodeError:
        pass
    match = JSON_RE.search(raw)
    if not match:
        raise ValueError(f"LLM did not return JSON: {raw[:400]}")
    data = json.loads(match.group(0))
    if not isinstance(data, dict):
        raise ValueError("LLM JSON was not an object")
    return data
