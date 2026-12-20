import type { Payload, Where } from "payload";
import { DEFAULT_SETTINGS } from "@/lib/engagement/settings";
import { DAY_MS } from "@/lib/engagement/shifts";
import { isTrainingStep } from "@/lib/trainings/steps";
import { at, weekdayOf } from "./day-time";
import { addExampleSchedule, richText } from "./example-schedule";
import { addMorePeople } from "./more-people";
import { addPlaceholderTrainings } from "./placeholder-trainings";
import { openForVisitors } from "./visitors";

// Adds people only to an empty database. On later boots it only touches a database it seeded
// itself (Sam exists): tops up the example events and trainings and drops queued confirmations.
// Emails are @example.org, which never receives mail.

type Profile = {
  name: string;
  // Past shifts, spread evenly between these weeks ago
  shifts: number;
  weeksAgo: [from: number, to: number];
  prefer?: "Kitchen" | "Bar";
  // Which of their past shifts (counted from 1) were no-shows
  noShows?: number[];
  upcoming?: number;
  regularOverride?: "always" | "never";
};

const VOLUNTEERS: Profile[] = [
  { name: "Sam", shifts: 24, weeksAgo: [10, 0], upcoming: 2 },
  { name: "Noor", shifts: 13, weeksAgo: [9, 0], upcoming: 1 },
  { name: "Sophie", shifts: 11, weeksAgo: [10, 3], prefer: "Bar" },
  { name: "Mo", shifts: 9, weeksAgo: [8, 1], noShows: [4] },
  { name: "Lotte", shifts: 6, weeksAgo: [10, 5], noShows: [6] },
  { name: "Ravi", shifts: 5, weeksAgo: [6, 2] },
  { name: "Yusuf", shifts: 4, weeksAgo: [2, 0], upcoming: 1 },
  {
    name: "Femke",
    shifts: 4,
    weeksAgo: [9, 1],
    prefer: "Bar",
    regularOverride: "always",
  },
  { name: "Amira", shifts: 3, weeksAgo: [3, 0] },
  { name: "Julia", shifts: 2, weeksAgo: [9, 8] },
  { name: "Ines", shifts: 2, weeksAgo: [1, 0], upcoming: 1 },
  { name: "Tom", shifts: 1, weeksAgo: [7, 7] },
  { name: "Lucas", shifts: 1, weeksAgo: [1, 1], upcoming: 1 },
  { name: "Eva", shifts: 0, weeksAgo: [0, 0], upcoming: 1 },
];

const emailOf = (name: string) => `${name.toLowerCase()}@example.org`;

type Shape = {
  title: string;
  // 0 is Sunday
  weekdays: number[];
  start: [hour: number, minute: number];
  end: [hour: number, minute: number];
  location: "Sering West" | "Sering Centraal";
  tag: "Kitchen" | "Bar";
  sections: { title: string; roles: { title: string; max: number }[] }[];
};

const RECURRING: Shape[] = [
  {
    title: "Lunch kitchen",
    weekdays: [2, 4, 6],
    start: [10, 0],
    end: [14, 30],
    location: "Sering West",
    tag: "Kitchen",
    sections: [
      {
        title: "Kitchen",
        roles: [
          { title: "Coordinator", max: 1 },
          { title: "Prep and cook", max: 3 },
          { title: "Washing up", max: 2 },
        ],
      },
    ],
  },
  {
    title: "Bar evening",
    weekdays: [5],
    start: [17, 0],
    end: [22, 30],
    location: "Sering Centraal",
    tag: "Bar",
    sections: [
      {
        title: "Bar",
        roles: [
          { title: "Behind the bar", max: 2 },
          { title: "Floor", max: 1 },
        ],
      },
    ],
  },
  {
    title: "Community dinner",
    weekdays: [0],
    start: [15, 0],
    end: [21, 30],
    location: "Sering West",
    tag: "Kitchen",
    sections: [
      { title: "Kitchen", roles: [{ title: "Cook", max: 3 }] },
      {
        title: "Front",
        roles: [
          { title: "Host", max: 2 },
          { title: "Dishes", max: 2 },
        ],
      },
    ],
  },
];

