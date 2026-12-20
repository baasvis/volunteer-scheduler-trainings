import type { CollectionConfig } from "payload";
import { hasRole } from "@/collections/access";

export const RegularCardViews: CollectionConfig = {
  slug: "regular-card-views",
  labels: { singular: "Regular card opened", plural: "Regular cards opened" },
  admin: {
    group: "Volunteers",
    // A row per time a card was opened; Volunteer insights shows the count
    hidden: true,
    defaultColumns: ["user", "viewedAt"],
  },
  defaultSort: "-viewedAt",
  access: {
    read: hasRole("admin"),
    create: () => false,
    update: () => false,
    delete: hasRole("admin"),
  },
  fields: [
    {
      name: "user",
      type: "relationship",
      relationTo: "users",
      required: true,
      index: true,
    },
    {
      name: "viewedAt",
      type: "date",
      required: true,
      index: true,
      admin: { date: { pickerAppearance: "dayAndTime" } },
    },
  ],
  lockDocuments: false,
  disableDuplicate: true,
};
