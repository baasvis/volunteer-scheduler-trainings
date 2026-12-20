import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";

const mockSendEmail = mock();
let audience = [7, 8, 9];

mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/email/send-email", () => ({ sendEmail: mockSendEmail }));
mock.module("@react-email/render", () => ({
  pretty: async (html: string) => html,
  render: async () => "<p>Hello</p>",
  toPlainText: (html: string) => html,
}));
const load = await import("@/lib/engagement/load");
mock.module("@/lib/engagement/load", () => ({
  ...load,
  loadEngagement: async () => ({}),
  loadOptedOut: async () => new Set([9]),
}));
const messages = await import("@/lib/engagement/messages");
mock.module("@/lib/engagement/messages", () => ({
  ...messages,
  resolveAudience: () =>
    audience.map((id) => ({
      volunteer: { id, preferredName: `V${id}`, email: `v${id}@example.org` },
    })),
}));

const { sendVolunteerMessageTask } = await import("./send-volunteer-message");

const message = { subject: "Hi {name}", body: "Hello", status: "sending" };

describe("send-volunteer-message", () => {
  const payload = {
    findByID: mock(),
    find: mock(),
    count: mock(),
    create: mock(),
    update: mock(),
  };
  const run = () =>
    (sendVolunteerMessageTask.handler as (args: unknown) => Promise<unknown>)({
      req: { payload },
      input: { messageId: 1 },
    });
  const onFail = (totalTried: number) =>
    sendVolunteerMessageTask.onFail?.({
      input: { messageId: 1 },
      req: { payload },
      taskStatus: { totalTried },
    } as never);

  afterAll(() => {
    delete process.env.SERVER_URL;
  });

  beforeEach(() => {
    process.env.SERVER_URL = "https://example.org";
    audience = [7, 8, 9];
    for (const fn of [mockSendEmail, ...Object.values(payload)]) {
      fn.mockReset();
    }
    payload.findByID.mockResolvedValue(message);
    payload.find.mockResolvedValue({ docs: [] });
    payload.create.mockResolvedValue({ id: 50 });
    payload.update.mockResolvedValue({ id: 50 });
  });

  it("mails everyone in the audience who did not opt out", async () => {
    expect(await run()).toEqual({ output: { sent: 2, failed: 0 } });
    expect(mockSendEmail.mock.calls.map(([email]) => email.to)).toEqual([
      "v7@example.org",
      "v8@example.org",
    ]);
    expect(payload.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        collection: "messages",
        data: expect.objectContaining({ status: "sent", recipientCount: 2 }),
      }),
    );
  });

  it("is not marked sent while an email failed, and the retry sends only that one", async () => {
    mockSendEmail.mockRejectedValueOnce(new Error("SMTP down"));

    await expect(run()).rejects.toThrow("1 of 2 volunteer messages");
    expect(payload.update).toHaveBeenLastCalledWith({
      collection: "message-deliveries",
      id: 50,
      data: { status: "failed", error: "SMTP down" },
    });

    payload.find.mockResolvedValue({
      docs: [
        { id: 41, user: 7, status: "failed" },
        { id: 42, user: 8, status: "sent" },
      ],
    });
    mockSendEmail.mockClear();

    expect(await run()).toEqual({ output: { sent: 2, failed: 0 } });
    expect(mockSendEmail.mock.calls.map(([email]) => email.to)).toEqual([
      "v7@example.org",
    ]);
  });

  it("stops trying after three failures in a row", async () => {
    audience = [1, 2, 3, 4, 5];
    mockSendEmail.mockRejectedValue(new Error("SMTP down"));

    await expect(run()).rejects.toThrow("5 of 5 volunteer messages");
    expect(mockSendEmail).toHaveBeenCalledTimes(3);
  });

  it("puts the message back to draft only after the last attempt", async () => {
    payload.count.mockResolvedValue({ totalDocs: 0 });

    await onFail(1);
    expect(payload.update).not.toHaveBeenCalled();

    await onFail(2);
    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { equals: 1 }, status: { equals: "sending" } },
        data: { status: "draft" },
      }),
    );
  });

  it("marks a half-sent message as partly sent, so its text can't be changed", async () => {
    payload.count.mockResolvedValue({ totalDocs: 120 });

    await onFail(2);

    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { equals: 1 }, status: { equals: "sending" } },
        data: expect.objectContaining({
          status: "partly-sent",
          recipientCount: 120,
        }),
      }),
    );
  });
});