const SKILLS = [
  {
    key: "welcome",
    title: "Welcome evening",
    badge: "bell",
    invite: 0,
    needs: [],
    intro:
      "The first evening for new volunteers: who we are, how a shift works and where everything is.",
    steps: [
      "Show the kitchen, the bar, the storage and the toilets.",
      "Explain how to sign up for a shift and what to do if you can't come.",
      "Pair each newcomer with someone for their first shift.",
    ],
  },
  {
    key: "kitchen",
    title: "Kitchen basics",
    badge: "knife",
    invite: 2,
    needs: ["welcome"],
    intro:
      "Enough to help the cook safely and quickly: knives, the stations and how we keep the kitchen clean while we work.",
    steps: [
      "Wash your hands and put on an apron before you touch any food.",
      "Hold the knife with a pinch grip and curl the fingers of your other hand.",
      "Use the green boards for vegetables; the colours keep allergens apart.",
      "Clean as you go: wipe your station between tasks.",
    ],
  },
  {
    key: "safety",
    title: "Food safety",
    badge: "shield",
    invite: 3,
    needs: ["kitchen"],
    intro:
      "What the health inspector checks, and what keeps guests safe: temperatures, allergens and labels.",
    steps: [
      "Check the fridge thermometers at the start of the shift and write them down.",
      "Label every container with what it is and the date it was made.",
      "Keep the allergen list up to date and tell guests when they ask.",
      "Cool hot food within two hours before it goes in the fridge.",
    ],
  },
  {
    key: "coffee",
    title: "Coffee bar",
    badge: "cup",
    invite: 2,
    needs: ["welcome"],
    intro: "Making coffee at the bar: the machine, milk and keeping it clean.",
    steps: [
      "Purge the steam wand before and after every milk.",
      "Dose 18 grams, tamp level, and aim for a 25 to 30 second shot.",
      "Oat milk heats faster than dairy: stop at body temperature plus a little.",
      "At closing, backflush the machine and soak the portafilters.",
    ],
  },
  {
    key: "keys",
    title: "Opening and locking up",
    badge: "key",
    invite: 8,
    needs: ["welcome"],
    intro: "Opening and closing the building on your own.",
    steps: [
      "Collect the keys from the coordinator; never pass them on unannounced.",
      "Switch the alarm off within 30 seconds of opening the door.",
      "At closing, check every window, the back door and the gas.",
      "Set the alarm, lock up and message the group that it's done.",
    ],
  },
  {
    key: "lead",
    title: "Leading a shift",
    badge: "compass",
    invite: 15,
    needs: ["kitchen", "safety"],
    intro:
      "Running a shift: the briefing, keeping an eye on everyone and closing the day.",
    steps: [
      "Arrive fifteen minutes early and check who is signed up.",
      "Brief the team: today's menu, who does what, and who is new.",
      "Pair newcomers with someone experienced and check in on them.",
      "Mark attendance in the scheduler after the shift.",
    ],
  },
] as const;

type SkillKey = (typeof SKILLS)[number]["key"];

const TRAININGS: {
  title: string;
  skill: SkillKey;
  daysFromNow: number;
  start: [number, number];
  end: [number, number];
  attendees: string[];
}[] = [
  {
    title: "Welcome evening",
    skill: "welcome",
    daysFromNow: -40,
    start: [19, 0],
    end: [20, 30],
    attendees: ["Sam", "Noor", "Mo", "Sophie", "Lotte", "Ravi"],
  },
  {
    title: "Kitchen basics training",
    skill: "kitchen",
    daysFromNow: -22,
    start: [18, 0],
    end: [20, 30],
    attendees: ["Noor", "Mo"],
  },
  {
    title: "Food safety training",
    skill: "safety",
    daysFromNow: 5,
    start: [18, 30],
    end: [20, 30],
    attendees: ["Noor", "Mo"],
  },
  {
    title: "Coffee bar training",
    skill: "coffee",
    daysFromNow: 12,
    start: [10, 0],
    end: [12, 0],
    attendees: ["Amira"],
  },
];

