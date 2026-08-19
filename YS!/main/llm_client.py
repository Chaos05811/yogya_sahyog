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


class _ThinkFilter:
    """Hold back <think>…</think> so streamed text is only the final answer."""

    def __init__(self) -> None:
        self.buf = ""
        self.in_think = False

    def push(self, chunk: str) -> str:
        self.buf += chunk or ""
        out: list[str] = []
        while self.buf:
            lower = self.buf.lower()
            if self.in_think:
                end = lower.find("</think>")
                if end == -1:
                    self.buf = self.buf[-8:] if len(self.buf) > 8 else self.buf
                    break
                self.buf = self.buf[end + len("</think>") :]
                self.in_think = False
                continue
            start = lower.find("<think>")
            if start == -1:
                keep = 7
                if len(self.buf) > keep:
                    out.append(self.buf[:-keep])
                    self.buf = self.buf[-keep:]
                break
            if start:
                out.append(self.buf[:start])
            self.buf = self.buf[start + len("<think>") :]
            self.in_think = True
        return "".join(out)

    def flush(self) -> str:
        if self.in_think:
            return ""
        text = strip_think(self.buf)
        self.buf = ""
        return text


def generate_stream(prompt: str, system: str | None = None, temperature: float = 0.2):
    """Yield visible answer tokens from the local LLM (no fusion / tool JSON)."""
    messages: list[dict[str, str]] = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    filt = _ThinkFilter()
    timeout = httpx.Timeout(LLM_TIMEOUT_S, connect=10.0)
    errors: list[str] = []
    started = False

    native_url = f"{LLM_BASE_URL}/api/chat"
    try:
        with httpx.Client(timeout=timeout) as client:
            with client.stream(
                "POST",
                native_url,
                json={
                    "model": LLM_MODEL,
                    "messages": messages,
                    "stream": True,
                    "options": {"temperature": temperature},
                },
            ) as response:
                response.raise_for_status()
                for line in response.iter_lines():
                    if not line:
                        continue
                    data = json.loads(line)
                    piece = (data.get("message") or {}).get("content") or ""
                    visible = filt.push(piece)
                    if visible:
                        started = True
                        yield visible
                    if data.get("done"):
                        break
        flushed = filt.flush()
        if flushed:
            yield flushed
        return
    except Exception as exc:
        if started:
            raise
        errors.append(f"ollama-native {native_url}: {exc}")

    openai_url = f"{LLM_BASE_URL}/v1/chat/completions"
    filt = _ThinkFilter()
    try:
        with httpx.Client(timeout=timeout) as client:
            with client.stream(
                "POST",
                openai_url,
                json={
                    "model": LLM_MODEL,
                    "messages": messages,
                    "stream": True,
                    "temperature": temperature,
                },
            ) as response:
                response.raise_for_status()
                for line in response.iter_lines():
                    if not line:
                        continue
                    if line.startswith("data:"):
                        payload = line[5:].strip()
                    else:
                        payload = line.strip()
                    if not payload or payload == "[DONE]":
                        if payload == "[DONE]":
                            break
                        continue
                    data = json.loads(payload)
                    piece = (((data.get("choices") or [{}])[0]).get("delta") or {}).get("content") or ""
                    visible = filt.push(piece)
                    if visible:
                        yield visible
        flushed = filt.flush()
        if flushed:
            yield flushed
        return
    except Exception as exc:
        errors.append(f"openai-compat {openai_url}: {exc}")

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
