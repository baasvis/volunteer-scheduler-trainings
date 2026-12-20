import { beforeEach, describe, expect, it, mock } from "bun:test";

const { emailNewRoleTime } = await import("./email-new-role-time");

describe("emailNewRoleTime", () => {
  const payload = { findByID: mock(), count: mock(), jobs: { queue: mock() } };
  const cook = { id: 3, section: null };
  const bar = {
    id: 9,
    start_date: "2099-12-18T18:00:00.000Z",
    end_date: "2099-12-18T19:00:00.000Z",
  };
  const run = (doc: object, previousDoc: object, operation = "update") =>
    emailNewRoleTime({
      doc,
      previousDoc,
      operation,
      req: { payload },
    } as never);

  beforeEach(() => {
    payload.findByID.mockReset();
    payload.jobs.queue.mockReset();
    payload.count.mockResolvedValue({ totalDocs: 0 });
  });

  it("passes the old shift's times when the role moves", async () => {
    payload.findByID.mockResolvedValue(bar);

    await run({ ...cook, section: 8 }, { ...cook, section: 9 });

    expect(payload.jobs.queue).toHaveBeenCalledWith(
      expect.objectContaining({
        input: {
          roleId: 3,
          before: { start_date: bar.start_date, end_date: bar.end_date },
        },
      }),
    );
  });

  it("passes no times when the role followed the event before", async () => {
    await run({ ...cook, section: 9 }, cook);

    expect(payload.findByID).not.toHaveBeenCalled();
    expect(payload.jobs.queue).toHaveBeenCalledWith(
      expect.objectContaining({
        input: {
          roleId: 3,
          before: { start_date: undefined, end_date: undefined },
        },
      }),
    );
  });

  it("does nothing when the role stays in its shift", async () => {
    await run({ ...cook, title: "Chef" }, cook);

    expect(payload.jobs.queue).not.toHaveBeenCalled();
  });
});
