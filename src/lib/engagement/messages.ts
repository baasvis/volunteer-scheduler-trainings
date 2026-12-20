import type { Payload } from "payload";
import type { Message } from "@/payload-types";
import { describeAudience, matchesAudience } from "./audience";
import { type EngagementData, loadEngagement, loadOptedOut } from "./load";

export const resolveAudience = (
  data: EngagementData,
  audience: Message["audience"] = {},
) =>
  data.records.filter((record) => matchesAudience(record, audience, data.now));

export const previewAudience = async (payload: Payload, message: Message) => {
  const data = await loadEngagement(payload);
  const recipients = resolveAudience(data, message.audience);
  const optedOut = await loadOptedOut(payload, "INVITATIONS");
  const tags = await payload.find({
    collection: "tags",
    depth: 0,
    pagination: false,
  });

  const reachable = recipients.filter(
    (recipient) => !optedOut.has(recipient.volunteer.id),
  );

  return {
    description: describeAudience(message.audience ?? {}, {
      skills: new Map(data.skills.map((skill) => [skill.id, skill.title])),
      tags: new Map(tags.docs.map((tag) => [tag.id, tag.text])),
    }),
    matching: recipients.length,
    optedOut: recipients.length - reachable.length,
    sample: reachable.slice(0, 50).map((recipient) => ({
      id: recipient.volunteer.id,
      name: recipient.volunteer.preferredName,
      shifts: recipient.summary.totalShifts,
      lastShift: recipient.summary.lastShift?.toISOString() ?? null,
    })),
  };
};
