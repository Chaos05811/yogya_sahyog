"""Call the local LLM using the shared client (universal root .env)."""

from __future__ import annotations

import sys
from pathlib import Path

YS_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(YS_ROOT))

from main.llm_client import generate, strip_think  # noqa: F401,E402
