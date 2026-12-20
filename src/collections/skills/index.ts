import type { CollectionConfig } from "payload";
import { hasRole } from "@/collections/access";
import { badgeField } from "@/collections/fields/badge-field";
import { TRAINING_SECTIONS } from "@/lib/trainings/sections";
import { refuseDeleteInUse } from "./hooks/refuse-delete-in-use";
import { SKILL_TEXT_LIMITS as max } from "./limits";

export const Skills: CollectionConfig = {
  slug: "skills",
  admin: {
    useAsTitle: "title",
    group: "Volunteers",
    defaultColumns: ["badge", "title", "active", "sections", "length"],
    description:
      "Skills with a Notion page are synced from Notion; edit them there.",
  },
  defaultSort: "title",
  access: {
    read: ({ req }) => Boolean(req.user),
    create: hasRole("admin"),
    update: hasRole("admin"),
    delete: hasRole("admin"),
  },
  hooks: {
    beforeDelete: [refuseDeleteInUse],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "active",
      type: "checkbox",
      defaultValue: true,
      index: true,
      admin: {
        position: "sidebar",
        description: "Shown in the list of trainings.",
      },
    },
    badgeField({
      description: "Synced skills take the badge from the Notion page's emoji.",
    }),
    {
      name: "sections",
      type: "select",
      hasMany: true,
      options: [...TRAINING_SECTIONS],
      admin: { position: "sidebar" },
    },
    {
      name: "locations",
      type: "relationship",
      relationTo: "locations",
      hasMany: true,
      admin: {
        position: "sidebar",
        description: "Empty means the training is the same everywhere.",
      },
    },
    {
      name: "sortOrder",
      label: "Sort order",
      type: "number",
      admin: {
        position: "sidebar",
        description: "Lower comes first.",
      },
    },
    {
      name: "description",
      type: "richText",
    },
    {
      name: "goal",
      type: "textarea",
    },
    {
      name: "length",
      type: "select",
      options: [
        { label: "Short (30 min)", value: "short" },
        { label: "Long (1-2 h)", value: "long" },
      ],
      admin: { position: "sidebar" },
    },
    {
      name: "trainingType",
      label: "Type",
      type: "select",
      options: [
        { label: "On shift", value: "on-shift" },
        { label: "Practical", value: "practical" },
        { label: "Sit-down", value: "sit-down" },
      ],
      admin: {
        position: "sidebar",
        description:
          "Sit-down trainings are the weekly sessions; the others are taught on a shift.",
      },
    },
    {
      name: "facts",
      type: "array",
      labels: { singular: "Fact", plural: "Facts" },
      admin: { initCollapsed: true },
      fields: [
        { name: "label", type: "text", required: true, maxLength: max.label },
        { name: "value", type: "text", required: true, maxLength: max.value },
      ],
    },
    {
      name: "steps",
      label: "Sections",
      type: "array",
      labels: { singular: "Section", plural: "Sections" },
      admin: { initCollapsed: true },
      fields: [
        { name: "title", type: "text", required: true, maxLength: max.title },
        { name: "body", type: "richText" },
        {
          name: "photos",
          type: "array",
          fields: [
            { name: "notionBlockId", type: "text", maxLength: 36 },
            { name: "url", type: "text", maxLength: 2000 },
            { name: "caption", type: "text", maxLength: max.caption },
          ],
        },
      ],
    },
    {
      name: "notionPageId",
      label: "Notion page",
      type: "text",
      unique: true,
      admin: {
        position: "sidebar",
        readOnly: true,
        description: "Set by the Notion sync. Empty for skills made here.",
      },
    },
    {
      name: "notionEditedAt",
      label: "Last changed in Notion",
      type: "date",
      admin: {
        position: "sidebar",
        readOnly: true,
        date: { pickerAppearance: "dayAndTime" },
      },
    },
    {
      name: "prerequisites",
      type: "relationship",
      relationTo: "skills",
      hasMany: true,
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
    },
    {
      name: "inviteAfterShifts",
      label: "Invite after this many shifts",
      type: "number",
      required: true,
      min: 0,
      defaultValue: 0,
    },
    {
      name: "awards",
      label: "Volunteers with this skill",
      type: "join",
      collection: "skill-awards",
      on: "skill",
      access: { read: hasRole("admin") },
      admin: {
        allowCreate: false,
        defaultColumns: ["user", "source", "awardedAt"],
      },
    },
  ],
};
