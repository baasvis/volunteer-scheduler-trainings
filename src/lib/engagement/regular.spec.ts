import { describe, expect, it } from "bun:test";
import { regularStatus } from "./regular";
import { DAY_MS } from "./shifts";

const NOW = new Date("2026-10-07T12:00:00Z");
const ago = (days: number) => new Date(NOW.getTime() - days * DAY_MS);
const rule = { regularMinShifts: 4, regularWindowDays: 60 };

describe("regularStatus", () => {
  it("makes someone a regular with enough shifts inside the window", () => {
    const starts = [ago(50), ago(30), ago(20), ago(10), ago(90)];
    const status = regularStatus(starts, rule, "auto", NOW);
    expect(status.isRegular).toBe(true);
    expect(status.shiftsInWindow).toBe(4);
    expect(status.validUntil).toEqual(
      new Date(ago(50).getTime() + 60 * DAY_MS),
    );
  });

  it("says how many shifts are missing", () => {
    const status = regularStatus([ago(61), ago(5), ago(3)], rule, "auto", NOW);
    expect(status.isRegular).toBe(false);
    expect(status.shiftsNeeded).toBe(2);
    expect(status.validUntil).toBeNull();
  });

  it("lets an admin override the rule both ways", () => {
    expect(regularStatus([], rule, "always", NOW).isRegular).toBe(true);
    const never = regularStatus(
      [ago(1), ago(2), ago(3), ago(4)],
      rule,
      "never",
      NOW,
    );
    expect(never.isRegular).toBe(false);
    expect(never.basis).toBe("override");
  });

  it("ignores shifts in the future", () => {
    const starts = [ago(1), ago(2), ago(3), ago(-2)];
    expect(regularStatus(starts, rule, "auto", NOW).isRegular).toBe(false);
  });
});
