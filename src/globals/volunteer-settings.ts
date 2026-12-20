import type { GlobalConfig } from "payload";
import { hasRole } from "@/collections/access";
import { badgeField } from "@/collections/fields/badge-field";
import { DEFAULT_SETTINGS } from "@/lib/engagement/settings";

export const VolunteerSettings: GlobalConfig = {
  slug: "volunteer-settings",
  label: "Volunteer settings",
  admin: { group: "Volunteers" },
  access: {
    read: hasRole("admin"),
    update: hasRole("admin"),
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Regular volunteers",
          description:
            "Regular volunteers can show a regular card in the app to get their perks. Changes apply straight away, to everyone.",
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "regularMinShifts",
                  label: "At least this many shifts",
                  type: "number",
                  required: true,
                  min: 1,
                  defaultValue: DEFAULT_SETTINGS.regularMinShifts,
                },
                {
                  name: "regularWindowDays",
                  label: "In the last … days",
                  type: "number",
                  required: true,
                  min: 7,
                  defaultValue: DEFAULT_SETTINGS.regularWindowDays,
                },
              ],
            },
            {
              name: "perks",
              label: "What regulars get",
              type: "array",
              defaultValue: DEFAULT_SETTINGS.perks.map((text) => ({ text })),
              admin: {
                description: "Shown on the regular card, one line each.",
              },
              fields: [{ name: "text", type: "text", required: true }],
            },
            {
              name: "cardNote",
              label: "Note on the card",
              type: "text",
              defaultValue: DEFAULT_SETTINGS.cardNote,
            },
          ],
        },
        {
          label: "Shift badges",
          description:
            "Badges for the number of shifts done. The growing badges are meant for these; skills have their own, set on each skill.",
          fields: [
            {
              name: "milestones",
              type: "array",
              defaultValue: DEFAULT_SETTINGS.milestones,
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "shifts", type: "number", required: true, min: 1 },
                    { name: "label", type: "text", required: true },
                  ],
                },
                badgeField({ defaultValue: "sprout" }),
              ],
            },
          ],
        },
        {
          label: "Trainings",
          fields: [
            {
              name: "trainerSkill",
              label: "Trainers need this skill",
              type: "relationship",
              relationTo: "skills",
              admin: {
                description:
                  "Who may sign off others: volunteers with this skill who have also done the training. Admins always can. Empty: only admins.",
              },
            },
          ],
        },
        {
          label: "After a shift",
          description:
            "A thank-you email after each shift, with any new badges, regular status and the trainings they can now join. Volunteers can switch it off under Account → Notification settings.",
          fields: [
            {
              name: "afterShiftEmails",
              label: "Send a thank-you email after each shift",
              type: "checkbox",
              defaultValue: DEFAULT_SETTINGS.afterShiftEmails,
              admin: {
                description:
                  "Off by default. Shifts that end while this is off never get an email later.",
              },
            },
            {
              name: "afterShiftDelayHours",
              label: "Hours to wait after the shift ends",
              type: "number",
              required: true,
              min: 0,
              // Below the week after which a thank-you is no longer sent
              max: 24 * 6,
              defaultValue: DEFAULT_SETTINGS.afterShiftDelayHours,
              admin: {
                description:
                  "Time for admins and editors to mark no-shows before badges and emails go out.",
              },
            },
            {
              name: "afterShiftSubject",
              label: "Subject",
              type: "text",
              required: true,
              defaultValue: DEFAULT_SETTINGS.afterShiftSubject,
            },
            {
              name: "afterShiftBody",
              label: "Message",
              type: "textarea",
              required: true,
              defaultValue: DEFAULT_SETTINGS.afterShiftBody,
              admin: {
                rows: 8,
                description:
                  "{name} = their name, {event} = the shift, {shifts} = how many shifts they have done. Progress and next steps are added below automatically.",
              },
            },
          ],
        },
      ],
    },
  ],
};
