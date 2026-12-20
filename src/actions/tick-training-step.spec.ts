import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetPayload = mock();
const mockGetUser = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));
mock.module("next/cache", () => ({ revalidatePath: mock() }));

const { tickTrainingStep } = await import("./tick-training-step");

describe("tickTrainingStep", () => {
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
  const request = {
    skillId: 3,
    step: "Step 1. Why",
    by: "learner" as const,
    ticked: true,
  };

  beforeEach(() => {
    for (const fn of Object.values(mockPayload)) fn.mockReset();
    mockPayload.findByID.mockResolvedValue({
      steps: [{ title: "Never miss these" }, { title: "Step 1. Why" }],
    });
    mockPayload.find.mockResolvedValue({ docs: [] });
    mockPayload.findGlobal.mockResolvedValue({ trainerSkill: 2 });
    mockPayload.count.mockResolvedValue({ totalDocs: 2 });
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: learner });
  });

  it("refuses someone who is not signed in", async () => {
    mockGetUser.mockResolvedValue({ user: null });

    const result = await tickTrainingStep(request);

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("refuses a section that is not a step", async () => {
    const result = await tickTrainingStep({
      ...request,
      step: "Never miss these",
    });

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("records the learner's tick for the signed-in user", async () => {
    const result = await tickTrainingStep(request);

    expect(result).toEqual({ success: true });
    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "training-step-ticks",
        data: expect.objectContaining({
          user: 7,
          skill: 3,
          step: "Step 1. Why",
          learnerTickedAt: expect.any(String),
        }),
      }),
    );
  });

  it("adds a trainer's tick to the learner's existing row", async () => {
    mockGetUser.mockResolvedValue({ user: trainer });
    mockPayload.find.mockResolvedValue({ docs: [{ id: 11 }] });

    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 7,
    });

    expect(result).toEqual({ success: true });
    expect(mockPayload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ user: { equals: 7 } }),
      }),
    );
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 11,
        data: { trainer: 9, trainerTickedAt: expect.any(String) },
      }),
    );
  });

  it("starts the learner's row when the trainer ticks first", async () => {
    mockGetUser.mockResolvedValue({ user: trainer });

    await tickTrainingStep({ ...request, by: "trainer", learnerId: 7 });

    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ user: 7, trainer: 9 }),
      }),
    );
  });

  it("lets an admin sign off without the trainer skill", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 1, roles: "admin" } });

    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 7,
    });

    expect(result).toEqual({ success: true });
    expect(mockPayload.findGlobal).not.toHaveBeenCalled();
  });

  it("refuses a trainer tick from someone who can't train", async () => {
    mockGetUser.mockResolvedValue({ user: trainer });
    mockPayload.count.mockResolvedValue({ totalDocs: 1 });

    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 7,
    });

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("refuses a trainer tick without a learner", async () => {
    mockGetUser.mockResolvedValue({ user: trainer });

    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
    } as never);

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("refuses a trainer tick on the trainer's own row", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 1, roles: "admin" } });

    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 1,
    });

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("never lets the learner set the trainer's tick", async () => {
    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 7,
    });

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("ticks only the learner's own row", async () => {
    await tickTrainingStep({ ...request, learnerId: 8 } as never);

    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          user: 7,
          skill: 3,
          step: "Step 1. Why",
          learnerTickedAt: expect.any(String),
        },
      }),
    );
  });

  it("clears the trainer with the trainer's tick", async () => {
    mockGetUser.mockResolvedValue({ user: trainer });
    mockPayload.find.mockResolvedValue({ docs: [{ id: 11 }] });

    await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 7,
      ticked: false,
    });

    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { trainer: null, trainerTickedAt: null },
      }),
    );
  });

  it("refuses a learner who has not started the training", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 1, roles: "admin" } });
    mockPayload.count.mockResolvedValue({ totalDocs: 0 });

    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 404,
    });

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("does not let a second trainer re-tick a signed-off step", async () => {
    mockGetUser.mockResolvedValue({ user: trainer });
    mockPayload.find.mockResolvedValue({ docs: [{ id: 11, trainer: 12 }] });

    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 7,
    });

    expect(result.success).toBe(false);
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("leaves another trainer's sign-off alone", async () => {
    mockGetUser.mockResolvedValue({ user: trainer });
    mockPayload.find.mockResolvedValue({ docs: [{ id: 11, trainer: 12 }] });

    const result = await tickTrainingStep({
      ...request,
      by: "trainer",
      learnerId: 7,
      ticked: false,
    });

    expect(result.success).toBe(false);
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("clears a tick", async () => {
    mockPayload.find.mockResolvedValue({ docs: [{ id: 11 }] });

    await tickTrainingStep({ ...request, ticked: false });

    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { learnerTickedAt: null } }),
    );
  });

  it("updates the tick a double tap created first", async () => {
    mockPayload.find
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [{ id: 11 }] });
    mockPayload.create.mockRejectedValue(new Error("duplicate key value"));

    const result = await tickTrainingStep(request);

    expect(result).toEqual({ success: true });
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 11,
        data: { learnerTickedAt: expect.any(String) },
      }),
    );
  });
});
