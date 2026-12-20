import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";
import { DEFAULT_SETTINGS } from "./settings";
import type { ShiftRecord } from "./types";

const mockSendEmail = mock();
const mockLoadShifts = mock();
const mockLoadDueSignups = mock();
const mockClaimSignup = mock();
const mockReleaseSignup = mock();
let afterShiftEmails = true;

mock.module("@/lib/email/send-email", () => ({ sendEmail: mockSendEmail }));
mock.module("@react-email/render", () => ({
  pretty: async (html: string) => html,
  render: async () => "<p>Thank you</p>",
  toPlainText: (html: string) => html,
}));
mock.module("@/email/templates/after-shift", () => ({
  AfterShiftEmail: () => null,
}));
const load = await import("./load");
mock.module("./load", () => ({
  ...load,
  getEngagementSettings: async () => ({
    ...DEFAULT_SETTINGS,
    afterShiftEmails,
  }),
  loadShifts: mockLoadShifts,
  loadDueSignups: mockLoadDueSignups,
  claimSignup: mockClaimSignup,
  releaseSignup: mockReleaseSignup,
  claimMessage: mock(),
  loadUpcomingTrainings: async () => [],
  pickNextTrainings: () => new Map(),
  loadNextTrainings: async () => new Map(),
  loadEngagement: mock(),
  loadOptedOut: async () => new Set(),
  loadSkills: async () => [],
  loadAwards: async () => [],
  loadVolunteers: async () => [
    {
      id: 7,
      preferredName: "Sam",
      email: "sam@example.com",
      regularOverride: "auto",
    },
    {
      id: 8,
      preferredName: "Kim",
      email: "kim@example.com",
      regularOverride: "auto",
    },
  ],
}));

const { processEndedShifts, syncTrainingAwards } = await import(
  "./after-shift"
);

const NOW = new Date("2026-12-10T20:00:00Z");

const shift: ShiftRecord = {
  signupId: 1,
  userId: 7,
  eventId: 3,
  eventTitle: "Lunch",
  start: new Date("2026-12-10T10:00:00Z"),
  end: new Date("2026-12-10T14:00:00Z"),
  roleTitle: "Cook",
  tagIds: [],
  skillIds: [],
  attendance: null,
};

