import type { Payload } from "payload";
import type { MarkKey } from "@/lib/engagement/marks";
import type { TrainingSection } from "@/lib/trainings/sections";

type Placeholder = {
  title: string;
  goal: string;
  badge: MarkKey;
  sections: TrainingSection[];
  length: "short" | "long";
  sortOrder: number;
  // Titles of placeholders or of trainings from Notion
  buildsOn?: string[];
};

const IDEOLOGY = "Sering ideology: how De Sering works";

// Planned but not written yet, so the list of trainings shows its full shape.
export const PLACEHOLDER_TRAININGS: Placeholder[] = [
  {
    title: IDEOLOGY,
    goal: "Know what De Sering is for, how it works, and the five phrases everyone uses.",
    badge: "star",
    sections: ["food-prep", "kitchen-service", "foh-service", "the-space"],
    length: "long",
    sortOrder: 1,
  },
  {
    title: "Training and coordination",
    goal: "Give a training and sign it off for someone else, and lead a hectic shift.",
    badge: "compass",
    sections: ["kitchen-service", "foh-service"],
    length: "long",
    sortOrder: 2,
  },
  {
    title: "Food safety (HACCP) and physical safety",
    goal: "Know why the food safety rules exist, and how to keep yourself and others safe.",
    badge: "aid",
    sections: ["food-prep", "kitchen-service", "the-space"],
    length: "long",
    sortOrder: 3,
    buildsOn: [IDEOLOGY],
  },
  {
    title: "Restaurant economics and logistics",
    goal: "Know where the food and the money come from and go, and why prices are what they are.",
    badge: "crate",
    sections: ["food-prep", "foh-service"],
    length: "long",
    sortOrder: 4,
    buildsOn: [IDEOLOGY],
  },
  {
    title: "Hospitality theory and how we work together",
    goal: "Host guests the Sering way, handle a difficult guest, and work with volunteers.",
    badge: "bell",
    sections: ["foh-service"],
    length: "long",
    sortOrder: 5,
    buildsOn: [IDEOLOGY],
  },
  {
    title: "Reading the prep list and dividing the day",
    goal: "Read the day's prep list with the team and split the work so everything is ready on time.",
    badge: "clipboard",
    sections: ["food-prep", "kitchen-service"],
    length: "short",
    sortOrder: 10,
  },
  {
    title: "Walk-in fridge: consolidate, organise, label, throw",
    goal: "Keep the walk-in in order, so no food gets lost or goes off.",
    badge: "crate",
    sections: ["food-prep", "kitchen-service"],
    length: "short",
    sortOrder: 11,
  },
  {
    title: "Soup at scale",
    goal: "Cook 100 litres or more of soup to temperature on the gas stoves, and adapt the recipe to what was delivered.",
    badge: "pot",
    sections: ["food-prep"],
    length: "short",
    sortOrder: 12,
    buildsOn: ["Reading the prep list and dividing the day"],
  },
  {
    title: "Bread production",
    goal: "Bake the day's 30 to 40 breads, from the dough check to the cooling rack.",
    badge: "bread",
    sections: ["food-prep"],
    length: "short",
    sortOrder: 13,
    buildsOn: ["Reading the prep list and dividing the day"],
  },
  {
    title: "Using the blast chiller",
    goal: "Chill cooked food safely: core and surface temperature, one dish per chiller, and what fits.",
    badge: "jar",
    sections: ["food-prep"],
    length: "short",
    sortOrder: 14,
    buildsOn: ["Soup at scale"],
  },
  {
    title: "The cooling protocol (Sunday production)",
    goal: "Cool a whole Sunday production through both stages of the protocol, and log it.",
    badge: "shield",
    sections: ["food-prep"],
    length: "short",
    sortOrder: 15,
    buildsOn: ["Using the blast chiller"],
  },
  {
    title: "Writing a good handover: How the night went",
    goal: "Write the night report the next crew actually needs, not a box-ticking one.",
    badge: "clipboard",
    sections: ["kitchen-service", "foh-service"],
    length: "short",
    sortOrder: 22,
  },
  {
    title: "Running the bar during service",
    goal: "Run the bar through a busy service and stay ahead of the drinks.",
    badge: "glass",
    sections: ["foh-service"],
    length: "short",
    sortOrder: 31,
    buildsOn: ["Tebi: the till"],
  },
  {
    title: "Coffee station and tuning the grinder",
    goal: "Set up the coffee station and tune the grinder so the coffee tastes right.",
    badge: "cup",
    sections: ["foh-service"],
    length: "short",
    sortOrder: 32,
  },
  {
    title: "Cash at close",
    goal: "Count the cash, take it out and hand it over, with every euro accounted for.",
    badge: "till",
    sections: ["foh-service"],
    length: "short",
    sortOrder: 33,
    buildsOn: ["Tebi: the till"],
  },
];

