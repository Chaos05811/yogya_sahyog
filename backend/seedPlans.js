/**
 * Seed crop plans for a farmer in DynamoDB (plan table + yogya.plan list).
 *
 * Usage:
 *   node seedPlans.js
 *   node seedPlans.js --uuid 4b9dfa4a-7e32-4762-bc5f-1fa7fe4d4eee
 *
 * Fields mirror PlansScreen / PlanDetailScreen (title, crop, season, status,
 * description) plus advisory / best-crop / budget snapshots from prediction + brain.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { getUser } = require('./usersStore');
const { upsertSeedPlan, listPlans } = require('./planStore');
const { ensureAppTables } = require('./aws');
const { nowIso } = require('./ids');

const DEFAULT_UUID = '4b9dfa4a-7e32-4762-bc5f-1fa7fe4d4eee';

function argUuid() {
  const idx = process.argv.indexOf('--uuid');
  if (idx >= 0 && process.argv[idx + 1]) {
    return process.argv[idx + 1].trim();
  }
  return DEFAULT_UUID;
}

function seedSpecs() {
  const generatedAt = nowIso();
  return [
    {
      // Active plan — matches PlanDetail journey for Wheat
      crop: 'Wheat',
      title: 'Rabi wheat — Gandhinagar',
      season: 'Rabi 2025–26',
      status: 'ongoing',
      stage: 'fertilizer',
      acres: 2,
      budget: '100000',
      description:
        'Active Rabi wheat on 2 acres. Advisory from prediction models: suitability Low (heat/rain mismatch for early season), fertilizer 14-35-14, budget about ₹32,300/acre. Basal fertilizer done; top dressing is next.',
      location: {
        state: 'Gujarat',
        district: 'Gandhinagar',
        town: 'Gandhinagar',
        matched_level: 'town',
      },
      weather: {
        temperature_c: 27.5,
        humidity_percent: 80.8,
        rainfall_mm: 1.2,
      },
      stage_progress: {
        done_count: 5,
        current_step: 'Fertilizer',
        steps: [
          'Crop',
          'Land preparation',
          'Seed',
          'Seed treatment',
          'Sowing',
          'Fertilizer',
          'Irrigation',
          'Weeding',
          'Pesticides',
          'Labour',
          'Machinery',
          'Harvesting',
          'Post-harvest',
          'Transport',
        ],
      },
      advisory: {
        generated_at: generatedAt,
        source: 'prediction.advisory',
        crop: 'Wheat',
        season: 'Rabi',
        year: 2026,
        suitability: {
          score: 32.27,
          category: 'Low',
          rule_score: 29.37,
          reasons: ['temp_hot', 'rainfall_short', 'ph_alkaline'],
        },
        fertilizer: {
          name: '14-35-14',
          n_kg_ha: 137.47,
          p2o5_kg_ha: 62.35,
          k2o_kg_ha: 44.05,
          icar_n_kg_ha: 120.0,
          icar_p2o5_kg_ha: 60.0,
          icar_k2o_kg_ha: 40.0,
        },
        nutrient_gaps: { n: -81.85, p: 21.63, k: -104.41 },
        budget: { inr_per_acre: 32294.06, inr_total: 64588.12 },
        yield_q_per_acre: 13.916,
        price: {
          market_inr_per_quintal: 2415.69,
          msp_inr_per_quintal: 2125.0,
        },
        profit_inr_per_acre: 1321.78,
        profit_inr_total: 2643.56,
        groundwater: {
          depth_m_bgl: 17.695,
          extraction: 'Semi-Critical',
          quality: 'Fresh',
        },
      },
      budget_estimate: {
        source: 'prediction.budget / m4_budget',
        cropId: 'wheat',
        cropName: 'Wheat',
        areaAcres: 2,
        available_budget: 100000,
        total: 64514,
        difference: 35486,
        coveragePercent: 155,
        status: 'comfortable',
        breakdown: {
          seeds: 5161,
          fertilizer: 14838,
          irrigation: 6451,
          labour: 25806,
          pestManagement: 5806,
          other: 6452,
        },
        models_run: ['m2_fertilizer', 'm3_n', 'm3_p', 'm3_k', 'm4_budget'],
      },
      best_crop: {
        source: 'prediction.best_crop',
        note: 'Ranked for same location; farmer chose Wheat for Rabi.',
        recommended: {
          crop: 'Sugarcane',
          farmer_score: 35.81,
          suitability_score: 55.09,
          suitability_category: 'Medium',
        },
        also: {
          best_profit: { crop: 'Ground Nuts', profit_inr_per_acre: 22833.61 },
        },
      },
      warnings: ['low_crop_suitability', 'rainfall_below_crop_need', 'heat_stress_risk'],
      cnn_health: null,
    },
    {
      // Completed plan — Ground Nuts (Kharif), matches completed journey in PlanDetail
      crop: 'Ground Nuts',
      title: 'Kharif groundnut — last season',
      season: 'Kharif 2025',
      status: 'completed',
      stage: 'completed',
      acres: 1.5,
      budget: '50000',
      description:
        'Completed Kharif groundnut on 1.5 acres. Best-crop ranking favoured Ground Nuts on profit. Harvest and APMC sale finished.',
      location: {
        state: 'Gujarat',
        district: 'Gandhinagar',
        town: 'Gandhinagar',
        matched_level: 'town',
      },
      weather: {
        temperature_c: 29.5,
        humidity_percent: 71.0,
        rainfall_mm: 1.2,
      },
      stage_progress: {
        done_count: 14,
        current_step: null,
        steps: [
          'Crop',
          'Land preparation',
          'Seed',
          'Seed treatment',
          'Sowing',
          'Fertilizer',
          'Irrigation',
          'Weeding',
          'Pesticides',
          'Labour',
          'Machinery',
          'Harvesting',
          'Post-harvest',
          'Transport',
        ],
      },
      advisory: {
        generated_at: generatedAt,
        source: 'prediction.advisory',
        crop: 'Ground Nuts',
        season: 'Kharif',
        year: 2025,
        suitability: {
          score: 45.43,
          category: 'Medium',
          reasons: ['rainfall_short', 'ph_alkaline'],
        },
        fertilizer: {
          name: '14-35-14',
          n_kg_ha: 40.0,
          p2o5_kg_ha: 60.0,
          k2o_kg_ha: 40.0,
          icar_n_kg_ha: 20.0,
          icar_p2o5_kg_ha: 40.0,
          icar_k2o_kg_ha: 40.0,
        },
        budget: { inr_per_acre: 23220, inr_total: 34830 },
        yield_q_per_acre: 12.0,
        price: {
          market_inr_per_quintal: 5400,
          msp_inr_per_quintal: 6377,
        },
        profit_inr_per_acre: 41580,
        profit_inr_total: 62370,
      },
      budget_estimate: {
        source: 'prediction.budget / m4_budget',
        cropId: 'ground-nuts',
        cropName: 'Ground Nuts',
        areaAcres: 1.5,
        available_budget: 50000,
        total: 34830,
        difference: 15170,
        coveragePercent: 143.5,
        status: 'comfortable',
        breakdown: {
          seeds: 4800,
          fertilizer: 4200,
          irrigation: 1500,
          labour: 8200,
          pestManagement: 980,
          other: 15150,
        },
        models_run: ['m2_fertilizer', 'm3_n', 'm3_p', 'm3_k', 'm4_budget'],
      },
      best_crop: {
        source: 'prediction.best_crop',
        recommended: {
          crop: 'Ground Nuts',
          farmer_score: 64.53,
          suitability_score: 45.43,
          suitability_category: 'Medium',
          profit_inr_per_acre: 22833.61,
        },
      },
      warnings: ['rainfall_below_crop_need'],
      cnn_health: null,
    },
  ];
}

async function main() {
  const uuid = argUuid();
  console.log(`Seeding plans for uuid=${uuid}`);
  await ensureAppTables();

  const user = await getUser(uuid);
  if (!user) {
    throw new Error(
      `User ${uuid} was not found in yogya table. Create / sign up this farmer first, then re-run seed.`,
    );
  }

  const before = await listPlans(uuid);
  console.log(`Existing plans: ${before.length}`);

  const created = [];
  for (const spec of seedSpecs()) {
    const item = await upsertSeedPlan(uuid, spec);
    created.push(item);
    console.log(`  + ${item.pid}  ${item.title}  [${item.status}]`);
  }

  const after = await listPlans(uuid);
  console.log(`Done. Plans linked to user: ${after.length}`);
  console.log(
    JSON.stringify(
      after.map((p) => ({
        id: p.id,
        title: p.title,
        cropName: p.cropName,
        season: p.season,
        status: p.status,
      })),
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
