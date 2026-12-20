export const TRAINING_SECTIONS = [
  { value: "food-prep", label: "Food prep" },
  { value: "kitchen-service", label: "Kitchen service" },
  { value: "foh-service", label: "FOH service" },
  { value: "the-space", label: "The space" },
] as const;

export type TrainingSection = (typeof TRAINING_SECTIONS)[number]["value"];

export const isTrainingSection = (value: unknown): value is TrainingSection =>
  TRAINING_SECTIONS.some((section) => section.value === value);

export const sectionLabel = (value: TrainingSection) =>
  TRAINING_SECTIONS.find((section) => section.value === value)?.label ?? value;
