import type { CollectionConfig } from "payload";
import { hasRole } from "../access";
import {
  emailEventTimeForDeletedShift,
  emailNewShiftTime,
} from "./hooks/email-new-shift-time";

export const Sections: CollectionConfig = {
  slug: "sections",
  access: {
    read: hasRole("admin", "editor"),
    create: hasRole("admin", "editor"),
    update: hasRole("admin", "editor"),
    delete: hasRole("admin", "editor"),
  },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "kind", "start_date", "end_date"],
    group: false,
  },
  hooks: {
    afterChange: [emailNewShiftTime],
    beforeDelete: [emailEventTimeForDeletedShift],
  },
  fields: [
    {
      name: "event",
      type: "relationship",
      relationTo: "events",
      label: "Event",
      required: true,
      hasMany: false,
      maxDepth: 0,
      admin: {
        allowEdit: false,
        readOnly: true,
      },
    },
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "description",
      label: "Description",
      type: "richText",
    },
    {
      name: "kind",
      label: "People here are",
      type: "radio",
      defaultValue: "help",
      options: [
        { label: "Helping out", value: "help" },
        { label: "Taking part", value: "join" },
      ],
      admin: {
        layout: "horizontal",
        description:
          "Taking part is for guests of a special event: it never counts as a volunteer shift.",
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "start_date",
          label: "Shift starts",
          type: "date",
          admin: {
            date: {
              pickerAppearance: "dayAndTime",
              timeFormat: "HH:mm",
              displayFormat: "dd/MM/y HH:mm",
            },
            description: "Leave both empty to use the event's times.",
          },
        },
        {
          name: "end_date",
          label: "Shift ends",
          type: "date",
          admin: {
            date: {
              pickerAppearance: "dayAndTime",
              timeFormat: "HH:mm",
              displayFormat: "dd/MM/y HH:mm",
            },
          },
          validate: (
            val,
            { siblingData }: { siblingData: { start_date?: string } },
          ) => {
            if (!val && !siblingData.start_date) {
              return true;
            }
            if (!val || !siblingData.start_date) {
              return "Fill in both times, or neither";
            }
            if (
              new Date(val).getTime() <=
              new Date(siblingData.start_date).getTime()
            ) {
              return "The shift must end after it starts";
            }
            return true;
          },
        },
      ],
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "Roles",
          fields: [
            {
              name: "roles",
              label: "",
              type: "join",
              collection: "roles",
              on: "section",
              virtual: true,
              admin: {
                disableListColumn: true,
              },
            },
          ],
        },
      ],
    },
  ],
};
