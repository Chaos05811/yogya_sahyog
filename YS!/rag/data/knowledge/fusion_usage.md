# How the fusion orchestrator should use RAG and the prediction models

The farmer-facing answer is not the raw JSON. Fusion should:

1. Run the prediction model with location, crop (optional), weather, acres.
2. If the farmer did not pick a crop, use best-crop ranking (highest suitability).
3. Call this RAG knowledge base with the question plus the model JSON as extra context.
4. Ask DeepSeek to write a short, practical answer in simple language, citing schemes only if they match the farmer's state and crop.
5. Never invent MSP, yield, or fertilizer numbers. Use the numbers from the prediction JSON.
6. CNN plant-health output (when present in cnn_health) should be mentioned separately from yield prediction.

## Prediction JSON fields
- suitability.score / category / reasons
- fertilizer.n_kg_ha, p2o5_kg_ha, k2o_kg_ha (use these)
- budget.inr_per_acre, yield_q_per_acre, profit_inr_per_acre
- warnings: groundwater_stressed, rainfall_below_crop_need, saline_soil, heat_stress_risk
- ranked_crops in the best-crop output: list alternatives with scores

## Government schemes
The knowledge base also contains MyScheme catalogue entries (name + official URL). Prefer schemes relevant to farmers, crop insurance, irrigation, and the farmer's state. Do not promise that the farmer is eligible; tell them to verify on the official URL.
