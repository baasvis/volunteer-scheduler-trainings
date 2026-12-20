import {
  and,
  asc,
  eq,
  isNull,
  lte,
  ne,
  or,
  sql,
} from "@payloadcms/db-postgres/drizzle";
import type { Payload, PayloadRequest, Where } from "payload";
import { notificationTypes } from "@/constants/notification-types";
import { logger } from "@/lib/logger";
import { shiftTimes } from "@/lib/mappers/calendar";
import { relationId, relationIds } from "@/lib/relations";
import { isTrainingSection } from "@/lib/trainings/sections";
import {
  events,
  messages,
  roles,
  sections,
  signups,
} from "@/payload-generated-schema";
import type { Message, Signup } from "@/payload-types";
import { toMarkKey } from "./marks";
import { regularStatus } from "./regular";
import { normalizeSettings } from "./settings";
import { summarize } from "./shifts";
import type { ShiftRecord } from "./types";

// roles.section has maxDepth 0, so even a populated role holds only the section id
export const loadSections = async (
  payload: Payload,
  signups: Pick<Signup, "role">[],
  req?: PayloadRequest,
) => {
  const sectionIds = signups.flatMap(({ role }) =>
    typeof role === "object" && role.section ? [relationId(role.section)] : [],
  );
  const { docs } = sectionIds.length
    ? await payload.find({
        collection: "sections",
        where: { id: { in: [...new Set(sectionIds)] } },
        select: { kind: true, start_date: true, end_date: true },
        depth: 0,
        pagination: false,
        req,
      })
    : { docs: [] };
  return new Map(docs.map((doc) => [doc.id, doc]));
};

export const loadShifts = async (
  payload: Payload,
  filter: {
    userId?: number;
    userIds?: number[];
    eventId?: number;
    signupId?: number;
  } = {},
  req?: PayloadRequest,
): Promise<ShiftRecord[]> => {
  const { userId, userIds, eventId, signupId } = filter;
  if (userIds?.length === 0) return [];

  const where: Where[] = [];
  if (userId !== undefined) where.push({ user: { equals: userId } });
  if (userIds) where.push({ user: { in: userIds } });
  if (eventId !== undefined) where.push({ event: { equals: eventId } });
  if (signupId !== undefined) where.push({ id: { equals: signupId } });

  const { docs } = await payload.find({
    collection: "signups",
    where: { and: where },
    select: { user: true, event: true, role: true, attendance: true },
    populate: {
      events: {
        title: true,
        start_date: true,
        end_date: true,
        tags: true,
        skills: true,
      },
      roles: { title: true, section: true },
    },
    depth: 1,
    pagination: false,
    req,
  });

  const sectionById = await loadSections(payload, docs, req);

  return docs.flatMap((signup) => {
    const { event, role } = signup;
    if (!event || typeof event === "number" || typeof role !== "object") {
      return [];
    }

    const section = role.section
      ? sectionById.get(relationId(role.section))
      : undefined;
    // Taking part in a special event is not a volunteer shift.
    if (section?.kind === "join") return [];

    const { start_date, end_date } = shiftTimes(event, section);

    return {
      signupId: signup.id,
      userId: relationId(signup.user),
      eventId: event.id,
      eventTitle: event.title,
      start: new Date(start_date),
      end: new Date(end_date),
      roleTitle: role.title,
      tagIds: relationIds(event.tags),
      skillIds: relationIds(event.skills),
      attendance: signup.attendance ?? null,
    };
  });
};

// Raw queries only where Payload can't express the query or can't make the write atomic

// Ordered by when the shift ended, which is the section's end if it has its own times
export const loadDueSignups = async (
  payload: Payload,
  endedBefore: Date,
  limit: number,
) => {
  const end = sql<string>`coalesce(${sections.end_date}, ${events.end_date})`;
  return payload.db.drizzle
    .select({ id: signups.id, userId: signups.user })
    .from(signups)
    .innerJoin(events, eq(signups.event, events.id))
    .innerJoin(roles, eq(signups.role, roles.id))
    .leftJoin(sections, eq(roles.section, sections.id))
    .where(
      and(
        isNull(signups.afterShiftProcessedAt),
        or(isNull(sections.kind), ne(sections.kind, "join")),
        lte(end, endedBefore.toISOString()),
      ),
    )
    .orderBy(asc(end))
    .limit(limit);
};

