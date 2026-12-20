import { beforeEach, describe, expect, it, mock } from "bun:test";

const { moveSectionsWithEvent } = await import("./move-sections-with-event");

describe("moveSectionsWithEvent", () => {
  const payload = { find: mock(), update: mock() };
  const req = { payload };
  const event = {
    id: 4,
    start_date: "2026-12-18T18:00:00.000Z",
    end_date: "2026-12-18T22:00:00.000Z",
  };
  const run = (
    doc: Record<string, unknown>,
    operation: "create" | "update" = "update",
  ) =>
    moveSectionsWithEvent({
      doc,
      previousDoc: event,
      operation,
      req,
    } as unknown as Parameters<typeof moveSectionsWithEvent>[0]);

  beforeEach(() => {
    payload.find.mockReset();
    payload.update.mockReset();
    payload.find.mockResolvedValue({ docs: [] });
    payload.find.mockResolvedValueOnce({
      docs: [
        {
          id: 1,
          start_date: "2026-12-18T17:30:00.000Z",
          end_date: "2026-12-18T19:00:00.000Z",
        },
        { id: 2, start_date: null, end_date: null },
      ],
    });
  });

  it("moves each shift by the same amount as the event", async () => {
    const moved = {
      ...event,
      start_date: "2026-12-20T19:00:00.000Z",
      end_date: "2026-12-20T23:00:00.000Z",
    };

    const result = await run(moved);

    expect(result).toBe(moved);
    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "sections",
        where: { event: { equals: 4 } },
        req,
      }),
    );
    expect(payload.update).toHaveBeenCalledTimes(1);
    expect(payload.update).toHaveBeenCalledWith({
      collection: "sections",
      id: 1,
      data: {
        start_date: "2026-12-20T18:30:00.000Z",
        end_date: "2026-12-20T20:00:00.000Z",
      },
      depth: 0,
      req,
    });
  });

  it("keeps a shift's local time when the clocks go back in between", async () => {
    // 18:00 on Saturday 24 Oct (summer time) to 18:00 a week later (winter time)
    const summer = {
      ...event,
      start_date: "2026-10-24T16:00:00.000Z",
      end_date: "2026-10-24T20:00:00.000Z",
    };
    payload.find.mockReset();
    payload.find.mockResolvedValue({ docs: [] });
    payload.find.mockResolvedValueOnce({
      docs: [
        {
          id: 1,
          start_date: "2026-10-24T15:30:00.000Z",
          end_date: "2026-10-24T17:00:00.000Z",
        },
      ],
    });

    await moveSectionsWithEvent({
      doc: {
        ...summer,
        start_date: "2026-10-31T17:00:00.000Z",
        end_date: "2026-10-31T21:00:00.000Z",
      },
      previousDoc: summer,
      operation: "update",
      req,
    } as unknown as Parameters<typeof moveSectionsWithEvent>[0]);

    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          start_date: "2026-10-31T16:30:00.000Z",
          end_date: "2026-10-31T18:00:00.000Z",
        },
      }),
    );
  });

  it("leaves shifts in place when only the end changes", async () => {
    await run({ ...event, end_date: "2026-12-18T23:00:00.000Z" });

    expect(payload.find).not.toHaveBeenCalled();
  });

  it("leaves shifts in place when only the start changes", async () => {
    await run({ ...event, start_date: "2026-12-18T17:00:00.000Z" });

    expect(payload.find).not.toHaveBeenCalled();
  });

  it("does nothing for a new event", async () => {
    await run({ ...event, start_date: "2026-12-20T19:00:00.000Z" }, "create");

    expect(payload.find).not.toHaveBeenCalled();
  });
});
