import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetPayload = mock();
const mockGetUser = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));
mock.module("next/cache", () => ({ revalidatePath: mock() }));

const { signOffTraining } = await import("./sign-off-training");

describe("signOffTraining", () => {
  const learner = { id: 7, roles: "volunteer" };
  const trainer = { id: 9, roles: "volunteer" };
  const mockPayload = {
    findByID: mock(),
    find: mock(),
    create: mock(),
    update: mock(),
    findGlobal: mock(),
    count: mock(),
  };
  const request = { skillId: 3, trainerId: 9 };

  beforeEach(() => {
    for (const fn of Object.values(mockPayload)) fn.mockReset();
    mockPayload.findByID.mockImplementation(
      async ({ collection }: { collection: string }) =>
        collection === "users"
          ? trainer
          : {
              steps: [
                { title: "Never miss these" },
                { title: "Step 1. Why" },
                { title: "Step 2. Start up" },
              ],
            },
    );
    mockPayload.find.mockResolvedValue({ docs: [] });
    // The trainer has both the trainer skill and this training
    mockPayload.findGlobal.mockResolvedValue({ trainerSkill: 2 });
    mockPayload.count.mockResolvedValue({ totalDocs: 2 });
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: learner });
  });

  it("refuses someone who is not signed in", async () => {
    mockGetUser.mockResolvedValue({ user: null });

    expect((await signOffTraining(request)).success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("refuses the learner as their own trainer", async () => {
    const result = await signOffTraining({ ...request, trainerId: 7 });

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("refuses someone who may not train this", async () => {
    mockPayload.count.mockResolvedValue({ totalDocs: 1 });

    expect((await signOffTraining(request)).success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("refuses the training that makes a trainer", async () => {
    const result = await signOffTraining({ ...request, skillId: 2 });

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("signs off every step, keeping the learner's own ticks", async () => {
    mockPayload.find.mockResolvedValue({
      docs: [{ id: 1, step: "Step 1. Why", learnerTickedAt: "2026-12-19" }],
    });

    expect(await signOffTraining(request)).toEqual({ success: true });
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        data: expect.objectContaining({
          learnerTickedAt: "2026-12-19",
          trainer: 9,
        }),
      }),
    );
    expect(mockPayload.create).toHaveBeenCalledTimes(1);
    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          user: 7,
          skill: 3,
          step: "Step 2. Start up",
          trainer: 9,
        }),
      }),
    );
  });

  it("signs off one step, and refuses one that is not in the training", async () => {
    await signOffTraining({ ...request, step: "Step 1. Why" });
    expect(mockPayload.create).toHaveBeenCalledTimes(1);

    const result = await signOffTraining({ ...request, step: "Step 9. No" });
    expect(result.success).toBe(false);
    expect(mockPayload.create).toHaveBeenCalledTimes(1);
  });

  it("keeps another trainer's sign-off on a step", async () => {
    mockPayload.find.mockResolvedValue({
      docs: [
        {
          id: 1,
          step: "Step 1. Why",
          trainer: 4,
          trainerTickedAt: "2026-12-19",
        },
      ],
    });

    await signOffTraining({ ...request, step: "Step 1. Why" });

    const { data } = mockPayload.update.mock.calls[0][0];
    expect(data).toEqual({ learnerTickedAt: expect.any(String) });
  });

  it("leaves a step alone that both already ticked", async () => {
    mockPayload.find.mockResolvedValue({
      docs: [
        {
          id: 1,
          step: "Step 1. Why",
          learnerTickedAt: "2026-12-19",
          trainerTickedAt: "2026-12-19",
        },
      ],
    });

    await signOffTraining({ ...request, step: "Step 1. Why" });
    expect(mockPayload.update).not.toHaveBeenCalled();
  });
});