// payload.update reads before it writes, so two runs could both claim the same signup
export const claimSignup = async (payload: Payload, id: number, now: Date) => {
  const claimed = await payload.db.drizzle
    .update(signups)
    .set({ afterShiftProcessedAt: now.toISOString() })
    .where(and(eq(signups.id, id), isNull(signups.afterShiftProcessedAt)))
    .returning({ id: signups.id });
  return claimed.length > 0;
};

export const releaseSignup = async (payload: Payload, id: number) => {
  await payload.update({
    collection: "signups",
    id,
    data: { afterShiftProcessedAt: null },
    depth: 0,
  });
};

// Same reason: two admins pressing Send at once must not both queue the message.
// The session lookup mirrors getTransaction in @payloadcms/drizzle (not exported), so this
// runs in the request's transaction and rolls back with it.
export const claimMessage = async (
  req: PayloadRequest,
  id: number,
  from: Message["status"],
) => {
  const transactionID = await req.transactionID;
  const session = transactionID
    ? req.payload.db.sessions?.[transactionID]
    : undefined;
  const db =
    (session?.db as typeof req.payload.db.drizzle | undefined) ??
    req.payload.db.drizzle;
  const claimed = await db
    .update(messages)
    .set({ status: "sending" })
    .where(and(eq(messages.id, id), eq(messages.status, from)))
    .returning({ id: messages.id });
  return claimed.length > 0;
};

export const loadVolunteers = async (
  payload: Payload,
  filter: { userIds?: number[] } = {},
) => {
  if (filter.userIds?.length === 0) return [];

  const { docs } = await payload.find({
    collection: "users",
    where: filter.userIds ? { id: { in: filter.userIds } } : undefined,
    select: {
      preferredName: true,
      email: true,
      phoneNumber: true,
      createdAt: true,
      regularOverride: true,
    },
    sort: "preferredName",
    depth: 0,
    pagination: false,
  });

  return docs.map((user) => ({
    id: user.id,
    preferredName: user.preferredName,
    email: user.email,
    phoneNumber: user.phoneNumber ?? null,
    createdAt: new Date(user.createdAt),
    regularOverride: user.regularOverride ?? "auto",
  }));
};

export const loadSkills = async (payload: Payload) => {
  const { docs } = await payload.find({
    collection: "skills",
    select: {
      title: true,
      badge: true,
      inviteAfterShifts: true,
      active: true,
      length: true,
      sortOrder: true,
      notionPageId: true,
      description: true,
      prerequisites: true,
      sections: true,
      locations: true,
    },
    sort: "title",
    depth: 0,
    pagination: false,
  });

  return docs.map((skill) => ({
    id: skill.id,
    title: skill.title,
    badge: toMarkKey(skill.badge),
    inviteAfterShifts: skill.inviteAfterShifts,
    active: skill.active ?? true,
    length: skill.length ?? null,
    sortOrder: skill.sortOrder ?? null,
    written: Boolean(skill.notionPageId || skill.description),
    prerequisiteIds: relationIds(skill.prerequisites),
    sections: (skill.sections ?? []).filter(isTrainingSection),
    locationIds: relationIds(skill.locations),
  }));
};

export const loadAwards = async (
  payload: Payload,
  filter: { userId?: number; userIds?: number[] } = {},
) => {
  const { userId, userIds } = filter;
  if (userIds?.length === 0) return [];

  const where: Where[] = [];
  if (userId !== undefined) where.push({ user: { equals: userId } });
  if (userIds) where.push({ user: { in: userIds } });

  const { docs } = await payload.find({
    collection: "skill-awards",
    where: { and: where },
    select: {
      user: true,
      skill: true,
      source: true,
      event: true,
      awardedAt: true,
    },
    depth: 0,
    pagination: false,
  });

  return docs.map((award) => ({
    userId: relationId(award.user),
    skillId: relationId(award.skill),
    source: award.source,
    eventId: award.event ? relationId(award.event) : null,
    awardedAt: new Date(award.awardedAt),
  }));
};

