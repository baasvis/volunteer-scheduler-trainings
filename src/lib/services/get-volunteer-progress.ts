import config from "@payload-config";
import { getPayload, type Payload } from "payload";
import { milestoneProgress, skillProgress } from "@/lib/engagement/badges";
import {
  getEngagementSettings,
  loadAwards,
  loadNextTrainings,
  loadShifts,
  loadSkills,
  loadVolunteers,
} from "@/lib/engagement/load";
import { regularStatus } from "@/lib/engagement/regular";
import { summarize } from "@/lib/engagement/shifts";
import type { ShiftRecord } from "@/lib/engagement/types";

export type VolunteerProgress = NonNullable<
  Awaited<ReturnType<typeof getVolunteerProgress>>
>;

export type SkillProgress = Awaited<ReturnType<typeof getSkillProgress>>;

export const getSkillProgress = async (userId: number) => {
  const now = new Date();
  const payload = await getPayload({ config });
  const [shifts, skills, awards] = await Promise.all([
    loadShifts(payload, { userId }),
    loadSkills(payload),
    loadAwards(payload, { userId }),
  ]);

  return withNextSessions(
    payload,
    { shifts, skills, awards },
    summarize(userId, shifts, now).totalShifts,
    now,
  );
};

export const getRegularStatus = async (userId: number) => {
  const payload = await getPayload({ config });
  const record = await loadRecord(payload, userId, new Date());

  if (!record) {
    return null;
  }

  return record.status;
};

export const getVolunteerProgress = async (userId: number) => {
  const now = new Date();
  const payload = await getPayload({ config });
  const [record, skills, awards] = await Promise.all([
    loadRecord(payload, userId, now),
    loadSkills(payload),
    loadAwards(payload, { userId }),
  ]);

  if (!record) {
    return null;
  }

  const { summary, shifts, settings } = record;
  const nextShift = summary.upcoming.at(0);

  return {
    ...record.status,
    summary: {
      totalShifts: summary.totalShifts,
      shiftsLast90: summary.shiftsLast90,
      firstShift: summary.firstShift,
      lastShift: summary.lastShift,
      upcomingShifts: summary.upcoming.length,
      noShows: summary.noShows,
      nextShift: nextShift && {
        eventId: nextShift.eventId,
        title: nextShift.eventTitle,
        start: nextShift.start,
      },
    },
    milestones: milestoneProgress(summary.totalShifts, settings.milestones),
    skills: await withNextSessions(
      payload,
      { shifts, skills, awards },
      summary.totalShifts,
      now,
    ),
  };
};

type Loaded = {
  shifts: ShiftRecord[];
  skills: Awaited<ReturnType<typeof loadSkills>>;
  awards: Awaited<ReturnType<typeof loadAwards>>;
};

const withNextSessions = async (
  payload: Payload,
  { shifts, skills, awards }: Loaded,
  totalShifts: number,
  now: Date,
) => {
  const progress = skillProgress(
    skills,
    new Set(awards.map((award) => award.skillId)),
    totalShifts,
  );
  const nextSessions = await loadNextTrainings(
    payload,
    progress.ready.map((skill) => skill.id),
    now,
    shifts.map((shift) => shift.eventId),
  );

  return {
    earned: progress.earned,
    ready: progress.ready.map((skill) => ({
      skill,
      next: nextSessions.get(skill.id),
    })),
    locked: progress.locked,
  };
};

const loadRecord = async (payload: Payload, userId: number, now: Date) => {
  const [shifts, [volunteer], settings] = await Promise.all([
    loadShifts(payload, { userId }),
    loadVolunteers(payload, { userIds: [userId] }),
    getEngagementSettings(payload),
  ]);

  if (!volunteer) {
    return null;
  }

  const summary = summarize(userId, shifts, now);

  return {
    shifts,
    settings,
    summary,
    status: {
      name: volunteer.preferredName,
      regular: regularStatus(
        summary.attended.map((shift) => shift.start),
        settings,
        volunteer.regularOverride,
        now,
      ),
      rule: {
        minShifts: settings.regularMinShifts,
        windowDays: settings.regularWindowDays,
      },
      perks: settings.perks,
      cardNote: settings.cardNote,
    },
  };
};

export const getTrainingLocations = async () => {
  const payload = await getPayload({ config });

  const { docs } = await payload.find({
    collection: "locations",
    sort: "title",
    pagination: false,
    depth: 0,
    select: { title: true },
  });

  return docs;
};
