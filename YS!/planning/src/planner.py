"""Build a structured crop plan from chat context + farm fields."""

from __future__ import annotations

import json
import re
from typing import Any

from main.llm_client import generate, parse_json_object

STEP_TITLES = [
    "Crop",
    "Land preparation",
    "Seed",
    "Seed treatment",
    "Sowing",
    "Fertilizer",
    "Irrigation",
    "Weeding",
    "Pesticides",
    "Labour",
    "Machinery",
    "Harvesting",
    "Post-harvest",
    "Transport",
]

PHOTO_STAGES = ["Sowing", "Fertilizer", "Irrigation", "Weeding", "Pesticides"]

DONE_HINTS = {
    "Crop": re.compile(r"\b(chose|chosen|selected|decided on)\b.*\b(crop|wheat|rice|cotton|maize)\b", re.I),
    "Land preparation": re.compile(r"\b(plough|plow|land prepar|tilled|levelled|leveled)\b", re.I),
    "Seed": re.compile(r"\b(bought seed|got seed|seed purchased|have seed)\b", re.I),
    "Seed treatment": re.compile(r"\b(seed treat|treated seed|fungicide on seed)\b", re.I),
    "Sowing": re.compile(r"\b(already sow|sowed|sown|planted|seeding done)\b", re.I),
    "Fertilizer": re.compile(r"\b(already (applied|gave|put).{0,20}fertiliz|basal dose done|fertilizer applied)\b", re.I),
    "Irrigation": re.compile(r"\b(already irrigat|irrigated|gave water|first irrigation done)\b", re.I),
    "Weeding": re.compile(r"\b(already weed|weeding done|weeded)\b", re.I),
    "Pesticides": re.compile(r"\b(already spray|sprayed|pesticide applied)\b", re.I),
}

SYSTEM = (
    "You build crop plans for Indian farmers. Reply with JSON only. No markdown."
)


def _slug(title: str) -> str:
    return title.lower().replace(" ", "-")


def _history_text(history: list[dict[str, Any]] | None) -> str:
    if not history:
        return ""
    return " ".join(str(t.get("content") or "") for t in history)


def _format_history(history: list[dict[str, Any]] | None) -> str:
    if not history:
        return "(none)"
    lines = []
    for turn in history[-16:]:
        role = str(turn.get("role") or "user").strip()
        content = str(turn.get("content") or "").strip().replace("\n", " ")
        if content:
            lines.append(f"- {role}: {content[:500]}")
    return "\n".join(lines) if lines else "(none)"


def _heuristic_done(history: list[dict[str, Any]] | None, crop: str) -> list[str]:
    text = _history_text(history)
    furthest = -1
    if crop:
        furthest = 0  # Crop
    for title, pattern in DONE_HINTS.items():
        if pattern.search(text):
            try:
                furthest = max(furthest, STEP_TITLES.index(title))
            except ValueError:
                continue
    if furthest < 0:
        return []
    return list(STEP_TITLES[: furthest + 1])


def _default_steps(
    crop: str,
    done_titles: list[str],
    details: dict[str, str] | None = None,
) -> list[dict[str, Any]]:
    details = details or {}
    done_set = set(done_titles)
    current: str | None = None
    for title in STEP_TITLES:
        if title not in done_set:
            current = title
            break
    steps = []
    for title in STEP_TITLES:
        if title in done_set:
            status = "done"
        elif title == current:
            status = "current"
        else:
            status = "upcoming"
        detail = details.get(title) or (
            f"{crop} — {title.lower()}." if crop else f"{title} for your farm."
        )
        steps.append(
            {
                "id": _slug(title),
                "title": title,
                "status": status,
                "detail": detail if status != "upcoming" else "",
                "value": crop if title == "Crop" else "",
            }
        )
    return steps


BUDGET_AMOUNT = re.compile(
    r"(?:₹|rs\.?\s*|inr\s*)?(\d{1,3}(?:,\d{3})+|\d{4,8}|\d+(?:\.\d+)?)\s*"
    r"(k|thousand|lakh|lac|लाख|લાખ)?\b",
    re.I,
)


def _parse_budget(text: str) -> float | None:
    q = (text or "").strip()
    if not q:
        return None
    pure = re.fullmatch(r"\s*(?:₹|rs\.?\s*|inr\s*)?(\d{1,3}(?:,\d{3})+|\d{3,8})\s*", q, re.I)
    if pure:
        try:
            return float(pure.group(1).replace(",", ""))
        except ValueError:
            return None
    match = BUDGET_AMOUNT.search(q)
    if not match:
        return None
    raw = match.group(1).replace(",", "")
    try:
        value = float(raw)
    except ValueError:
        return None
    unit = (match.group(2) or "").lower()
    if unit in {"k", "thousand"}:
        value *= 1000
    elif unit in {"lakh", "lac", "लाख", "લાખ"}:
        value *= 100000
    if value < 100:
        return None
    return value


