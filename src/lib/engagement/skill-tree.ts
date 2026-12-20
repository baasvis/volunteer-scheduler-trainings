import {
  sectionLabel,
  TRAINING_SECTIONS,
  type TrainingSection,
} from "@/lib/trainings/sections";
import type { SkillSummary } from "./types";

export type TreeEntry = {
  skill: SkillSummary;
  // "soon": planned, but not written yet
  state: "done" | "ready" | "locked" | "soon";
  note: string | null;
};

const percentOf = (done: number, total: number) =>
  total === 0 ? 0 : Math.round((done / total) * 100);

const byOrder = (a: TreeEntry, b: TreeEntry) =>
  (a.skill.sortOrder ?? Number.POSITIVE_INFINITY) -
    (b.skill.sortOrder ?? Number.POSITIVE_INFINITY) ||
  a.skill.title.localeCompare(b.skill.title);

// Only prerequisites in the same section count; `seen` stops a loop in the data.
const levelsOf = (entries: TreeEntry[]) => {
  const inSection = new Map(entries.map((entry) => [entry.skill.id, entry]));
  const depth = new Map<number, number>();

  const depthOf = (id: number, seen: Set<number>): number => {
    const known = depth.get(id);
    if (known !== undefined) return known;
    const entry = inSection.get(id);
    if (!entry || seen.has(id)) return 0;
    const parents = entry.skill.prerequisiteIds.filter(
      (parent) => inSection.has(parent) && !seen.has(parent),
    );
    const next = new Set(seen).add(id);
    const value =
      parents.length === 0
        ? 0
        : 1 + Math.max(...parents.map((parent) => depthOf(parent, next)));
    depth.set(id, value);
    return value;
  };

  const levels: TreeEntry[][] = [];
  for (const entry of entries) {
    const level = depthOf(entry.skill.id, new Set());
    levels[level] = [...(levels[level] ?? []), entry];
  }
  return levels.filter(Boolean).map((level) => [...level].sort(byOrder));
};

// A training that is not written yet is shown, but nobody can do it
const count = (entries: TreeEntry[]) => {
  const done = entries.filter((entry) => entry.state === "done").length;
  const total = entries.filter((entry) => entry.state !== "soon").length;
  return { done, total, percent: percentOf(done, total) };
};

const sectionTree = (
  section: TrainingSection | null,
  entries: TreeEntry[],
) => ({
  section,
  label: section ? sectionLabel(section) : "Other trainings",
  ...count(entries),
  levels: levelsOf(entries),
});

export type SectionTree = ReturnType<typeof sectionTree>;

export const buildSkillTree = (
  entries: TreeEntry[],
  only: TrainingSection | null = null,
) => {
  const shown = entries.filter((entry) => entry.skill.active);
  const sections = TRAINING_SECTIONS.filter(
    ({ value }) => only === null || value === only,
  )
    .map(({ value }) =>
      sectionTree(
        value,
        shown.filter((entry) => entry.skill.sections.includes(value)),
      ),
    )
    .filter((tree) => tree.levels.length > 0);

  const unsorted = shown.filter((entry) => entry.skill.sections.length === 0);
  if (only === null && unsorted.length > 0) {
    sections.push(sectionTree(null, unsorted));
  }

  return { ...count(shown), sections };
};

export type TrainingLocation = { id: number; title: string };

// A training taught at two locations shows under both
export const buildLocationTrees = (
  entries: TreeEntry[],
  locations: TrainingLocation[],
  only: { location?: number | null; section?: TrainingSection | null } = {},
) => {
  const groups: {
    location: number | null;
    label: string;
    entries: TreeEntry[];
  }[] = [
    ...locations.map(({ id, title }) => ({
      location: id,
      label: title,
      entries: entries.filter((entry) => entry.skill.locationIds.includes(id)),
    })),
    {
      location: null,
      label: "Every location",
      entries: entries.filter((entry) => entry.skill.locationIds.length === 0),
    },
  ];

  return groups
    .filter(
      ({ location }) =>
        !only.location || location === null || location === only.location,
    )
    .map(({ location, label, entries: inLocation }) => ({
      location,
      label,
      tree: buildSkillTree(inLocation, only.section ?? null),
    }))
    .filter(({ tree }) => tree.sections.length > 0);
};

export type LocationTree = ReturnType<typeof buildLocationTrees>[number];
