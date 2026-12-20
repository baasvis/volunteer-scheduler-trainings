import type { TrainingView } from "./skill-guide.server";

// Keeps the person picked (a trainer's learner, or a learner's trainer) while
// they move through the training
export const viewHref = ({
  tab,
  step,
  learner,
  trainer,
}: Partial<TrainingView>) => {
  const params = new URLSearchParams();
  if (tab === "full") params.set("tab", tab);
  if (step !== undefined) params.set("step", String(step));
  if (learner) params.set("learner", String(learner));
  if (trainer) params.set("trainer", String(trainer));
  return `?${params}`;
};
