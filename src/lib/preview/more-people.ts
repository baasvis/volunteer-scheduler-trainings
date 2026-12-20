import type { Payload } from "payload";
import { DAY_MS } from "@/lib/engagement/shifts";
import { relationId, relationIds } from "@/lib/relations";
import { isTrainingStep } from "@/lib/trainings/steps";

// More made-up people, so the lists of volunteers, trainers and trainings look
// like a real season. Emails are @example.org, which never receives mail.

export type Person = {
  name: string;
  // Past shifts, spread over this many weeks back from today
  shifts: number;
  weeks: number;
  location: string;
  // How many of their location's trainings they have done
  trained: number;
  // Has "Training and coordination" too, so they can sign others off
  trainer?: boolean;
  // Is halfway through their next training
  started?: boolean;
};

export const MORE_PEOPLE: Person[] = [
  {
    name: "Daphne",
    shifts: 31,
    weeks: 10,
    location: "Sering West",
    trained: 9,
    trainer: true,
  },
  {
    name: "Kofi",
    shifts: 27,
    weeks: 10,
    location: "Sering Centraal",
    trained: 7,
    trainer: true,
  },
  {
    name: "Mirjam",
    shifts: 22,
    weeks: 10,
    location: "Sering West",
    trained: 8,
    trainer: true,
  },
  {
    name: "Bas",
    shifts: 19,
    weeks: 9,
    location: "Sering Centraal",
    trained: 6,
    started: true,
  },
  {
    name: "Aisha",
    shifts: 17,
    weeks: 10,
    location: "Sering West",
    trained: 6,
    started: true,
  },
  { name: "Jesse", shifts: 15, weeks: 8, location: "Sering West", trained: 5 },
  {
    name: "Fatima",
    shifts: 14,
    weeks: 9,
    location: "Sering Centraal",
    trained: 5,
    started: true,
  },
  { name: "Thijs", shifts: 12, weeks: 10, location: "Sering West", trained: 4 },
  {
    name: "Nina",
    shifts: 11,
    weeks: 7,
    location: "Sering Centraal",
    trained: 4,
    started: true,
  },
  {
    name: "Olu",
    shifts: 10,
    weeks: 6,
    location: "Sering West",
    trained: 3,
    started: true,
  },
  {
    name: "Hanna",
    shifts: 8,
    weeks: 8,
    location: "Sering Centraal",
    trained: 3,
  },
  {
    name: "Pim",
    shifts: 7,
    weeks: 5,
    location: "Sering West",
    trained: 2,
    started: true,
  },
  {
    name: "Zeynep",
    shifts: 6,
    weeks: 4,
    location: "Sering Centraal",
    trained: 2,
  },
  { name: "Ruben", shifts: 5, weeks: 6, location: "Sering West", trained: 1 },
  {
    name: "Carmen",
    shifts: 4,
    weeks: 3,
    location: "Sering Centraal",
    trained: 1,
    started: true,
  },
  {
    name: "Stijn",
    shifts: 3,
    weeks: 2,
    location: "Sering West",
    trained: 0,
    started: true,
  },
  {
    name: "Maya",
    shifts: 2,
    weeks: 1,
    location: "Sering Centraal",
    trained: 0,
  },
  { name: "Joris", shifts: 1, weeks: 1, location: "Sering West", trained: 0 },
  {
    name: "Elif",
    shifts: 0,
    weeks: 0,
    location: "Sering Centraal",
    trained: 0,
  },
];

const emailOf = (name: string) => `${name.toLowerCase()}@example.org`;

// `count` items spread evenly over the list, in order
export const spread = <T>(items: T[], count: number) => {
  if (count >= items.length) return items;
  return Array.from(
    { length: count },
    (_, index) => items[Math.floor((index * items.length) / count)],
  );
};

type Slot = { roleId: number; free: number };
type PastShift = { id: number; start: number; slots: Slot[] };

const loadPastShifts = async (payload: Payload, now: Date) => {
  const { docs: events } = await payload.find({
    collection: "events",
    where: {
      start_date: {
        greater_than: new Date(now.getTime() - 70 * DAY_MS).toISOString(),
        less_than: now.toISOString(),
      },
    },
    sort: "start_date",
    pagination: false,
    depth: 0,
    select: { start_date: true, skills: true },
  });
  // A training is not a shift
  const shifts = events.filter((event) => (event.skills ?? []).length === 0);
  if (shifts.length === 0) return [];

  const eventIds = shifts.map((event) => event.id);
  const [roles, signups] = await Promise.all([
    payload.find({
      collection: "roles",
      where: { event: { in: eventIds } },
      pagination: false,
      depth: 0,
      select: { event: true, maxSignups: true },
    }),
    payload.find({
      collection: "signups",
      where: { event: { in: eventIds } },
      pagination: false,
      depth: 0,
      select: { role: true },
    }),
  ]);

  const taken = new Map<number, number>();
  for (const signup of signups.docs) {
    const role = relationId(signup.role);
    taken.set(role, (taken.get(role) ?? 0) + 1);
  }

  return shifts.map(
    (event): PastShift => ({
      id: event.id,
      start: new Date(event.start_date).getTime(),
      slots: roles.docs
        .filter((role) => role.event && relationId(role.event) === event.id)
        .map((role) => ({
          roleId: role.id,
          // 0 means no limit
          free: role.maxSignups
            ? role.maxSignups - (taken.get(role.id) ?? 0)
            : Number.POSITIVE_INFINITY,
        })),
    }),
  );
};

