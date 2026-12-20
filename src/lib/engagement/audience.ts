import { relationIds } from "@/lib/relations";
import type { Message } from "@/payload-types";
import { format } from "@/utils/tz-format";
import type { RegularStatus } from "./regular";
import { daysAgo, type VolunteerSummary } from "./shifts";
import type { ShiftRecord, Volunteer } from "./types";

export const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export type VolunteerRecord = {
  volunteer: Volunteer;
  summary: VolunteerSummary;
  skillIds: Set<number>;
  regular: RegularStatus;
};

type Audience = NonNullable<Message["audience"]>;
type ShiftFilter = NonNullable<Audience["didShift"]>;

const isSet = (value: number | null | undefined): value is number =>
  typeof value === "number";

const isShiftFilterSet = (filter: ShiftFilter) =>
  Boolean(filter.roleContains?.trim()) ||
  Boolean(filter.weekday) ||
  relationIds(filter.tags).length > 0 ||
  isSet(filter.withinDays);

const shiftMatches = (shift: ShiftRecord, filter: ShiftFilter, now: Date) => {
  const role = filter.roleContains?.trim().toLowerCase();
  const tagIds = relationIds(filter.tags);

  if (role && !shift.roleTitle.toLowerCase().includes(role)) {
    return false;
  }
  if (
    filter.weekday &&
    format(shift.start, "EEEE").toLowerCase() !== filter.weekday
  ) {
    return false;
  }
  if (tagIds.length > 0 && !tagIds.some((id) => shift.tagIds.includes(id))) {
    return false;
  }
  if (filter.withinDays && shift.start < daysAgo(now, filter.withinDays)) {
    return false;
  }
  return true;
};

export const matchesAudience = (
  { summary, skillIds, regular }: VolunteerRecord,
  audience: Audience,
  now: Date,
) => {
  const { minShifts, maxShifts, activeWithinDays, inactiveForDays, didShift } =
    audience;
  const { lastShift } = summary;

  if (isSet(minShifts) && summary.totalShifts < minShifts) {
    return false;
  }
  if (isSet(maxShifts) && summary.totalShifts > maxShifts) {
    return false;
  }
  if (
    activeWithinDays &&
    (!lastShift || lastShift < daysAgo(now, activeWithinDays))
  ) {
    return false;
  }
  if (
    inactiveForDays &&
    (!lastShift || lastShift >= daysAgo(now, inactiveForDays))
  ) {
    return false;
  }
  if (!relationIds(audience.hasSkills).every((id) => skillIds.has(id))) {
    return false;
  }
  if (relationIds(audience.lacksSkills).some((id) => skillIds.has(id))) {
    return false;
  }
  if (audience.regulars === "only" && !regular.isRegular) {
    return false;
  }
  if (audience.regulars === "exclude" && regular.isRegular) {
    return false;
  }
  if (didShift && isShiftFilterSet(didShift)) {
    return summary.attended.some((shift) => shiftMatches(shift, didShift, now));
  }
  return true;
};

const describeShift = (filter: ShiftFilter, tagNames: Map<number, string>) => {
  const role = filter.roleContains?.trim();
  const tags = relationIds(filter.tags).map(
    (id) => tagNames.get(id) ?? `#${id}`,
  );
  let text = role ? `did a "${role}" shift` : "did a shift";

  if (filter.weekday) {
    text += ` on a ${filter.weekday[0].toUpperCase()}${filter.weekday.slice(1)}`;
  }
  if (tags.length > 0) {
    text += ` tagged ${tags.join(" or ")}`;
  }
  if (filter.withinDays) {
    text += ` in the last ${filter.withinDays} days`;
  }
  return text;
};

export const describeAudience = (
  audience: Audience,
  names: { skills: Map<number, string>; tags: Map<number, string> },
) => {
  const { minShifts, maxShifts, didShift } = audience;
  const skillList = (list: Audience["hasSkills"]) =>
    relationIds(list)
      .map((id) => names.skills.get(id) ?? `skill #${id}`)
      .join(", ");
  const parts: string[] = [];

  if (isSet(minShifts) && isSet(maxShifts)) {
    parts.push(`did ${minShifts}–${maxShifts} shifts`);
  } else if (isSet(minShifts)) {
    parts.push(`did at least ${minShifts} shifts`);
  } else if (isSet(maxShifts)) {
    parts.push(`did at most ${maxShifts} shifts`);
  }
  if (audience.activeWithinDays) {
    parts.push(`volunteered in the last ${audience.activeWithinDays} days`);
  }
  if (audience.inactiveForDays) {
    parts.push(`have not volunteered for ${audience.inactiveForDays} days`);
  }
  if (relationIds(audience.hasSkills).length > 0) {
    parts.push(`have ${skillList(audience.hasSkills)}`);
  }
  if (relationIds(audience.lacksSkills).length > 0) {
    parts.push(`do not have ${skillList(audience.lacksSkills)}`);
  }
  if (audience.regulars === "only") {
    parts.push("are regulars");
  }
  if (audience.regulars === "exclude") {
    parts.push("are not regulars");
  }
  if (didShift && isShiftFilterSet(didShift)) {
    parts.push(describeShift(didShift, names.tags));
  }

  if (parts.length === 0) {
    return "Every volunteer with an account";
  }
  return `Volunteers who ${parts.join(", and ")}`;
};
