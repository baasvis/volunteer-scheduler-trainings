import type { Field } from "payload";
import { WEEKDAYS } from "@/lib/engagement/audience";

export const audience: Field = {
  name: "audience",
  type: "group",
  admin: {
    description:
      "Who receives this. Every filter you fill in must match; leave a filter empty to ignore it. Volunteers who switched off invitations never receive it.",
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "minShifts",
          label: "At least … shifts",
          type: "number",
          min: 0,
        },
        {
          name: "maxShifts",
          label: "At most … shifts",
          type: "number",
          min: 0,
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "activeWithinDays",
          label: "Volunteered in the last … days",
          type: "number",
          min: 1,
        },
        {
          name: "inactiveForDays",
          label: "Not volunteered for … days",
          type: "number",
          min: 1,
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "hasSkills",
          label: "Has all of these skills",
          type: "relationship",
          relationTo: "skills",
          hasMany: true,
        },
        {
          name: "lacksSkills",
          label: "Has none of these skills",
          type: "relationship",
          relationTo: "skills",
          hasMany: true,
        },
      ],
    },
    {
      name: "regulars",
      label: "Regular volunteers",
      type: "radio",
      defaultValue: "any",
      options: [
        { label: "Everyone", value: "any" },
        { label: "Only regulars", value: "only" },
        { label: "Not regulars", value: "exclude" },
      ],
    },
    {
      name: "didShift",
      label: "Did a shift like this",
      type: "group",
      admin: {
        description:
          'e.g. role contains "coordinator", on a Tuesday, in the last 90 days.',
      },
      fields: [
        {
          type: "row",
          fields: [
            { name: "roleContains", label: "Role contains", type: "text" },
            {
              name: "weekday",
              label: "On a",
              type: "select",
              options: WEEKDAYS.map((weekday) => ({
                label: weekday[0].toUpperCase() + weekday.slice(1),
                value: weekday,
              })),
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "tags",
              label: "Tagged",
              type: "relationship",
              relationTo: "tags",
              hasMany: true,
            },
            {
              name: "withinDays",
              label: "In the last … days",
              type: "number",
              min: 1,
            },
          ],
        },
      ],
    },
  ],
};
