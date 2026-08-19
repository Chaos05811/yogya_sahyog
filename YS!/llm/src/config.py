"""LLM service settings (universal root .env)."""

from __future__ import annotations

import sys
from pathlib import Path

LLM_SRC = Path(__file__).resolve().parent
LLM_ROOT = LLM_SRC.parent
YS_ROOT = LLM_ROOT.parent
sys.path.insert(0, str(YS_ROOT))

from main.config import BRAIN_URL, HOST, LLM_MODEL, LLM_PORT, LLM_TIMEOUT_S  # noqa: E402

CLIENT_TIMEOUT_S = max(LLM_TIMEOUT_S, 180.0)
