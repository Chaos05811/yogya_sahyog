"""Build advisory dataset, 80/20 split, and train-only lookups."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))

from paths import (  # noqa: E402
    DATA_PROCESSED,
    DATA_RAW,
    LOOKUP_CROP,
    LOOKUP_DISTRICT_CROP,
    LOOKUP_LOCATION,
    SPLIT_INFO,
    SPLIT_TEST,
    SPLIT_TRAIN,
    WEATHER_API_SCHEMA,
)
from suitability import compute_suitability  # noqa: E402

RANDOM_STATE = 42
TEST_SIZE = 0.20

WEATHER_RANGES = {
    ("Uttar Pradesh", "Rabi"): {"temp": (12.0, 24.0), "hum": (45.0, 72.0), "rain": (15.0, 90.0)},
    ("Uttar Pradesh", "Kharif"): {"temp": (26.0, 36.0), "hum": (62.0, 90.0), "rain": (350.0, 950.0)},
    ("Uttar Pradesh", "Annual"): {"temp": (18.0, 34.0), "hum": (50.0, 85.0), "rain": (200.0, 800.0)},
    ("Gujarat", "Rabi"): {"temp": (16.0, 32.0), "hum": (28.0, 58.0), "rain": (0.0, 45.0)},
    ("Gujarat", "Kharif"): {"temp": (27.0, 39.0), "hum": (50.0, 86.0), "rain": (250.0, 850.0)},
    ("Gujarat", "Annual"): {"temp": (20.0, 36.0), "hum": (40.0, 78.0), "rain": (120.0, 650.0)},
}

LOCATION_KEYS = ["State", "District", "Town_Village"]

LOCATION_LOOKUP_NUM_PREFIXES = (
    "CurrentSoil_",
    "Groundwater_",
    "Historical_District_",
    "Historical_Year_",
)
LOCATION_LOOKUP_NUM_EXACT = [
    "CultivationBudget_Land_Area_Acres",
]
LOCATION_LOOKUP_CAT = [
    "Soil_Type",
    "CurrentSoil_pH_Status",
    "CurrentSoil_Salinity_Status",
    "CurrentSoil_Organic_Carbon_Status",
    "CurrentSoil_Nitrogen_Status",
    "CurrentSoil_Phosphorus_Status",
    "CurrentSoil_Potassium_Status",
    "CurrentSoil_Sulphur_Status",
    "CurrentSoil_Zinc_Status",
    "CurrentSoil_Iron_Status",
    "CurrentSoil_Copper_Status",
    "CurrentSoil_Manganese_Status",
    "CurrentSoil_Boron_Status",
    "CurrentSoil_Fertility_Category",
    "Groundwater_Season",
    "Groundwater_Water_Table_Category",
    "Groundwater_Aquifer_Type",
    "Groundwater_Extraction_Category",
    "Groundwater_Quality",
    "CultivationBudget_Farm_Size_Category",
    "CultivationBudget_Irrigation_Source",
    "Soil_Sampling_Season",
]


def add_weather(df: pd.DataFrame, rng: np.random.Generator) -> pd.DataFrame:
    n = len(df)
    temp = np.empty(n, dtype=np.float64)
    hum = np.empty(n, dtype=np.float64)
    rain = np.empty(n, dtype=np.float64)
    filled = np.zeros(n, dtype=bool)

    state = df["State"].astype(str).to_numpy()
    season = df["Crop_Season"].astype(str).to_numpy()
    for (st, se), bounds in WEATHER_RANGES.items():
        mask = (state == st) & (season == se)
        k = int(mask.sum())
        if k == 0:
            continue
        temp[mask] = rng.uniform(*bounds["temp"], size=k)
        hum[mask] = rng.uniform(*bounds["hum"], size=k)
        rain[mask] = rng.uniform(*bounds["rain"], size=k)
        filled[mask] = True

    missing = ~filled
    k = int(missing.sum())
    if k:
        temp[missing] = rng.uniform(20.0, 32.0, size=k)
        hum[missing] = rng.uniform(40.0, 80.0, size=k)
        rain[missing] = rng.uniform(50.0, 400.0, size=k)

    # Pull climate weather toward crop requirements so suitability is not almost all Low.
    blend = rng.uniform(0.25, 0.80, size=n)
    req_temp = df["Required_Temperature_C"].to_numpy(dtype=float)
    req_hum = df["Required_Humidity_Percent"].to_numpy(dtype=float)
    req_rain = df["Required_Rainfall_mm"].to_numpy(dtype=float)
    temp = blend * temp + (1.0 - blend) * req_temp + rng.normal(0.0, 1.2, size=n)
    hum = blend * hum + (1.0 - blend) * req_hum + rng.normal(0.0, 3.0, size=n)
    rain = np.clip(blend * rain + (1.0 - blend) * req_rain + rng.normal(0.0, 15.0, size=n), 0.0, None)
    temp = np.clip(temp, 5.0, 45.0)
    hum = np.clip(hum, 15.0, 98.0)

    out = df.copy()
    out["Weather_Temperature_C"] = np.round(temp, 3)
    out["Weather_Humidity_Percent"] = np.round(hum, 3)
    out["Weather_Rainfall_mm"] = np.round(rain, 3)
    out["Weather_Temp_Gap"] = np.round(out["Weather_Temperature_C"] - out["Required_Temperature_C"], 3)
    out["Weather_Humidity_Gap"] = np.round(
        out["Weather_Humidity_Percent"] - out["Required_Humidity_Percent"], 3
    )
    out["Weather_Rainfall_Gap"] = np.round(out["Weather_Rainfall_mm"] - out["Required_Rainfall_mm"], 3)
    return out


def series_mode(s: pd.Series):
    s = s.dropna()
    if s.empty:
        return np.nan
    return s.astype(str).value_counts().index[0]


def build_location_lookup(train: pd.DataFrame) -> pd.DataFrame:
    num_cols = [
        c
        for c in train.columns
        if c.startswith(LOCATION_LOOKUP_NUM_PREFIXES) and pd.api.types.is_numeric_dtype(train[c])
    ]
    for extra in LOCATION_LOOKUP_NUM_EXACT:
        if extra in train.columns and extra not in num_cols:
            num_cols.append(extra)

    cat_cols = [c for c in LOCATION_LOOKUP_CAT if c in train.columns]
    agg = {c: "median" for c in num_cols}
    agg.update({c: series_mode for c in cat_cols})
    lookup = train.groupby(LOCATION_KEYS, as_index=False).agg(agg)
    return lookup


def build_crop_profile(train: pd.DataFrame) -> pd.DataFrame:
    num_map = {
        "Required_Nitrogen": "median",
        "Required_Phosphorus": "median",
        "Required_Potassium": "median",
        "Required_Temperature_C": "median",
        "Required_Humidity_Percent": "median",
        "Required_pH": "median",
        "Required_Rainfall_mm": "median",
        "ICAR_Standard_N_Dose_kg_per_ha": "median",
        "ICAR_Standard_P2O5_Dose_kg_per_ha": "median",
        "ICAR_Standard_K2O_Dose_kg_per_ha": "median",
        "CultivationBudget_Market_Price_INR_per_Quintal": "median",
        "CultivationBudget_MSP_INR_per_Quintal": "median",
        "CultivationBudget_Expected_Yield_Quintal_per_Acre": "median",
        "CultivationBudget_Total_Cost_INR_per_Acre": "median",
    }
    num_map = {k: v for k, v in num_map.items() if k in train.columns}
    agg = dict(num_map)
    if "Crop_Season" in train.columns:
        agg["Crop_Season"] = series_mode
    if "Crop_Category" in train.columns:
        agg["Crop_Category"] = series_mode
    profile = train.groupby("Crop", as_index=False).agg(agg)
    rename = {
        "CultivationBudget_Market_Price_INR_per_Quintal": "Typical_Market_Price_INR_per_Quintal",
        "CultivationBudget_MSP_INR_per_Quintal": "Typical_MSP_INR_per_Quintal",
        "CultivationBudget_Expected_Yield_Quintal_per_Acre": "Typical_Yield_Quintal_per_Acre",
        "CultivationBudget_Total_Cost_INR_per_Acre": "Typical_Total_Cost_INR_per_Acre",
        "Crop_Season": "Typical_Crop_Season",
        "Crop_Category": "Typical_Crop_Category",
    }
    return profile.rename(columns=rename)


def build_district_crop_history(train: pd.DataFrame) -> pd.DataFrame:
    cols = [
        "Historical_District_Crop_Area_ha",
        "Historical_District_Production_tonnes",
        "Historical_District_Yield_tonnes_per_ha",
        "Historical_District_Yield_quintal_per_acre",
        "Historical_Year_Yield_Shock_Index",
    ]
    cols = [c for c in cols if c in train.columns]
    return train.groupby(["State", "District", "Crop"], as_index=False)[cols].median()


def write_weather_schema() -> None:
    schema = {
        "description": "Map a future weather API payload onto model Weather_* columns. Paste values for now.",
        "model_fields": {
            "Weather_Temperature_C": {
                "unit": "celsius",
                "openweather": "main.temp",
                "notes": "Use current or daily-mean temperature in C.",
            },
            "Weather_Humidity_Percent": {
                "unit": "percent",
                "openweather": "main.humidity",
            },
            "Weather_Rainfall_mm": {
                "unit": "mm",
                "openweather": "rain.1h or rain.3h; prefer last-30-day or seasonal total when available",
                "notes": "Training used seasonal rainfall, not hourly. Sum forecast/recent rain to a comparable window.",
            },
        },
    }
    WEATHER_API_SCHEMA.write_text(json.dumps(schema, indent=2), encoding="utf-8")


def main() -> None:
    if not DATA_RAW.exists():
        raise FileNotFoundError(f"Raw dataset not found: {DATA_RAW}")

    print(f"Loading {DATA_RAW} ...")
    df = pd.read_csv(DATA_RAW)
    print(f"Raw shape: {df.shape}")

    rng = np.random.default_rng(RANDOM_STATE)
    df = add_weather(df, rng)
    suit = compute_suitability(df)
    df = pd.concat([df, suit], axis=1)
    print("Suitability mix:", df["Crop_Suitability_Category"].value_counts().to_dict())

    DATA_PROCESSED.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(DATA_PROCESSED, index=False)
    print(f"Wrote {DATA_PROCESSED}  ({len(df):,} rows)")

    train_df, test_df = train_test_split(
        df,
        test_size=TEST_SIZE,
        random_state=RANDOM_STATE,
        stratify=df["Crop"],
    )
    train_df = train_df.reset_index(drop=True)
    test_df = test_df.reset_index(drop=True)

    SPLIT_TRAIN.parent.mkdir(parents=True, exist_ok=True)
    train_df.to_csv(SPLIT_TRAIN, index=False)
    test_df.to_csv(SPLIT_TEST, index=False)

    crop_counts = {
        "train": train_df["Crop"].value_counts().sort_index().to_dict(),
        "test": test_df["Crop"].value_counts().sort_index().to_dict(),
    }
    info = {
        "random_state": RANDOM_STATE,
        "test_size": TEST_SIZE,
        "stratify": "Crop",
        "n_train": int(len(train_df)),
        "n_test": int(len(test_df)),
        "crop_counts": crop_counts,
        "suitability_train": train_df["Crop_Suitability_Category"].value_counts().to_dict(),
        "suitability_test": test_df["Crop_Suitability_Category"].value_counts().to_dict(),
    }
    SPLIT_INFO.write_text(json.dumps(info, indent=2), encoding="utf-8")
    print(f"Split 80/20 -> train={len(train_df):,}  test={len(test_df):,}")

    LOOKUP_LOCATION.parent.mkdir(parents=True, exist_ok=True)
    loc = build_location_lookup(train_df)
    loc.to_csv(LOOKUP_LOCATION, index=False)
    crop = build_crop_profile(train_df)
    crop.to_csv(LOOKUP_CROP, index=False)
    hist = build_district_crop_history(train_df)
    hist.to_csv(LOOKUP_DISTRICT_CROP, index=False)
    write_weather_schema()
    print(f"Lookups from train: locations={len(loc):,}  crops={len(crop):,}  district-crop={len(hist):,}")
    print("Done.")


if __name__ == "__main__":
    main()
