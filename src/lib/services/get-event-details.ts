"use server";

import config from "@payload-config";
import type { Role, Signup } from "@payload-types";
import { getPayload } from "payload";
import { missingTrainings } from "@/lib/engagement/role-needs";
import { relationIds } from "@/lib/relations";
import { getUser } from "@/lib/services/get-user";

export const getEventDetails = async (id: number) => {
  const payload = await getPayload({ config });

  // This feeds a public route: only what the sheet shows (see publicSignup)
  const event = await payload.findByID({
    collection: "events",
    id: id,
    depth: 1,
    select: { skills: false },

    joins: {
      signups: {
        limit: 100,
      },
    },
  });

  const requiredSkills = (event.roles?.docs ?? []).flatMap((role) =>
    typeof role === "object" ? relationIds(role.requiredSkills) : [],
  );
  const user = requiredSkills.length > 0 ? (await getUser()).user : null;
  const missing = await missingTrainings(payload, requiredSkills, user?.id);
  const needsOf = (requiredSkills: Role["requiredSkills"]) =>
    relationIds(requiredSkills)
      .map((skillId) => missing.get(skillId))
      .filter((need) => need !== undefined);

  // Narrow down to keep frontend simple
  // Roles are assigned to their sections, any remaining added to the event itself
  // Signups are added to the relevant roles
  return {
    ...event,
    sections: {
      ...event.sections,
      docs: mapObjects(event.sections?.docs, (section) => ({
        ...section,
        roles: {
          ...section.roles,

          docs: mapObjects(
            event.roles?.docs,
            ({ requiredSkills, ...role }) => ({
              ...role,
              needs: needsOf(requiredSkills),
              signups: {
                ...role.signups,
                docs: mapObjects(
                  event.signups?.docs,
                  publicSignup,
                  (signup) => signup.role === role.id,
                ),
              },
            }),
            (role) => role.section === section.id,
          ),
        },
      })),
    },
    roles: {
      ...event.roles,
      docs: mapObjects(
        event.roles?.docs,
        ({ requiredSkills, ...role }) => ({
          ...role,
          needs: needsOf(requiredSkills),
          section: forceNumber(role.section),
          signups: {
            ...role.signups,
            docs: mapObjects(
              event.signups?.docs,
              publicSignup,
              (signup) => signup.role === role.id,
            ),
          },
        }),
        (role) => !role.section,
      ),
    },
    signups: {
      ...event.signups,
      docs: mapObjects(event.signups?.docs, (signup) => ({
        ...publicSignup(signup),
        user: forceNumber(signup.user),
        role: forceNumber(signup.role),
      })),
    },
  };
};

const publicSignup = ({
  id,
  event,
  role,
  user,
  title,
  totalShifts,
  updatedAt,
  createdAt,
}: Signup) => ({
  id,
  event,
  role,
  user,
  title,
  totalShifts,
  updatedAt,
  createdAt,
});

const forceNumber = (value: unknown) =>
  typeof value === "number" ? value : null;

const mapObject = <T, S>(
  value: T,
  map: (value: (T & object) | (T & null)) => S,
) => (typeof value === "object" ? map(value) : null);

/**
 * Maps an array of objects to a new array of transformed objects, with optional filtering
 *
 * @template T - The type of the input array elements
 * @template S - The type of the output array elements
 * @param values - The input array to map over
 * @param map - A function that transforms each element from type T to type S
 * @param filter - Optional predicate function to filter the mapped results
 * @returns A new array containing the mapped and filtered elements, or an empty array if input is null/undefined
 */
const mapObjects = <T, S>(
  values: T[] | null | undefined,
  map: (value: (T & object) | (T & null)) => S,
  filter?: (value: S) => boolean,
) =>
  (values
    ?.map((value) => mapObject(value, map))
    .filter((value) => !!value && (!filter || filter?.(value))) as S[]) ?? [];

export type EventDetails = Awaited<ReturnType<typeof getEventDetails>>;
export type EventDetailsRole =
  EventDetails["sections"]["docs"][number]["roles"]["docs"][number];