describe("processEndedShifts", () => {
  const calls: string[] = [];
  const payload = {
    count: mock(),
    find: mock(),
    create: mock(),
    update: mock(),
    delete: mock(),
  };
  const run = () => processEndedShifts({ payload } as never, NOW);
  const second = { ...shift, signupId: 2, userId: 8 };

  afterAll(() => {
    delete process.env.SERVER_URL;
  });

  beforeEach(() => {
    for (const fn of [
      mockSendEmail,
      mockLoadShifts,
      mockLoadDueSignups,
      mockClaimSignup,
      mockReleaseSignup,
      payload.find,
      payload.create,
      payload.update,
    ]) {
      fn.mockReset();
    }
    calls.length = 0;
    afterShiftEmails = true;
    process.env.SERVER_URL = "https://example.org";
    mockLoadDueSignups.mockResolvedValue([{ id: 1, userId: 7 }]);
    mockLoadShifts.mockResolvedValue([shift]);
    mockClaimSignup.mockImplementation(async (_payload, id: number) => {
      calls.push(`claim ${id}`);
      return true;
    });
    mockReleaseSignup.mockImplementation(async (_payload, id: number) => {
      calls.push(`release ${id}`);
    });
    payload.find.mockResolvedValue({ docs: [] });
    payload.create.mockImplementation(async ({ collection }) => {
      calls.push(collection);
      return { id: 11 };
    });
    mockSendEmail.mockImplementation(async ({ to }: { to: string }) => {
      calls.push(`send ${to}`);
    });
  });

  it("records the delivery before it sends the thank-you", async () => {
    expect(await run()).toEqual({ processed: 1, failed: 0 });
    expect(calls).toEqual([
      "claim 1",
      "message-deliveries",
      "send sam@example.com",
    ]);
  });

  it("awards the training's skills before it claims the signup", async () => {
    mockLoadShifts.mockResolvedValue([{ ...shift, skillIds: [5] }]);

    await run();

    expect(calls.slice(0, 2)).toEqual(["skill-awards", "claim 1"]);
  });

  it("still awards a training that ended too long ago for a thank-you", async () => {
    const weeksAgo = new Date("2026-11-01T14:00:00Z");
    mockLoadShifts.mockResolvedValue([
      { ...shift, skillIds: [5], start: weeksAgo, end: weeksAgo },
    ]);

    expect(await run()).toEqual({ processed: 1, failed: 0 });
    expect(calls).toEqual(["skill-awards", "claim 1"]);
  });

  it("leaves the signup unclaimed when awarding fails, so the next run retries", async () => {
    mockLoadShifts.mockResolvedValue([{ ...shift, skillIds: [5] }]);
    payload.find.mockRejectedValue(new Error("db gone"));

    expect(await run()).toEqual({ processed: 0, failed: 1 });
    expect(mockClaimSignup).not.toHaveBeenCalled();
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("leaves every failed email for the next run when none went out", async () => {
    mockLoadDueSignups.mockResolvedValue([
      { id: 1, userId: 7 },
      { id: 2, userId: 8 },
    ]);
    mockLoadShifts.mockResolvedValue([shift, { ...second, skillIds: [5] }]);
    mockSendEmail.mockRejectedValue(new Error("SMTP down"));

    expect(await run()).toEqual({ processed: 0, failed: 2 });
    expect(calls).toEqual([
      "claim 1",
      "message-deliveries",
      "skill-awards",
      "claim 2",
      "message-deliveries",
      "release 1",
      "release 2",
    ]);
  });

  it("stops mailing after three failures in a row, even when others went out", async () => {
    const ids = [1, 3, 4, 5];
    mockLoadDueSignups.mockResolvedValue([
      { id: 2, userId: 8 },
      ...ids.map((id) => ({ id, userId: 7 })),
    ]);
    mockLoadShifts.mockResolvedValue([
      second,
      ...ids.map((signupId) => ({ ...shift, signupId })),
    ]);
    mockSendEmail.mockImplementation(async ({ to }: { to: string }) => {
      if (to === "sam@example.com") throw new Error("SMTP down");
    });

    expect(await run()).toEqual({ processed: 1, failed: 3 });
    expect(mockClaimSignup).not.toHaveBeenCalledWith(payload, 5, NOW);
    expect(calls.filter((call) => call.startsWith("release"))).toEqual([
      "release 1",
      "release 3",
      "release 4",
    ]);
  });

  it("reuses the failed delivery of an earlier run", async () => {
    payload.find.mockResolvedValue({ docs: [{ id: 11 }] });
    payload.update.mockResolvedValue({ id: 11 });

    expect(await run()).toEqual({ processed: 1, failed: 0 });
    expect(payload.create).not.toHaveBeenCalled();
    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 11,
        data: expect.objectContaining({ status: "sent", error: null }),
      }),
    );
  });

  it("keeps the claim when an email fails after others went out", async () => {
    mockLoadDueSignups.mockResolvedValue([
      { id: 2, userId: 8 },
      { id: 1, userId: 7 },
    ]);
    mockLoadShifts.mockResolvedValue([second, shift]);
    mockSendEmail.mockImplementation(async ({ to }: { to: string }) => {
      if (to === "sam@example.com") throw new Error("Mailbox full");
    });

    await run();

    expect(mockReleaseSignup).not.toHaveBeenCalled();
    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 11,
        data: { status: "failed", error: "Mailbox full" },
      }),
    );
  });

  it("releases the claim when something fails before sending", async () => {
    payload.create.mockRejectedValue(new Error("db gone"));

    expect(await run()).toEqual({ processed: 0, failed: 1 });
    expect(mockSendEmail).not.toHaveBeenCalled();
    expect(calls).toEqual(["claim 1", "release 1"]);
  });

  it("claims ended shifts while emails are off, so they are never mailed later", async () => {
    afterShiftEmails = false;

    expect(await run()).toEqual({ processed: 1, failed: 0 });
    expect(calls).toEqual(["claim 1"]);
  });

  it("awards but leaves the email for later without SERVER_URL", async () => {
    delete process.env.SERVER_URL;
    mockLoadShifts.mockResolvedValue([{ ...shift, skillIds: [5] }]);

    await run();

    expect(calls).toEqual(["skill-awards"]);
  });

  it("does not thank a no-show", async () => {
    mockLoadShifts.mockResolvedValue([{ ...shift, attendance: "no-show" }]);

    await run();

    expect(mockSendEmail).not.toHaveBeenCalled();
    expect(payload.create).not.toHaveBeenCalled();
  });
});

describe("syncTrainingAwards", () => {
  const payload = {
    find: mock(),
    create: mock(),
    count: mock(),
    delete: mock(),
  };
  const training = { ...shift, skillIds: [5, 6] };
  const sync = (record: ShiftRecord) =>
    syncTrainingAwards(payload as never, record, NOW);

  beforeEach(() => {
    for (const fn of Object.values(payload)) fn.mockReset();
    payload.find.mockResolvedValue({ docs: [] });
  });

  it("awards the training's skills to someone who attended", async () => {
    expect(await sync(training)).toEqual([5, 6]);
    expect(payload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          user: 7,
          skill: 5,
          source: "training",
          event: 3,
        }),
      }),
    );
  });

  it("keeps a skill a coordinator already gave", async () => {
    payload.find.mockResolvedValue({ docs: [{ skill: 5 }] });

    expect(await sync(training)).toEqual([6]);
    expect(payload.create).toHaveBeenCalledTimes(1);
  });

  it("counts an award the job made at the same moment as given", async () => {
    payload.create.mockRejectedValueOnce(new Error("duplicate key value"));
    payload.count.mockResolvedValue({ totalDocs: 1 });

    expect(await sync(training)).toEqual([6]);
  });

  it("takes back only this training's awards from a no-show", async () => {
    expect(await sync({ ...training, attendance: "no-show" })).toEqual([]);
    expect(payload.create).not.toHaveBeenCalled();
    expect(payload.delete).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "skill-awards",
        where: {
          user: { equals: 7 },
          event: { equals: 3 },
          source: { equals: "training" },
        },
      }),
    );
  });

  it("does nothing for a shift that teaches no skills", async () => {
    expect(await sync({ ...shift, attendance: "no-show" })).toEqual([]);
    expect(payload.delete).not.toHaveBeenCalled();
  });
});
