import type { FarmPlan, PlanMilestone, PlanMilestoneStatus } from '../types';

const STEP_TITLES = [
  'Crop',
  'Land preparation',
  'Seed',
  'Seed treatment',
  'Sowing',
  'Fertilizer',
  'Irrigation',
  'Weeding',
  'Pesticides',
  'Harvesting',
  'Transport',
] as const;

const DROPPED_STEP_IDS = new Set(['labour', 'machinery', 'post-harvest']);

const SUMMARY_TITLES = ['TOTAL COST', 'Expected Yield', 'Expected Revenue', 'PROFIT'] as const;

type JourneyCopy = Record<
  string,
  { detail?: string; basis?: string; stats?: string; budgetEstimate?: string; value?: string }
>;

const WHEAT_COPY: JourneyCopy = {
  Crop: {
    detail: 'Rabi wheat chosen for your land and season.',
    basis: 'Based on season, soil, and your stated budget.',
    stats: 'Crop: Wheat · Season: Rabi · Check local soil health card before fertilizing.',
    budgetEstimate: '—',
    value: 'Wheat',
  },
  'Land preparation': {
    detail: 'Two ploughings and one levelling pass.',
    basis: 'Even tilth for wheat rooting; based on soil moisture.',
    stats: 'Location soil context for your field. Use soil test N-P-K before basal dose.',
    budgetEstimate: '₹4,800',
    value: '₹4,800',
  },
  Seed: {
    detail: 'Certified GW 496, about 40 kg per acre.',
    basis: 'Certified variety suited to your district.',
    stats: 'Seed rate ~40 kg/acre for wheat.',
    budgetEstimate: '₹3,200',
    value: '₹3,200',
  },
  'Seed treatment': {
    detail: 'Fungicide treatment before sowing.',
    basis: 'Protect seed from early soil-borne disease.',
    stats: 'Treat seed the day of sowing.',
    budgetEstimate: '₹420',
    value: '₹420',
  },
  Sowing: {
    detail: 'Sow in 20 cm rows at correct depth.',
    basis: 'Timely sowing for Rabi wheat establishment.',
    stats: 'Row spacing ~20 cm; align with moisture.',
    budgetEstimate: '₹2,100',
    value: '₹2,100',
  },
  Fertilizer: {
    detail: 'Basal dose then top dressing as needed.',
    basis: 'Based on soil test and wheat nutrient need.',
    stats: 'Match N-P-K to soil report and crop requirement.',
    budgetEstimate: '₹6,400',
    value: '₹6,400',
  },
  Irrigation: {
    detail: 'First irrigation after ~21 days of sowing.',
    basis: 'Stage-wise water need and rainfall.',
    stats: 'Check soil moisture before each turn.',
    budgetEstimate: '₹2,400',
  },
  Weeding: {
    detail: 'First weeding after the crop is established.',
    basis: 'Reduce early weed competition.',
    stats: 'One to two weedings in early growth.',
    budgetEstimate: '₹1,800',
  },
  Pesticides: {
    detail: 'Scout for rust and aphids after heading.',
    basis: 'Spray only if pest/disease threshold is crossed.',
    stats: 'Weekly scouting after tillering.',
    budgetEstimate: '₹1,500',
  },
  Harvesting: {
    detail: 'Expected at full maturity (late March typical).',
    basis: 'Harvest at maturity for grain quality.',
    stats: 'Dry grain before storage.',
    budgetEstimate: '₹3,200',
  },
  Transport: {
    detail: 'Carry grain to the local mandi.',
    basis: 'Minimize post-harvest loss to market.',
    stats: 'Plan bags, vehicle, and mandi trip.',
    budgetEstimate: '₹1,200',
  },
  'TOTAL COST': { detail: 'Estimated season costs across steps.', value: '₹27,020' },
  'Expected Yield': { detail: 'Based on a moderate season.', value: '36 quintals' },
  'Expected Revenue': { detail: 'At an indicative mandi rate.', value: '₹81,000' },
  PROFIT: { detail: 'Revenue minus the current cost estimate.', value: '₹53,980' },
};

