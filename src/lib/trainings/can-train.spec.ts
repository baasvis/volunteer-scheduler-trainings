import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { Payload } from "payload";
import type { User } from "@/payload-types";
import { canTrain } from "./can-train";

const COORDINATION = 2;

describe("canTrain", () => {
  const payload = { findGlobal: mock(), count: mock() };
  const volunteer = { id: 7, roles: "volunteer" } as User;
  const run = (user: User, skillId: number) =>
    canTrain(payload as unknown as Payload, user, skillId);

  beforeEach(() => {
    payload.findGlobal.mockReset();
    payload.count.mockReset();
    payload.findGlobal.mockResolvedValue({ trainerSkill: COORDINATION });
  });

  it("lets an admin train without any skill", async () => {
    expect(await run({ id: 1, roles: "admin" } as User, 3)).toBe(true);
    expect(payload.count).not.toHaveBeenCalled();
  });

  it("lets a volunteer with both skills train", async () => {
    payload.count.mockResolvedValue({ totalDocs: 2 });

    expect(await run(volunteer, 3)).toBe(true);
    expect(payload.count).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "skill-awards",
        where: { user: { equals: 7 }, skill: { in: [COORDINATION, 3] } },
      }),
    );
  });

  it("refuses a volunteer with only one of the two", async () => {
    payload.count.mockResolvedValue({ totalDocs: 1 });

    expect(await run(volunteer, 3)).toBe(false);
  });

  it("needs one award to train the trainer skill itself", async () => {
    payload.count.mockResolvedValue({ totalDocs: 1 });

    expect(await run(volunteer, COORDINATION)).toBe(true);
  });

  it("refuses volunteers while no trainer skill is set", async () => {
    payload.findGlobal.mockResolvedValue({ trainerSkill: null });

    expect(await run(volunteer, 3)).toBe(false);
    expect(payload.count).not.toHaveBeenCalled();
  });
});
