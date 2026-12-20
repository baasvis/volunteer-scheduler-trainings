import type {
  EventDetails,
  EventDetailsRole,
} from "@/lib/services/get-event-details";
import { shiftTimes } from "./calendar";

// A guest section, or one with its own times, splits the sheet into "come along" and "help out"
export const isSpecialEvent = (details: Pick<EventDetails, "sections">) =>
  details.sections.docs.some(
    (section) => section.kind === "join" || !!section.start_date,
  );

export const takingPartSections = (details: Pick<EventDetails, "sections">) =>
  details.sections.docs
    .filter((section) => section.kind === "join")
    .map((section) => ({
      ...section,
      roles: { docs: byId(section.roles.docs) },
    }));

const byId = (roles: EventDetailsRole[]) =>
  [...roles].sort((a, b) => a.id - b.id);

export const shiftsOf = (
  details: Pick<
    EventDetails,
    "title" | "start_date" | "end_date" | "roles" | "sections"
  >,
) =>
  [
    ...details.sections.docs
      .filter((section) => section.kind !== "join")
      .map((section) => ({
        key: `section-${section.id}`,
        title: section.title,
        description: section.description,
        ...shiftTimes(details, section),
        roles: byId(section.roles.docs),
      })),
    {
      key: "event",
      title: details.title,
      description: null,
      start_date: details.start_date,
      end_date: details.end_date,
      roles: byId(details.roles.docs),
    },
  ]
    .filter((shift) => shift.roles.length > 0)
    .sort(
      (a, b) =>
        new Date(a.start_date).getTime() - new Date(b.start_date).getTime(),
    );

export type Shift = ReturnType<typeof shiftsOf>[number];

type RoleCount = Pick<EventDetailsRole, "maxSignups" | "signups">;

export const signupCount = (role: RoleCount) => role.signups.docs.length;

export const isFull = (role: RoleCount) =>
  role.maxSignups > 0 && signupCount(role) >= role.maxSignups;

export const openSpots = (roles: RoleCount[]) => {
  if (roles.some((role) => role.maxSignups === 0)) {
    return null;
  }
  return roles.reduce(
    (open, role) => open + Math.max(0, role.maxSignups - signupCount(role)),
    0,
  );
};
