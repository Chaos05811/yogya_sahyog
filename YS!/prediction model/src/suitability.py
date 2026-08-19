"""Agronomic suitability score, category, and reason flags."""

from __future__ import annotations

import numpy as np
import pandas as pd

HIGH_CUT = 70.0
MEDIUM_CUT = 45.0


def compute_suitability(df: pd.DataFrame) -> pd.DataFrame:
    temp_match = np.clip(
        1.0 - np.abs(df["Weather_Temperature_C"] - df["Required_Temperature_C"]) / 8.0,
        0.0,
        1.0,
    )
    hum_match = np.clip(
        1.0 - np.abs(df["Weather_Humidity_Percent"] - df["Required_Humidity_Percent"]) / 25.0,
        0.0,
        1.0,
    )
    rain_den = np.maximum(df["Required_Rainfall_mm"] * 0.6, 50.0)
    rain_match = np.clip(
        1.0 - np.abs(df["Weather_Rainfall_mm"] - df["Required_Rainfall_mm"]) / rain_den,
        0.0,
        1.0,
    )
    ph_match = np.clip(
        1.0 - np.abs(df["CurrentSoil_pH"] - df["Required_pH"]) / 1.4,
        0.0,
        1.0,
    )
    fert_match = np.clip(df["CurrentSoil_Fertility_Score_0_100"] / 100.0, 0.0, 1.0)

    sal = df["CurrentSoil_Salinity_Status"].astype(str)
    sal_pen = np.where(sal.eq("Saline"), 18.0, np.where(sal.eq("Slightly Saline"), 8.0, 0.0))

    score = (
        100.0
        * (
            0.22 * temp_match
            + 0.12 * hum_match
            + 0.22 * rain_match
            + 0.18 * ph_match
            + 0.16 * fert_match
            + 0.10
        )
        - sal_pen
    )
    score = np.clip(score, 0.0, 100.0)

    category = np.where(score >= HIGH_CUT, "High", np.where(score >= MEDIUM_CUT, "Medium", "Low"))

    reasons = []
    w_temp = df["Weather_Temperature_C"].to_numpy()
    req_temp = df["Required_Temperature_C"].to_numpy()
    w_rain = df["Weather_Rainfall_mm"].to_numpy()
    req_rain = df["Required_Rainfall_mm"].to_numpy()
    cur_ph = df["CurrentSoil_pH"].to_numpy()
    req_ph = df["Required_pH"].to_numpy()
    fert = df["CurrentSoil_Fertility_Score_0_100"].to_numpy()
    for i in range(len(df)):
        flags = []
        if w_temp[i] > req_temp[i] + 5:
            flags.append("temp_hot")
        elif w_temp[i] < req_temp[i] - 5:
            flags.append("temp_cold")
        if w_rain[i] < req_rain[i] * 0.6:
            flags.append("rainfall_short")
        elif w_rain[i] > req_rain[i] * 1.5:
            flags.append("rainfall_excess")
        if cur_ph[i] < req_ph[i] - 0.7:
            flags.append("ph_acidic")
        elif cur_ph[i] > req_ph[i] + 0.7:
            flags.append("ph_alkaline")
        if sal.iloc[i] == "Saline":
            flags.append("salinity_stress")
        elif sal.iloc[i] == "Slightly Saline":
            flags.append("salinity_mild")
        if fert[i] < 40:
            flags.append("low_fertility")
        reasons.append(";".join(flags) if flags else "ok")

    out = pd.DataFrame(index=df.index)
    out["Crop_Suitability_Score_0_100"] = np.round(score, 2)
    out["Crop_Suitability_Category"] = category
    out["Suitability_Reasons"] = reasons
    return out


def category_from_score(score: float) -> str:
    if score >= HIGH_CUT:
        return "High"
    if score >= MEDIUM_CUT:
        return "Medium"
    return "Low"
