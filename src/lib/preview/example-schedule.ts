import type { Payload } from "payload";
import { DAY_MS } from "@/lib/engagement/shifts";
import { at, weekdayOf } from "./day-time";

type Hm = [hour: number, minute: number];

type Role = { title: string; max: number; needs?: string[] };

type Shift = {
  title: string;
  // 0 is Sunday
  weekdays: number[];
  start: Hm;
  end: Hm;
  location: "Sering West" | "Sering Centraal";
  tag: "Cooking" | "Serving";
  about: string;
  sections: { title: string; roles: Role[] }[];
};

const COORDINATION = "Training and coordination";

const volunteers = (max: number): Role => ({ title: "Volunteer", max });

// Shaped like the real schedule; a role whose training is missing needs nothing.
export const EXAMPLE_WEEK: Shift[] = [
  {
    title: "🍽️ Lunch at Sering Centraal",
    weekdays: [1, 2, 3, 4, 5],
    start: [11, 15],
    end: [14, 0],
    location: "Sering Centraal",
    tag: "Serving",
    about:
      "Set up and serve lunch with the TestTafel staff. Staff lunch at 14:00.",
    sections: [
      {
        title: "Lunch",
        roles: [
          volunteers(3),
          { title: "On the till", max: 1, needs: ["Tebi: the till"] },
        ],
      },
    ],
  },
  {
    title: "Lunch and coffee special",
    weekdays: [1, 2, 3, 4, 5],
    start: [12, 30],
    end: [14, 0],
    location: "Sering West",
    tag: "Serving",
    about:
      "A short shift through the lunch rush, then lunch together. No experience needed.",
    sections: [{ title: "Lunch", roles: [volunteers(3)] }],
  },
  {
    title: "Day prep shift",
    weekdays: [2, 3, 4, 5],
    start: [14, 0],
    end: [17, 30],
    location: "Sering West",
    tag: "Cooking",
    about:
      "Lunch at 14:00, then cutting and cooking big pots of soup. Dinner at 17:30.",
    sections: [
      {
        title: "Kitchen",
        roles: [
          volunteers(4),
          {
            title: "Walk-in and cooling",
            max: 1,
            needs: ["Using the blast chiller"],
          },
        ],
      },
    ],
  },
  {
    title: "Volunteer Training Evening",
    weekdays: [1, 2, 4],
    start: [17, 30],
    end: [20, 30],
    location: "Sering West",
    tag: "Serving",
    about:
      "For new volunteers: dinner, a tour, and trying the tasks of an evening shift.",
    sections: [
      {
        title: "Evening",
        roles: [
          { title: "First time here", max: 8 },
          { title: "Onboarder", max: 2, needs: [COORDINATION] },
        ],
      },
    ],
  },
  {
    title: "🛎️ Evening Service",
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    start: [18, 0],
    end: [20, 30],
    location: "Sering West",
    tag: "Serving",
    about:
      "Dinner together at 17:30. Four places to work: serving, the bar, the kitchen and the dish pit.",
    sections: [
      {
        title: "Evening",
        roles: [
          volunteers(6),
          { title: "Coordinator", max: 2, needs: [COORDINATION] },
        ],
      },
    ],
  },
  {
    title: "🛎️ Evening Service | Second Shift",
    weekdays: [2],
    start: [19, 30],
    end: [22, 0],
    location: "Sering West",
    tag: "Serving",
    about: "The second half of the evening, through to closing.",
    sections: [
      {
        title: "Evening",
        roles: [
          volunteers(3),
          {
            title: "Closing up",
            max: 1,
            needs: ["Closing West: front of house (concept)"],
          },
        ],
      },
    ],
  },
  {
    title: "🍽️ Evening Service at Sering Centraal | First Shift",
    weekdays: [1, 2],
    start: [18, 0],
    end: [20, 30],
    location: "Sering Centraal",
    tag: "Serving",
    about: "Serving food and drinks at Sering Centraal. Dinner at 17:30.",
    sections: [
      {
        title: "Evening",
        roles: [
          volunteers(4),
          { title: "Behind the bar", max: 1, needs: ["Tebi: the till"] },
        ],
      },
    ],
  },
  {
    title: "🍽️ Evening Service at Sering Centraal | Second Shift",
    weekdays: [1, 2],
    start: [20, 0],
    end: [22, 0],
    location: "Sering Centraal",
    tag: "Serving",
    about: "The end of service, then putting the restaurant back in order.",
    sections: [{ title: "Evening", roles: [volunteers(3)] }],
  },
  {
    title: "🧑‍🍳 Sunday Prep Shift",
    weekdays: [0],
    start: [10, 0],
    end: [13, 30],
    location: "Sering West",
    tag: "Cooking",
    about:
      "Four groups, each cooking a dish for the week. Lunch at 13:30 for everyone.",
    sections: [
      {
        title: "Kitchen",
        roles: [
          volunteers(12),
          { title: "Dish coordinator", max: 4 },
          { title: "Shift coordinator", max: 1, needs: [COORDINATION] },
        ],
      },
    ],
  },
  {
    title: "Introduction to De Sering & First shift",
    weekdays: [0],
    start: [10, 30],
    end: [14, 30],
    location: "Sering West",
    tag: "Cooking",
    about:
      "Chopping vegetables, a tour and why we do De Sering, then lunch with the kitchen crew.",
    sections: [
      {
        title: "Introduction",
        roles: [
          { title: "First time here", max: 10 },
          { title: "Onboarder", max: 2, needs: [COORDINATION] },
        ],
      },
    ],
  },
  {
    title: "🫙 Fermentation and Preservation Lab",
    weekdays: [0],
    start: [14, 15],
    end: [19, 0],
    location: "Sering West",
    tag: "Cooking",
    about:
      "Finish and cool the morning's food, clear the walk-in, and turn leftovers into ferments, pickles and sauces.",
    sections: [
      {
        title: "Kitchen",
        roles: [
          volunteers(4),
          {
            title: "Cooling lead",
            max: 1,
            needs: ["The cooling protocol (Sunday production)"],
          },
        ],
      },
    ],
  },
];

