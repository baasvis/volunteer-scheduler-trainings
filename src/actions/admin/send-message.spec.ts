import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetPayload = mock();
const mockGetUser = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));

const { sendMessage } = await import("./send-message");

describe("sendMessage", () => {
  const mockPayload = {
    findByID: mock(),
    update: mock(),
  };

  beforeEach(() => {
    mockPayload.update.mockReset();
    mockPayload.findByID.mockResolvedValue({ id: 7, status: "draft" });
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: { id: 1, roles: "admin" } });
  });

  it("refuses someone who is not an admin", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 2, roles: "editor" } });

    const result = await sendMessage({ messageId: 7 });

    expect(result.success).toBe(false);
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("rejects input that does not match the schema", async () => {
    const result = await sendMessage({ messageId: 0 });

    expect(result).toMatchObject({
      success: false,
      errors: { fieldErrors: { messageId: expect.any(Array) } },
    });
  });

  it("marks a draft as sending", async () => {
    const result = await sendMessage({ messageId: 7 });

    expect(result).toEqual({ success: true });
    expect(mockPayload.update).toHaveBeenCalledWith({
      collection: "messages",
      id: 7,
      data: { status: "sending", sentBy: 1 },
    });
  });

  it("sends a partly sent message again", async () => {
    mockPayload.findByID.mockResolvedValue({ id: 7, status: "partly-sent" });

    const result = await sendMessage({ messageId: 7 });

    expect(result).toEqual({ success: true });
    expect(mockPayload.update).toHaveBeenCalled();
  });

  it("does not send a message twice", async () => {
    mockPayload.findByID.mockResolvedValue({ id: 7, status: "sending" });

    const result = await sendMessage({ messageId: 7 });

    expect(result).toEqual({
      success: false,
      message: "This message has already been sent.",
    });
    expect(mockPayload.update).not.toHaveBeenCalled();
  });

  it("keeps an internal error out of the response", async () => {
    mockPayload.update.mockRejectedValue(new Error("connection refused"));

    const result = await sendMessage({ messageId: 7 });

    expect(result).toEqual({
      success: false,
      message: "The message could not be queued",
    });
  });
});
