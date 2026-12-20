import { beforeEach, describe, expect, it, mock } from "bun:test";

const { emailNewEventTime } = await import("./email-new-event-time");
const { queueNewTimeEmailsTask } = await import(
  "@/collections/signups/tasks/queue-new-time-emails"
);

describe("emailNewEventTime", () => {
  const payload = { count: mock(), jobs: { queue: mock() } };
  const req = { payload };
  const evening = {
    id: 4,
    start_date: "2099-12-18T17:00:00.000Z",
    end_date: "2099-12-18T21:00:00.000Z",
  };
  const run = (doc: object, operation = "update") =>
    emailNewEventTime({ doc, previousDoc: evening, operation, req } as never);

  beforeEach(() => {
    payload.jobs.queue.mockReset();
    payload.count.mockResolvedValue({ totalDocs: 0 });
  });

  it("queues the new time with the event's old times", async () => {
    await run({ ...evening, start_date: "2099-12-18T16:00:00.000Z" });

    expect(payload.jobs.queue).toHaveBeenCalledWith(
      expect.objectContaining({
        input: {
          eventId: 4,
          before: {
            start_date: evening.start_date,
            end_date: evening.end_date,
          },
        },
      }),
    );
  });

  it("does nothing when the times stay the same", async () => {
    await run({ ...evening, title: "Renamed" });

    expect(payload.jobs.queue).not.toHaveBeenCalled();
  });

  it("does nothing for a new event", async () => {
    await run(evening, "create");

    expect(payload.jobs.queue).not.toHaveBeenCalled();
  });

  it("emails nobody when the time is changed and changed back before the job runs", async () => {
    const queued: { task: string; input: object }[] = [];
    const jobs = {
      count: async () => ({
        totalDocs: queued.filter((job) => job.task === "queue-new-time-emails")
          .length,
      }),
      find: async ({ collection }: { collection: string }) =>
        collection === "signups"
          ? {
              docs: [
                { id: 21, event: evening, role: { id: 1, section: null } },
              ],
              hasNextPage: false,
            }
          : { docs: [] },
      jobs: { queue: async (job: (typeof queued)[number]) => queued.push(job) },
    };
    const save = (doc: object, previousDoc: object) =>
      emailNewEventTime({
        doc,
        previousDoc,
        operation: "update",
        req: { payload: jobs },
      } as never);
    const earlier = { ...evening, start_date: "2099-12-18T16:00:00.000Z" };

    await save(earlier, evening);
    await save(evening, earlier);
    await (
      queueNewTimeEmailsTask.handler as (args: unknown) => Promise<unknown>
    )({ input: queued[0].input, req: { payload: jobs } });

    expect(queued.map((job) => job.task)).toEqual(["queue-new-time-emails"]);
  });
});
