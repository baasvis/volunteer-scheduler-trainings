import type { UIFieldServerProps } from "payload";
import { css } from "styled-system/css";
import { MarkLabelList } from "@/components/marks/mark-label-list";
import { formatDay } from "@/lib/engagement/shifts";
import {
  getVolunteerProgress,
  type VolunteerProgress,
} from "@/lib/services/get-volunteer-progress";

const describeRegular = ({ regular, rule }: VolunteerProgress) => {
  if (regular.isRegular && regular.validUntil) {
    return `Yes, until ${formatDay(regular.validUntil)} without another shift`;
  }

  if (regular.isRegular) {
    return "Yes (set by an admin)";
  }

  if (regular.basis === "override") {
    return "No (set by an admin)";
  }

  return `No — ${regular.shiftsInWindow} of ${rule.minShifts} shifts in the last ${rule.windowDays} days`;
};

export const VolunteerSummary = async ({ id, req }: UIFieldServerProps) => {
  if (!id || req.user?.roles !== "admin") {
    return null;
  }

  const progress = await getVolunteerProgress(Number(id));

  if (!progress) {
    return null;
  }

  const { summary, skills, milestones } = progress;

  return (
    <section
      className={css({
        borderWidth: "1px",
        borderColor: "border.default",
        borderRadius: "l2",
        padding: "4",
        marginBottom: "6",
      })}
    >
      <strong>Volunteer record</strong>
      <dl
        className={css({
          display: "grid",
          gridTemplateColumns: "max-content 1fr",
          columnGap: "4",
          rowGap: "1",
          marginTop: "2",
          "& dt": { color: "fg.muted" },
          "& dd": { margin: "0" },
        })}
      >
        <dt>Shifts</dt>
        <dd>
          {summary.totalShifts} ({summary.shiftsLast90} in the last 90 days)
        </dd>
        <dt>First / last shift</dt>
        <dd>
          {formatDay(summary.firstShift) ?? "—"} /{" "}
          {formatDay(summary.lastShift) ?? "—"}
        </dd>
        <dt>Upcoming</dt>
        <dd>{summary.upcomingShifts} signed up</dd>
        <dt>No-shows</dt>
        <dd>{summary.noShows}</dd>
        <dt>Regular</dt>
        <dd>{describeRegular(progress)}</dd>
        <dt>Skills</dt>
        <dd>
          {skills.earned.length === 0 ? (
            "—"
          ) : (
            <MarkLabelList
              items={skills.earned.map((skill) => ({
                id: skill.id,
                mark: skill.badge,
                label: skill.title,
              }))}
              size={24}
            />
          )}
        </dd>
        <dt>Badges</dt>
        <dd>
          {milestones.earned.length === 0 ? (
            "—"
          ) : (
            <MarkLabelList
              items={milestones.earned.map((milestone) => ({
                id: milestone.shifts,
                mark: milestone.badge,
                label: milestone.label,
              }))}
              size={24}
            />
          )}
        </dd>
      </dl>
    </section>
  );
};
