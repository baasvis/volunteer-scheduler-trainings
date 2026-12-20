import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  mock,
  setSystemTime,
} from "bun:test";

const mockSendEmail = mock();
mock.module("@/lib/email/send-email", () => ({ sendEmail: mockSendEmail }));
mock.module("@react-email/render", () => ({
  pretty: async (html: string) => html,
  render: async () => "<p>See you there</p>",
  toPlainText: (html: string) => html,
}));

const { sendConfirmationEmailTask } = await import("./send-confirmation-email");

const event = {
  id: 4,
  title: "Evening Service",
  start_date: "2099-12-18T17:00:00.000Z",
  end_date: "2099-12-18T21:00:00.000Z",
  description: null,
  locations: [],
};

describe("send-event-signup-confirmation-email", () => {
  const payload = { findByID: mock(), count: mock() };
  const signup = {
    id: 21,
    user: { id: 7, email: "sam@example.com", preferredName: "Sam" },
    role: { id: 3, title: "Cook", section: null as number | null },
    event,
  };
  const run = (input: { signupId: number; newTime?: string }) =>
    (sendConfirmationEmailTask.handler as (args: unknown) => Promise<unknown>)({
      input,
      job: { id: 50, createdAt: "2026-12-13T12:00:00.000Z" },
      req: { payload },
    });

  beforeEach(() => {
    mockSendEmail.mockReset();
    payload.findByID.mockReset();
    payload.count.mockReset();
    payload.count.mockResolvedValue({ totalDocs: 0 });
    payload.findByID.mockResolvedValue(signup);
  });

  afterEach(() => setSystemTime());

  it("sends the new time with an invite that replaces the old one", async () => {
    setSystemTime(new Date("2025-12-13T12:00:00Z"));
    const result = await run({
      signupId: 21,
      newTime: "2099-12-18T17:00:00.000Z--2099-12-18T21:00:00.000Z",
    });

    expect(result).toEqual({ output: "sent" });
    const [email] = mockSendEmail.mock.calls[0];
    expect(email.subject).toBe("Evening Service — New Time");
    expect(email.attachments[0].content).toContain("SEQUENCE:29427120");
    expect(email.attachments[0].content).toContain("DTSTART:20991218T170000Z");
  });

  it("skips a new time that has changed again since", async () => {
    const result = await run({
      signupId: 21,
      newTime: "2099-12-18T16:00:00.000Z--2099-12-18T21:00:00.000Z",
    });

    expect(result).toEqual({ output: "skipped" });
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("skips the same new time when an earlier job already has it", async () => {
    payload.count.mockImplementation(async ({ collection, where }) => ({
      totalDocs: collection === "payload-jobs" && where.id ? 1 : 0,
    }));

    const result = await run({
      signupId: 21,
      newTime: "2099-12-18T17:00:00.000Z--2099-12-18T21:00:00.000Z",
    });

    expect(result).toEqual({ output: "skipped" });
    expect(payload.count).toHaveBeenLastCalledWith({
      collection: "payload-jobs",
      where: expect.objectContaining({
        "input.signupId": { equals: 21 },
        id: { less_than: 50 },
      }),
    });
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("compares against the shift's own times", async () => {
    payload.findByID
      .mockResolvedValueOnce({
        ...signup,
        role: { ...signup.role, section: 9 },
      })
      .mockResolvedValueOnce({
        start_date: "2099-12-18T18:00:00.000Z",
        end_date: "2099-12-18T19:00:00.000Z",
      });

    const result = await run({
      signupId: 21,
      newTime: "2099-12-18T18:00:00.000Z--2099-12-18T19:00:00.000Z",
    });

    expect(result).toEqual({ output: "sent" });
  });

  it("sends a plain confirmation without a new time", async () => {
    await run({ signupId: 21 });

    const [email] = mockSendEmail.mock.calls[0];
    expect(email.subject).toBe("Evening Service — Signup Confirmation");
  });
});
