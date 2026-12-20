import { beforeEach, describe, expect, it, mock } from "bun:test";

const { queueNewTimeEmails, queueNewTimeEmailsTask } = await import(
  "./queue-new-time-emails"
);

const evening = {
  id: 4,
  start_date: "2099-12-18T17:00:00.000Z",
  end_date: "2099-12-18T21:00:00.000Z",
};
const later = { ...evening, start_date: "2099-12-18T16:00:00.000Z" };
const bar = {
  id: 9,
  start_date: "2099-12-18T18:00:00.000Z",
  end_date: "2099-12-18T19:00:00.000Z",
};

const signup = (id: number, event: object, section: number | null = null) => ({
  id,
  event,
  role: { id: 1, section },
});

describe("queue-new-time-emails", () => {
  let pages: { docs: unknown[]; hasNextPage: boolean }[];
  let sections: unknown[];
  const payload = {
    count: mock(),
    find: mock(async ({ collection }: { collection: string }) => {
      if (collection === "signups") {
        return pages.shift() ?? { docs: [], hasNextPage: false };
      }
      return { docs: collection === "sections" ? sections : [] };
    }),
    jobs: { queue: mock() },
  };
  const req = { payload };
  const run = (input: Record<string, unknown>) =>
    (queueNewTimeEmailsTask.handler as (args: unknown) => Promise<unknown>)({
      input,
      req,
    });

  beforeEach(() => {
    pages = [];
    sections = [];
    payload.find.mockClear();
    payload.jobs.queue.mockReset();
    payload.count.mockReset();
    payload.count.mockResolvedValue({ totalDocs: 0 });
  });

  it("queues one job unless one for the same shift is still waiting", async () => {
    await queueNewTimeEmails(req as never, { sectionId: 9, before: bar });

    expect(payload.count).toHaveBeenCalledWith({
      collection: "payload-jobs",
      where: {
        processing: { equals: false },
        completedAt: { exists: false },
        hasError: { not_equals: true },
        taskSlug: { equals: "queue-new-time-emails" },
        "input.sectionId": { equals: 9 },
      },
      req,
    });
    expect(payload.jobs.queue).toHaveBeenCalledWith({
      task: "queue-new-time-emails",
      queue: "new-times",
      input: { sectionId: 9, before: bar },
      req,
    });

    payload.jobs.queue.mockReset();
    payload.count.mockResolvedValue({ totalDocs: 1 });
    await queueNewTimeEmails(req as never, { sectionId: 9, before: bar });

    expect(payload.jobs.queue).not.toHaveBeenCalled();
  });

  it("only looks at signups that follow the event's times", async () => {
    await run({ eventId: 4, before: evening });

    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "signups",
        where: {
          event: { equals: 4 },
          or: [
            { "role.section": { exists: false } },
            { "role.section.start_date": { exists: false } },
          ],
        },
      }),
    );
  });

  it("queues the new time for every page of signups", async () => {
    pages = [
      { docs: [signup(21, later)], hasNextPage: true },
      { docs: [signup(22, later)], hasNextPage: false },
    ];

    await run({ eventId: 4, before: evening });

    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({ collection: "signups", page: 2 }),
    );
    expect(payload.jobs.queue).toHaveBeenCalledTimes(2);
    expect(payload.jobs.queue).toHaveBeenCalledWith({
      task: "send-event-signup-confirmation-email",
      queue: "new-times",
      input: {
        signupId: 22,
        newTime: "2099-12-18T16:00:00.000Z--2099-12-18T21:00:00.000Z",
      },
      req,
    });
  });

  it("uses the shift's own times, and the event's when it had none before", async () => {
    pages = [{ docs: [signup(21, evening, 9)], hasNextPage: false }];
    sections = [bar];

    await run({ roleId: 1 });

    expect(payload.jobs.queue).toHaveBeenCalledWith(
      expect.objectContaining({
        input: {
          signupId: 21,
          newTime: "2099-12-18T18:00:00.000Z--2099-12-18T19:00:00.000Z",
        },
      }),
    );
  });

  it("skips shifts that have ended, or had ended before the change", async () => {
    const past = {
      id: 5,
      start_date: "2020-01-02T18:00:00.000Z",
      end_date: "2020-01-02T22:00:00.000Z",
    };
    pages = [
      { docs: [signup(21, past), signup(22, evening)], hasNextPage: false },
    ];

    await run({ roleId: 1, before: past });

    expect(payload.jobs.queue).not.toHaveBeenCalled();
  });
});
