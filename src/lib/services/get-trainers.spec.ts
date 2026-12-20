import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockPayload = { find: mock(), findGlobal: mock() };

mock.module("payload", () => ({ getPayload: async () => mockPayload }));
mock.module("@payload-config", () => ({ default: {} }));

const { getTrainers } = await import("./get-trainers");

const COORDINATION = 2;

describe("getTrainers", () => {
  beforeEach(() => {
    mockPayload.find.mockReset();
    mockPayload.findGlobal.mockReset();
    mockPayload.findGlobal.mockResolvedValue({ trainerSkill: COORDINATION });
    mockPayload.find.mockImplementation(
      async ({ collection }: { collection: string }) =>
        collection === "skill-awards"
          ? { docs: [{ user: 4 }, { user: 4 }, { user: 5 }] }
          : { docs: [{ id: 4, preferredName: "Sam" }] },
    );
  });

  it("offers nobody for the training that makes a trainer", async () => {
    expect(await getTrainers(COORDINATION, 7)).toEqual([]);
    expect(mockPayload.find).not.toHaveBeenCalled();
  });

  it("asks for admins and whoever has both skills, never the learner", async () => {
    expect(await getTrainers(3, 7)).toEqual([{ id: 4, name: "Sam" }]);

    const users = mockPayload.find.mock.calls[1][0];
    expect(users.where).toEqual({
      and: [
        { id: { not_equals: 7 } },
        { or: [{ roles: { equals: "admin" } }, { id: { in: [4] } }] },
      ],
    });
  });
});
