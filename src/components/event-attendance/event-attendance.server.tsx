import config from "@payload-config";
import type { Event } from "@payload-types";
import { getPayload, type InitPageResult } from "payload";
import { ClientProviders } from "@/app/(scheduler)/client-providers";
import { hasRole } from "@/collections/access";
import {
  loadAwards,
  loadShifts,
  loadSkills,
  loadVolunteers,
} from "@/lib/engagement/load";
import { isAttended } from "@/lib/engagement/shifts";
import {
  type AttendanceRow,
  EventAttendanceList,
} from "./event-attendance.client";

type Props = {
  doc: Event;
  initPageResult: InitPageResult;
};

export const EventAttendance = async ({ doc, initPageResult }: Props) => {
  if (!hasRole("admin", "editor")(initPageResult)) return null;

  const payload = await getPayload({ config });
  const now = new Date();
  const eventShifts = await loadShifts(payload, { eventId: doc.id });
  const userIds = [...new Set(eventShifts.map((shift) => shift.userId))];

  const [volunteers, history, skills, awards] = await Promise.all([
    loadVolunteers(payload, { userIds }),
    loadShifts(payload, { userIds }),
    loadSkills(payload),
    loadAwards(payload, { userIds }),
  ]);

  const start = new Date(doc.start_date);
  const skillById = new Map(skills.map((skill) => [skill.id, skill]));
  const volunteerById = new Map(
    volunteers.map((volunteer) => [volunteer.id, volunteer]),
  );

  const rows: AttendanceRow[] = eventShifts
    .flatMap((shift) => {
      const volunteer = volunteerById.get(shift.userId);
      if (!volunteer) return [];

      const before = history.filter(
        (earlier) =>
          earlier.userId === shift.userId &&
          earlier.signupId !== shift.signupId &&
          earlier.start < start &&
          isAttended(earlier, now),
      ).length;
      return [
        {
          signupId: shift.signupId,
          userId: shift.userId,
          name: volunteer.preferredName,
          role: shift.roleTitle,
          attendance: shift.attendance,
          shiftsBefore: before,
          badges: awards
            .filter((award) => award.userId === shift.userId)
            .map((award) => skillById.get(award.skillId))
            .filter((skill) => !!skill)
            .map((skill) => ({
              id: skill.id,
              badge: skill.badge,
              title: skill.title,
            })),
        },
      ];
    })
    .sort(
      (a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name),
    );

  return (
    <ClientProviders>
      <EventAttendanceList
        eventId={doc.id}
        rows={rows}
        isAdmin={initPageResult.req.user?.roles === "admin"}
        skills={skills.map((skill) => ({
          id: skill.id,
          badge: skill.badge,
          title: skill.title,
        }))}
        taughtSkillIds={(doc.skills ?? []).map((skill) =>
          typeof skill === "object" ? skill.id : skill,
        )}
      />
    </ClientProviders>
  );
};