const addShifts = async (
  payload: Payload,
  person: Person,
  user: number,
  past: PastShift[],
  now: Date,
) => {
  const from = now.getTime() - person.weeks * 7 * DAY_MS;
  const open = past.filter((shift) => shift.slots.some(({ free }) => free > 0));
  const recent = open.filter((shift) => shift.start >= from);
  // Their own weeks first; when those are full, any shift with room
  const pool = recent.length >= person.shifts ? recent : open;

  for (const shift of spread(pool, person.shifts)) {
    const slot = shift.slots.find(({ free }) => free > 0);
    if (!slot) continue;
    slot.free--;
    await payload.create({
      collection: "signups",
      // Marked as handled, so no thank-you email is ever queued for it
      data: {
        event: shift.id,
        role: slot.roleId,
        user,
        afterShiftProcessedAt: now.toISOString(),
      },
    });
  }
};

type Training = { id: number; steps: string[] };

const addTrainings = async (
  payload: Payload,
  person: Person,
  user: number,
  trainings: Training[],
  trainerSkill: number | null,
  now: Date,
) => {
  const award = (skill: number, daysAgo: number) =>
    payload.create({
      collection: "skill-awards",
      data: {
        user,
        skill,
        source: "steps",
        awardedAt: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
      },
    });

  const done = trainings.slice(0, person.trained);
  for (const [index, training] of done.entries()) {
    await award(training.id, 3 + (done.length - index) * 6);
  }
  if (person.trainer && trainerSkill) {
    await award(trainerSkill, 2);
  }

  const next = trainings[person.trained];
  if (!person.started || !next) return;

  // Halfway: the first steps signed off, one more ticked by the learner only
  const half = Math.floor(next.steps.length / 2);
  for (const [index, step] of next.steps.slice(0, half + 1).entries()) {
    const tickedAt = new Date(now.getTime() - DAY_MS).toISOString();
    await payload.create({
      collection: "training-step-ticks",
      data: {
        user,
        skill: next.id,
        step,
        learnerTickedAt: tickedAt,
        trainerTickedAt: index < half ? tickedAt : null,
      },
    });
  }
};

// Runs once: after that, what happens to these people in the preview stays.
export const addMorePeople = async (payload: Payload, password: string) => {
  const { totalDocs: there } = await payload.count({
    collection: "users",
    where: { email: { equals: emailOf(MORE_PEOPLE[0].name) } },
  });
  if (there > 0) return;

  const now = new Date();
  const [past, locations, skills, settings] = await Promise.all([
    loadPastShifts(payload, now),
    payload.find({
      collection: "locations",
      pagination: false,
      depth: 0,
      select: { title: true },
    }),
    payload.find({
      collection: "skills",
      where: { notionPageId: { exists: true }, active: { equals: true } },
      sort: "sortOrder",
      pagination: false,
      depth: 0,
      select: { locations: true, steps: { title: true } },
    }),
    payload.findGlobal({
      slug: "volunteer-settings",
      depth: 0,
      select: { trainerSkill: true },
    }),
  ]);
  const trainerSkill = settings.trainerSkill
    ? relationId(settings.trainerSkill)
    : null;

  // Before the first sync there is nothing to have learned: wait for a later start
  if (skills.docs.every((skill) => relationIds(skill.locations).length === 0)) {
    payload.logger.info(
      "Demo data: no trainings with a location yet, more people wait.",
    );
    return;
  }

  for (const person of MORE_PEOPLE) {
    const user = await payload.create({
      collection: "users",
      data: {
        email: emailOf(person.name),
        password,
        preferredName: person.name,
        roles: "volunteer",
      },
    });
    const location = locations.docs.find(
      ({ title }) => title === person.location,
    );
    const trainings = skills.docs
      .filter(
        (skill) =>
          skill.id !== trainerSkill &&
          location !== undefined &&
          relationIds(skill.locations).includes(location.id),
      )
      .map((skill) => ({
        id: skill.id,
        steps: (skill.steps ?? [])
          .map((step) => step.title)
          .filter(isTrainingStep),
      }));

    await addShifts(payload, person, user.id, past, now);
    await addTrainings(payload, person, user.id, trainings, trainerSkill, now);
  }

  payload.logger.info(
    { people: MORE_PEOPLE.length },
    "Demo data: added more made-up people.",
  );
};
