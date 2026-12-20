import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetPayload = mock();
const mockGetUser = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));

const { setAttendance } = await import("./set-attendance");

describe("setAttendance", () => {
  const mockPayload = { update: mock() };

  beforeEach(() => {
    mockPayload.update.mockReset();
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: { id: 1, roles: "admin" } });
  });

  it("refuses a volunteer", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 2, roles: "volunteer" } });

    const result = await setAttendance({ signupId: 5, attendance: "no-show" });

    expect(result.success).toBe(false);
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("lets an editor mark a no-show", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 3, roles: "editor" } });

    const result = await setAttendance({ signupId: 5, attendance: "no-show" });

    expect(result).toEqual({ success: true });
    expect(mockPayload.update).toHaveBeenCalled();
  });

  it("rejects input that does not match the schema", async () => {
    const result = await setAttendance({ signupId: 0, attendance: null });

    expect(result).toMatchObject({
      success: false,
      errors: { fieldErrors: { signupId: expect.any(Array) } },
    });
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("saves the attendance", async () => {
    const result = await setAttendance({ signupId: 5, attendance: "no-show" });

    expect(result).toEqual({ success: true });
    expect(mockPayload.update).toHaveBeenCalledWith({
      collection: "signups",
      id: 5,
      data: { attendance: "no-show" },
      depth: 0,
    });
  });

  it("returns a message when a hook on the signup fails", async () => {
    mockPayload.update.mockRejectedValue(new Error("duplicate key value"));

    const result = await setAttendance({ signupId: 5, attendance: "attended" });

    expect(result).toEqual({
      success: false,
      message: "Attendance could not be saved",
    });
  });
});
