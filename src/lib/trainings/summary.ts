import type { Skill } from "@/payload-types";

export const LENGTH_TEXT = {
  short: "about 30 minutes",
  long: "about 1 to 2 hours",
} as const;

const TYPE_TEXT = {
  "on-shift": "taught during a real shift",
  practical: "taught hands-on, at the station",
  "sit-down": "a sit-down session in the weekly cycle",
} as const;

export const capitalise = (text: string) =>
  `${text[0].toUpperCase()}${text.slice(1)}`;

export const trainingSummary = ({
  length,
  trainingType,
}: Pick<Skill, "length" | "trainingType">) => {
  const parts = [
    length ? LENGTH_TEXT[length] : null,
    trainingType ? TYPE_TEXT[trainingType] : null,
  ].filter((part) => part !== null);
  if (parts.length === 0) return null;
  return `${capitalise(parts.join(", "))}.`;
};