export const loadUpcomingTrainings = async (
  payload: Payload,
  skillIds: number[],
  now: Date,
) => {
  if (skillIds.length === 0) return [];

  const { docs } = await payload.find({
    collection: "events",
    where: {
      skills: { in: skillIds },
      start_date: { greater_than: now.toISOString() },
    },
    select: { title: true, start_date: true, skills: true },
    sort: "start_date",
    depth: 0,
    pagination: false,
  });

  return docs.map((event) => ({
    eventId: event.id,
    title: event.title,
    start: new Date(event.start_date),
    skillIds: relationIds(event.skills),
  }));
};

type UpcomingTraining = Awaited<
  ReturnType<typeof loadUpcomingTrainings>
>[number];

export const pickNextTrainings = (
  upcoming: UpcomingTraining[],
  skillIds: number[],
  excludeEventIds: number[] = [],
) => {
  const next = new Map<number, UpcomingTraining>();
  for (const training of upcoming) {
    if (excludeEventIds.includes(training.eventId)) continue;
    for (const skillId of training.skillIds) {
      if (!skillIds.includes(skillId) || next.has(skillId)) continue;
      next.set(skillId, training);
    }
  }
  return next;
};

export const loadNextTrainings = async (
  payload: Payload,
  skillIds: number[],
  now: Date,
  excludeEventIds: number[] = [],
) =>
  pickNextTrainings(
    await loadUpcomingTrainings(payload, skillIds, now),
    skillIds,
    excludeEventIds,
  );

export const loadOptedOut = async (
  payload: Payload,
  type: keyof typeof notificationTypes,
) => {
  const { docs } = await payload.find({
    collection: "user-notification-preferences",
    where: {
      type: { equals: notificationTypes[type].key },
      channel: { equals: "email" },
      preference: { equals: false },
    },
    select: { user: true },
    depth: 0,
    pagination: false,
  });
  return new Set(docs.map((preference) => relationId(preference.user)));
};

export const getEngagementSettings = async (payload: Payload) => {
  const settings = await payload.findGlobal({
    slug: "volunteer-settings",
    depth: 0,
  });
  return normalizeSettings(settings);
};

// Loads everything into memory; the log shows when that starts to cost too much
export const loadEngagement = async (payload: Payload, now = new Date()) => {
  const started = Date.now();
  const [volunteers, shifts, skillList, awards, settings] = await Promise.all([
    loadVolunteers(payload),
    loadShifts(payload),
    loadSkills(payload),
    loadAwards(payload),
    getEngagementSettings(payload),
  ]);
  logger.debug(
    {
      volunteers: volunteers.length,
      shifts: shifts.length,
      awards: awards.length,
      durationMs: Date.now() - started,
    },
    "Engagement data loaded",
  );

  const shiftsByUser = Map.groupBy(shifts, (shift) => shift.userId);
  const awardsByUser = Map.groupBy(awards, (award) => award.userId);

  const records = volunteers.map((volunteer) => {
    const summary = summarize(
      volunteer.id,
      shiftsByUser.get(volunteer.id),
      now,
    );
    return {
      volunteer,
      summary,
      skillIds: new Set(
        awardsByUser.get(volunteer.id)?.map((award) => award.skillId),
      ),
      regular: regularStatus(
        summary.attended.map((shift) => shift.start),
        settings,
        volunteer.regularOverride,
        now,
      ),
    };
  });

  return {
    now,
    records,
    shifts,
    skills: skillList,
    awards,
    settings,
  };
};

export type EngagementData = Awaited<ReturnType<typeof loadEngagement>>;
