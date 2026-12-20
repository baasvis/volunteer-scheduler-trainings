import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockFind = mock();

mock.module("payload", () => ({
  getPayload: async () => ({ find: mockFind }),
}));
mock.module("@payload-config", () => ({ default: {} }));

const { getSignOffsBy } = await import("./get-sign-offs-by");

const tick = (learner: number, skill: number, at: string) => ({
  user: { id: learner, preferredName: `Learner ${learner}` },
  skill: { id: skill, title: `Training ${skill}` },
  trainerTickedAt: at,
});

describe("getSignOffsBy", () => {
  beforeEach(() => {
    mockFind.mockReset();
  });

  it("asks for this trainer's recent ticks only", async () => {
    mockFind.mockResolvedValue({ docs: [], hasNextPage: false });
    await getSignOffsBy(9);

    expect(mockFind.mock.calls[0][0].where).toMatchObject({
      trainer: { equals: 9 },
    });
  });

  it("gives one row per learner and training, the newest tick first", async () => {
    mockFind.mockResolvedValue({
      docs: [
        tick(7, 3, "2026-12-20"),
        tick(7, 3, "2026-12-19"),
        tick(8, 3, "2026-12-18"),
      ],
      hasNextPage: false,
    });

    expect(await getSignOffsBy(9)).toEqual({
      rows: [
        {
          learner: { id: 7, name: "Learner 7" },
          skill: { id: 3, title: "Training 3" },
          at: "2026-12-20",
        },
        {
          learner: { id: 8, name: "Learner 8" },
          skill: { id: 3, title: "Training 3" },
          at: "2026-12-18",
        },
      ],
      more: false,
    });
  });

  it("says so when there is more than it shows", async () => {
    mockFind.mockResolvedValue({
      docs: Array.from({ length: 25 }, (_, i) => tick(i + 1, 3, "2026-12-20")),
      hasNextPage: false,
    });

    const { rows, more } = await getSignOffsBy(9);
    expect(rows).toHaveLength(20);
    expect(more).toBe(true);
  });
});
