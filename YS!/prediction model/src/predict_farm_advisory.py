"""Run the farm advisory chain from location + crop + (manual) weather."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from xgboost import XGBClassifier, XGBRegressor

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))

from paths import (  # noqa: E402
    LOOKUP_CROP,
    LOOKUP_DISTRICT_CROP,
    LOOKUP_LOCATION,
    META_PATH,
    MODELS_DIR,
    PREDICTIONS_DIR,
)
from suitability import category_from_score, compute_suitability  # noqa: E402

LOCATION_KEYS = ["State", "District", "Town_Village"]


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Predict full farm advisory JSON.")
    p.add_argument("--state", required=True)
    p.add_argument("--district", required=True)
    p.add_argument("--town", required=True)
    p.add_argument("--crop", required=True)
    p.add_argument("--temp", type=float, required=True, help="Weather temperature C")
    p.add_argument("--humidity", type=float, required=True, help="Weather humidity %")
    p.add_argument("--rain", type=float, required=True, help="Weather rainfall mm (seasonal/recent)")
    p.add_argument("--acres", type=float, default=None)
    p.add_argument("--season", default=None, help="Rabi / Kharif / Annual; default from crop profile")
    p.add_argument("--year", type=int, default=None)
    p.add_argument("--out", type=Path, default=None)
    return p.parse_args()


def _norm(s: str) -> str:
    text = " ".join(str(s).strip().lower().split())
    for suffix in (" district", " zilla", " state"):
        if text.endswith(suffix):
            text = text[: -len(suffix)].strip()
    return text


def _ci_mask(df: pd.DataFrame, col: str, value: str) -> pd.Series:
    return df[col].astype(str).map(_norm).eq(_norm(value))


def lookup_location(loc: pd.DataFrame, state: str, district: str, town: str) -> tuple[pd.Series, str]:
    town_hit = loc[_ci_mask(loc, "State", state) & _ci_mask(loc, "District", district) & _ci_mask(loc, "Town_Village", town)]
    if len(town_hit):
        return town_hit.iloc[0], "town"
    dist_hit = loc[_ci_mask(loc, "State", state) & _ci_mask(loc, "District", district)]
    if len(dist_hit):
        return _aggregate_rows(dist_hit), "district"
    state_hit = loc[_ci_mask(loc, "State", state)]
    if len(state_hit):
        return _aggregate_rows(state_hit), "state"
    raise KeyError(f"Location not found in lookup: {state} / {district} / {town}")


def _aggregate_rows(rows: pd.DataFrame) -> pd.Series:
    out = {}
    for col in rows.columns:
        if col in LOCATION_KEYS:
            out[col] = rows[col].iloc[0]
        elif pd.api.types.is_numeric_dtype(rows[col]):
            out[col] = rows[col].median()
        else:
            out[col] = rows[col].astype(str).value_counts().index[0]
    return pd.Series(out)


def lookup_crop(crop_df: pd.DataFrame, crop: str) -> pd.Series:
    hit = crop_df[crop_df["Crop"].astype(str).map(_norm).eq(_norm(crop))]
    if hit.empty:
        raise KeyError(f"Crop not found in lookup: {crop}. Known: {crop_df['Crop'].tolist()}")
    return hit.iloc[0]


def lookup_history(hist: pd.DataFrame, state: str, district: str, crop: str) -> pd.Series | None:
    hit = hist[
        _ci_mask(hist, "State", state)
        & _ci_mask(hist, "District", district)
        & hist["Crop"].astype(str).map(_norm).eq(_norm(crop))
    ]
    if len(hit):
        return hit.iloc[0]
    hit = hist[_ci_mask(hist, "State", state) & hist["Crop"].astype(str).map(_norm).eq(_norm(crop))]
    if len(hit):
        num = hit.select_dtypes(include=np.number).median()
        row = hit.iloc[0].copy()
        row.update(num)
        return row
    return None


BUDGET_MODEL_NAMES = ["m2_fertilizer", "m3_n", "m3_p", "m3_k", "m4_budget"]
FULL_MODEL_NAMES = ["m1_suitability", *BUDGET_MODEL_NAMES, "m5_yield"]

# Frontend quick-help crop ids/names → trained lookup crop labels.
CROP_ALIASES = {
    "rice": "Millets",
    "paddy": "Millets",
    "wheat": "Wheat",
    "cotton": "Cotton",
    "maize": "Maize",
    "groundnut": "Ground Nuts",
    "ground nut": "Ground Nuts",
    "ground nuts": "Ground Nuts",
    "mustard": "Oil seeds",
    "oilseed": "Oil seeds",
    "oil seeds": "Oil seeds",
    "sugarcane": "Sugarcane",
    "sugarccane": "Sugarcane",  # legacy typo in older crop_profile rows
    "barley": "Barley",
    "millets": "Millets",
    "millet": "Millets",
    "pulses": "Pulses",
    "tobacco": "Tobacco",
}

# Typical share of total cultivation cost by UI category (sums to 1.0).
DEFAULT_COST_SHARES = {
    "seeds": 0.09,
    "fertilizer": 0.22,
    "irrigation": 0.14,
    "labour": 0.36,
    "pestManagement": 0.11,
    "other": 0.08,
}

CROP_COST_SHARES = {
    "Rice": {"seeds": 0.08, "fertilizer": 0.21, "irrigation": 0.14, "labour": 0.38, "pestManagement": 0.11, "other": 0.08},
    "Wheat": {"seeds": 0.08, "fertilizer": 0.23, "irrigation": 0.10, "labour": 0.40, "pestManagement": 0.09, "other": 0.10},
    "Cotton": {"seeds": 0.10, "fertilizer": 0.19, "irrigation": 0.12, "labour": 0.37, "pestManagement": 0.15, "other": 0.07},
    "Maize": {"seeds": 0.08, "fertilizer": 0.23, "irrigation": 0.12, "labour": 0.39, "pestManagement": 0.10, "other": 0.08},
    "Ground Nuts": {"seeds": 0.18, "fertilizer": 0.15, "irrigation": 0.09, "labour": 0.39, "pestManagement": 0.11, "other": 0.08},
    "Oil seeds": {"seeds": 0.08, "fertilizer": 0.21, "irrigation": 0.10, "labour": 0.40, "pestManagement": 0.12, "other": 0.09},
    "Sugarcane": {"seeds": 0.16, "fertilizer": 0.18, "irrigation": 0.14, "labour": 0.36, "pestManagement": 0.09, "other": 0.07},
    "Millets": {"seeds": 0.08, "fertilizer": 0.21, "irrigation": 0.14, "labour": 0.38, "pestManagement": 0.11, "other": 0.08},
}


def resolve_crop_name(crop: str) -> str:
    key = _norm(crop)
    return CROP_ALIASES.get(key, crop.strip())


def load_models(feature_map: dict, only: list[str] | None = None):
    loaded = {}
    for name in only or FULL_MODEL_NAMES:
        path = MODELS_DIR / f"{name}.json"
        if not path.exists():
            raise FileNotFoundError(f"Missing model {path}. Train first.")
        if name == "m2_fertilizer":
            model = XGBClassifier()
        else:
            model = XGBRegressor()
        model.load_model(path)
        loaded[name] = model
    return loaded


def _round_rupees(value: float) -> int:
    return int(round(float(value)))


def _affordability_status(budget: float, estimated_cost: float) -> str:
    if estimated_cost <= 0:
        return "comfortable"
    if budget < estimated_cost:
        return "shortfall"
    buffer_ratio = (budget - estimated_cost) / estimated_cost
    if buffer_ratio < 0.1:
        return "manageable"
    return "comfortable"


def _breakdown_from_total(total: float, crop_label: str, display_name: str) -> dict[str, int]:
    shares = (
        CROP_COST_SHARES.get(display_name)
        or CROP_COST_SHARES.get(crop_label)
        or DEFAULT_COST_SHARES
    )
    keys = ["seeds", "fertilizer", "irrigation", "labour", "pestManagement", "other"]
    raw = [max(0.0, total * float(shares.get(k, DEFAULT_COST_SHARES[k]))) for k in keys]
    rounded = [_round_rupees(v) for v in raw]
    drift = _round_rupees(total) - sum(rounded)
    rounded[-1] = max(0, rounded[-1] + drift)
    return dict(zip(keys, rounded))


def _percentages_from_breakdown(breakdown: dict[str, int]) -> dict[str, float]:
    keys = ["seeds", "fertilizer", "irrigation", "labour", "pestManagement", "other"]
    total = sum(breakdown[k] for k in keys)
    if total <= 0:
        return {k: 0.0 for k in keys}
    raw = [(breakdown[k] / total) * 100 for k in keys]
    rounded = [round(v, 1) for v in raw]
    drift = round(100 - sum(rounded), 1)
    rounded[-1] = round(rounded[-1] + drift, 1)
    return dict(zip(keys, rounded))


def make_xy_row(row: pd.DataFrame, features: list[str], cat_levels: dict[str, list[str]]) -> pd.DataFrame:
    X = pd.DataFrame([{c: row.iloc[0][c] if c in row.columns else np.nan for c in features}])
    for col in features:
        if col in cat_levels:
            X[col] = pd.Categorical(X[col].astype(str), categories=cat_levels[col])
        else:
            X[col] = pd.to_numeric(X[col], errors="coerce")
    return X


def warnings_from_row(row: pd.Series, suitability_cat: str, reasons: str) -> list[str]:
    warns = []
    if suitability_cat == "Low":
        warns.append("low_crop_suitability")
    extract = str(row.get("Groundwater_Extraction_Category", ""))
    if extract in {"Critical", "Over-Exploited"}:
        warns.append("groundwater_stressed")
    if str(row.get("CurrentSoil_Salinity_Status", "")) == "Saline":
        warns.append("saline_soil")
    if "rainfall_short" in reasons:
        warns.append("rainfall_below_crop_need")
    if "temp_hot" in reasons:
        warns.append("heat_stress_risk")
    return warns


WARNING_PRECAUTIONS = {
    "low_crop_suitability": (
        "This crop may be a poor fit for the selected area — confirm with a local "
        "agriculture officer before buying fertilizer in bulk."
    ),
    "groundwater_stressed": (
        "Groundwater is stressed here — irrigate carefully after fertilizer so nutrients "
        "are not wasted."
    ),
    "saline_soil": "Soil may be saline — prefer split doses and avoid heavy single applications.",
    "rainfall_below_crop_need": (
        "Rainfall looks short of crop need — irrigate lightly after applying fertilizer "
        "so nutrients reach the root zone."
    ),
    "heat_stress_risk": (
        "Heat stress risk — apply fertilizer in cooler hours and irrigate soon after broadcasting."
    ),
}


def _gap_level(gap: float) -> str:
    value = float(gap)
    if value >= 40:
        return "high"
    if value >= 10:
        return "moderate"
    return "low"


def _safe_round(value, digits: int = 2):
    try:
        if value is None or (isinstance(value, float) and np.isnan(value)):
            return None
        return round(float(value), digits)
    except (TypeError, ValueError):
        return None


def build_quick_help(report: dict) -> dict:
    """Shape advisory output for Fertilizer Advice Quick Help UI."""
    fert = report.get("fertilizer") or {}
    gaps = report.get("nutrient_gaps") or {}
    soil = report.get("soil") or {}
    crop_req = report.get("crop_requirements") or {}
    place = (report.get("inputs") or {}).get("location") or {}
    crop = str((report.get("inputs") or {}).get("crop") or "Crop")
    grade = str(fert.get("name") or "Balanced NPK").strip()
    n_kg = fert.get("n_kg_ha")
    p_kg = fert.get("p2o5_kg_ha")
    k_kg = fert.get("k2o_kg_ha")
    place_label = ", ".join(
        part for part in [place.get("town"), place.get("district"), place.get("state")] if part
    )

    def nutrient(
        code: str,
        name: str,
        gap_key: str,
        available_key: str,
        required_key: str,
        dose_key: str,
        dose_label: str,
    ) -> dict:
        gap = gaps.get(gap_key)
        available = soil.get(available_key)
        required = crop_req.get(required_key)
        recommended = fert.get(dose_key)
        level = _gap_level(gap if gap is not None else 0)
        need = "higher" if level == "high" else "moderate" if level == "moderate" else "lower"
        parts = [f"{name} need looks {need} for this field."]
        if available is not None:
            parts.append(f"Local soil available ≈ {float(available):.1f} kg/ha.")
        if required is not None:
            parts.append(f"Crop profile need ≈ {float(required):.1f} kg/ha.")
        if gap is not None:
            gap_v = float(gap)
            if gap_v > 0:
                parts.append(f"Shortfall vs soil ≈ {gap_v:.1f} kg/ha.")
            elif gap_v < 0:
                parts.append(f"Soil surplus vs crop need ≈ {abs(gap_v):.1f} kg/ha.")
            else:
                parts.append("Soil roughly matches crop nutrient need.")
        if recommended is not None:
            parts.append(f"Model {dose_label} dose ≈ {float(recommended):.1f} kg/ha.")
        return {
            "code": code,
            "name": name,
            "level": level,
            "unit": "kg/ha",
            "availableKgHa": _safe_round(available),
            "requiredKgHa": _safe_round(required),
            "gapKgHa": _safe_round(gap),
            "recommendedKgHa": _safe_round(recommended),
            "explanation": " ".join(parts),
        }

    dose_parts = []
    if n_kg is not None:
        dose_parts.append(f"N {float(n_kg):.1f} kg/ha")
    if p_kg is not None:
        dose_parts.append(f"P₂O₅ {float(p_kg):.1f} kg/ha")
    if k_kg is not None:
        dose_parts.append(f"K₂O {float(k_kg):.1f} kg/ha")
    dose = (
        f"{' · '.join(dose_parts)} (model dose)"
        if dose_parts
        else "Follow local agriculture guidance for quantity"
    )

    precautions = [
        f"Do not place urea or strong fertilizer directly on {crop.lower()} seed or young roots.",
        "Irrigate lightly after broadcasting fertilizer so nutrients reach the root zone.",
        "Wear gloves and wash hands after handling fertilizer bags.",
        "Avoid applying fertilizer just before heavy rain that may wash nutrients away.",
        "Confirm final bag quantity with a soil test or local agriculture officer before buying bulk stock.",
    ]
    for code in report.get("warnings") or []:
        text = WARNING_PRECAUTIONS.get(code)
        if text and text not in precautions:
            precautions.append(text)

    suit = (report.get("suitability") or {}).get("category") or "unknown"
    n_dose_text = f"{float(n_kg):.0f} kg/ha" if n_kg is not None else "local dose"

    return {
        "growthStage": "vegetative",
        "placeLabel": place_label or None,
        "summary": (
            f"{crop} in {place_label or 'your field'}: model recommends {grade}. "
            f"Suitability {suit}."
        ),
        "nutrients": [
            nutrient(
                "N",
                "Nitrogen",
                "n",
                "available_n_kg_ha",
                "n_kg_ha",
                "n_kg_ha",
                "N",
            ),
            nutrient(
                "P",
                "Phosphorus",
                "p",
                "available_p_kg_ha",
                "p_kg_ha",
                "p2o5_kg_ha",
                "P₂O₅",
            ),
            nutrient(
                "K",
                "Potassium",
                "k",
                "available_k_kg_ha",
                "k_kg_ha",
                "k2o_kg_ha",
                "K₂O",
            ),
        ],
        "fertilizer": {
            "name": grade if " " in grade else f"Complex fertilizer {grade}",
            "grade": grade,
            "dose": dose,
            "note": (
                f"ICAR reference ≈ N {fert.get('icar_n_kg_ha', '—')} / "
                f"P₂O₅ {fert.get('icar_p2o5_kg_ha', '—')} / "
                f"K₂O {fert.get('icar_k2o_kg_ha', '—')} kg/ha."
            ),
        },
        "timeline": [
            {
                "id": "basal",
                "timing": "At sowing / basal",
                "title": f"Apply basal share of {grade}",
                "description": (
                    "Place phosphorus-rich basal dose near the root zone. Keep fertilizer off the seed."
                ),
                "state": "current",
            },
            {
                "id": "topdress",
                "timing": "In 20–30 days",
                "title": "Top-dress nitrogen if growth is pale",
                "description": (
                    f"Split remaining nitrogen toward the model N dose (~{n_dose_text})."
                ),
                "state": "upcoming",
            },
            {
                "id": "review",
                "timing": "Before flowering / grain fill",
                "title": "Review crop response",
                "description": "Check leaf colour and growth before any further application.",
                "state": "upcoming",
            },
        ],
        "precautions": precautions,
    }


def evaluate_crop(
    *,
    loc_row: pd.Series,
    crop_row: pd.Series,
    hist_row: pd.Series | None,
    state: str,
    district: str,
    town: str,
    loc_level: str,
    season: str,
    year: int,
    acres: float,
    temp: float,
    humidity: float,
    rain: float,
    models: dict,
    fert_encoder,
    feature_map: dict,
    cat_levels: dict,
) -> dict:
    merged = {**loc_row.to_dict()}
    merged.update(
        {
            "State": loc_row.get("State", state),
            "District": loc_row.get("District", district),
            "Town_Village": loc_row.get("Town_Village", town),
            "Crop": crop_row["Crop"],
            "Crop_Season": season,
            "Crop_Category": crop_row.get("Typical_Crop_Category", np.nan),
            "Year": year,
            "Weather_Temperature_C": temp,
            "Weather_Humidity_Percent": humidity,
            "Weather_Rainfall_mm": rain,
            "Required_Nitrogen": crop_row["Required_Nitrogen"],
            "Required_Phosphorus": crop_row["Required_Phosphorus"],
            "Required_Potassium": crop_row["Required_Potassium"],
            "Required_Temperature_C": crop_row["Required_Temperature_C"],
            "Required_Humidity_Percent": crop_row["Required_Humidity_Percent"],
            "Required_pH": crop_row["Required_pH"],
            "Required_Rainfall_mm": crop_row["Required_Rainfall_mm"],
            "ICAR_Standard_N_Dose_kg_per_ha": crop_row["ICAR_Standard_N_Dose_kg_per_ha"],
            "ICAR_Standard_P2O5_Dose_kg_per_ha": crop_row["ICAR_Standard_P2O5_Dose_kg_per_ha"],
            "ICAR_Standard_K2O_Dose_kg_per_ha": crop_row["ICAR_Standard_K2O_Dose_kg_per_ha"],
        }
    )
    if hist_row is not None:
        for c in hist_row.index:
            if c not in LOCATION_KEYS + ["Crop"]:
                merged[c] = hist_row[c]

    merged["Weather_Temp_Gap"] = temp - float(merged["Required_Temperature_C"])
    merged["Weather_Humidity_Gap"] = humidity - float(merged["Required_Humidity_Percent"])
    merged["Weather_Rainfall_Gap"] = rain - float(merged["Required_Rainfall_mm"])
    merged["Derived_N_Gap_required_minus_soiltest"] = float(merged["Required_Nitrogen"]) - float(
        merged.get("CurrentSoil_Available_N_kg_per_ha", 0) or 0
    )
    merged["Derived_P_Gap_required_minus_soiltest"] = float(merged["Required_Phosphorus"]) - float(
        merged.get("CurrentSoil_Available_P_kg_per_ha", 0) or 0
    )
    merged["Derived_K_Gap_required_minus_soiltest"] = float(merged["Required_Potassium"]) - float(
        merged.get("CurrentSoil_Available_K_kg_per_ha", 0) or 0
    )
    merged["Derived_pH_Deviation_current_minus_required"] = float(merged.get("CurrentSoil_pH", np.nan)) - float(
        merged["Required_pH"]
    )
    merged["Derived_Rainfall_Deviation_mm"] = rain - float(merged["Required_Rainfall_mm"])
    merged["CultivationBudget_Land_Area_Acres"] = acres

    row = pd.DataFrame([merged])
    suit_rules = compute_suitability(row).iloc[0]

    X1 = make_xy_row(row, feature_map["m1_suitability"], cat_levels["m1_suitability"])
    suit_score = float(models["m1_suitability"].predict(X1)[0])
    suit_cat = category_from_score(suit_score)

    X2 = make_xy_row(row, feature_map["m2_fertilizer"], cat_levels["m2_fertilizer"])
    fert_idx = int(models["m2_fertilizer"].predict(X2)[0])
    fert_name = str(fert_encoder.inverse_transform([fert_idx])[0])
    row["Fertilizer_Name"] = fert_name

    X3 = make_xy_row(row, feature_map["m3_npk"], cat_levels["m3_npk"])
    n_dose = float(models["m3_n"].predict(X3)[0])
    p_dose = float(models["m3_p"].predict(X3)[0])
    k_dose = float(models["m3_k"].predict(X3)[0])
    row["Fertilizer_Recommended_N_Dose_kg_per_ha"] = n_dose
    row["Fertilizer_Recommended_P2O5_Dose_kg_per_ha"] = p_dose
    row["Fertilizer_Recommended_K2O_Dose_kg_per_ha"] = k_dose

    X4 = make_xy_row(row, feature_map["m4_budget"], cat_levels["m4_budget"])
    cost_acre = float(models["m4_budget"].predict(X4)[0])
    X5 = make_xy_row(row, feature_map["m5_yield"], cat_levels["m5_yield"])
    yield_q = float(models["m5_yield"].predict(X5)[0])

    price = float(crop_row["Typical_Market_Price_INR_per_Quintal"])
    msp = float(crop_row["Typical_MSP_INR_per_Quintal"])
    profit_acre = yield_q * price - cost_acre
    reasons = str(suit_rules["Suitability_Reasons"])

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "inputs": {
            "location": {
                "state": state,
                "district": district,
                "town": town,
                "matched_level": loc_level,
            },
            "crop": str(crop_row["Crop"]),
            "season": str(season),
            "year": year,
            "acres": acres,
            "weather": {
                "temperature_c": temp,
                "humidity_percent": humidity,
                "rainfall_mm": rain,
            },
        },
        "suitability": {
            "score": round(suit_score, 2),
            "category": suit_cat,
            "rule_score": float(suit_rules["Crop_Suitability_Score_0_100"]),
            "reasons": [r for r in reasons.split(";") if r],
        },
        "fertilizer": {
            "name": fert_name,
            "n_kg_ha": round(n_dose, 2),
            "p2o5_kg_ha": round(p_dose, 2),
            "k2o_kg_ha": round(k_dose, 2),
            "icar_n_kg_ha": float(crop_row["ICAR_Standard_N_Dose_kg_per_ha"]),
            "icar_p2o5_kg_ha": float(crop_row["ICAR_Standard_P2O5_Dose_kg_per_ha"]),
            "icar_k2o_kg_ha": float(crop_row["ICAR_Standard_K2O_Dose_kg_per_ha"]),
        },
        "soil": {
            "available_n_kg_ha": _safe_round(merged.get("CurrentSoil_Available_N_kg_per_ha")),
            "available_p_kg_ha": _safe_round(merged.get("CurrentSoil_Available_P_kg_per_ha")),
            "available_k_kg_ha": _safe_round(merged.get("CurrentSoil_Available_K_kg_per_ha")),
            "ph": _safe_round(merged.get("CurrentSoil_pH")),
            "salinity_status": merged.get("CurrentSoil_Salinity_Status"),
        },
        "crop_requirements": {
            "n_kg_ha": _safe_round(merged.get("Required_Nitrogen")),
            "p_kg_ha": _safe_round(merged.get("Required_Phosphorus")),
            "k_kg_ha": _safe_round(merged.get("Required_Potassium")),
        },
        "nutrient_gaps": {
            "n": round(float(merged["Derived_N_Gap_required_minus_soiltest"]), 2),
            "p": round(float(merged["Derived_P_Gap_required_minus_soiltest"]), 2),
            "k": round(float(merged["Derived_K_Gap_required_minus_soiltest"]), 2),
        },
        "budget": {
            "inr_per_acre": round(cost_acre, 2),
            "inr_total": round(cost_acre * acres, 2),
        },
        "yield_q_per_acre": round(yield_q, 3),
        "price": {"market_inr_per_quintal": round(price, 2), "msp_inr_per_quintal": round(msp, 2)},
        "profit_inr_per_acre": round(profit_acre, 2),
        "profit_inr_total": round(profit_acre * acres, 2),
        "groundwater": {
            "depth_m_bgl": merged.get("Groundwater_Depth_m_bgl"),
            "extraction": merged.get("Groundwater_Extraction_Category"),
            "quality": merged.get("Groundwater_Quality"),
        },
        "cnn_health": None,
        "warnings": warnings_from_row(row.iloc[0], suit_cat, reasons),
    }
    return report


def evaluate_budget(
    *,
    loc_row: pd.Series,
    crop_row: pd.Series,
    hist_row: pd.Series | None,
    state: str,
    district: str,
    town: str,
    loc_level: str,
    season: str,
    year: int,
    acres: float,
    temp: float,
    humidity: float,
    rain: float,
    models: dict,
    fert_encoder,
    feature_map: dict,
    cat_levels: dict,
    available_budget: float,
    crop_id: str,
    crop_display_name: str,
    area_input: float,
    unit: str,
) -> dict:
    """Run only fertilizer + budget models (M2→M3→M4) for Quick Help financial support."""
    merged = {**loc_row.to_dict()}
    merged.update(
        {
            "State": loc_row.get("State", state),
            "District": loc_row.get("District", district),
            "Town_Village": loc_row.get("Town_Village", town),
            "Crop": crop_row["Crop"],
            "Crop_Season": season,
            "Crop_Category": crop_row.get("Typical_Crop_Category", np.nan),
            "Year": year,
            "Weather_Temperature_C": temp,
            "Weather_Humidity_Percent": humidity,
            "Weather_Rainfall_mm": rain,
            "Required_Nitrogen": crop_row["Required_Nitrogen"],
            "Required_Phosphorus": crop_row["Required_Phosphorus"],
            "Required_Potassium": crop_row["Required_Potassium"],
            "Required_Temperature_C": crop_row["Required_Temperature_C"],
            "Required_Humidity_Percent": crop_row["Required_Humidity_Percent"],
            "Required_pH": crop_row["Required_pH"],
            "Required_Rainfall_mm": crop_row["Required_Rainfall_mm"],
            "ICAR_Standard_N_Dose_kg_per_ha": crop_row["ICAR_Standard_N_Dose_kg_per_ha"],
            "ICAR_Standard_P2O5_Dose_kg_per_ha": crop_row["ICAR_Standard_P2O5_Dose_kg_per_ha"],
            "ICAR_Standard_K2O_Dose_kg_per_ha": crop_row["ICAR_Standard_K2O_Dose_kg_per_ha"],
        }
    )
    if hist_row is not None:
        for c in hist_row.index:
            if c not in LOCATION_KEYS + ["Crop"]:
                merged[c] = hist_row[c]

    merged["Weather_Temp_Gap"] = temp - float(merged["Required_Temperature_C"])
    merged["Weather_Humidity_Gap"] = humidity - float(merged["Required_Humidity_Percent"])
    merged["Weather_Rainfall_Gap"] = rain - float(merged["Required_Rainfall_mm"])
    merged["Derived_N_Gap_required_minus_soiltest"] = float(merged["Required_Nitrogen"]) - float(
        merged.get("CurrentSoil_Available_N_kg_per_ha", 0) or 0
    )
    merged["Derived_P_Gap_required_minus_soiltest"] = float(merged["Required_Phosphorus"]) - float(
        merged.get("CurrentSoil_Available_P_kg_per_ha", 0) or 0
    )
    merged["Derived_K_Gap_required_minus_soiltest"] = float(merged["Required_Potassium"]) - float(
        merged.get("CurrentSoil_Available_K_kg_per_ha", 0) or 0
    )
    merged["Derived_pH_Deviation_current_minus_required"] = float(merged.get("CurrentSoil_pH", np.nan)) - float(
        merged["Required_pH"]
    )
    merged["Derived_Rainfall_Deviation_mm"] = rain - float(merged["Required_Rainfall_mm"])
    merged["CultivationBudget_Land_Area_Acres"] = acres

    row = pd.DataFrame([merged])

    X2 = make_xy_row(row, feature_map["m2_fertilizer"], cat_levels["m2_fertilizer"])
    fert_idx = int(models["m2_fertilizer"].predict(X2)[0])
    fert_name = str(fert_encoder.inverse_transform([fert_idx])[0])
    row["Fertilizer_Name"] = fert_name

    X3 = make_xy_row(row, feature_map["m3_npk"], cat_levels["m3_npk"])
    n_dose = float(models["m3_n"].predict(X3)[0])
    p_dose = float(models["m3_p"].predict(X3)[0])
    k_dose = float(models["m3_k"].predict(X3)[0])
    row["Fertilizer_Recommended_N_Dose_kg_per_ha"] = n_dose
    row["Fertilizer_Recommended_P2O5_Dose_kg_per_ha"] = p_dose
    row["Fertilizer_Recommended_K2O_Dose_kg_per_ha"] = k_dose

    X4 = make_xy_row(row, feature_map["m4_budget"], cat_levels["m4_budget"])
    cost_acre = float(models["m4_budget"].predict(X4)[0])
    total = _round_rupees(cost_acre * acres)
    budget = _round_rupees(available_budget)
    difference = budget - total
    coverage = 100.0 if total <= 0 else round((budget / total) * 1000) / 10
    breakdown = _breakdown_from_total(total, str(crop_row["Crop"]), crop_display_name)
    status = _affordability_status(budget, total)
    margin_pct = 0.0 if total <= 0 else round((difference / total) * 1000) / 10

    place = f"{merged.get('District', district)}, {merged.get('State', state)}"
    source_label = (
        f"Farm budget model (M4) · {place} · fertilizer {fert_name} · "
        f"₹{_round_rupees(cost_acre):,}/acre"
    )

    return {
        "cropId": crop_id,
        "cropName": crop_display_name,
        "areaInput": area_input,
        "unit": unit,
        "areaAcres": round(acres, 4),
        "budget": budget,
        "breakdown": breakdown,
        "percentages": _percentages_from_breakdown(breakdown),
        "total": total,
        "difference": difference,
        "coveragePercent": coverage,
        "status": status,
        "sourceLabel": source_label,
        "lastUpdated": datetime.now(timezone.utc).date().isoformat(),
        "basis": {
            "model": "m4_budget",
            "models_run": BUDGET_MODEL_NAMES,
            "matched_crop": str(crop_row["Crop"]),
            "location": {
                "state": state,
                "district": district,
                "town": town,
                "matched_level": loc_level,
            },
            "season": str(season),
            "year": year,
            "weather": {
                "temperature_c": temp,
                "humidity_percent": humidity,
                "rainfall_mm": rain,
            },
            "cost_inr_per_acre": round(cost_acre, 2),
            "cost_inr_total": total,
            "available_budget": budget,
            "margin_inr": difference,
            "margin_percent": margin_pct,
            "affordability": status,
            "fertilizer": {
                "name": fert_name,
                "n_kg_ha": round(n_dose, 2),
                "p2o5_kg_ha": round(p_dose, 2),
                "k2o_kg_ha": round(k_dose, 2),
            },
            "groundwater": {
                "depth_m_bgl": merged.get("Groundwater_Depth_m_bgl"),
                "extraction": merged.get("Groundwater_Extraction_Category"),
                "quality": merged.get("Groundwater_Quality"),
            },
            "breakdown_note": (
                "Category shares allocate the predicted total using typical cultivation-cost ratios "
                "for this crop; the total itself comes from the budget model."
            ),
        },
    }


def _load_context(
    *,
    state: str,
    district: str,
    town: str,
    crop: str,
    acres: float | None,
    season: str | None,
    year: int | None,
):
    bundle = joblib.load(META_PATH)
    meta = bundle["meta"]
    fert_encoder = bundle["fertilizer_encoder"]
    feature_map = meta["feature_map"]
    cat_levels = meta["cat_levels"]

    loc = pd.read_csv(LOOKUP_LOCATION)
    crop_df = pd.read_csv(LOOKUP_CROP)
    hist = pd.read_csv(LOOKUP_DISTRICT_CROP)

    model_crop = resolve_crop_name(crop)
    loc_row, loc_level = lookup_location(loc, state, district, town)
    crop_row = lookup_crop(crop_df, model_crop)
    hist_row = lookup_history(hist, state, district, str(crop_row["Crop"]))

    season = season or crop_row.get("Typical_Crop_Season", "Kharif")
    year = year or datetime.now().year
    acres = acres if acres is not None else float(loc_row.get("CultivationBudget_Land_Area_Acres", 1.0))
    return {
        "fert_encoder": fert_encoder,
        "feature_map": feature_map,
        "cat_levels": cat_levels,
        "loc_row": loc_row,
        "loc_level": loc_level,
        "crop_row": crop_row,
        "hist_row": hist_row,
        "season": season,
        "year": year,
        "acres": acres,
    }


def run_budget(
    *,
    state: str,
    district: str,
    town: str,
    crop: str,
    temp: float,
    humidity: float,
    rain: float,
    available_budget: float,
    acres: float | None = None,
    season: str | None = None,
    year: int | None = None,
    crop_id: str | None = None,
    crop_display_name: str | None = None,
    area_input: float | None = None,
    unit: str = "acre",
    save: bool = True,
    out: Path | None = None,
) -> dict:
    """Quick Help financial planner: budget model only (skips suitability/yield/RAG/CNN)."""
    ctx = _load_context(
        state=state,
        district=district,
        town=town,
        crop=crop,
        acres=acres,
        season=season,
        year=year,
    )
    models = load_models(ctx["feature_map"], only=BUDGET_MODEL_NAMES)
    display = crop_display_name or crop
    report = evaluate_budget(
        loc_row=ctx["loc_row"],
        crop_row=ctx["crop_row"],
        hist_row=ctx["hist_row"],
        state=state,
        district=district,
        town=town,
        loc_level=ctx["loc_level"],
        season=ctx["season"],
        year=ctx["year"],
        acres=float(ctx["acres"]),
        temp=temp,
        humidity=humidity,
        rain=rain,
        models=models,
        fert_encoder=ctx["fert_encoder"],
        feature_map=ctx["feature_map"],
        cat_levels=ctx["cat_levels"],
        available_budget=available_budget,
        crop_id=crop_id or _norm(display).replace(" ", "-"),
        crop_display_name=display,
        area_input=float(area_input if area_input is not None else ctx["acres"]),
        unit=unit if unit in {"acre", "hectare"} else "acre",
    )
    if save:
        PREDICTIONS_DIR.mkdir(parents=True, exist_ok=True)
        path = out or PREDICTIONS_DIR / "latest_budget.json"
        path.write_text(json.dumps(report, indent=2, default=str), encoding="utf-8")
        report["_saved_to"] = str(path)
    return report


def run_advisory(
    *,
    state: str,
    district: str,
    town: str,
    crop: str,
    temp: float,
    humidity: float,
    rain: float,
    acres: float | None = None,
    season: str | None = None,
    year: int | None = None,
    save: bool = True,
    out: Path | None = None,
) -> dict:
    """Fusion entrypoint: location + crop + weather -> advisory JSON."""
    ctx = _load_context(
        state=state,
        district=district,
        town=town,
        crop=crop,
        acres=acres,
        season=season,
        year=year,
    )
    models = load_models(ctx["feature_map"])
    report = evaluate_crop(
        loc_row=ctx["loc_row"],
        crop_row=ctx["crop_row"],
        hist_row=ctx["hist_row"],
        state=state,
        district=district,
        town=town,
        loc_level=ctx["loc_level"],
        season=ctx["season"],
        year=ctx["year"],
        acres=float(ctx["acres"]),
        temp=temp,
        humidity=humidity,
        rain=rain,
        models=models,
        fert_encoder=ctx["fert_encoder"],
        feature_map=ctx["feature_map"],
        cat_levels=ctx["cat_levels"],
    )
    report["quick_help"] = build_quick_help(report)
    if save:
        PREDICTIONS_DIR.mkdir(parents=True, exist_ok=True)
        path = out or PREDICTIONS_DIR / "latest_advisory.json"
        path.write_text(json.dumps(report, indent=2, default=str), encoding="utf-8")
        report["_saved_to"] = str(path)
    return report


def main() -> None:
    args = parse_args()
    report = run_advisory(
        state=args.state,
        district=args.district,
        town=args.town,
        crop=args.crop,
        temp=args.temp,
        humidity=args.humidity,
        rain=args.rain,
        acres=args.acres,
        season=args.season,
        year=args.year,
        save=True,
        out=args.out,
    )
    print(json.dumps({k: v for k, v in report.items() if k != "_saved_to"}, indent=2, default=str))
    if report.get("_saved_to"):
        print(f"\nSaved {report['_saved_to']}")


if __name__ == "__main__":
    main()
