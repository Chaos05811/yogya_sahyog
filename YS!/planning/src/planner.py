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
    "Harvesting",
    "Transport",
]

# Dropped from planning: Labour, Machinery, Post-harvest
PHOTO_STAGES = ["Sowing", "Fertilizer", "Irrigation", "Weeding", "Pesticides"]

# Share of total farmer budget allocated to each work step (Crop = selection only).
BUDGET_SHARES: dict[str, float] = {
    "Crop": 0.0,
    "Land preparation": 0.12,
    "Seed": 0.10,
    "Seed treatment": 0.02,
    "Sowing": 0.08,
    "Fertilizer": 0.18,
    "Irrigation": 0.12,
    "Weeding": 0.08,
    "Pesticides": 0.10,
    "Harvesting": 0.12,
    "Transport": 0.08,
}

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
    "Harvesting": re.compile(r"\b(already harvest|harvested|cutting done)\b", re.I),
    "Transport": re.compile(r"\b(already (sold|took to mandi|transported)|mandi delivery)\b", re.I),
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


def _fmt_rupees(amount: float | None) -> str:
    if amount is None or amount <= 0:
        return ""
    return f"₹{int(round(amount)):,}"


def _parse_budget_number(budget: str | float | int | None) -> float | None:
    if budget is None or budget == "":
        return None
    if isinstance(budget, (int, float)):
        value = float(budget)
        return value if value >= 100 else None
    return _parse_budget(str(budget))


def _location_label(farm: dict[str, Any]) -> str:
    parts = [
        str(farm.get("town") or "").strip(),
        str(farm.get("district") or "").strip(),
        str(farm.get("state") or "").strip(),
    ]
    return ", ".join(p for p in parts if p) or "your farm location"


def _soil_stats(farm: dict[str, Any], fusion: dict[str, Any] | None) -> str:
    loc = _location_label(farm)
    bits: list[str] = [f"Location soil context: {loc}"]
    soil = None
    if isinstance(fusion, dict):
        soil = fusion.get("soil") or (fusion.get("advisory") or {}).get("soil")
    if isinstance(soil, dict):
        n = soil.get("Available_N") or soil.get("n") or soil.get("N")
        p = soil.get("Available_P") or soil.get("p") or soil.get("P")
        k = soil.get("Available_K") or soil.get("k") or soil.get("K")
        ph = soil.get("pH") or soil.get("ph")
        parts = []
        if n is not None:
            parts.append(f"N {n}")
        if p is not None:
            parts.append(f"P {p}")
        if k is not None:
            parts.append(f"K {k}")
        if ph is not None:
            parts.append(f"pH {ph}")
        if parts:
            bits.append("Soil report — " + ", ".join(parts) + " (kg/ha where applicable)")
    else:
        bits.append("Use local soil test / district soil health card for N-P-K before fertilizing")
    return ". ".join(bits) + "."


def _weather_stats(farm: dict[str, Any]) -> str:
    bits = []
    if farm.get("temp") is not None:
        bits.append(f"temp ~{farm.get('temp')}°C")
    if farm.get("humidity") is not None:
        bits.append(f"humidity ~{farm.get('humidity')}%")
    if farm.get("rain") is not None:
        bits.append(f"rain ~{farm.get('rain')} mm")
    if not bits:
        return "Check local forecast before field work."
    return "Field weather: " + ", ".join(bits) + "."


def _default_basis(title: str, crop: str) -> str:
    crop_l = crop or "this crop"
    defaults = {
        "Crop": f"Choose {crop_l} based on your land, season, and available budget.",
        "Land preparation": f"Prepare the field so {crop_l} roots establish evenly; based on soil type and moisture.",
        "Seed": f"Select certified seed suited to your district and season for {crop_l}.",
        "Seed treatment": f"Protect seed from early disease/pests before sowing {crop_l}.",
        "Sowing": f"Sow at the right time, depth, and spacing for {crop_l} in your season.",
        "Fertilizer": f"Match nutrient dose to soil test and {crop_l} crop need (basal + top dress).",
        "Irrigation": f"Water based on crop stage, soil moisture, and rainfall for {crop_l}.",
        "Weeding": f"Reduce weed competition in early growth of {crop_l}.",
        "Pesticides": f"Scout first; spray only when pest/disease pressure justifies it for {crop_l}.",
        "Harvesting": f"Harvest {crop_l} at maturity for grain/pod quality and yield.",
        "Transport": f"Move produce to mandi or buyer with minimal loss after harvest.",
    }
    return defaults.get(title, f"{title} for {crop_l}.")