// Given on the shift by a coordinator, this many days ago.
const TAUGHT: [name: string, skill: SkillKey, daysAgo: number][] = [
  ["Sam", "kitchen", 60],
  ["Sam", "safety", 45],
  ["Sam", "coffee", 30],
  ["Sophie", "coffee", 50],
  ["Femke", "welcome", 63],
  ["Femke", "coffee", 63],
  ["Femke", "keys", 63],
  ["Amira", "welcome", 18],
  ["Yusuf", "welcome", 12],
];

// For a preview seeded before skills had guides.
const addMissingGuides = async (payload: Payload) => {
  let added = 0;
  for (const skill of SKILLS) {
    const { docs } = await payload.find({
      collection: "skills",
      where: { title: { equals: skill.title } },
      limit: 1,
      depth: 0,
    });
    const doc = docs[0];
    if (!doc || doc.description) continue;
    await payload.update({
      collection: "skills",
      id: doc.id,
      data: { description: richText(skill.intro, skill.steps) },
    });
    added++;
  }
  if (added > 0) {
    payload.logger.info({ added }, "Demo data: added skill guides.");
  }
};

// Once trainings come from Notion, the list shows only those. Volunteers who
// earned a demo skill keep it.
const hideDemoSkillsBesideNotion = async (payload: Payload) => {
  const { totalDocs: fromNotion } = await payload.count({
    collection: "skills",
    where: { notionPageId: { exists: true } },
  });
  if (fromNotion === 0) return;
  const { docs } = await payload.update({
    collection: "skills",
    where: {
      title: { in: SKILLS.map((skill) => skill.title) },
      notionPageId: { exists: false },
      active: { not_equals: false },
    },
    data: { active: false },
    depth: 0,
  });
  if (docs.length > 0) {
    payload.logger.info(
      { hidden: docs.length },
      "Demo data: demo skills left the list beside Notion's trainings.",
    );
  }
};

// Sam trains the first active Notion training and Noor has started it, so
// the preview shows a trainer who is not an admin. Runs once: after that,
// changes made in the admin stay.
const addDemoTrainer = async (payload: Payload) => {
  const findOne = async <T extends "skills" | "users">(
    collection: T,
    where: Where,
    sort?: string,
  ) => {
    const { docs } = await payload.find({
      collection,
      where,
      sort,
      limit: 1,
      depth: 0,
    });
    return docs.at(0);
  };

  const coordination = await findOne("skills", {
    title: { equals: "Training and coordination" },
  });
  const training = await findOne(
    "skills",
    {
      notionPageId: { exists: true },
      active: { equals: true },
    },
    "sortOrder",
  );
  const sam = await findOne("users", { email: { equals: emailOf("Sam") } });
  const noor = await findOne("users", { email: { equals: emailOf("Noor") } });
  if (!coordination || !training || !sam || !noor) return;

  const { totalDocs: done } = await payload.count({
    collection: "skill-awards",
    where: { user: { equals: sam.id }, skill: { equals: coordination.id } },
  });
  if (done > 0) return;

  await payload.updateGlobal({
    slug: "volunteer-settings",
    data: { trainerSkill: coordination.id },
  });
  for (const skill of [coordination.id, training.id]) {
    await payload.create({
      collection: "skill-awards",
      data: {
        user: sam.id,
        skill,
        source: "coordinator",
        awardedAt: new Date().toISOString(),
      },
    });
  }

  const firstStep = (training.steps ?? []).find((step) =>
    isTrainingStep(step.title),
  );
  if (firstStep) {
    await payload.create({
      collection: "training-step-ticks",
      data: {
        user: noor.id,
        skill: training.id,
        step: firstStep.title,
        learnerTickedAt: new Date().toISOString(),
      },
    });
  }
  payload.logger.info("Demo data: Sam can sign off Noor's training.");
};

type SpecialShape = {
  title: string;
  location: "Sering West" | "Sering Centraal";
  // Days from today; times are [days after firstDay, hour, minute]
  firstDay: number;
  start: [day: number, hour: number, minute: number];
  end: [day: number, hour: number, minute: number];
  sections: {
    title: string;
    kind: "help" | "join";
    start?: [day: number, hour: number, minute: number];
    end?: [day: number, hour: number, minute: number];
    roles: { title: string; max: number; people: string[] }[];
  }[];
};

const nextSaturday = (now: Date) => ((6 - weekdayOf(now) + 7) % 7) + 7;

