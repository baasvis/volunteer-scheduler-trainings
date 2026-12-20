import type { CollectionConfig } from "payload";
import { hasRole } from "@/collections/access";
import { adminsOrOwner } from "@/collections/access/admins-or-owner";
import { awardWhenAllStepsTicked } from "./hooks/award-when-all-steps-ticked";
import { takeBackWhenUnticked } from "./hooks/take-back-when-unticked";

export const TrainingStepTicks: CollectionConfig = {
  slug: "training-step-ticks",
  labels: { singular: "Training step tick", plural: "Training step ticks" },
  admin: {
    group: "Volunteers",
    // A row per tick tells an admin nothing; the skill's page shows who is how far
    hidden: true,
    defaultColumns: [
      "user",
      "skill",
      "step",
      "learnerTickedAt",
      "trainer",
      "trainerTickedAt",
    ],
    description:
      "Who ticked which step of a training. The learner ticks each step on the skill's page and a trainer ticks it, on the learner's phone or from their own account; once both have ticked every step, the volunteer gets the skill.",
  },
  defaultSort: "-updatedAt",
  access: {
    read: adminsOrOwner,
    create: hasRole("admin"),
    update: hasRole("admin"),
    delete: hasRole("admin"),
  },
  hooks: {
    afterChange: [awardWhenAllStepsTicked, takeBackWhenUnticked],
  },
  fields: [
    {
      name: "user",
      label: "Learner",
      type: "relationship",
      relationTo: "users",
      required: true,
      index: true,
    },
    {
      name: "skill",
      type: "relationship",
      relationTo: "skills",
      required: true,
    },
    {
      name: "step",
      type: "text",
      required: true,
      maxLength: 200,
      admin: { description: "The step's title, as on the skill's page." },
    },
    {
      name: "learnerTickedAt",
      label: "Ticked by the learner",
      type: "date",
      admin: { date: { pickerAppearance: "dayAndTime" } },
    },
    {
      name: "trainer",
      label: "Signed off by",
      type: "relationship",
      relationTo: "users",
      admin: { readOnly: true },
    },
    {
      name: "trainerTickedAt",
      label: "Ticked by the trainer",
      type: "date",
      admin: { readOnly: true, date: { pickerAppearance: "dayAndTime" } },
    },
  ],
  indexes: [{ fields: ["user", "skill", "step"], unique: true }],
  disableDuplicate: true,
};