export const WEEKLY_SESSIONS = [
  "Sering ideology: how De Sering works",
  COORDINATION,
  "Food safety (HACCP) and physical safety",
  "Restaurant economics and logistics",
  "Hospitality theory and how we work together",
];

export const SESSION_SLOT = {
  weekday: 4,
  start: [18, 0] as Hm,
  end: [19, 0] as Hm,
};

const SESSION_ABOUT =
  "One of the five weekly sit-down sessions, after dinner together at 17:30. Optional and unpaid.";

const REPLACED_TITLES = [
  "Lunch kitchen",
  "Bar evening",
  "Community dinner",
  "Food safety training",
  "Coffee bar training",
];

const SESSION_FOR: Record<string, string> = {
  "Food safety training": "Food safety (HACCP) and physical safety",
  "Coffee bar training": "Hospitality theory and how we work together",
};

type Planned = {
  title: string;
  start: Date;
  end: Date;
  location: string;
  tag: string;
  about: string;
  skill?: string;
  sections: Shift["sections"];
};

export const planExampleSchedule = (now: Date) => {
  const planned: Planned[] = [];
  let session = 0;
  // Five weeks so each session comes round once; shifts for three.
  for (let offset = 0; offset <= 7 * WEEKLY_SESSIONS.length; offset++) {
    const day = new Date(now.getTime() + offset * DAY_MS);
    const weekday = weekdayOf(day);
    for (const shift of EXAMPLE_WEEK) {
      if (offset > 21 || !shift.weekdays.includes(weekday)) continue;
      planned.push({
        ...shift,
        start: at(day, shift.start),
        end: at(day, shift.end),
      });
    }
    if (weekday === SESSION_SLOT.weekday && session < WEEKLY_SESSIONS.length) {
      const title = WEEKLY_SESSIONS[session++];
      planned.push({
        title,
        start: at(day, SESSION_SLOT.start),
        end: at(day, SESSION_SLOT.end),
        location: "Sering West",
        tag: "Training",
        about: SESSION_ABOUT,
        skill: title,
        sections: [
          { title: "Session", roles: [{ title: "Joining", max: 12 }] },
        ],
      });
    }
  }
  return planned.filter((event) => event.start.getTime() > now.getTime());
};

const node = {
  direction: "ltr" as const,
  format: "" as const,
  indent: 0,
  version: 1,
};

const textNode = (text: string) => ({
  type: "text",
  text,
  detail: 0,
  format: 0,
  mode: "normal",
  style: "",
  version: 1,
});

const numberedList = (steps: readonly string[]) => ({
  type: "list",
  listType: "number",
  tag: "ol",
  start: 1,
  ...node,
  children: steps.map((step, index) => ({
    type: "listitem",
    value: index + 1,
    ...node,
    children: [textNode(step)],
  })),
});

export const richText = (intro: string, steps: readonly string[] = []) => ({
  root: {
    type: "root",
    ...node,
    children: [
      {
        type: "paragraph",
        textFormat: 0,
        ...node,
        children: [textNode(intro)],
      },
      ...(steps.length === 0 ? [] : [numberedList(steps)]),
    ],
  },
});

type Lookups = {
  location: Map<string, number>;
  tag: Map<string, number>;
  skill: Map<string, number>;
};

const loadLookups = async (payload: Payload): Promise<Lookups> => {
  const all = async <T extends "locations" | "tags" | "skills">(
    collection: T,
  ) => (await payload.find({ collection, limit: 1000, depth: 0 })).docs;

  const tag = new Map((await all("tags")).map((doc) => [doc.text, doc.id]));
  for (const text of ["Cooking", "Serving", "Training"]) {
    if (tag.has(text)) continue;
    const created = await payload.create({
      collection: "tags",
      data: { text },
    });
    tag.set(text, created.id);
  }
  return {
    location: new Map((await all("locations")).map((d) => [d.title, d.id])),
    tag,
    skill: new Map((await all("skills")).map((d) => [d.title, d.id])),
  };
};

