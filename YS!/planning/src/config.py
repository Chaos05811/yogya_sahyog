"""Planning service settings."""

from __future__ import annotations

import sys
from pathlib import Path

PLANNING_SRC = Path(__file__).resolve().parent
PLANNING_ROOT = PLANNING_SRC.parent
YS_ROOT = PLANNING_ROOT.parent
sys.path.insert(0, str(YS_ROOT))

from main.config import HOST, LLM_MODEL, LLM_TIMEOUT_S, PLANNING_PORT  # noqa: E402

CLIENT_TIMEOUT_S = max(LLM_TIMEOUT_S, 180.0)
