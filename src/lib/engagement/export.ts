import type { VolunteerRecord } from "./audience";
import type { EngagementData } from "./load";
import { formatDay } from "./shifts";

const HEADER = [
  "Name",
  "Email",
  "Phone",
  "Account created",
  "First shift",
  "Last shift",
  "Shifts",
  "Shifts last 90 days",
  "No-shows",
  "Upcoming",
  "Regular",
  "Regular until",
  "Skills",
];

const ISO_DAY = "yyyy-MM-dd";

const cell = (value: unknown) => {
  if (value === null || value === undefined) return '""';
  let text = String(value);
  // Defuse formulas in names volunteers typed themselves, but keep phone numbers as typed.
  if (/^[=+\-@\t\r]/.test(text) && !/^\+?[\d\s()-]+$/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
};

export const volunteersCsv = (
  data: EngagementData,
  records: VolunteerRecord[] = data.records,
) => {
  const skillTitle = new Map(
    data.skills.map((skill) => [skill.id, skill.title]),
  );

  const rows = records.map(({ volunteer, summary, skillIds, regular }) => [
    volunteer.preferredName,
    volunteer.email,
    volunteer.phoneNumber,
    formatDay(volunteer.createdAt, ISO_DAY),
    formatDay(summary.firstShift, ISO_DAY),
    formatDay(summary.lastShift, ISO_DAY),
    summary.totalShifts,
    summary.shiftsLast90,
    summary.noShows,
    summary.upcoming.length,
    regular.isRegular ? "yes" : "no",
    formatDay(regular.validUntil, ISO_DAY),
    [...skillIds]
      .map((id) => skillTitle.get(id))
      .filter(Boolean)
      .join("; "),
  ]);

  return [HEADER, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
};

export const csvResponse = (csv: string, filename: string) =>
  new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
