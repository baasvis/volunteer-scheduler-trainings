import type { Skill } from "@/payload-types";
import { format } from "@/utils/tz-format";

// Only the long trainings are planned as events of their own
export const isSession = (skill: Pick<Skill, "length">) =>
  skill.length === "long";

export const sessionNote = (
  skill: Pick<Skill, "length">,
  next?: { start: Date },
) => {
  if (!isSession(skill)) {
    return "It is taught during a normal shift: ask whoever runs your next shift.";
  }

  if (!next) {
    return "No session is planned yet; keep an eye on the schedule.";
  }

  return `Next session: ${format(next.start, "EEEE d MMMM, HH:mm")}.`;
};