const GROUNDNUT_COPY: JourneyCopy = {
  Crop: {
    detail: 'Kharif groundnut for your acreage.',
    basis: 'Based on season, soil, and budget.',
    stats: 'Crop: Groundnut · Season: Kharif.',
    budgetEstimate: '—',
    value: 'Ground Nuts',
  },
  'Land preparation': {
    detail: 'Deep ploughing and ridge making.',
    basis: 'Good tilth for pegging and drainage.',
    stats: 'Location soil context; check local soil health card.',
    budgetEstimate: '₹3,600',
    value: '₹3,600',
  },
  Seed: {
    detail: 'GG 20 or local certified seed.',
    basis: 'Certified seed for your district.',
    stats: 'Seed rate per local package of practices.',
    budgetEstimate: '₹4,800',
    value: '₹4,800',
  },
  'Seed treatment': {
    detail: 'Rhizobium culture applied.',
    basis: 'Improve nodulation and early stand.',
    stats: 'Treat seed just before sowing.',
    budgetEstimate: '₹350',
    value: '₹350',
  },
  Sowing: {
    detail: 'Sow with the first good monsoon rain.',
    basis: 'Moisture-timed sowing for emergence.',
    stats: 'Align with monsoon onset.',
    budgetEstimate: '₹1,800',
    value: '₹1,800',
  },
  Fertilizer: {
    detail: 'Phosphorus-rich basal dose.',
    basis: 'Based on soil test and groundnut need.',
    stats: 'Match P and K to soil report.',
    budgetEstimate: '₹4,200',
    value: '₹4,200',
  },
  Irrigation: {
    detail: 'Protective irrigations if dry spell.',
    basis: 'Rainfall and crop stage.',
    stats: 'Two protective turns if monsoon gaps.',
    budgetEstimate: '₹1,500',
    value: '₹1,500',
  },
  Weeding: {
    detail: 'Two weedings in early growth.',
    basis: 'Keep crop free of early weeds.',
    stats: 'Hand or intercultural weeding.',
    budgetEstimate: '₹2,400',
    value: '₹2,400',
  },
  Pesticides: {
    detail: 'Scout for leaf miner and leaf spots.',
    basis: 'Spray only if threshold crossed.',
    stats: 'Weekly scouting after flowering.',
    budgetEstimate: '₹980',
    value: '₹980',
  },
  Harvesting: {
    detail: 'Pull at maturity (~110 days typical).',
    basis: 'Harvest at pod maturity.',
    stats: 'Sun-dry pods after pull.',
    budgetEstimate: '₹3,100',
    value: '₹3,100',
  },
  Transport: {
    detail: 'Take produce to APMC / buyer.',
    basis: 'Move dried produce with minimal loss.',
    stats: 'Plan bags and vehicle.',
    budgetEstimate: '₹1,100',
    value: '₹1,100',
  },
  'TOTAL COST': { detail: 'Estimated season cost.', value: '₹23,830' },
  'Expected Yield': { detail: 'Pods after drying.', value: '18 quintals' },
  'Expected Revenue': { detail: 'At indicative mandi rate.', value: '₹97,200' },
  PROFIT: { detail: 'Revenue minus season cost.', value: '₹73,370' },
};

function statusForIndex(
  index: number,
  doneCount: number,
  currentIndex: number | null,
): PlanMilestoneStatus {
  if (currentIndex !== null && index === currentIndex) {
    return 'current';
  }
  if (index < doneCount) {
    return 'done';
  }
  return 'upcoming';
}

function buildJourney(
  copy: JourneyCopy,
  cropName: string,
  doneCount: number,
  currentIndex: number | null,
  allDone: boolean,
): PlanMilestone[] {
  const steps: PlanMilestone[] = STEP_TITLES.map((title, index) => {
    const item = copy[title];
    const status = allDone ? 'done' : statusForIndex(index, doneCount, currentIndex);
    return {
      id: title.toLowerCase().replace(/\s+/g, '-'),
      title,
      status,
      detail: item?.detail,
      basis: item?.basis,
      stats: item?.stats,
      budgetEstimate: item?.budgetEstimate,
      value: item?.value,
    };
  });

  const summaries: PlanMilestone[] = SUMMARY_TITLES.map((title) => {
    const item = copy[title];
    return {
      id: title.toLowerCase().replace(/\s+/g, '-'),
      title,
      status: allDone || doneCount >= 5 ? 'done' : 'upcoming',
      summary: true,
      detail: item?.detail,
      value: item?.value,
    };
  });

  if (steps[0]) {
    steps[0] = {
      ...steps[0],
      value: cropName,
      detail: copy.Crop?.detail ?? `${cropName} crop plan.`,
      status: allDone || doneCount > 0 || currentIndex === 0 ? steps[0].status : 'done',
    };
    if (!allDone && doneCount === 0) {
      steps[0].status = 'done';
    }
  }

  return [...steps, ...summaries];
}

