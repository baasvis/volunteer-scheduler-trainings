import { beforeEach, describe, expect, it, mock } from "bun:test";
import { takeBackWhenUnticked } from "./take-back-when-unticked";

describe("takeBackWhenUnticked", () => {
  const payload = { delete: mock() };
  const tick = { id: 1, user: 7, skill: 3, step: "Step 1. Why" };
  const run = (doc: object, previousDoc?: object) =>
    takeBackWhenUnticked({
      doc: { ...tick, ...doc },
      previousDoc: previousDoc && { ...tick, ...previousDoc },
      req: { payload },
    } as never);

  beforeEach(() => {
    payload.delete.mockReset();
  });

  it("takes the skill back when a trainer's tick is cleared", async () => {
    await run({ trainerTickedAt: null }, { trainerTickedAt: "2026-12-19" });

    expect(payload.delete).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "skill-awards",
        where: {
          user: { equals: 7 },
          skill: { equals: 3 },
          source: { equals: "steps" },
          awardedAt: { greater_than_equal: "2026-12-19" },
        },
      }),
    );
  });

  it("leaves the skill while the trainer's tick stands", async () => {
    await run(
      { trainerTickedAt: "2026-12-20" },
      { trainerTickedAt: "2026-12-19" },
    );
    await run({ trainerTickedAt: "2026-12-20" });
    await run({ trainerTickedAt: null }, { trainerTickedAt: null });

    expect(payload.delete).not.toHaveBeenCalled();
  });
});
