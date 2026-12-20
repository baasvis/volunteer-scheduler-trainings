import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { User } from "@/payload-types";

const mockGetPayload = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));

const { getLearnerSignOff } = await import("./get-learner-sign-off");

const admin = { id: 1, roles: "admin" } as User;
const sam = { id: 7, preferredName: "Sam" };
const noor = { id: 8, preferredName: "Noor" };

describe("getLearnerSignOff", () => {
  const payload = { findGlobal: mock(), count: mock(), find: mock() };

  beforeEach(() => {
    for (const fn of Object.values(payload)) fn.mockReset();
    mockGetPayload.mockResolvedValue(payload);
    payload.find
      .mockResolvedValueOnce({
        docs: [{ user: noor }, { user: sam }, { user: noor }],
      })
      .mockResolvedValueOnce({ docs: [{ user: 7 }] });
  });

  it("shows nothing to someone who can't train", async () => {
    payload.findGlobal.mockResolvedValue({ trainerSkill: null });

    const signOff = await getLearnerSignOff(
      { id: 9, roles: "volunteer" } as User,
      3,
    );

    expect(signOff).toBeNull();
    expect(payload.find).not.toHaveBeenCalled();
  });

  it("lists each learner once, most recent first, marking who is done", async () => {
    const signOff = await getLearnerSignOff(admin, 3);

    expect(signOff).toEqual({
      learners: [
        { id: 8, name: "Noor", done: false },
        { id: 7, name: "Sam", done: true },
      ],
    });
    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "training-step-ticks",
        where: { skill: { equals: 3 }, user: { not_equals: 1 } },
        sort: "-updatedAt",
      }),
    );
    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "skill-awards",
        where: { skill: { equals: 3 }, user: { in: [8, 7] } },
      }),
    );
  });

  it("adds the picked learner's ticks", async () => {
    const ticks = [
      { id: 11, step: "Step 1. Why", learnerTickedAt: "2026-12-13" },
    ];
    payload.find.mockResolvedValueOnce({ docs: ticks });

    const signOff = await getLearnerSignOff(admin, 3, 8);

    expect(signOff?.learner).toEqual({
      id: 8,
      name: "Noor",
      done: false,
      ticks,
    });
  });

  it("ignores a learner who has not ticked this training", async () => {
    const signOff = await getLearnerSignOff(admin, 3, 42);

    expect(signOff?.learner).toBeUndefined();
    expect(payload.find).toHaveBeenCalledTimes(2);
  });
});
