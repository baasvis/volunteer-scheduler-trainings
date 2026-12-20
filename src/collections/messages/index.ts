import { APIError, type CollectionConfig } from "payload";
import { hasRole } from "@/collections/access";
import { claimMessage } from "@/lib/engagement/load";
import { audience } from "./fields/audience";

const systemOnly = { create: () => false, update: () => false };

export const Messages: CollectionConfig = {
  slug: "messages",
  admin: {
    useAsTitle: "subject",
    group: "Volunteers",
    defaultColumns: ["subject", "status", "recipientCount", "sentAt"],
    description:
      "Email a group of volunteers, picked by what they have done. Nothing is sent until you press Send on the message.",
  },
  defaultSort: "-createdAt",
  access: {
    read: hasRole("admin"),
    create: hasRole("admin"),
    update: hasRole("admin"),
    delete: hasRole("admin"),
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        // Set by the send task, which moves a message on from "sending"
        if (operation !== "update" || req.context.messageSystemUpdate) {
          return data;
        }

        const resending =
          originalDoc?.status === "partly-sent" && data.status === "sending";

        if (originalDoc?.status !== "draft" && !resending) {
          throw new APIError(
            "This message has already been sent and can no longer be changed. Duplicate it to send something similar.",
            400,
            undefined,
            true,
          );
        }

        if (data.status !== "sending") {
          return data;
        }

        if (!(await claimMessage(req, originalDoc.id, originalDoc.status))) {
          throw new APIError(
            "This message has already been sent.",
            409,
            undefined,
            true,
          );
        }

        // Whoever already got it keeps the text they got
        return resending
          ? { ...data, subject: originalDoc.subject, body: originalDoc.body }
          : data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (previousDoc?.status === "sending" || doc.status !== "sending") {
          return doc;
        }

        // Not caught: if queueing fails, the update rolls back and the message stays a draft
        await req.payload.jobs.queue({
          task: "send-volunteer-message",
          queue: "messages",
          input: { messageId: doc.id },
          req,
        });

        return doc;
      },
    ],
  },
  fields: [
    {
      name: "subject",
      type: "text",
      required: true,
    },
    {
      name: "body",
      type: "textarea",
      required: true,
      admin: {
        rows: 10,
        description:
          "Plain text; leave an empty line between paragraphs. {name} becomes the volunteer's name. A link to their volunteering page and how to unsubscribe are added below.",
      },
    },
    audience,
    {
      name: "audiencePreview",
      type: "ui",
      admin: {
        components: {
          Field: "@/components/admin/message-audience#MessageAudience",
        },
      },
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "draft",
      options: [
        { label: "Draft", value: "draft" },
        { label: "Sending", value: "sending" },
        { label: "Partly sent", value: "partly-sent" },
        { label: "Sent", value: "sent" },
      ],
      access: systemOnly,
      admin: { position: "sidebar", readOnly: true },
    },
    {
      name: "sentAt",
      type: "date",
      access: systemOnly,
      admin: {
        position: "sidebar",
        readOnly: true,
        date: { pickerAppearance: "dayAndTime" },
      },
    },
    {
      name: "sentBy",
      type: "relationship",
      relationTo: "users",
      access: systemOnly,
      admin: { position: "sidebar", readOnly: true },
    },
    {
      name: "recipientCount",
      label: "Delivered to",
      type: "number",
      access: systemOnly,
      admin: { position: "sidebar", readOnly: true },
    },
    {
      name: "deliveries",
      type: "join",
      collection: "message-deliveries",
      on: "message",
      admin: {
        allowCreate: false,
        defaultColumns: ["user", "status", "sentAt"],
      },
    },
  ],
};