function milestonesFromServer(plan: FarmPlan): PlanMilestone[] | null {
  const progress = plan.stageProgress;
  if (!progress) {
    return null;
  }
  const raw =
    (Array.isArray(progress.milestones) && progress.milestones.length
      ? progress.milestones
      : null) ||
    (Array.isArray(progress.steps) &&
    progress.steps.length &&
    typeof progress.steps[0] === 'object'
      ? (progress.steps as Array<{
          id?: string;
          title?: string;
          status?: PlanMilestoneStatus;
          detail?: string;
          basis?: string;
          stats?: string;
          budget_estimate?: string;
          value?: string;
        }>)
      : null);

  if (raw && raw.length) {
    return raw
      .map((step, index) => {
        const title = String(step.title || STEP_TITLES[index] || `Step ${index + 1}`);
        const id =
          String(step.id || title)
            .toLowerCase()
            .replace(/\s+/g, '-') || `step-${index}`;
        if (DROPPED_STEP_IDS.has(id)) {
          return null;
        }
        const status: PlanMilestoneStatus =
          step.status === 'done' || step.status === 'current' || step.status === 'upcoming'
            ? step.status
            : 'upcoming';
        const budgetEstimate =
          typeof step.budget_estimate === 'string' && step.budget_estimate.trim()
            ? step.budget_estimate.trim()
            : undefined;
        const detail = step.detail || undefined;
        const basis =
          (typeof step.basis === 'string' && step.basis.trim() ? step.basis.trim() : undefined) ||
          detail ||
          `Why: ${title.toLowerCase()} for ${plan.cropName || 'your crop'}.`;
        const stats =
          (typeof step.stats === 'string' && step.stats.trim() ? step.stats.trim() : undefined) ||
          `Requirements for ${title.toLowerCase()} on your farm` +
            (plan.cropName ? ` (${plan.cropName})` : '') +
            '.';
        return {
          id,
          title,
          status,
          detail,
          basis,
          stats,
          budgetEstimate: budgetEstimate || (id === 'crop' ? '—' : 'Estimate pending'),
          value: step.value || budgetEstimate || (id === 'crop' ? plan.cropName : undefined),
        };
      })
      .filter((step): step is PlanMilestone => Boolean(step));
  }

  const titleSteps = Array.isArray(progress.steps)
    ? progress.steps
        .filter((s): s is string => typeof s === 'string')
        .filter((title) => !DROPPED_STEP_IDS.has(title.toLowerCase().replace(/\s+/g, '-')))
    : [...STEP_TITLES];
  if (!titleSteps.length && !progress.done_count && !progress.current_step) {
    return null;
  }
  const titles = titleSteps.length ? titleSteps : [...STEP_TITLES];
  const doneCount = Number(progress.done_count) || 0;
  const currentTitle = String(progress.current_step || '').trim().toLowerCase();
  const currentIndex = currentTitle
    ? titles.findIndex((t) => t.toLowerCase() === currentTitle)
    : doneCount < titles.length
      ? doneCount
      : null;

  return titles.map((title, index) => {
    let status: PlanMilestoneStatus = 'upcoming';
    if (plan.status === 'completed' || index < doneCount) {
      status = 'done';
    } else if (currentIndex === index || (currentIndex < 0 && index === doneCount)) {
      status = 'current';
    }
    return {
      id: title.toLowerCase().replace(/\s+/g, '-'),
      title,
      status,
      value: index === 0 ? plan.cropName : undefined,
      detail:
        status !== 'upcoming'
          ? `${plan.cropName || 'Crop'} — ${title.toLowerCase()}.`
          : `${title} for ${plan.cropName || 'your crop'}.`,
      basis: `On what basis: practical field need for ${title.toLowerCase()}.`,
      stats: `Requirements for ${title.toLowerCase()} on your farm.`,
      budgetEstimate: index === 0 ? '—' : 'Estimate pending',
    };
  });
}

export function getPlanJourney(plan: FarmPlan): PlanMilestone[] {
  const fromServer = milestonesFromServer(plan);
  if (fromServer?.length) {
    return fromServer;
  }

  const crop = plan.cropName ?? guessCropName(plan.title);
  const isGroundnut =
    crop.toLowerCase().includes('groundnut') || crop.toLowerCase().includes('ground nut');
  const copy = isGroundnut ? GROUNDNUT_COPY : WHEAT_COPY;
  const allDone = plan.status === 'completed';
  const progressDone = Number(plan.stageProgress?.done_count);
  const doneCount = allDone
    ? STEP_TITLES.length
    : Number.isFinite(progressDone) && progressDone >= 0
      ? progressDone
      : 5;
  const currentIndex = allDone
    ? null
    : doneCount < STEP_TITLES.length
      ? doneCount
      : null;
  return buildJourney(copy, crop, doneCount, currentIndex, allDone);
}

/** Work steps only (excludes cost / yield summary cards). */
export function getPlanWorkSteps(plan: FarmPlan): PlanMilestone[] {
  return getPlanJourney(plan).filter((step) => !step.summary);
}

export function guessCropName(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('wheat')) {
    return 'Wheat';
  }
  if (lower.includes('ground nut') || lower.includes('groundnut') || lower.includes('ground-nuts')) {
    return 'Ground Nuts';
  }
  if (lower.includes('cotton')) {
    return 'Cotton';
  }
  if (lower.includes('maize')) {
    return 'Maize';
  }
  if (lower.includes('millet')) {
    return 'Millets';
  }
  if (lower.includes('sugarcane')) {
    return 'Sugarcane';
  }
  return 'Crop';
}