const SPECIAL_EVENTS = (now: Date): SpecialShape[] => [
  {
    title: "Harvest party",
    location: "Sering West",
    firstDay: nextSaturday(now),
    start: [0, 14, 0],
    end: [0, 23, 0],
    sections: [
      {
        title: "Come along",
        kind: "join",
        roles: [
          {
            title: "Guest",
            max: 0,
            people: [
              "Noor",
              "Sophie",
              "Mo",
              "Lotte",
              "Tom",
              "Amira",
              "Julia",
              "Ravi",
            ],
          },
        ],
      },
      {
        title: "Setting up",
        kind: "help",
        start: [0, 14, 0],
        end: [0, 17, 0],
        roles: [
          { title: "Decorating", max: 4, people: ["Sophie"] },
          { title: "Kitchen prep", max: 3, people: ["Mo"] },
        ],
      },
      {
        title: "During the party",
        kind: "help",
        start: [0, 17, 0],
        end: [0, 21, 0],
        roles: [
          { title: "Coordinator", max: 1, people: [] },
          { title: "Bar", max: 3, people: ["Noor"] },
          { title: "Kitchen", max: 3, people: [] },
        ],
      },
      {
        title: "Clearing up",
        kind: "help",
        start: [0, 21, 0],
        end: [0, 23, 0],
        roles: [{ title: "Clearing up", max: 5, people: [] }],
      },
    ],
  },
  {
    title: "Autumn market stall",
    location: "Sering Centraal",
    firstDay: nextSaturday(now) + 6,
    start: [0, 16, 0],
    end: [2, 18, 0],
    sections: [
      {
        title: "Building the stall",
        kind: "help",
        start: [0, 16, 0],
        end: [0, 19, 0],
        roles: [{ title: "Builder", max: 3, people: ["Mo"] }],
      },
      {
        title: "Saturday at the stall",
        kind: "help",
        start: [1, 10, 0],
        end: [1, 18, 0],
        roles: [{ title: "Stall", max: 3, people: ["Noor"] }],
      },
      {
        title: "Sunday at the stall",
        kind: "help",
        start: [2, 10, 0],
        end: [2, 18, 0],
        roles: [
          { title: "Stall", max: 3, people: [] },
          { title: "Packing down", max: 2, people: [] },
        ],
      },
    ],
  },
];

const findOrCreateTag = async (payload: Payload, text: string) => {
  const { docs } = await payload.find({
    collection: "tags",
    where: { text: { equals: text } },
    limit: 1,
    depth: 0,
  });
  if (docs[0]) return docs[0].id;

  const tag = await payload.create({ collection: "tags", data: { text } });
  return tag.id;
};

const addSpecialEvent = async (
  payload: Payload,
  shape: SpecialShape,
  now: Date,
  tagId: number,
  userIds: Record<string, number>,
) => {
  const first = new Date(at(now, [12, 0]).getTime() + shape.firstDay * DAY_MS);
  const dayTime = ([day, hour, minute]: SpecialShape["start"]) =>
    at(new Date(first.getTime() + day * DAY_MS), [hour, minute]).toISOString();

  const {
    docs: [location],
  } = await payload.find({
    collection: "locations",
    where: { title: { equals: shape.location } },
    limit: 1,
    depth: 0,
  });
  const event = await payload.create({
    collection: "events",
    data: {
      title: shape.title,
      start_date: dayTime(shape.start),
      end_date: dayTime(shape.end),
      locations: location ? [location.id] : [],
      tags: [tagId],
    },
  });

  for (const section of shape.sections) {
    const { id: sectionId } = await payload.create({
      collection: "sections",
      data: {
        event: event.id,
        title: section.title,
        kind: section.kind,
        start_date: section.start && dayTime(section.start),
        end_date: section.end && dayTime(section.end),
      },
    });
    for (const role of section.roles) {
      const { id: roleId } = await payload.create({
        collection: "roles",
        data: {
          event: event.id,
          section: sectionId,
          title: role.title,
          maxSignups: role.max,
        },
      });
      const people = role.people
        .map((name) => userIds[emailOf(name)])
        .filter(Boolean);
      for (const user of people) {
        await payload.create({
          collection: "signups",
          data: { event: event.id, role: roleId, user },
        });
      }
    }
  }
};

