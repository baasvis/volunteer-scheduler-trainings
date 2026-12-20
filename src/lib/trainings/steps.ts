import type { TrainingStepTick } from "@/payload-types";

// Pages also have sections such as "Never miss these", which are not ticked.
export const isTrainingStep = (title: string) =>
  /^step\s*\d+\b/i.test(title.trim());

type StepTick = Pick<
  TrainingStepTick,
  "step" | "learnerTickedAt" | "trainerTickedAt"
>;

export const isTickedByBoth = (tick: StepTick) =>
  Boolean(tick.learnerTickedAt && tick.trainerTickedAt);

export const allStepsTicked = (steps: string[], ticks: StepTick[]) => {
  if (steps.length === 0) {
    return false;
  }

  const done = new Set(ticks.filter(isTickedByBoth).map((tick) => tick.step));

  return steps.every((step) => done.has(step));
};
