import { describe, expect, it, mock } from "bun:test";
import type { Payload } from "payload";
import { addMorePeople, MORE_PEOPLE, spread } from "./more-people";

describe("spread", () => {
  it("picks evenly, in order, and never more than there are", () => {
    expect(spread([1, 2, 3, 4, 5, 6], 3)).toEqual([1, 3, 5]);
    expect(spread([1, 2], 5)).toEqual([1, 2]);
    expect(spread([1, 2], 0)).toEqual([]);
  });
});

describe("MORE_PEOPLE", () => {
  it("has each name once, and only trainers who trained a lot", () => {
    const names = MORE_PEOPLE.map((person) => person.name);
    expect(new Set(names).size).toBe(names.length);
    for (const person of MORE_PEOPLE.filter(({ trainer }) => trainer)) {
      expect(person.trained).toBeGreaterThan(5);
    }
  });
});

describe("addMorePeople", () => {
  const fakePayload = (alreadyThere: number) => {
    let nextId = 100;
    return {
      logger: { info: mock(() => {}) },
      count: mock(async () => ({ totalDocs: alreadyThere })),
      findGlobal: mock(async () => ({ trainerSkill: 2 })),
      find: mock(async ({ collection }: { collection: string }) => {
        if (collection === "events") {
          return {
            docs: [{ id: 1, start_date: new Date().toISOString(), skills: [] }],
          };
        }
        if (collection === "roles") {
          return { docs: [{ id: 5, event: 1, maxSignups: 2 }] };
        }
        if (collection === "locations") {
          return { docs: [{ id: 8, title: "Sering West" }] };
        }
        if (collection === "skills") {
          return {
            docs: [
              {
                id: 3,
                locations: [8],
                steps: [{ title: "Step 1. A" }, { title: "Step 2. B" }],
              },
            ],
          };
        }
        return { docs: [] };
      }),
      create: mock(async (_args: { collection: string; data: object }) => ({
        id: nextId++,
      })),
    };
  };

  it("does nothing the second time", async () => {
    const payload = fakePayload(1);
    await addMorePeople(payload as unknown as Payload, "x");
    expect(payload.create).not.toHaveBeenCalled();
  });

  it("adds the people, never more shifts than there is room for", async () => {
    const payload = fakePayload(0);
    await addMorePeople(payload as unknown as Payload, "x");

    const made = (collection: string) =>
      payload.create.mock.calls
        .map((call) => call[0])
        .filter((args) => args.collection === collection);

    expect(made("users")).toHaveLength(MORE_PEOPLE.length);
    expect(made("signups")).toHaveLength(2);
    // Daphne: the West training, and the trainer skill
    expect(made("skill-awards")[0].data).toMatchObject({ skill: 3 });
    expect(made("skill-awards")[1].data).toMatchObject({ skill: 2 });
    // Stijn started the West training: one step signed off, one ticked
    expect(
      made("training-step-ticks").filter(
        ({ data }) => (data as { trainerTickedAt: unknown }).trainerTickedAt,
      ).length,
    ).toBeGreaterThan(0);
  });
});
