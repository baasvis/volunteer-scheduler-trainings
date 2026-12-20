import type { EngagementSettings } from "./settings";
import { DAY_MS } from "./shifts";
import type { RegularOverride } from "./types";

export type RegularStatus = {
  isRegular: boolean;
  basis: "rule" | "override";
  shiftsInWindow: number;
  shiftsNeeded: number;
  validUntil: Date | null;
};

// A rolling window, so nobody loses their status on the 1st of the month
export const regularStatus = (
  attendedStarts: Date[],
  rule: Pick<EngagementSettings, "regularMinShifts" | "regularWindowDays">,
  override: RegularOverride,
  now: Date,
): RegularStatus => {
  const windowMs = rule.regularWindowDays * DAY_MS;
  const inWindow = attendedStarts
    .filter(
      (start) =>
        start.getTime() <= now.getTime() &&
        start.getTime() > now.getTime() - windowMs,
    )
    .sort((a, b) => b.getTime() - a.getTime());

  const shiftsInWindow = inWindow.length;
  const shiftsNeeded = Math.max(0, rule.regularMinShifts - shiftsInWindow);

  if (override !== "auto") {
    const isRegular = override === "always";
    return {
      isRegular,
      basis: "override",
      shiftsInWindow,
      shiftsNeeded: isRegular ? 0 : shiftsNeeded,
      validUntil: null,
    };
  }

  const isRegular = shiftsInWindow >= rule.regularMinShifts;
  const nth = inWindow[rule.regularMinShifts - 1];

  return {
    isRegular,
    basis: "rule",
    shiftsInWindow,
    shiftsNeeded,
    validUntil: isRegular && nth ? new Date(nth.getTime() + windowMs) : null,
  };
};
