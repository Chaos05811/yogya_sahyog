# Soil, fertilizer and groundwater guidance for the advisory fusion

## Soil tests the models use
- pH: acidic below about 6.0, neutral 6.5-7.5, alkaline above 7.5. Alkaline soil often needs phosphorus management.
- Electrical conductivity (EC): high EC means salinity risk. Saline status is a strong penalty for pulses, wheat and vegetables.
- Organic carbon: low OC means weak soil structure and nutrient holding; recommend organic manure.
- Available N, P, K: compare with crop Required_* values. Positive gap means the crop needs more than the soil currently has.
- Micronutrients Zn, Fe, B deficiency is common in UP and Gujarat alluvial/sandy soils.

## Fertilizer advice
- Trust predicted N, P2O5, K2O kg/ha more than the fertilizer brand name. Brand classification in the tabular model is weak.
- Split nitrogen for cereals: some basal, rest as top dress.
- Legumes (pulses, groundnut) need little N; phosphorus and potassium matter more.
- Match grade to the largest gap: low P often uses DAP or 14-35-14; high N gap uses urea plus a complex.
- Do not exceed ICAR standard doses by a large margin without a soil test override.

## Groundwater
- Depth m bgl and extraction category come from the location lookup.
- Critical or Over-Exploited: prefer low-water crops (millets, pulses, barley) over sugarcane and long-season paddy-like water use.
- Saline or brackish quality: avoid sensitive crops and mention leaching/gypsum only as general practice, not a prescription.

## Weather vs crop need
- Suitability reasons:
  - temp_hot / temp_cold: current temperature is far from crop required temperature
  - rainfall_short / rainfall_excess: rain does not match crop rainfall need
  - ph_alkaline / ph_acidic: soil pH off crop required pH
  - salinity_stress: saline soil
  - low_fertility: fertility score below 40
- The weather API later should map to temperature C, humidity percent, and rainfall mm (seasonal or recent total, not a single hourly rain value).
