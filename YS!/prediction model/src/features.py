"""Stage-correct feature lists for the chained advisory models."""

from __future__ import annotations

LEAK_ALWAYS = [
    "Historical_Base_Window",
    "FertilizerDataset_SoilTest_Nitrogen",
    "FertilizerDataset_SoilTest_Phosphorous",
    "FertilizerDataset_SoilTest_Potassium",
    "CultivationBudget_Gross_Revenue_INR_per_Acre",
    "CultivationBudget_Net_Profit_INR_per_Acre",
    "Suitability_Reasons",
]

TARGETS = {
    "suitability_score": "Crop_Suitability_Score_0_100",
    "suitability_category": "Crop_Suitability_Category",
    "fertilizer_name": "Fertilizer_Name",
    "n_dose": "Fertilizer_Recommended_N_Dose_kg_per_ha",
    "p_dose": "Fertilizer_Recommended_P2O5_Dose_kg_per_ha",
    "k_dose": "Fertilizer_Recommended_K2O_Dose_kg_per_ha",
    "budget": "CultivationBudget_Total_Cost_INR_per_Acre",
    "yield": "CultivationBudget_Expected_Yield_Quintal_per_Acre",
}

FERTILIZER_OUTPUTS = [
    "Fertilizer_Name",
    "Fertilizer_N_Percent",
    "Fertilizer_P_Percent",
    "Fertilizer_K_Percent",
    "Fertilizer_Recommended_N_Dose_kg_per_ha",
    "Fertilizer_Recommended_P2O5_Dose_kg_per_ha",
    "Fertilizer_Recommended_K2O_Dose_kg_per_ha",
]

BUDGET_LINE_ITEMS = [
    "CultivationBudget_Land_Preparation_Cost_INR_per_Acre",
    "CultivationBudget_Seed_Cost_INR_per_Acre",
    "CultivationBudget_Sowing_Labour_Cost_INR_per_Acre",
    "CultivationBudget_Fertilizer_Cost_INR_per_Acre",
    "CultivationBudget_Manure_Organic_Input_Cost_INR_per_Acre",
    "CultivationBudget_Irrigation_Cost_INR_per_Acre",
    "CultivationBudget_Pesticide_Cost_INR_per_Acre",
    "CultivationBudget_Weeding_Labour_Cost_INR_per_Acre",
    "CultivationBudget_Harvesting_Labour_Cost_INR_per_Acre",
    "CultivationBudget_Machinery_Rental_Cost_INR_per_Acre",
    "CultivationBudget_Transport_PostHarvest_Cost_INR_per_Acre",
    "CultivationBudget_Miscellaneous_Cost_INR_per_Acre",
    "CultivationBudget_Total_Cost_INR_per_Acre",
    "CultivationBudget_Expected_Yield_Quintal_per_Acre",
    "CultivationBudget_Market_Price_INR_per_Quintal",
    "CultivationBudget_MSP_INR_per_Quintal",
]

SUITABILITY_OUTPUTS = [
    "Crop_Suitability_Score_0_100",
    "Crop_Suitability_Category",
    "Suitability_Reasons",
]


def _prefixed(columns: list[str], prefixes: tuple[str, ...]) -> list[str]:
    return [c for c in columns if c.startswith(prefixes)]


def _present(columns: list[str], wanted: list[str]) -> list[str]:
    colset = set(columns)
    return [c for c in wanted if c in colset]


def feature_columns(all_columns: list[str], stage: str) -> list[str]:
    """Return feature names available at a training/inference stage."""
    loc = _present(
        all_columns,
        ["State", "District", "Town_Village", "Year"],
    )
    crop = _present(all_columns, ["Crop", "Crop_Season", "Crop_Category"])
    weather = _prefixed(all_columns, ("Weather_",))
    soil = _prefixed(all_columns, ("CurrentSoil_", "Soil_Type", "Soil_Sampling_Season"))
    soil = [c for c in soil if c != "Soil_Type"] + _present(all_columns, ["Soil_Type"])
    gw = _prefixed(all_columns, ("Groundwater_",))
    required = _prefixed(all_columns, ("Required_",))
    derived = _prefixed(all_columns, ("Derived_",))
    icar = _prefixed(all_columns, ("ICAR_",))
    hist = _present(
        all_columns,
        [
            "Historical_District_Crop_Area_ha",
            "Historical_District_Production_tonnes",
            "Historical_District_Yield_tonnes_per_ha",
            "Historical_District_Yield_quintal_per_acre",
            "Historical_Year_Yield_Shock_Index",
        ],
    )
    farm_ctx = _present(
        all_columns,
        [
            "CultivationBudget_Farm_Size_Category",
            "CultivationBudget_Land_Area_Acres",
            "CultivationBudget_Irrigation_Source",
        ],
    )
    fert_name = _present(all_columns, ["Fertilizer_Name"])
    fert_doses = _present(
        all_columns,
        [
            "Fertilizer_Recommended_N_Dose_kg_per_ha",
            "Fertilizer_Recommended_P2O5_Dose_kg_per_ha",
            "Fertilizer_Recommended_K2O_Dose_kg_per_ha",
        ],
    )

    if stage == "m1_suitability":
        cols = loc + crop + weather + soil + gw + required + derived
    elif stage == "m2_fertilizer":
        cols = loc + crop + soil + derived + icar + required
    elif stage == "m3_npk":
        cols = loc + crop + soil + derived + icar + required + fert_name
    elif stage == "m4_budget":
        cols = loc + crop + farm_ctx + gw + fert_name + fert_doses + icar
    elif stage == "m5_yield":
        cols = loc + crop + weather + soil + gw + fert_name + fert_doses + hist + derived
    else:
        raise ValueError(f"Unknown stage: {stage}")

    blocked = set(LEAK_ALWAYS + FERTILIZER_OUTPUTS + BUDGET_LINE_ITEMS + SUITABILITY_OUTPUTS)
    if stage in {"m3_npk", "m4_budget", "m5_yield"}:
        blocked -= set(fert_name)
    if stage in {"m4_budget", "m5_yield"}:
        blocked -= set(fert_doses)
    if stage == "m3_npk":
        blocked |= set(fert_doses)

    seen: set[str] = set()
    ordered = []
    for c in cols:
        if c in blocked or c in seen or c not in all_columns:
            continue
        seen.add(c)
        ordered.append(c)
    return ordered
