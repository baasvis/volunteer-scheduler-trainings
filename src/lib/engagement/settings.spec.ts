import { describe, expect, it } from "bun:test";
import type { VolunteerSetting } from "@/payload-types";
import { isMarkKey, markInfo } from "./marks";
import { DEFAULT_SETTINGS, normalizeSettings } from "./settings";

const saved = (overrides: Partial<VolunteerSetting> = {}) => ({
  id: 1,
  regularMinShifts: DEFAULT_SETTINGS.regularMinShifts,
  regularWindowDays: DEFAULT_SETTINGS.regularWindowDays,
  perks: DEFAULT_SETTINGS.perks.map((text) => ({ text })),
  cardNote: DEFAULT_SETTINGS.cardNote,
  milestones: DEFAULT_SETTINGS.milestones,
  afterShiftEmails: DEFAULT_SETTINGS.afterShiftEmails,
  afterShiftDelayHours: DEFAULT_SETTINGS.afterShiftDelayHours,
  afterShiftSubject: DEFAULT_SETTINGS.afterShiftSubject,
  afterShiftBody: DEFAULT_SETTINGS.afterShiftBody,
  ...overrides,
});

describe("normalizeSettings", () => {
  it("reads a global holding the defaults as the defaults", () => {
    expect(normalizeSettings(saved())).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps an emptied list empty and fills optional fields left empty", () => {
    const settings = normalizeSettings(
      saved({
        perks: [{ text: "Coffee" }],
        milestones: [],
        cardNote: null,
        afterShiftEmails: null,
      }),
    );
    expect(settings.perks).toEqual(["Coffee"]);
    expect(settings.milestones).toEqual([]);
    expect(settings.cardNote).toBe(DEFAULT_SETTINGS.cardNote);
    expect(settings.afterShiftEmails).toBe(false);
  });

  it("sorts milestones and draws an unknown badge as the star", () => {
    const settings = normalizeSettings(
      saved({
        milestones: [
          { shifts: 10, label: "10 shifts", badge: "unknown" },
          { shifts: 2, label: "Two", badge: "sprig" },
        ],
      }),
    );
    expect(settings.milestones).toEqual([
      { shifts: 2, label: "Two", badge: "sprig" },
      { shifts: 10, label: "10 shifts", badge: "star" },
    ]);
  });

  it("only uses milestone marks for the default milestones", () => {
    for (const milestone of DEFAULT_SETTINGS.milestones) {
      expect(isMarkKey(milestone.badge)).toBe(true);
      expect(markInfo(milestone.badge).kind).toBe("milestone");
    }
  });
});
