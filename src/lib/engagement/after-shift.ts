import { pretty, render, toPlainText } from "@react-email/render";
import { subHours } from "date-fns";
import type { Payload, PayloadRequest } from "payload";
import { AfterShiftEmail } from "@/email/templates/after-shift";
import { sendEmail } from "@/lib/email/send-email";
import { logger } from "@/lib/logger";
import { relationId } from "@/lib/relations";
import { format } from "@/utils/tz-format";
import { milestonesCrossed, skillProgress } from "./badges";
import {
  claimSignup,
  getEngagementSettings,
  loadAwards,
  loadDueSignups,
  loadOptedOut,
  loadShifts,
  loadSkills,
  loadUpcomingTrainings,
  loadVolunteers,
  pickNextTrainings,
  releaseSignup,
} from "./load";
import { fillPlaceholders, toParagraphs } from "./placeholders";
import { regularStatus } from "./regular";
import type { EngagementSettings } from "./settings";
import { daysAgo, isAttended } from "./shifts";
import type { ShiftRecord } from "./types";
import { appUrls } from "./urls";

// No thank-you further back, so switching emails on never mails about old shifts
const LOOKBACK_DAYS = 7;
const BATCH_SIZE = 200;
const MAX_FAILURES_IN_A_ROW = 3;

// Also runs when a coordinator changes attendance, so a late no-show takes the skill back
export const syncTrainingAwards = async (
  payload: Payload,
  shift: ShiftRecord,
  now: Date,
  req?: PayloadRequest,
) => {
  if (shift.skillIds.length === 0) return [];

  if (shift.attendance === "no-show") {
    await payload.delete({
      collection: "skill-awards",
      where: {
        user: { equals: shift.userId },
        event: { equals: shift.eventId },
        source: { equals: "training" },
      },
      req,
    });
    return [];
  }

  if (!isAttended(shift, now)) return [];

  const existing = await payload.find({
    collection: "skill-awards",
    where: {
      user: { equals: shift.userId },
      skill: { in: shift.skillIds },
    },
    depth: 0,
    pagination: false,
    req,
  });
  const have = new Set(existing.docs.map((award) => relationId(award.skill)));

  const awarded: number[] = [];
  for (const skillId of shift.skillIds) {
    if (have.has(skillId)) continue;

    const data = {
      user: shift.userId,
      skill: skillId,
      source: "training" as const,
      event: shift.eventId,
      awardedAt: shift.end.toISOString(),
    };
    // Without req, like awardWhenAllStepsTicked: a clash with the job must not roll back an attendance save
    try {
      await payload.create({ collection: "skill-awards", data });
      awarded.push(skillId);
    } catch (err) {
      const created = await payload.count({
        collection: "skill-awards",
        where: { user: { equals: data.user }, skill: { equals: skillId } },
      });
      if (created.totalDocs === 0) throw err;
    }
  }
  return awarded;
};

const loadThankYouRun = async (
  payload: Payload,
  settings: EngagementSettings,
  userIds: number[],
  now: Date,
) => {
  const [optedOut, skills, volunteers, awards] = await Promise.all([
    loadOptedOut(payload, "AFTER_SHIFT"),
    loadSkills(payload),
    loadVolunteers(payload, { userIds }),
    loadAwards(payload, { userIds }),
  ]);
  const upcoming = await loadUpcomingTrainings(
    payload,
    skills.filter((skill) => skill.active).map((skill) => skill.id),
    now,
  );
  const earned = new Map<number, Set<number>>();
  for (const award of awards) {
    earned.set(
      award.userId,
      (earned.get(award.userId) ?? new Set()).add(award.skillId),
    );
  }
  return {
    settings,
    now,
    optedOut,
    skills,
    upcoming,
    earned,
    volunteers: new Map(
      volunteers.map((volunteer) => [volunteer.id, volunteer]),
    ),
  };
};

type ThankYouRun = Awaited<ReturnType<typeof loadThankYouRun>>;

