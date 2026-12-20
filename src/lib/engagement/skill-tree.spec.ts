import { describe, expect, it } from "bun:test";
import {
  buildLocationTrees,
  buildSkillTree,
  type TreeEntry,
} from "./skill-tree";
import type { SkillSummary } from "./types";

const skill = (id: number, overrides: Partial<SkillSummary> = {}) =>
  ({
    id,
    title: `Skill ${id}`,
    badge: "star",
    prerequisiteIds: [],
    inviteAfterShifts: 0,
    active: true,
    sections: ["kitchen-service"],
    locationIds: [],
    length: "short",
    sortOrder: null,
    written: true,
    ...overrides,
  }) satisfies SkillSummary;

const entry = (value: SkillSummary, state: TreeEntry["state"] = "ready") => ({
  skill: value,
  state,
  note: null,
});

const titles = (levels: TreeEntry[][]) =>
  levels.map((level) => level.map((item) => item.skill.title));

describe("buildSkillTree", () => {
  it("groups by section in a fixed order and counts done per section", () => {
    const tree = buildSkillTree([
      entry(skill(1, { title: "Dishwasher" }), "done"),
      entry(skill(2, { title: "Tebi", sections: ["foh-service"] })),
      entry(
        skill(3, {
          title: "Foodplanner",
          sections: ["food-prep", "kitchen-service"],
        }),
      ),
    ]);

    expect(tree).toMatchObject({ done: 1, total: 3, percent: 33 });
    expect(
      tree.sections.map(({ label, done, total, percent }) => ({
        label,
        done,
        total,
        percent,
      })),
    ).toEqual([
      { label: "Food prep", done: 0, total: 1, percent: 0 },
      { label: "Kitchen service", done: 1, total: 2, percent: 50 },
      { label: "FOH service", done: 0, total: 1, percent: 0 },
    ]);
  });

  it("puts a training one level below the deepest one it builds on", () => {
    const tree = buildSkillTree([
      entry(skill(1, { title: "Closing", prerequisiteIds: [2, 3] })),
      entry(skill(2, { title: "Dishwasher" })),
      entry(skill(3, { title: "Clean down", prerequisiteIds: [2] })),
      entry(skill(4, { title: "Alpha" })),
    ]);
    expect(titles(tree.sections[0].levels)).toEqual([
      ["Alpha", "Dishwasher"],
      ["Clean down"],
      ["Closing"],
    ]);
  });

  it("ignores what a training builds on in another section", () => {
    const tree = buildSkillTree([
      entry(skill(1, { title: "Tebi", sections: ["foh-service"] })),
      entry(skill(2, { title: "Hosting", prerequisiteIds: [1] })),
    ]);
    expect(titles(tree.sections[0].levels)).toEqual([["Hosting"]]);
  });

  it("survives a loop in the prerequisites", () => {
    const tree = buildSkillTree([
      entry(skill(1, { prerequisiteIds: [2] })),
      entry(skill(2, { prerequisiteIds: [1] })),
    ]);
    expect(tree.sections[0].levels.flat()).toHaveLength(2);
  });

  it("orders a level by Notion's sort order, then by name", () => {
    const tree = buildSkillTree([
      entry(skill(1, { title: "B" })),
      entry(skill(2, { title: "A" })),
      entry(skill(3, { title: "Z", sortOrder: 1 })),
    ]);
    expect(titles(tree.sections[0].levels)).toEqual([["Z", "A", "B"]]);
  });

  it("shows one section when filtered, but keeps the overall count", () => {
    const tree = buildSkillTree(
      [entry(skill(1), "done"), entry(skill(2, { sections: ["the-space"] }))],
      "the-space",
    );
    expect(tree).toMatchObject({ done: 1, total: 2 });
    expect(tree.sections.map((section) => section.label)).toEqual([
      "The space",
    ]);
  });

  it("collects trainings without a section, and leaves out hidden ones", () => {
    const tree = buildSkillTree([
      entry(skill(1, { sections: [] })),
      entry(skill(2, { active: false }), "done"),
    ]);
    expect(tree).toMatchObject({ done: 0, total: 1 });
    expect(tree.sections.map((section) => section.label)).toEqual([
      "Other trainings",
    ]);
    expect(
      buildSkillTree([entry(skill(1, { sections: [] }))], "food-prep"),
    ).toMatchObject({ sections: [] });
  });
});

describe("counting", () => {
  it("leaves trainings that are not written yet out of the count", () => {
    const tree = buildSkillTree([
      entry(skill(1), "done"),
      entry(skill(2, { written: false }), "soon"),
    ]);
    expect(tree).toMatchObject({ done: 1, total: 1, percent: 100 });
    expect(tree.sections[0]).toMatchObject({ done: 1, total: 1 });
    expect(tree.sections[0].levels.flat()).toHaveLength(2);
  });
});

describe("buildLocationTrees", () => {
  const entries = [
    entry(skill(1, { title: "Dishwasher: West", locationIds: [1] })),
    entry(skill(2, { title: "Tebi", locationIds: [1, 2] }), "done"),
    entry(skill(3, { title: "Ideology" })),
  ];

  const locations = [
    { id: 2, title: "Sering Centraal" },
    { id: 1, title: "Sering West" },
  ];

  const shape = (groups: ReturnType<typeof buildLocationTrees>) =>
    groups.map(({ label, tree }) => [label, tree.done, tree.total]);

  it("groups by location, with the trainings for everywhere last", () => {
    expect(shape(buildLocationTrees(entries, locations))).toEqual([
      ["Sering Centraal", 1, 1],
      ["Sering West", 1, 2],
      ["Every location", 0, 1],
    ]);
  });

  it("keeps the trainings for everywhere beside one location", () => {
    expect(
      shape(buildLocationTrees(entries, locations, { location: 1 })),
    ).toEqual([
      ["Sering West", 1, 2],
      ["Every location", 0, 1],
    ]);
  });

  it("leaves out a location without trainings in the section", () => {
    const groups = buildLocationTrees(
      [
        entry(skill(1, { locationIds: [1], sections: ["the-space"] })),
        entry(skill(2, { locationIds: [2] })),
      ],
      locations,
      { section: "the-space" },
    );
    expect(groups.map((group) => group.label)).toEqual(["Sering West"]);
  });
});
