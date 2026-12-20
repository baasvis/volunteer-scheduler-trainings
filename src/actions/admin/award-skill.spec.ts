import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetPayload = mock();
const mockGetUser = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));

const { awardSkill } = await import("./award-skill");

describe("awardSkill", () => {
  const admin = { id: 1, roles: "admin" };
  const mockPayload = { count: mock(), create: mock() };

  beforeEach(() => {
    mockPayload.count.mockReset();
    mockPayload.create.mockClear();
    mockPayload.count.mockResolvedValue({ totalDocs: 0 });
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: admin });
  });

  it("refuses someone who is not an admin", async () => {
    mockGetUser.mockResolvedValue({ user: null });

    const result = await awardSkill({ userId: 2, skillId: 3 });

    expect(result.success).toBe(false);
    expect(mockPayload.create).not.toHaveBeenCalled();
  });

  it("rejects input that does not match the schema", async () => {
    const result = await awardSkill({ userId: 0, skillId: 3 });

    expect(result).toMatchObject({
      success: false,
      errors: { fieldErrors: { userId: expect.any(Array) } },
    });
  });

  it("awards the skill as the signed-in admin", async () => {
    const result = await awardSkill({ userId: 2, skillId: 3, eventId: 4 });

    expect(result).toEqual({ success: true });
    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "skill-awards",
        data: expect.objectContaining({
          user: 2,
          skill: 3,
          event: 4,
          source: "coordinator",
          awardedBy: 1,
        }),
      }),
    );
  });

  it("succeeds when they already have the skill", async () => {
    mockPayload.count.mockResolvedValue({ totalDocs: 1 });
    mockPayload.create.mockRejectedValueOnce(new Error("duplicate key value"));

    const result = await awardSkill({ userId: 7, skillId: 3 });

    expect(result).toEqual({ success: true });
  });

  it("reports an award that could not be saved", async () => {
    mockPayload.create.mockRejectedValueOnce(new Error("connection refused"));

    const result = await awardSkill({ userId: 7, skillId: 3 });

    expect(result).toEqual({
      success: false,
      message: "The skill could not be awarded",
    });
  });
});