const addSpecialEvents = async (payload: Payload, now: Date) => {
  const tagId = await findOrCreateTag(payload, "Special event");
  const { docs: users } = await payload.find({
    collection: "users",
    where: {
      email: { in: VOLUNTEERS.map((volunteer) => emailOf(volunteer.name)) },
    },
    pagination: false,
    depth: 0,
  });
  const userIds = Object.fromEntries(
    users.map((user) => [user.email, user.id]),
  );

  let added = 0;
  for (const shape of SPECIAL_EVENTS(now)) {
    const { totalDocs } = await payload.count({
      collection: "events",
      where: { title: { equals: shape.title } },
    });
    if (totalDocs > 0) continue;

    await addSpecialEvent(payload, shape, now, tagId, userIds);
    added++;
  }

  if (added > 0) {
    payload.logger.info({ added }, "Demo data: added special events.");
  }
};

// Signing people up queues a confirmation email each; none should go out.
const deleteConfirmationEmails = (payload: Payload) =>
  payload.delete({
    collection: "payload-jobs",
    where: { taskSlug: { equals: "send-event-signup-confirmation-email" } },
  });

type Ids = {
  users: Record<string, number>;
  locations: Record<string, number>;
  tags: Record<string, number>;
  skills: Record<SkillKey, number>;
};

type Slot = { roleId: number; max: number; taken: number };

type SeededEvent = { id: number; start: Date; tag: string; slots: Slot[] };

const seedPeople = async (payload: Payload, password: string) => {
  await payload.create({
    collection: "users",
    data: {
      email: process.env.PREVIEW_ADMIN_EMAIL || "admin@example.org",
      password,
      preferredName: "Preview admin",
      roles: "admin",
    },
  });

  const ids: Record<string, number> = {};
  for (const volunteer of VOLUNTEERS) {
    const user = await payload.create({
      collection: "users",
      data: {
        email: emailOf(volunteer.name),
        password,
        preferredName: volunteer.name,
        roles: "volunteer",
        regularOverride: volunteer.regularOverride ?? "auto",
      },
    });
    ids[volunteer.name] = user.id;
  }
  return ids;
};

const seedLocations = async (payload: Payload) => {
  const ids: Record<string, number> = {};
  for (const [title, address] of [
    ["Sering West", "Amsterdam West"],
    ["Sering Centraal", "Amsterdam Centrum"],
  ]) {
    const location = await payload.create({
      collection: "locations",
      data: { title, address },
    });
    ids[title] = location.id;
  }
  return ids;
};

const seedTags = async (payload: Payload) => {
  const ids: Record<string, number> = {};
  for (const text of ["Kitchen", "Bar", "Training"]) {
    const tag = await payload.create({ collection: "tags", data: { text } });
    ids[text] = tag.id;
  }
  return ids;
};

// SKILLS lists prerequisites first.
const seedSkills = async (payload: Payload) => {
  const ids = {} as Record<SkillKey, number>;
  for (const skill of SKILLS) {
    const created = await payload.create({
      collection: "skills",
      data: {
        title: skill.title,
        badge: skill.badge,
        description: richText(skill.intro, skill.steps),
        inviteAfterShifts: skill.invite,
        prerequisites: skill.needs.map((key) => ids[key]),
      },
    });
    ids[skill.key] = created.id;
  }
  return ids;
};

const createEvent = async (
  payload: Payload,
  ids: Ids,
  input: {
    title: string;
    start: Date;
    end: Date;
    location: string;
    tag: string;
    skill?: SkillKey;
    sections: Shape["sections"];
  },
): Promise<SeededEvent> => {
  const event = await payload.create({
    collection: "events",
    data: {
      title: input.title,
      start_date: input.start.toISOString(),
      end_date: input.end.toISOString(),
      locations: [ids.locations[input.location]],
      tags: [ids.tags[input.tag]],
      skills: input.skill ? [ids.skills[input.skill]] : [],
    },
  });

  const slots: Slot[] = [];
  for (const section of input.sections) {
    const { id: sectionId } = await payload.create({
      collection: "sections",
      data: { event: event.id, title: section.title },
    });
    for (const role of section.roles) {
      const { id: roleId } = await payload.create({
        collection: "roles",
        data: {
          event: event.id,
          section: sectionId,
          title: role.title,
          maxSignups: role.max,
        },
      });
      slots.push({ roleId, max: role.max, taken: 0 });
    }
  }
  return { id: event.id, start: input.start, tag: input.tag, slots };
};