def _budget_from_history(history: list[dict[str, Any]] | None, farm: dict[str, Any]) -> str:
    farm_budget = farm.get("budget")
    if farm_budget not in (None, ""):
        try:
            return str(int(float(farm_budget)))
        except (TypeError, ValueError):
            return str(farm_budget)
    if not history:
        return ""
    for turn in reversed(history):
        role = str(turn.get("role") or "").lower()
        if role not in {"user", "farmer"}:
            continue
        amount = _parse_budget(str(turn.get("content") or ""))
        if amount is not None:
            return str(int(amount))
    return ""


def _build_prompt(
    *,
    farm: dict[str, Any],
    history: list[dict[str, Any]] | None,
    fusion_summary: dict[str, Any] | None,
    done_hint: list[str],
    budget: str,
) -> str:
    return f"""Create a practical crop plan from this farmer chat and farm context.

Farm fields: {json.dumps(farm, ensure_ascii=False, default=str)}
Farmer available budget (rupees): {budget or "(not given — still build plan but note budget is missing)"}
Fusion hints (may be empty): {json.dumps(fusion_summary or {{}}, ensure_ascii=False, default=str)}
Heuristic already-done steps (use unless chat clearly contradicts): {done_hint}
Conversation:
{_format_history(history)}

Return JSON with this exact shape:
{{
  "title": "short plan title",
  "description": "2-3 sentence plan summary in plain English",
  "crop": "crop name",
  "season": "Kharif or Rabi or empty",
  "budget": "farmer budget as number string if known",
  "already_done": ["Crop", "Sowing"],
  "step_details": {{"Sowing": "short detail", "Fertilizer": "short detail"}},
  "reason": "why those steps are already done"
}}

Rules:
- already_done must be a contiguous prefix of: {STEP_TITLES}
- Only mark a step done if the farmer clearly said they finished it (or Crop if crop is known).
- Prefer the farmer budget when provided.
- step_details: brief practical notes for done and current steps.
- JSON only.
"""


def plan_from_context(
    *,
    conversation_history: list[dict[str, Any]] | None = None,
    farm: dict[str, Any] | None = None,
    fusion_summary: dict[str, Any] | None = None,
) -> dict[str, Any]:
    farm = {k: v for k, v in (farm or {}).items() if v not in (None, "")}
    crop = str(farm.get("crop") or (fusion_summary or {}).get("crop") or "").strip()
    done_hint = _heuristic_done(conversation_history, crop)
    budget = _budget_from_history(conversation_history, farm)

    parsed: dict[str, Any] = {}
    try:
        raw = generate(
            _build_prompt(
                farm=farm,
                history=conversation_history,
                fusion_summary=fusion_summary,
                done_hint=done_hint,
                budget=budget,
            ),
            system=SYSTEM,
            temperature=0.2,
        )
        parsed = parse_json_object(raw)
    except Exception as exc:
        parsed = {
            "title": f"{crop or 'Crop'} plan",
            "description": "Plan built from your farm chat. Follow the next open step on your field.",
            "crop": crop,
            "season": farm.get("season") or "",
            "budget": budget,
            "already_done": done_hint,
            "step_details": {},
            "reason": f"fallback_planner: {exc}",
        }

    crop = str(parsed.get("crop") or crop or "Crop").strip() or "Crop"
    already = parsed.get("already_done") or done_hint
    if isinstance(already, str):
        already = [already]
    if not isinstance(already, list):
        already = done_hint

    title_map = {t.lower(): t for t in STEP_TITLES}
    done_set = set()
    for item in already:
        key = title_map.get(str(item).strip().lower())
        if key:
            done_set.add(key)
    if crop:
        done_set.add("Crop")

    contiguous: list[str] = []
    for title in STEP_TITLES:
        if title in done_set:
            contiguous.append(title)
        else:
            break
    if not contiguous and crop:
        contiguous = ["Crop"]

    details_raw = parsed.get("step_details") if isinstance(parsed.get("step_details"), dict) else {}
    details = {str(k): str(v) for k, v in details_raw.items() if v}
    steps = _default_steps(crop, contiguous, details)
    done_count = sum(1 for s in steps if s["status"] == "done")
    current = next((s["title"] for s in steps if s["status"] == "current"), None)

    stage_progress = {
        "done_count": done_count,
        "current_step": current,
        "steps": [s["title"] for s in steps],
        "milestones": steps,
        "photo_stages": [_slug(t) for t in PHOTO_STAGES],
    }

    season = str(parsed.get("season") or farm.get("season") or "").strip()
    plan_budget = str(parsed.get("budget") or budget or "").strip()
    title = str(parsed.get("title") or f"{crop} plan").strip()
    description = str(
        parsed.get("description")
        or f"Working plan for {crop}. Current focus: {current or 'complete remaining steps'}."
    ).strip()
    if plan_budget and "budget" not in description.lower():
        description = f"{description} Available budget about ₹{plan_budget}."

    return {
        "title": title,
        "description": description,
        "crop": crop,
        "season": season,
        "budget": plan_budget,
        "stage_progress": stage_progress,
        "already_done_reason": str(parsed.get("reason") or ""),
        "photo_stages": [_slug(t) for t in PHOTO_STAGES],
        "via": "planning",
    }
