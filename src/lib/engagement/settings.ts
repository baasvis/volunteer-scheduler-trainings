import type { VolunteerSetting } from "@/payload-types";
import { type MarkKey, toMarkKey } from "./marks";

export type Milestone = {
  shifts: number;
  label: string;
  badge: MarkKey;
};

export type EngagementSettings = {
  regularMinShifts: number;
  regularWindowDays: number;
  perks: string[];
  cardNote: string;
  milestones: Milestone[];
  afterShiftEmails: boolean;
  afterShiftDelayHours: number;
  afterShiftSubject: string;
  afterShiftBody: string;
};

export const DEFAULT_SETTINGS: EngagementSettings = {
  regularMinShifts: 4,
  regularWindowDays: 60,
  perks: [],
  cardNote: "Show this screen at the bar.",
  milestones: [
    { shifts: 1, label: "First shift", badge: "sprout" },
    { shifts: 5, label: "5 shifts", badge: "sprig" },
    { shifts: 10, label: "10 shifts", badge: "sapling" },
    { shifts: 25, label: "25 shifts", badge: "tree" },
    { shifts: 50, label: "50 shifts", badge: "grove" },
    { shifts: 100, label: "100 shifts", badge: "lilac" },
  ],
  afterShiftEmails: false,
  afterShiftDelayHours: 3,
  afterShiftSubject: "Thank you for your shift, {name}!",
  afterShiftBody: [
    "Hi {name},",
    "Thank you for volunteering at {event}. Every shift keeps us going, and we are really glad you were there.",
    "Hope to see you again soon!",
  ].join("\n\n"),
};

export const normalizeSettings = (
  settings: VolunteerSetting,
): EngagementSettings => ({
  regularMinShifts: settings.regularMinShifts,
  regularWindowDays: settings.regularWindowDays,
  perks: (settings.perks ?? []).map((perk) => perk.text),
  cardNote: settings.cardNote ?? DEFAULT_SETTINGS.cardNote,
  milestones: (settings.milestones ?? [])
    .map((milestone) => ({
      shifts: milestone.shifts,
      label: milestone.label,
      badge: toMarkKey(milestone.badge),
    }))
    .sort((a, b) => a.shifts - b.shifts),
  afterShiftEmails:
    settings.afterShiftEmails ?? DEFAULT_SETTINGS.afterShiftEmails,
  afterShiftDelayHours: settings.afterShiftDelayHours,
  afterShiftSubject: settings.afterShiftSubject,
  afterShiftBody: settings.afterShiftBody,
});
