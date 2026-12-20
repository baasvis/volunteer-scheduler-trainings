import { describe, expect, it } from "bun:test";
import type { EventDetailsRole } from "@/lib/services/get-event-details";
import {
  isFull,
  isSpecialEvent,
  openSpots,
  shiftsOf,
  takingPartSections,
} from "./special-event";

const role = (id: number, maxSignups: number, signups = 0) =>
  ({
    id,
    title: `Role ${id}`,
    maxSignups,
    signups: { docs: Array.from({ length: signups }, (_, index) => index) },
  }) as unknown as EventDetailsRole;

const section = (
  id: number,
  kind: "help" | "join" = "help",
  start: string | null = null,
  end: string | null = null,
) => ({
  id,
  title: `Section ${id}`,
  description: null,
  kind,
  start_date: start,
  end_date: end,
  roles: { docs: [role(id * 10, 2)] },
});

const details = (
  sections: ReturnType<typeof section>[],
  looseRoles: ReturnType<typeof role>[] = [],
) =>
  ({
    title: "Harvest party",
    start_date: "2026-10-17T12:00:00.000Z",
    end_date: "2026-10-17T21:00:00.000Z",
    roles: { docs: looseRoles },
    sections: { docs: sections },
  }) as unknown as Parameters<typeof shiftsOf>[0];

describe("isSpecialEvent", () => {
  it("is special when a section is for guests or has its own times", () => {
    expect(isSpecialEvent(details([section(1)]))).toBe(false);
    expect(isSpecialEvent(details([section(1, "join")]))).toBe(true);
    expect(
      isSpecialEvent(
        details([
          section(
            1,
            "help",
            "2026-10-17T12:00:00.000Z",
            "2026-10-17T15:00:00.000Z",
          ),
        ]),
      ),
    ).toBe(true);
  });
});

describe("shiftsOf", () => {
  it("lists the helping sections by start time, guests left out", () => {
    const party = details([
      section(
        1,
        "help",
        "2026-10-17T18:00:00.000Z",
        "2026-10-17T21:00:00.000Z",
      ),
      section(2, "join"),
      section(
        3,
        "help",
        "2026-10-17T12:00:00.000Z",
        "2026-10-17T15:00:00.000Z",
      ),
    ]);

    expect(shiftsOf(party).map((shift) => shift.title)).toEqual([
      "Section 3",
      "Section 1",
    ]);
    expect(takingPartSections(party).map(({ id }) => id)).toEqual([2]);
  });

  it("gives a section without times the event's times", () => {
    const [shift] = shiftsOf(details([section(1)]));

    expect(shift.start_date).toBe("2026-10-17T12:00:00.000Z");
    expect(shift.end_date).toBe("2026-10-17T21:00:00.000Z");
  });

  it("keeps roles outside a section as a shift of their own", () => {
    const shifts = shiftsOf(details([section(1, "join")], [role(5, 3)]));

    expect(shifts).toHaveLength(1);
    expect(shifts[0].title).toBe("Harvest party");
  });
});

describe("openSpots and isFull", () => {
  it("adds up the free places", () => {
    expect(openSpots([role(1, 4, 1), role(2, 2, 2)])).toBe(3);
    expect(isFull(role(2, 2, 2))).toBe(true);
    expect(isFull(role(1, 4, 1))).toBe(false);
  });

  it("has no limit when a role takes anyone", () => {
    expect(openSpots([role(1, 4, 1), role(2, 0, 30)])).toBeNull();
    expect(isFull(role(2, 0, 30))).toBe(false);
  });
});
