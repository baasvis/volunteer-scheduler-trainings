"use client";

import { toast } from "@payloadcms/ui";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { css, cx } from "styled-system/css";
import { awardSkill } from "@/actions/admin/award-skill";
import { setAttendance } from "@/actions/admin/set-attendance";
import { Mark } from "@/components/marks/mark";
import { MarkLabelList } from "@/components/marks/mark-label-list";
import { Button } from "@/components/ui/button";
import { divider, gutterX, gutterY, muted } from "@/components/ui/utils";
import type { Attendance, SkillSummary } from "@/lib/engagement/types";

type SkillBadge = Pick<SkillSummary, "id" | "badge" | "title">;

export type AttendanceRow = {
  signupId: number;
  userId: number;
  name: string;
  role: string;
  attendance: Attendance;
  shiftsBefore: number;
  badges: SkillBadge[];
};

const markRow = css({
  display: "inline-flex",
  alignItems: "center",
  gap: "1",
  verticalAlign: "middle",
});

const attendanceOptions = [
  [null, "Not marked"],
  ["attended", "Came"],
  ["no-show", "No-show"],
] as const;

type RowProps = {
  row: AttendanceRow;
  eventId: number;
  skills: SkillBadge[];
  isAdmin: boolean;
};

const Row = ({ row, eventId, skills, isAdmin }: RowProps) => {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [skillId, setSkillId] = useState("");

  const markAttendance = useMutation({
    mutationFn: (attendance: Attendance) =>
      setAttendance({ signupId: row.signupId, attendance }),
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      startRefresh(() => router.refresh());
    },
    onError: () => toast.error("Could not save"),
  });

  const award = useMutation({
    mutationFn: (skillId: number) =>
      awardSkill({ userId: row.userId, skillId, eventId }),
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success("Skill added");
      setSkillId("");
      startRefresh(() => router.refresh());
    },
    onError: () => toast.error("Could not save"),
  });

  const pending = markAttendance.isPending || award.isPending || refreshing;
  const has = new Set(row.badges.map((badge) => badge.id));
  const teachable = skills.filter((skill) => !has.has(skill.id));

  return (
    <tr className={css({ opacity: pending ? 0.5 : 1 })}>
      <td>
        {isAdmin ? (
          <a href={`/admin/collections/users/${row.userId}`}>{row.name}</a>
        ) : (
          row.name
        )}
        {row.shiftsBefore === 0 && (
          <span
            className={cx(markRow, css({ marginLeft: "2" }))}
            title="This is their first shift"
          >
            <Mark mark="sprout" size={20} /> first shift
          </span>
        )}
      </td>
      <td>{row.role}</td>
      <td className={muted}>{row.shiftsBefore}</td>
      <td>
        {row.badges.length > 0 ? (
          <span className={markRow}>
            {row.badges.map((badge) => (
              <Mark
                key={badge.id}
                mark={badge.badge}
                size={28}
                ariaLabel={badge.title}
              />
            ))}
          </span>
        ) : (
          <span className={muted}>—</span>
        )}
      </td>
      <td>
        <span className={css({ display: "inline-flex", gap: "1" })}>
          {attendanceOptions.map(([value, label]) => (
            <Button
              key={label}
              size="xs"
              variant={row.attendance === value ? "solid" : "outline"}
              aria-pressed={row.attendance === value}
              disabled={pending}
              onClick={() => markAttendance.mutate(value)}
            >
              {label}
            </Button>
          ))}
        </span>
      </td>
      <td>
        {isAdmin && teachable.length > 0 && (
          <span className={css({ display: "inline-flex", gap: "1.5" })}>
            <select
              className={css({
                paddingX: "2",
                paddingY: "1",
                borderWidth: "1px",
                borderColor: "border.default",
                borderRadius: "l2",
                bg: "bg.default",
              })}
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
              aria-label={`Skill learned by ${row.name}`}
            >
              <option value="">Learned a skill…</option>
              {teachable.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.title}
                </option>
              ))}
            </select>
            <Button
              size="xs"
              variant="outline"
              disabled={!skillId || pending}
              onClick={() => award.mutate(Number(skillId))}
            >
              Add
            </Button>
          </span>
        )}
      </td>
    </tr>
  );
};

type Props = {
  eventId: number;
  rows: AttendanceRow[];
  skills: SkillBadge[];
  taughtSkillIds: number[];
  isAdmin: boolean;
};

const EXPERIENCED_AFTER = 5;

export const EventAttendanceList = (props: Props) => {
  const firstTimers = props.rows.filter((row) => row.shiftsBefore === 0).length;
  const experienced = props.rows.filter(
    (row) => row.shiftsBefore > EXPERIENCED_AFTER,
  ).length;
  const taught = props.skills.filter((skill) =>
    props.taughtSkillIds.includes(skill.id),
  );

  return (
    <div className={cx(gutterX, gutterY)}>
      <div className={cx(divider, css({ paddingY: "4" }))}>
        <p>
          <strong>{props.rows.length}</strong> signed up ·{" "}
          <strong>{firstTimers}</strong> first shift ·{" "}
          <strong>{experienced}</strong> experienced (more than{" "}
          {EXPERIENCED_AFTER} shifts)
        </p>
        {taught.length > 0 && (
          <p className={muted}>
            Training: attendees earn{" "}
            <MarkLabelList
              items={taught.map((skill) => ({
                id: skill.id,
                mark: skill.badge,
                label: skill.title,
              }))}
            />{" "}
            automatically, a few hours after it ends (see Volunteer settings).
            Marking a no-show takes it back.
          </p>
        )}
        <p className={muted}>
          Everyone not marked as a no-show counts as attended once the shift is
          over.
        </p>
      </div>

      {props.rows.length === 0 ? (
        <p className={css({ paddingY: "4" })}>Nobody has signed up yet.</p>
      ) : (
        <div className={css({ overflowX: "auto" })}>
          <table
            className={css({
              width: "full",
              borderCollapse: "collapse",
              marginTop: "4",
              "& th, & td": {
                textAlign: "left",
                padding: "2",
                borderBottomWidth: "1px",
                borderColor: "border.muted",
                verticalAlign: "middle",
              },
            })}
          >
            <thead>
              <tr>
                <th>Volunteer</th>
                <th>Role</th>
                <th>Shifts before</th>
                <th>Skills</th>
                <th>Attendance</th>
                <th>Taught on this shift</th>
              </tr>
            </thead>
            <tbody>
              {props.rows.map((row) => (
                <Row
                  key={row.signupId}
                  row={row}
                  eventId={props.eventId}
                  skills={props.skills}
                  isAdmin={props.isAdmin}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
