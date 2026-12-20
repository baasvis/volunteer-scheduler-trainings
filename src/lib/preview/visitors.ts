import type { Payload } from "payload";

// Visitors get their own password, so the owner's is never handed out

export const VISITOR_ADMIN_EMAIL = "visitor@example.org";

const ownerEmail = () => process.env.PREVIEW_ADMIN_EMAIL || "admin@example.org";

const canLogIn = async (payload: Payload, email: string, password: string) => {
  try {
    await payload.login({ collection: "users", data: { email, password } });
    return true;
  } catch {
    return false;
  }
};

const addVisitorAdmin = async (payload: Payload, password: string) => {
  const { totalDocs: there } = await payload.count({
    collection: "users",
    where: { email: { equals: VISITOR_ADMIN_EMAIL } },
  });
  if (there > 0) return;

  await payload.create({
    collection: "users",
    data: {
      email: VISITOR_ADMIN_EMAIL,
      password,
      preferredName: "Visitor admin",
      roles: "admin",
    },
  });
};

export const openForVisitors = async (payload: Payload) => {
  const password = process.env.PREVIEW_VISITOR_PASSWORD;
  if (!password) return;

  await addVisitorAdmin(payload, password);
  if (await canLogIn(payload, "sam@example.org", password)) return;

  // Every made-up account but the owner's takes the visitors' password
  const { docs: people } = await payload.find({
    collection: "users",
    where: {
      and: [
        { email: { like: "@example.org" } },
        { email: { not_equals: ownerEmail() } },
      ],
    },
    pagination: false,
    depth: 0,
    select: {},
  });

  for (const person of people) {
    await payload.update({
      collection: "users",
      id: person.id,
      data: { password },
    });
  }

  payload.logger.info(
    { people: people.length },
    "Demo data: the made-up accounts now use the visitors' password.",
  );
};
