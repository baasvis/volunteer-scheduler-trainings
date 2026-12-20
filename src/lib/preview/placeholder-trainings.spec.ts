import { describe, expect, it, mock } from "bun:test";
import type { Payload } from "payload";
import {
  addPlaceholderTrainings,
  PLACEHOLDER_TRAININGS,
} from "./placeholder-trainings";

const FROM_NOTION = [
  "Dishwasher",
  "Tebi: the till",
  "Foodplanner",
  "Atmosphere: lights, music and heating",
];

const fakePayload = (docs: object[]) => {
  let nextId = 100;
  return {
    logger: { info: mock(() => {}) },
    find: mock(async (_args: object) => ({ docs })),
    create: mock(async (_args: object) => ({ id: nextId++ })),
    update: mock(async (_args: object) => ({})),
  };
};

describe("PLACEHOLDER_TRAININGS", () => {
  it("builds only on trainings that exist, each in a section", () => {
    const titles = new Set([
      ...PLACEHOLDER_TRAININGS.map((placeholder) => placeholder.title),
      ...FROM_NOTION,
    ]);
    for (const placeholder of PLACEHOLDER_TRAININGS) {
      expect(placeholder.sections.length).toBeGreaterThan(0);
      for (const title of placeholder.buildsOn ?? []) {
        expect(titles.has(title)).toBe(true);
      }
    }
    expect(titles.size).toBe(PLACEHOLDER_TRAININGS.length + FROM_NOTION.length);
  });
});

describe("addPlaceholderTrainings", () => {
  it("adds the missing ones without text and links them by title", async () => {
    const payload = fakePayload([{ id: 7, title: "Tebi: the till" }]);
    await addPlaceholderTrainings(payload as unknown as Payload);

    expect(payload.create).toHaveBeenCalledTimes(PLACEHOLDER_TRAININGS.length);
    const created = payload.create.mock.calls.map(
      (call) => (call[0] as { data: Record<string, unknown> }).data,
    );
    expect(created[0]).toMatchObject({
      title: "Sering ideology: how De Sering works",
      length: "long",
      trainingType: "sit-down",
    });
    expect(created.every((data) => !("description" in data))).toBe(true);

    const bar = created.findIndex(
      (data) => data.title === "Running the bar during service",
    );
    expect(payload.update.mock.calls.map((call) => call[0])).toContainEqual({
      collection: "skills",
      id: 100 + bar,
      data: { prerequisites: [7] },
      depth: 0,
    });
  });

  it("changes nothing in a preview that already has them", async () => {
    const idOf = (title: string) =>
      PLACEHOLDER_TRAININGS.findIndex(
        (placeholder) => placeholder.title === title,
      ) + 1;
    const docs = PLACEHOLDER_TRAININGS.map((placeholder, index) => ({
      id: index + 1,
      title: placeholder.title,
      prerequisites: (placeholder.buildsOn ?? [])
        .map(idOf)
        .filter((id) => id > 0),
    }));
    const payload = fakePayload(docs);
    await addPlaceholderTrainings(payload as unknown as Payload);
    expect(payload.create).not.toHaveBeenCalled();
    expect(payload.update).toHaveBeenCalledTimes(1);
  });

  it("hides the placeholders that Notion's trainings replaced", async () => {
    const payload = fakePayload([]);
    await addPlaceholderTrainings(payload as unknown as Payload);
    expect(payload.update.mock.calls[0][0]).toMatchObject({
      where: { notionPageId: { exists: false } },
      data: { active: false },
    });
  });

  it("gives a placeholder the Notion page written under its name", async () => {
    const payload = fakePayload([
      { id: 8, title: "Training and coordination" },
      { id: 40, title: "Training and coordination", notionPageId: "page-1" },
    ]);
    await addPlaceholderTrainings(payload as unknown as Payload);

    const updates = payload.update.mock.calls.map((call) => call[0]);
    expect(updates).toContainEqual({
      collection: "skills",
      id: 40,
      data: {
        title: "Training and coordination (replaced)",
        notionPageId: null,
        active: false,
      },
      depth: 0,
    });
    expect(updates).toContainEqual({
      collection: "skills",
      id: 8,
      data: { notionPageId: "page-1", notionEditedAt: null },
      depth: 0,
    });
  });
});