const sendThankYou = async (
  payload: Payload,
  run: ThankYouRun,
  shift: ShiftRecord,
  userShifts: ShiftRecord[],
  newSkillIds: number[],
) => {
  const { settings, now } = run;
  const volunteer = run.volunteers.get(shift.userId);
  if (!volunteer || run.optedOut.has(shift.userId)) return "skipped";

  const attended = userShifts.filter((userShift) => isAttended(userShift, now));
  const shiftNumber = attended.filter(
    (userShift) => userShift.start <= shift.start,
  ).length;
  const crossed = milestonesCrossed(
    shiftNumber - 1,
    shiftNumber,
    settings.milestones,
  );

  const regularNow = regularStatus(
    attended.map((userShift) => userShift.start),
    settings,
    volunteer.regularOverride,
    now,
  );
  const regularBefore = regularStatus(
    attended
      .filter((userShift) => userShift.signupId !== shift.signupId)
      .map((userShift) => userShift.start),
    settings,
    volunteer.regularOverride,
    now,
  );

  const earned = new Set([
    ...(run.earned.get(volunteer.id) ?? []),
    ...newSkillIds,
  ]);
  run.earned.set(volunteer.id, earned);
  const { ready } = skillProgress(run.skills, earned, attended.length);
  const nextSessions = pickNextTrainings(
    run.upcoming,
    ready.map((skill) => skill.id),
    userShifts.map((userShift) => userShift.eventId),
  );

  const newBadges = [
    ...run.skills
      .filter((skill) => newSkillIds.includes(skill.id))
      .map((skill) => ({
        image: appUrls.mark(skill.badge),
        label: skill.title,
      })),
    ...crossed.map((milestone) => ({
      image: appUrls.mark(milestone.badge),
      label: milestone.label,
    })),
  ];
  const trainings = ready.flatMap((skill) => {
    const next = nextSessions.get(skill.id);
    if (!next) {
      return [];
    }
    return {
      image: appUrls.mark(skill.badge),
      title: skill.title,
      when: format(next.start, "EEEE d MMMM, HH:mm"),
      url: appUrls.event(next),
    };
  });

  const values = {
    name: volunteer.preferredName,
    event: shift.eventTitle,
    shifts: shiftNumber,
  };
  const subject = fillPlaceholders(settings.afterShiftSubject, values);
  const email = AfterShiftEmail({
    heading: subject,
    paragraphs: toParagraphs(fillPlaceholders(settings.afterShiftBody, values)),
    shiftNumber,
    newBadges,
    becameRegular:
      regularNow.isRegular && !regularBefore.isRegular
        ? { perks: settings.perks }
        : null,
    trainings: trainings.slice(0, 3),
    progressUrl: appUrls.progress(),
    scheduleUrl: appUrls.schedule(),
    accountUrl: appUrls.account(),
  });
  const html = await pretty(await render(email));

  const earlier = await payload.find({
    collection: "message-deliveries",
    where: {
      kind: { equals: "after-shift" },
      signup: { equals: shift.signupId },
    },
    depth: 0,
    limit: 1,
  });
  // Recorded before sending, so nothing that fails after the mail went out can release the claim
  const data = {
    user: shift.userId,
    kind: "after-shift" as const,
    signup: shift.signupId,
    subject,
    status: "sent" as const,
    error: null,
    sentAt: now.toISOString(),
  };
  const delivery = earlier.docs[0]
    ? await payload.update({
        collection: "message-deliveries",
        id: earlier.docs[0].id,
        data,
      })
    : await payload.create({ collection: "message-deliveries", data });

  try {
    await sendEmail({
      to: volunteer.email,
      subject,
      html,
      text: toPlainText(html),
    });
  } catch (err) {
    logger.error(
      { err, signupId: shift.signupId },
      "Failed to send after-shift email",
    );
    await payload.update({
      collection: "message-deliveries",
      id: delivery.id,
      data: {
        status: "failed",
        error: err instanceof Error ? err.message : String(err),
      },
    });
    return "failed";
  }
  return "sent";
};

export const processEndedShifts = async (
  req: PayloadRequest,
  now = new Date(),
) => {
  const { payload } = req;
  const settings = await getEngagementSettings(payload);
  const due = await loadDueSignups(
    payload,
    subHours(now, settings.afterShiftDelayHours),
    BATCH_SIZE,
  );

  if (due.length === 0) return { processed: 0, failed: 0 };

  const userIds = [...new Set(due.map((signup) => signup.userId))];
  const [shifts, run] = await Promise.all([
    loadShifts(payload, { userIds }, req),
    settings.afterShiftEmails
      ? loadThankYouRun(payload, settings, userIds, now)
      : null,
  ]);
  const shiftsByUser = Map.groupBy(shifts, (shift) => shift.userId);
  const shiftById = new Map(shifts.map((shift) => [shift.signupId, shift]));
  const oldest = daysAgo(now, LOOKBACK_DAYS);

  let processed = 0;
  let failed = 0;
  let anySent = false;
  let failedInARow: number[] = [];
  // Without it every link in the email would start with "undefined"
  let holdMail = Boolean(run) && !process.env.SERVER_URL;
  if (holdMail) {
    logger.error("SERVER_URL is not set, so after-shift emails wait");
  }

  for (const { id } of due) {
    const shift = shiftById.get(id);
    const attended = shift !== undefined && isAttended(shift, now);

    // Awards before the claim: they are idempotent, so a run that dies after this only redoes them
    let newSkillIds: number[] = [];
    try {
      if (attended) {
        newSkillIds = await syncTrainingAwards(payload, shift, now, req);
      }
    } catch (err) {
      failed++;
      logger.error({ err, signupId: id }, "Failed to award skills for a shift");
      continue;
    }

    // Left unclaimed, so the next run mails them
    if (holdMail) continue;

    // Claimed one at a time, right before its email, so a restart leaves the rest unclaimed
    if (!(await claimSignup(payload, id, now))) continue;

    if (!run || !attended || shift.end < oldest) {
      processed++;
      continue;
    }

    let outcome: Awaited<ReturnType<typeof sendThankYou>>;
    try {
      outcome = await sendThankYou(
        payload,
        run,
        shift,
        shiftsByUser.get(shift.userId) ?? [],
        newSkillIds,
      );
    } catch (err) {
      // Failed before anything was sent: release the claim so the next run retries
      failed++;
      logger.error({ err, signupId: id }, "Failed to process ended shift");
      await releaseSignup(payload, id);
      continue;
    }

    if (outcome !== "failed") {
      if (outcome === "sent") {
        anySent = true;
        failedInARow = [];
      }
      processed++;
      continue;
    }

    failed++;
    failedInARow.push(id);
    if (failedInARow.length === MAX_FAILURES_IN_A_ROW) {
      holdMail = true;
    }
  }

  // The mail provider is likely down, so the next run retries these. After a
  // send that worked, a failure or two at the end are bad addresses.
  if (failedInARow.length > 0 && (holdMail || !anySent)) {
    logger.warn("After-shift emails wait for the next run");
    for (const signupId of failedInARow) {
      await releaseSignup(payload, signupId);
    }
  }

  return { processed, failed };
};
