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
  'Labour',
  'Machinery',
  'Harvesting',
  'Post-harvest',
  'Transport',
] as const;

const SUMMARY_TITLES = ['TOTAL COST', 'Expected Yield', 'Expected Revenue', 'PROFIT'] as const;

type JourneyCopy = Record<string, { detail?: string; value?: string }>;

const WHEAT_COPY: JourneyCopy = {
  Crop: { detail: 'Rabi wheat on 2 acres.', value: 'Wheat' },
  'Land preparation': { detail: 'Two ploughings and one levelling pass completed.', value: '₹4,800' },
  Seed: { detail: 'Certified GW 496, 40 kg per acre.', value: '₹3,200' },
  'Seed treatment': { detail: 'Fungicide treatment done before sowing.', value: '₹420' },
  Sowing: { detail: 'Sown on 18 November in 20 cm rows.', value: '₹2,100' },
  Fertilizer: { detail: 'Basal dose applied. Top dressing due in 8–10 days.', value: '₹6,400' },
  Irrigation: { detail: 'First irrigation after 21 days of sowing.' },
  Weeding: { detail: 'First weeding after the crop is established.' },
  Pesticides: { detail: 'Scout for rust and aphids after heading.' },
  Labour: { detail: 'Family labour plus 8 hired days so far.', value: '₹5,600' },
  Machinery: { detail: 'Tractor hired for land work.', value: '₹3,500' },
  Harvesting: { detail: 'Expected in late March.' },
  'Post-harvest': { detail: 'Threshing and drying after harvest.' },
  Transport: { detail: 'Carry grain to the local mandi.' },
  'TOTAL COST': { detail: 'Costs recorded so far, plus later estimates.', value: '₹26,020' },
  'Expected Yield': { detail: 'Based on 2 acres at a moderate season.', value: '36 quintals' },
  'Expected Revenue': { detail: 'At an indicative mandi rate of ₹2,250 / qtl.', value: '₹81,000' },
  PROFIT: { detail: 'Revenue minus the current cost estimate.', value: '₹54,980' },
};

const GROUNDNUT_COPY: JourneyCopy = {
  Crop: { detail: 'Kharif groundnut on 1.5 acres.', value: 'Ground Nuts' },
  'Land preparation': { detail: 'Deep ploughing and ridge making completed.', value: '₹3,600' },
  Seed: { detail: 'GG 20, 100 kg per hectare equivalent.', value: '₹4,800' },
  'Seed treatment': { detail: 'Rhizobium culture applied.', value: '₹350' },
  Sowing: { detail: 'Sown with the first good monsoon rain.', value: '₹1,800' },
  Fertilizer: { detail: 'Phosphorus-rich basal dose applied.', value: '₹4,200' },
  Irrigation: { detail: 'Two protective irrigations given.', value: '₹1,500' },
  Weeding: { detail: 'Two weedings completed.', value: '₹2,400' },
  Pesticides: { detail: 'One spray for leaf miner.', value: '₹980' },
  Labour: { detail: 'Harvest and drying labour included.', value: '₹8,200' },
  Machinery: { detail: 'Thresher hired after harvest.', value: '₹2,200' },
  Harvesting: { detail: 'Pulled at 110 days.', value: '₹3,100' },
  'Post-harvest': { detail: 'Sun-dried for 5 days.', value: '₹600' },
  Transport: { detail: 'Taken to APMC yard.', value: '₹1,100' },
  'TOTAL COST': { detail: 'Season cost for 1.5 acres.', value: '₹34,830' },
  'Expected Yield': { detail: 'Pods after drying.', value: '18 quintals' },
  'Expected Revenue': { detail: 'At ₹5,400 / qtl.', value: '₹97,200' },
  PROFIT: { detail: 'Revenue minus season cost.', value: '₹62,370' },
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
    const filled = status !== 'upcoming';
    return {
      id: title.toLowerCase().replace(/\s+/g, '-'),
      title,
      status,
      detail: filled ? item?.detail : undefined,
      value: filled ? item?.value : undefined,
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
          value?: string;
        }>)
      : null);

  if (raw && raw.length) {
    return raw.map((step, index) => {
      const title = String(step.title || STEP_TITLES[index] || `Step ${index + 1}`);
      const id =
        String(step.id || title)
          .toLowerCase()
          .replace(/\s+/g, '-') || `step-${index}`;
      const status: PlanMilestoneStatus =
        step.status === 'done' || step.status === 'current' || step.status === 'upcoming'
          ? step.status
          : 'upcoming';
      return {
        id,
        title,
        status,
        detail: step.detail || undefined,
        value: step.value || (id === 'crop' ? plan.cropName : undefined),
      };
    });
  }

  const titleSteps = Array.isArray(progress.steps)
    ? progress.steps.filter((s): s is string => typeof s === 'string')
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
          : undefined,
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
