import { beforeEach, describe, expect, it, mock } from "bun:test";

const { emailEventTimeForDeletedShift, emailNewShiftTime } = await import(
  "./email-new-shift-time"
);

const payload = {
  find: mock(),
  findByID: mock(),
  count: mock(),
  jobs: { queue: mock() },
};
const bar = {
  id: 9,
  start_date: "2099-12-18T18:00:00.000Z",
  end_date: "2099-12-18T19:00:00.000Z",
};

beforeEach(() => {
  payload.find.mockReset();
  payload.findByID.mockReset();
  payload.jobs.queue.mockReset();
  payload.count.mockResolvedValue({ totalDocs: 0 });
  payload.find.mockResolvedValue({ docs: [{ id: 3 }, { id: 5 }] });
});

describe("emailNewShiftTime", () => {
  const run = (doc: object, operation = "update") =>
    emailNewShiftTime({
      doc,
      previousDoc: bar,
      operation,
      req: { payload, context: {} },
    } as never);

  it("queues the new time with the shift's old times", async () => {
    await run({ ...bar, end_date: "2099-12-18T19:30:00.000Z" });

    expect(payload.jobs.queue).toHaveBeenCalledWith(
      expect.objectContaining({
        input: {
          sectionId: 9,
          before: { start_date: bar.start_date, end_date: bar.end_date },
        },
      }),
    );
  });

  it("does nothing when only the title changes", async () => {
    await run({ ...bar, title: "Bar" });

    expect(payload.jobs.queue).not.toHaveBeenCalled();
  });
});

describe("emailEventTimeForDeletedShift", () => {
  const run = (context = {}) =>
    emailEventTimeForDeletedShift({
      id: 9,
      req: { payload, context },
    } as never);

  it("emails its roles, which go back to the event's times", async () => {
    payload.findByID.mockResolvedValue(bar);

    await run();

    expect(payload.jobs.queue).toHaveBeenCalledWith(
      expect.objectContaining({
        input: {
          roleIds: [3, 5],
          before: { start_date: bar.start_date, end_date: bar.end_date },
        },
      }),
    );
  });

  it("does nothing for a shift that used the event's times", async () => {
    payload.findByID.mockResolvedValue({ id: 9, start_date: null });

    await run();

    expect(payload.jobs.queue).not.toHaveBeenCalled();
  });

  it("does nothing when the whole event is deleted", async () => {
    await run({ deletingEvent: true });

    expect(payload.findByID).not.toHaveBeenCalled();
  });
});