const signUp = async (
  payload: Payload,
  event: SeededEvent,
  user: number,
  attendance?: "no-show" | "attended",
) => {
  const slot = event.slots.find(({ taken, max }) => taken < max);
  if (!slot) return false;

  slot.taken++;
  await payload.create({
    collection: "signups",
    data: { event: event.id, role: slot.roleId, user, attendance },
  });
  return true;
};

const seedShifts = async (payload: Payload, ids: Ids, now: Date) => {
  const today = at(now, [12, 0]);
  const shifts: SeededEvent[] = [];
  for (let offset = -70; offset <= 21; offset++) {
    const day = new Date(today.getTime() + offset * DAY_MS);
    const shapes = RECURRING.filter((shape) =>
      shape.weekdays.includes(weekdayOf(day)),
    );
    for (const shape of shapes) {
      const start = at(day, shape.start);
      const end = at(day, shape.end);
      shifts.push(await createEvent(payload, ids, { ...shape, start, end }));
    }
  }
  return shifts;
};

const seedTrainings = async (payload: Payload, ids: Ids, now: Date) => {
  const today = at(now, [12, 0]);
  for (const training of TRAININGS) {
    const day = new Date(today.getTime() + training.daysFromNow * DAY_MS);
    const event = await createEvent(payload, ids, {
      title: training.title,
      start: at(day, training.start),
      end: at(day, training.end),
      location: "Sering West",
      tag: "Training",
      skill: training.skill,
      sections: [{ title: "Training", roles: [{ title: "Trainee", max: 8 }] }],
    });

    for (const name of training.attendees) {
      await signUp(payload, event, ids.users[name]);
      if (training.daysFromNow >= 0) continue;

      await payload.create({
        collection: "skill-awards",
        data: {
          user: ids.users[name],
          skill: ids.skills[training.skill],
          source: "training",
          event: event.id,
          awardedAt: event.start.toISOString(),
        },
      });
    }
  }
};

const seedTaughtSkills = async (payload: Payload, ids: Ids, now: Date) => {
  for (const [name, skill, daysAgo] of TAUGHT) {
    await payload.create({
      collection: "skill-awards",
      data: {
        user: ids.users[name],
        skill: ids.skills[skill],
        source: "coordinator",
        awardedAt: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
      },
    });
  }
};

const signUpForPastShifts = async (
  payload: Payload,
  volunteer: Profile,
  user: number,
  past: SeededEvent[],
  now: Date,
) => {
  const from = now.getTime() - volunteer.weeksAgo[0] * 7 * DAY_MS;
  const to = now.getTime() - volunteer.weeksAgo[1] * 7 * DAY_MS;
  const window = past.filter(
    (event) =>
      event.start.getTime() >= from - 3 * DAY_MS &&
      event.start.getTime() <= Math.max(to, from) &&
      (!volunteer.prefer || event.tag === volunteer.prefer),
  );

  let done = 0;
  for (let i = 0; i < window.length && done < volunteer.shifts; i++) {
    if (i < Math.floor((done * window.length) / volunteer.shifts)) continue;

    const noShow = volunteer.noShows?.includes(done + 1);
    if (
      await signUp(payload, window[i], user, noShow ? "no-show" : undefined)
    ) {
      done++;
    }
  }
};

const signUpForUpcomingShifts = async (
  payload: Payload,
  volunteer: Profile,
  user: number,
  future: SeededEvent[],
) => {
  let upcoming = 0;
  for (const event of future) {
    if (upcoming >= (volunteer.upcoming ?? 0)) return;
    if (volunteer.prefer && event.tag !== volunteer.prefer) continue;
    if (await signUp(payload, event, user)) upcoming++;
  }
};