def _default_stats(title: str, crop: str, farm: dict[str, Any], fusion: dict[str, Any] | None) -> str:
    acres = farm.get("acres")
    acre_txt = f"{acres} acre(s)" if acres not in (None, "") else "your acreage"
    loc = _location_label(farm)
    if title == "Crop":
        season = str(farm.get("season") or "").strip() or "current season"
        return f"Crop: {crop or 'TBD'} · Season: {season} · Area: {acre_txt} · Place: {loc}."
    if title == "Land preparation":
        return _soil_stats(farm, fusion) + " " + _weather_stats(farm)
    if title == "Seed":
        return f"Need certified seed for {crop or 'crop'} covering {acre_txt}. Prefer variety recommended for {loc}."
    if title == "Seed treatment":
        return f"Treat seed with recommended fungicide/bio-culture before sowing {crop or 'crop'}."
    if title == "Sowing":
        return f"Target timely sowing for {crop or 'crop'} on {acre_txt}. Align with moisture and local calendar."
    if title == "Fertilizer":
        fert = None
        if isinstance(fusion, dict):
            fert = fusion.get("fertilizer") or (fusion.get("advisory") or {}).get("fertilizer")
        if isinstance(fert, dict) and fert:
            bits = [f"{k}: {v}" for k, v in list(fert.items())[:6] if v not in (None, "")]
            if bits:
                return "Fertilizer advisory — " + "; ".join(bits) + f". Area: {acre_txt}."
        return _soil_stats(farm, fusion) + f" Dose for {crop or 'crop'} on {acre_txt}."
    if title == "Irrigation":
        return _weather_stats(farm) + f" Schedule irrigations by {crop or 'crop'} stage on {acre_txt}."
    if title == "Weeding":
        return f"First weeding after establishment; keep {crop or 'crop'} free of early weeds on {acre_txt}."
    if title == "Pesticides":
        cond = ""
        if isinstance(fusion, dict) and fusion.get("condition"):
            cond = f" Recent field note: {fusion.get('condition')}."
        return f"Scout weekly; spray only if threshold crossed for {crop or 'crop'}.{cond}"
    if title == "Harvesting":
        return f"Harvest when {crop or 'crop'} reaches maturity for {acre_txt}; dry as needed before storage."
    if title == "Transport":
        return f"Plan bags, vehicle, and mandi trip from {loc} after harvest."
    return f"{title} requirements for {crop or 'crop'} on {acre_txt}."


def _step_budget(
    title: str,
    total: float | None,
    overrides: dict[str, Any] | None,
) -> tuple[str, float | None]:
    overrides = overrides or {}
    raw = overrides.get(title)
    if raw not in (None, ""):
        try:
            amount = float(str(raw).replace(",", "").replace("₹", "").strip())
            return _fmt_rupees(amount), amount
        except (TypeError, ValueError):
            text = str(raw).strip()
            if text:
                return text if text.startswith("₹") else f"₹{text}", None
    share = BUDGET_SHARES.get(title, 0.0)
    if total and share > 0:
        amount = total * share
        return _fmt_rupees(amount), amount
    if title == "Crop":
        return "—", None
    return "Estimate pending", None


def _default_steps(
    crop: str,
    done_titles: list[str],
    details: dict[str, str] | None = None,
    *,
    farm: dict[str, Any] | None = None,
    fusion: dict[str, Any] | None = None,
    total_budget: float | None = None,
    step_budgets: dict[str, Any] | None = None,
    step_basis: dict[str, str] | None = None,
    step_stats: dict[str, str] | None = None,
) -> list[dict[str, Any]]:
    details = details or {}
    step_basis = step_basis or {}
    step_stats = step_stats or {}
    farm = farm or {}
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
        basis = (step_basis.get(title) or _default_basis(title, crop)).strip()
        stats = (step_stats.get(title) or _default_stats(title, crop, farm, fusion)).strip()
        detail = (details.get(title) or basis).strip()
        budget_label, budget_num = _step_budget(title, total_budget, step_budgets)
        value = crop if title == "Crop" else (budget_label if budget_label not in {"", "—"} else "")
        steps.append(
            {
                "id": _slug(title),
                "title": title,
                "status": status,
                "detail": detail,
                "basis": basis,
                "stats": stats,
                "budget_estimate": budget_label,
                "budget_amount": budget_num,
                "value": value,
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
Allowed steps only (do NOT include Labour, Machinery, or Post-harvest): {STEP_TITLES}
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
  "step_details": {{"Sowing": "one short practical note", "Fertilizer": "one short practical note"}},
  "step_basis": {{"Land preparation": "why this step / on what basis", "Fertilizer": "based on soil and crop need"}},
  "step_stats": {{"Land preparation": "soil/location stats", "Fertilizer": "N-P-K or dose stats"}},
  "step_budgets": {{"Seed": "3200", "Fertilizer": "6400"}},
  "reason": "why those steps are already done"
}}

Rules:
- already_done must be a contiguous prefix of: {STEP_TITLES}
- Only mark a step done if the farmer clearly said they finished it (or Crop if crop is known).
- Prefer the farmer budget when provided.
- step_details / step_basis / step_stats: short (1 sentence each) for EVERY step in the list.
- step_budgets: estimate rupees per step that sum roughly to the farmer budget (omit Crop).
- For Land preparation and Fertilizer, mention location soil / soil-test basis when possible.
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
            "step_basis": {},
            "step_stats": {},
            "step_budgets": {},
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

    def _str_map(key: str) -> dict[str, str]:
        raw_map = parsed.get(key) if isinstance(parsed.get(key), dict) else {}
        return {str(k): str(v) for k, v in raw_map.items() if v not in (None, "")}

    details = _str_map("step_details")
    basis_map = _str_map("step_basis")
    stats_map = _str_map("step_stats")
    budgets_raw = parsed.get("step_budgets") if isinstance(parsed.get("step_budgets"), dict) else {}
    total_budget = _parse_budget_number(parsed.get("budget") or budget)

    steps = _default_steps(
        crop,
        contiguous,
        details,
        farm=farm,
        fusion=fusion_summary if isinstance(fusion_summary, dict) else None,
        total_budget=total_budget,
        step_budgets=budgets_raw,
        step_basis=basis_map,
        step_stats=stats_map,
    )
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
