import { addMonths } from "date-fns";
import { daysOfWeek } from "@/constants/days-of-week";
import { format } from "@/utils/tz-format";
import type { VolunteerRecord } from "./audience";
import { skillProgress } from "./badges";
import type { EngagementSettings } from "./settings";
import {
  DAY_MS,
  daysAgo,
  isAttended,
  monthKeyOf,
  type VolunteerSummary,
} from "./shifts";
import type { ShiftRecord, SkillSummary } from "./types";

// Mid-month, so the time zone can't move it into another month
const monthsAfter = (key: string, months: number) =>
  monthKeyOf(addMonths(new Date(`${key}-15T12:00:00Z`), months));

const firstMonthOf = (summary: VolunteerSummary) =>
  summary.firstShift ? monthKeyOf(summary.firstShift) : null;

const shiftsIn = (summary: VolunteerSummary, month: string) =>
  summary.attended.filter((shift) => monthKeyOf(shift.start) === month);

const countNew = (summaries: VolunteerSummary[], month: string) =>
  summaries.filter((summary) => firstMonthOf(summary) === month).length;

// Roles are typed per event, so "led a shift" can only be read from the name.
const hasCoordinated = ({ summary }: VolunteerRecord) =>
  summary.attended.some((shift) =>
    shift.roleTitle.toLowerCase().includes("coordinator"),
  );

const getTotals = (records: VolunteerRecord[], now: Date) => {
  const summaries = records.map((record) => record.summary);
  const thisMonth = monthKeyOf(now);
  const active30 = summaries.filter(
    (summary) => summary.lastShift && summary.lastShift >= daysAgo(now, 30),
  );
  const active90 = summaries.filter(
    (summary) => summary.lastShift && summary.lastShift >= daysAgo(now, 90),
  );
  const shifts90 = active90.reduce(
    (total, summary) => total + summary.shiftsLast90,
    0,
  );

  return {
    active30: active30.length,
    active90: active90.length,
    regulars: records.filter((record) => record.regular.isRegular).length,
    newThisMonth: countNew(summaries, thisMonth),
    newLastMonth: countNew(summaries, monthsAfter(thisMonth, -1)),
    shiftsPerActiveVolunteer90:
      active90.length === 0 ? 0 : shifts90 / active90.length,
  };
};

const getFunnel = (records: VolunteerRecord[]) => {
  const atLeast = (shiftCount: number) =>
    records.filter((record) => record.summary.totalShifts >= shiftCount).length;

  return [
    { label: "Signed up for an account", count: records.length },
    { label: "Did a first shift", count: atLeast(1) },
    { label: "Came back (2+ shifts)", count: atLeast(2) },
    { label: "5+ shifts", count: atLeast(5) },
    { label: "10+ shifts", count: atLeast(10) },
    {
      label: "Regular right now",
      count: records.filter((record) => record.regular.isRegular).length,
    },
    {
      label: "Learned at least one skill",
      count: records.filter((record) => record.skillIds.size > 0).length,
    },
    {
      label: "Coordinated a shift",
      count: records.filter(hasCoordinated).length,
    },
  ];
};

const getReturnRate = (summaries: VolunteerSummary[], now: Date) => {
  const eligible = summaries.filter(
    (summary) => summary.firstShift && summary.firstShift <= daysAgo(now, 60),
  );
  const returned = eligible.filter(
    ({ attended: [first, second] }) =>
      second !== undefined &&
      second.start.getTime() - first.start.getTime() <= 60 * DAY_MS,
  );

  return {
    eligible: eligible.length,
    returned: returned.length,
    rate: eligible.length === 0 ? null : returned.length / eligible.length,
  };
};

const getCohorts = (
  summaries: VolunteerSummary[],
  months: string[],
  thisMonth: string,
) =>
  months.map((month) => {
    const members = summaries.filter(
      (summary) => firstMonthOf(summary) === month,
    );
    const stillComing = [1, 2, 3].map((monthsLater) => {
      const target = monthsAfter(month, monthsLater);
      if (target > thisMonth || members.length === 0) return null;
      return members.filter((summary) => shiftsIn(summary, target).length > 0)
        .length;
    });
    return { month, size: members.length, stillComing };
  });

const getActivity = (summaries: VolunteerSummary[], months: string[]) =>
  months.map((month) => {
    const active = summaries.filter(
      (summary) => shiftsIn(summary, month).length > 0,
    );
    return {
      month,
      shifts: active.flatMap((summary) => shiftsIn(summary, month)).length,
      volunteers: active.length,
      newVolunteers: countNew(summaries, month),
    };
  });

const getNoShows = (shifts: ShiftRecord[], now: Date) => {
  const ended = shifts.filter(
    (shift) => shift.end <= now && shift.end >= daysAgo(now, 90),
  );
  const noShows = ended.filter(
    (shift) => shift.attendance === "no-show",
  ).length;

  return {
    noShows,
    total: ended.length,
    rate: ended.length === 0 ? null : noShows / ended.length,
  };
};

const getShiftsByWeekday = (shifts: ShiftRecord[], now: Date) => {
  const weekdays = shifts
    .filter(
      (shift) =>
        isAttended(shift, now) &&
        shift.start >= daysAgo(now, 90) &&
        shift.start <= now,
    )
    .map((shift) => format(shift.start, "EEEE"));

  return daysOfWeek.map(({ name }) => ({
    weekday: name,
    shifts: weekdays.filter((weekday) => weekday === name).length,
  }));
};

const getLapsed = (records: VolunteerRecord[], minShifts: number, now: Date) =>
  records
    .filter(
      ({ summary }) =>
        summary.totalShifts >= minShifts &&
        summary.lastShift &&
        summary.lastShift < daysAgo(now, 30) &&
        summary.lastShift >= daysAgo(now, 180) &&
        summary.upcoming.length === 0,
    )
    .sort((a, b) => b.summary.totalShifts - a.summary.totalShifts);

const getSkillDemand = (records: VolunteerRecord[], skills: SkillSummary[]) => {
  const progress = records.map((record) => ({
    hasShiftComing: record.summary.upcoming.length > 0,
    ...skillProgress(skills, record.skillIds, record.summary.totalShifts),
  }));

  return skills.map((skill) => {
    const have = progress.filter((volunteer) =>
      volunteer.earned.some((earned) => earned.id === skill.id),
    );
    const ready = progress.filter((volunteer) =>
      volunteer.ready.some((readySkill) => readySkill.id === skill.id),
    );
    return {
      skill,
      have: have.length,
      ready: ready.length,
      readySoon: ready.filter((volunteer) => volunteer.hasShiftComing).length,
    };
  });
};

export const computeInsights = ({
  records,
  shifts,
  skills,
  settings,
  now,
}: {
  records: VolunteerRecord[];
  shifts: ShiftRecord[];
  skills: SkillSummary[];
  settings: EngagementSettings;
  now: Date;
}) => {
  const summaries = records.map((record) => record.summary);
  const thisMonth = monthKeyOf(now);
  const months = Array.from({ length: 12 }, (_, index) =>
    monthsAfter(thisMonth, index - 11),
  );

  return {
    totals: getTotals(records, now),
    funnel: getFunnel(records),
    returnRate: getReturnRate(summaries, now),
    cohorts: getCohorts(summaries, months, thisMonth),
    activity: getActivity(summaries, months),
    noShows90: getNoShows(shifts, now),
    byWeekday90: getShiftsByWeekday(shifts, now),
    lapsed: getLapsed(records, settings.regularMinShifts, now),
    skillDemand: getSkillDemand(records, skills),
  };
};