const signUpVolunteers = async (
  payload: Payload,
  ids: Ids,
  shifts: SeededEvent[],
  now: Date,
) => {
  const past = shifts.filter((event) => event.start.getTime() < now.getTime());
  const future = shifts.filter(
    (event) => event.start.getTime() > now.getTime(),
  );

  for (const volunteer of VOLUNTEERS) {
    const user = ids.users[volunteer.name];
    await signUpForPastShifts(payload, volunteer, user, past, now);
    await signUpForUpcomingShifts(payload, volunteer, user, future);
  }
};

// Saved so admins see the settings filled in.
const seedSettings = (payload: Payload) =>
  payload.updateGlobal({
    slug: "volunteer-settings",
    data: {
      regularMinShifts: DEFAULT_SETTINGS.regularMinShifts,
      regularWindowDays: DEFAULT_SETTINGS.regularWindowDays,
      perks: [{ text: "Free meal" }, { text: "30% off food and drinks" }],
      cardNote: DEFAULT_SETTINGS.cardNote,
      milestones: DEFAULT_SETTINGS.milestones,
      afterShiftEmails: false,
    },
  });

const seedMessages = async (payload: Payload, ids: Ids) => {
  await payload.create({
    collection: "messages",
    data: {
      subject: "Food safety training next week",
      status: "draft",
      body: "Hi {name},\n\nYou have done a few kitchen shifts now. Want to learn the food safety basics? There is a training next week; sign up in the scheduler.\n\nSee you there!",
      audience: {
        minShifts: 3,
        activeWithinDays: 60,
        lacksSkills: [ids.skills.safety],
      },
    },
  });

  await payload.create({
    collection: "announcements",
    data: {
      title:
        "This is a private preview with made-up volunteers. Nothing you do here reaches anyone.",
      status: "info",
    },
  });
};

const previewPassword = () =>
  process.env.PREVIEW_DEMO_PASSWORD || process.env.PREVIEW_PASSWORD;

const addMorePeopleWithPassword = async (payload: Payload) => {
  const password = previewPassword();
  if (password) await addMorePeople(payload, password);
};

export const seedDemoData = async (payload: Payload) => {
  const { totalDocs: users } = await payload.count({ collection: "users" });
  if (users > 0) {
    const { totalDocs: demoUsers } = await payload.count({
      collection: "users",
      where: { email: { equals: emailOf("Sam") } },
    });
    if (demoUsers === 0) {
      payload.logger.warn(
        "Demo data: PREVIEW_SEED_DEMO is set on a database without demo users, nothing changed.",
      );
      return;
    }

    payload.logger.info(
      "Demo data: the database already has users, nothing seeded.",
    );
    await addMissingGuides(payload);
    await hideDemoSkillsBesideNotion(payload);
    await addPlaceholderTrainings(payload);
    await addDemoTrainer(payload);
    await addSpecialEvents(payload, new Date());
    await addExampleSchedule(payload, new Date());
    await addMorePeopleWithPassword(payload);
    await openForVisitors(payload);
    await deleteConfirmationEmails(payload);
    return;
  }

  const password = previewPassword();
  if (!password) {
    payload.logger.warn(
      "Demo data: no PREVIEW_PASSWORD (or PREVIEW_DEMO_PASSWORD) yet, nothing seeded.",
    );
    return;
  }
  payload.logger.info("Demo data: seeding the preview...");

  const now = new Date();
  const ids = {
    users: await seedPeople(payload, password),
    locations: await seedLocations(payload),
    tags: await seedTags(payload),
    skills: await seedSkills(payload),
  };
  const shifts = await seedShifts(payload, ids, now);
  await seedTrainings(payload, ids, now);
  await seedTaughtSkills(payload, ids, now);
  await signUpVolunteers(payload, ids, shifts, now);
  await seedSettings(payload);
  await seedMessages(payload, ids);

  await addPlaceholderTrainings(payload);
  await addDemoTrainer(payload);
  await addSpecialEvents(payload, now);
  await addExampleSchedule(payload, now);
  await addMorePeople(payload, password);
  await openForVisitors(payload);
  await deleteConfirmationEmails(payload);

  payload.logger.info(
    { people: VOLUNTEERS.length + 1, events: shifts.length + TRAININGS.length },
    "Demo data: seeded the preview.",
  );
};