type Created = {
  id: number;
  title: string;
  start: Date;
  tag: string;
  // Roles that need no training, with the places left
  open: { role: number; room: number }[];
  people: Set<number>;
};

const createPlanned = async (
  payload: Payload,
  event: Planned,
  lookups: Lookups,
): Promise<Created> => {
  const location = lookups.location.get(event.location);
  const skill = event.skill ? lookups.skill.get(event.skill) : undefined;
  const created = await payload.create({
    collection: "events",
    data: {
      title: event.title,
      start_date: event.start.toISOString(),
      end_date: event.end.toISOString(),
      description: richText(event.about),
      locations: location ? [location] : [],
      tags: [lookups.tag.get(event.tag) as number],
      skills: skill ? [skill] : [],
    },
    depth: 0,
  });
  const open: Created["open"] = [];
  for (const section of event.sections) {
    const { id: sectionId } = await payload.create({
      collection: "sections",
      data: { event: created.id, title: section.title },
      depth: 0,
    });
    for (const role of section.roles) {
      const requiredSkills = (role.needs ?? []).flatMap((title) => {
        const id = lookups.skill.get(title);
        return id ? [id] : [];
      });
      const { id } = await payload.create({
        collection: "roles",
        data: {
          event: created.id,
          section: sectionId,
          title: role.title,
          maxSignups: role.max,
          requiredSkills,
        },
        depth: 0,
      });
      if (requiredSkills.length === 0) open.push({ role: id, room: role.max });
    }
  }
  return {
    id: created.id,
    title: event.title,
    start: event.start,
    tag: event.tag,
    open,
    people: new Set(),
  };
};

export const placeFor = (
  created: Created[],
  day: Date,
  session: string | undefined,
  user: number,
) => {
  for (const event of created) {
    if (event.people.has(user)) continue;
    if (session ? event.title !== session : event.tag === "Training") continue;
    if (!session && event.start.getTime() < day.getTime()) continue;
    const role = event.open.find((r) => r.room > 0);
    if (!role) continue;
    role.room--;
    event.people.add(user);
    return { event: event.id, role: role.role };
  }
  return null;
};

// Whoever was signed up for a replaced shift keeps a next shift.
const replaceMadeUpShifts = async (
  payload: Payload,
  now: Date,
  created: Created[],
) => {
  const { docs: old } = await payload.find({
    collection: "events",
    where: {
      title: { in: REPLACED_TITLES },
      start_date: { greater_than: now.toISOString() },
    },
    pagination: false,
    depth: 0,
    sort: "start_date",
  });
  for (const event of old) {
    const day = at(new Date(event.start_date), [0, 0]);
    const session = SESSION_FOR[event.title];
    const { docs: signups } = await payload.find({
      collection: "signups",
      where: { event: { equals: event.id } },
      pagination: false,
      depth: 0,
    });
    for (const signup of signups) {
      const user = signup.user as number;
      const place = placeFor(created, day, session, user);
      if (!place) continue;
      await payload.create({
        collection: "signups",
        data: { ...place, user },
        depth: 0,
      });
    }
    for (const collection of ["signups", "roles"] as const) {
      await payload.delete({
        collection,
        where: { event: { equals: event.id } },
      });
    }
    await payload.delete({ collection: "events", id: event.id });
  }
  return old.length;
};

// A preview made before the slot changed follows it.
const keepSessionsOnSlot = async (payload: Payload, now: Date) => {
  const { docs } = await payload.find({
    collection: "events",
    where: {
      title: { in: WEEKLY_SESSIONS },
      start_date: { greater_than: now.toISOString() },
    },
    limit: WEEKLY_SESSIONS.length * 2,
    depth: 0,
    select: { start_date: true },
  });
  let moved = 0;
  for (const event of docs) {
    const day = new Date(event.start_date);
    const start = at(day, SESSION_SLOT.start);
    if (start.getTime() === day.getTime()) continue;
    await payload.update({
      collection: "events",
      id: event.id,
      data: {
        start_date: start.toISOString(),
        end_date: at(day, SESSION_SLOT.end).toISOString(),
        description: richText(SESSION_ABOUT),
      },
      depth: 0,
    });
    moved++;
  }
  if (moved > 0) {
    payload.logger.info({ moved }, "Demo data: moved sessions to their slot.");
  }
};

export const addExampleSchedule = async (payload: Payload, now: Date) => {
  const { totalDocs } = await payload.count({
    collection: "events",
    where: { title: { equals: "🛎️ Evening Service" } },
  });
  if (totalDocs > 0) {
    await keepSessionsOnSlot(payload, now);
    return;
  }

  const lookups = await loadLookups(payload);
  const created: Created[] = [];
  for (const event of planExampleSchedule(now)) {
    created.push(await createPlanned(payload, event, lookups));
  }
  const replaced = await replaceMadeUpShifts(payload, now, created);
  payload.logger.info(
    { added: created.length, replaced },
    "Demo data: added example shifts and sessions, replacing made-up ones.",
  );
};
