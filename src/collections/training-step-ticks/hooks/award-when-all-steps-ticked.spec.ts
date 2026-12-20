import { beforeEach, describe, expect, it, mock } from "bun:test";

const { awardWhenAllStepsTicked } = await import(
  "./award-when-all-steps-ticked"
);

const both = { learnerTickedAt: "2026-12-05", trainerTickedAt: "2026-12-05" };

describe("awardWhenAllStepsTicked", () => {
  const payload = {
    count: mock(),
    findByID: mock(),
    find: mock(),
    create: mock(),
  };
  const req = { payload };
  const run = (doc: Record<string, unknown>) =>
    awardWhenAllStepsTicked({ doc, req } as never);

  beforeEach(() => {
    for (const fn of Object.values(payload)) fn.mockReset();
    payload.count.mockResolvedValue({ totalDocs: 0 });
    payload.findByID.mockResolvedValue({
      steps: [
        { title: "Never miss these" },
        { title: "Step 1. Why" },
        { title: "Step 2. Start up" },
      ],
    });
  });

  it("awards the skill once both people ticked every step", async () => {
    payload.find.mockResolvedValue({
      docs: [
        { step: "Step 1. Why", ...both },
        { step: "Step 2. Start up", ...both },
      ],
    });

    await run({ id: 1, user: 7, skill: 3, step: "Step 2. Start up", ...both });

    expect(payload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "skill-awards",
        data: expect.objectContaining({ user: 7, skill: 3, source: "steps" }),
      }),
    );
  });

  it("waits while a step is still open", async () => {
    payload.find.mockResolvedValue({
      docs: [{ step: "Step 1. Why", ...both }],
    });

    await run({ id: 1, user: 7, skill: 3, step: "Step 1. Why", ...both });

    expect(payload.create).not.toHaveBeenCalled();
  });

  it("does nothing until both people ticked the changed step", async () => {
    await run({
      id: 1,
      user: 7,
      skill: 3,
      step: "Step 1. Why",
      learnerTickedAt: "2026-12-05",
    });

    expect(payload.count).not.toHaveBeenCalled();
  });

  it("does not award a skill the volunteer already has", async () => {
    payload.count.mockResolvedValue({ totalDocs: 1 });

    await run({ id: 1, user: 7, skill: 3, step: "Step 1. Why", ...both });

    expect(payload.create).not.toHaveBeenCalled();
  });

  it("keeps the tick when the other person's tick awarded the skill first", async () => {
    payload.find.mockResolvedValue({
      docs: [
        { step: "Step 1. Why", ...both },
        { step: "Step 2. Start up", ...both },
      ],
    });
    payload.create.mockRejectedValue(new Error("duplicate key value"));
    payload.count
      .mockResolvedValueOnce({ totalDocs: 0 })
      .mockResolvedValueOnce({ totalDocs: 1 });

    const doc = { id: 1, user: 7, skill: 3, step: "Step 2. Start up", ...both };

    expect(await run(doc)).toBe(doc);
  });
});