// Placeholders from before these were written in Notion, per location
const WRITTEN_SINCE = [
  "Kitchen opening: checking last night's work",
  "Kitchen close: end of the day",
  "Floor setup before service",
  "Closing the building: doors, heating, dryer",
];

const hideWrittenSince = (payload: Payload) =>
  payload.update({
    collection: "skills",
    where: {
      title: { in: WRITTEN_SINCE },
      notionPageId: { exists: false },
      active: { not_equals: false },
    },
    data: { active: false },
    depth: 0,
  });

// A placeholder that has since been written in Notion takes over the page, so
// what points at it (awards, roles, the trainer setting) stays. The next sync
// fills it in.
const takeOverNotionPages = async (payload: Payload) => {
  const { docs } = await payload.find({
    collection: "skills",
    where: {
      title: { in: PLACEHOLDER_TRAININGS.map(({ title }) => title) },
    },
    pagination: false,
    depth: 0,
    select: { title: true, notionPageId: true },
  });

  for (const written of docs.filter((doc) => doc.notionPageId)) {
    const placeholder = docs.find(
      (doc) => doc.title === written.title && !doc.notionPageId,
    );
    if (!placeholder) continue;

    await payload.update({
      collection: "skills",
      id: written.id,
      data: {
        title: `${written.title} (replaced)`,
        notionPageId: null,
        active: false,
      },
      depth: 0,
    });
    await payload.update({
      collection: "skills",
      id: placeholder.id,
      data: { notionPageId: written.notionPageId, notionEditedAt: null },
      depth: 0,
    });
  }
};

// Leaves what an admin edited alone, apart from the prerequisites.
export const addPlaceholderTrainings = async (payload: Payload) => {
  await hideWrittenSince(payload);
  await takeOverNotionPages(payload);

  const { docs } = await payload.find({
    collection: "skills",
    limit: 1000,
    depth: 0,
    select: { title: true, prerequisites: true },
  });
  const idByTitle = new Map(docs.map((doc) => [doc.title, doc.id]));

  let added = 0;
  for (const placeholder of PLACEHOLDER_TRAININGS) {
    if (idByTitle.has(placeholder.title)) continue;
    const created = await payload.create({
      collection: "skills",
      data: {
        title: placeholder.title,
        goal: placeholder.goal,
        badge: placeholder.badge,
        sections: placeholder.sections,
        length: placeholder.length,
        trainingType: placeholder.length === "long" ? "sit-down" : "on-shift",
        sortOrder: placeholder.sortOrder,
        inviteAfterShifts: 0,
      },
      depth: 0,
    });
    idByTitle.set(placeholder.title, created.id);
    added++;
  }

  for (const { title, buildsOn = [] } of PLACEHOLDER_TRAININGS) {
    const id = idByTitle.get(title);
    if (!id) continue;
    const wanted = buildsOn.flatMap((parentTitle) => {
      const parent = idByTitle.get(parentTitle);
      return parent ? [parent] : [];
    });
    const current = (
      docs.find((doc) => doc.id === id)?.prerequisites ?? []
    ).map((item) => (typeof item === "number" ? item : item.id));
    if (
      wanted.length === current.length &&
      wanted.every((parent) => current.includes(parent))
    ) {
      continue;
    }
    await payload.update({
      collection: "skills",
      id,
      data: { prerequisites: wanted },
      depth: 0,
    });
  }

  if (added > 0) {
    payload.logger.info({ added }, "Demo data: added placeholder trainings.");
  }
};
