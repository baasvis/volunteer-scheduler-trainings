import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetPayload = mock();
const mockGetUser = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));
mock.module("next/cache", () => ({ revalidatePath: mock() }));

const { undoSignOff } = await import("./undo-sign-off");

describe("undoSignOff", () => {
  const mockPayload = { find: mock(), update: mock() };
  const request = { skillId: 3, learnerId: 7 };

  beforeEach(() => {
    for (const fn of Object.values(mockPayload)) fn.mockReset();
    mockPayload.find.mockResolvedValue({ docs: [{ id: 1 }, { id: 2 }] });
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: { id: 9 } });
  });

  it("refuses someone who is not signed in", async () => {
    mockGetUser.mockResolvedValue({ user: null });

    expect((await undoSignOff(request)).success).toBe(false);
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("only looks at ticks in the trainer's own name", async () => {
    mockPayload.find.mockResolvedValue({ docs: [] });

    expect((await undoSignOff(request)).success).toBe(false);
    expect(mockPayload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          user: { equals: 7 },
          skill: { equals: 3 },
          trainer: { equals: 9 },
        },
      }),
    );
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("clears each of the trainer's ticks", async () => {
    expect(await undoSignOff(request)).toEqual({ success: true });
    expect(mockPayload.update).toHaveBeenCalledTimes(2);
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 2,
        data: { trainer: null, trainerTickedAt: null },
      }),
    );
  });

  it("says so when a tick could not be saved, and can be tried again", async () => {
    mockPayload.update.mockRejectedValueOnce(new Error("db gone"));

    expect((await undoSignOff(request)).success).toBe(false);
    expect((await undoSignOff(request)).success).toBe(true);
  });
});
