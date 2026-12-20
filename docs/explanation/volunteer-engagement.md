# Volunteer engagement: trainings, badges, regulars and messages

> **Status: proposal.** This is a working reference implementation written on
> behalf of De Sering's director, to show what we would like the scheduler to
> do next. It is not meant to be merged as one piece. Take it apart, change
> it, or rebuild it your own way; the
> [suggested split](#suggested-split-into-small-prs) at the end is one way to
> land it as small PRs.

## Why

The [roadmap](vision-strategy-and-roadmap.md) says the scheduler should
support "participation and progression", not only filling shifts. Today it
cannot answer the questions a director or coordinator asks every week:

- Who are our regular volunteers, and who should get the regulars' perks
  (a free meal and 30% off)?
- Do new volunteers come back after their first shift?
- Who is ready for the next training, and who already has it?
- Which trainings should we plan next, to unblock the next group?
- How many experienced people (more than 5 shifts) are on this shift?
- Who has gone quiet, so we can ask how they are?
- How do we invite exactly those people?

And volunteers cannot see what they have done or what comes next.

## What it adds

| For volunteers                                                                                                                                                                                         | For admins and coordinators                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **My volunteering** page (`/account/progress`): shifts done, badges, regular status, trainings they can sign up for                                                                                    | **Volunteer insights** (`/admin/insights`): active volunteers, return rate, monthly cohorts, the pipeline from sign-up to coordinator, no-shows, busiest days, people we may be losing                                                                                                                                   |
| **Regular card** (`/card`): a full-screen card to show at the bar, with a live clock so a screenshot is useless                                                                                        | **Attendance** tab on each event: who signed up, first-timers and experienced people counted, mark a no-show, record a skill taught on the spot                                                                                                                                                                          |
| **Skills** (`/skills`): every skill, sorted into have / ready to learn / later, and one page per skill with its training (see "The training page" below), which prints on paper for use during a shift | **Sessions to plan** and **Trainings on the shift** in the insights: per training, how many have it and how many are ready to learn it; for a 1–2 hour session the next one planned, for an on-shift training how many of those ready have a shift coming up (only the sessions are planned as events; Daan, 9 Dec 2026) |
| A thank-you email after each shift, with new badges and the next training they can join (opt-out)                                                                                                      | **Messages**: email a group picked by what they have done, with a preview of exactly who receives it, and a spreadsheet export for WhatsApp                                                                                                                                                                              |
| Two new notification switches: "after a shift" and "invitations"                                                                                                                                       | **Volunteer settings**: the regular rule, the perks text, shift badges, the thank-you email                                                                                                                                                                                                                              |
|                                                                                                                                                                                                        | A **volunteer record** on each user, and a spreadsheet of all volunteers                                                                                                                                                                                                                                                 |

## The rules, and where they live

Every number in the app goes through the pure functions in
[`src/lib/engagement/`](/src/lib/engagement), which are unit-tested
(`engagement.spec.ts`). The pages, emails, jobs and admin views only load data
and call them, so they cannot disagree with each other.

- **A shift counts** once it is over, unless a coordinator marked a no-show
  (`isAttended` in `shifts.ts`). We trust by default because asking
  coordinators to tick every attendee is admin that never happens; they only
  act on the exception. A shift runs from its section's own times when it has
  them, else the event's; signing up as a guest of a special event is not a
  shift at all (see [Calendar views and special events](calendar-views-and-special-events.md)).
- **A regular** has at least N attended shifts in the last D days (default 4
  in 60), counted on a rolling window so nobody drops out on the 1st of the
  month (`regular.ts`). Admins can override per person: _Always_ (staff,
  coordinators) or _Never_.
- **Badges** are skills (earned in a training or taught on a shift) plus shift
  milestones (1, 5, 10, 25, 50, 100 by default) (`badges.ts`). Each badge is
  one of a fixed set of drawn marks (`marks.ts`, drawings in
  `src/components/marks`), each a round sticker in a pair of De Sering's brand
  colours: growing plants for milestones (sprout to lilac), a tool or a place
  for skills, and a scalloped lilac seal on the regular card. Badges are shown
  to the volunteer themselves and to admins, never to other volunteers, in line
  with the roadmap's "skills are internal coordination tools, not public
  achievements".
- **A shift can need trainings first.** A role has _Trainings
  needed first_ (`requiredSkills`; on an event template too, copied when the
  template is published). A volunteer who lacks one sees the role greyed out
  with "Needs first: <training>", linking to that training, and
  `create-signup.ts` refuses the sign-up. Coordinators can still add anyone in
  the admin panel (`role-needs.ts`).
- **Ready for a training** = not earned, all prerequisite skills earned, and at
  least the skill's "invite after N shifts" (`skillProgress`). The same answer
  drives the My volunteering page, the skill pages, the thank-you email and
  the insights' _Ready to learn_ column.
- **Only active trainings are listed**: a skill whose _Active_ box is off
  (for a skill from Notion, Notion's _Active_ tick box, or its page left the
  list) is left out of the skills list and of invitations. Volunteers who have
  it keep the badge on their progress page.
- **The list of trainings** (`/skills`) is grouped by the four parts of the
  work: Food prep, Kitchen service, FOH service and The space. A training can sit in several and shows in each. Each section is a
  small skill tree: a training sits one row below the trainings it builds on
  in the same section (its prerequisites), and a row is ordered by Notion's
  _Sort order_. On top: how many trainings you have done, and chips to show
  one section, each with the share of it you have done. The weekly 1–2 hour
  sessions are wide cards marked "Session · 1–2 h". A training with no text
  yet (no Notion page, no guide) shows as "Not written yet" with a dashed
  outline (`skill-tree.ts`, `src/components/skill-list`).
- **The training page** is laid out like the food planner's Training screen. A training with steps has two tabs: _Do it step by
  step_ (a "Do this training" box with progress, "The 4 most important
  points" as tiles, one row per step; a row opens that step on its own, with
  its photos, ‹ and ›, and the tick buttons) and _Read it all_ (the "For /
  Time / Who can give it / Repeat" lines as a small table, the other sections,
  every step as a foldout, and _Print_). A training without steps is the text
  with its sections as foldouts. Under every training from Notion, _Something
  to change?_ sends a comment to its Notion page, with the volunteer's name;
  the scheduler keeps no copy.
- **Ticked off step by step**: on a skill's page, every section whose title
  starts with "Step 1", "Step 2" and so on gets a _Me_ button for the learner
  and shows whether a trainer has ticked it. The trainer ticks on the
  learner's phone, after the learner picked them under _Who is training you?_
  (`signOffTraining`; trusted, so the trainer can undo it under _Signed off in
  your name_, `undoSignOff`; clearing a trainer's tick takes back a skill that
  came from the steps, in the `takeBackWhenUnticked` hook), or ticks _Trainer_ from their own account, under
  _Sign off a learner_ on the same page (see
  [who can sign off](../how-to-guides/how-to-use-trainings-badges-and-messages.md#who-can-sign-off-a-training)).
  When every step has both ticks, the skill is awarded with
  source "steps" (`allStepsTicked` in `src/lib/trainings/steps.ts`, awarded by
  the `training-step-ticks` afterChange hook). Sections such as "Never miss
  these" or "For the trainer" have no buttons. Sign-off happens in the app, and is done when trainer and
  learner have both ticked every step. Only a trainer may give the trainer
  tick: someone with the skill set as
  _Trainers need this skill_ in Volunteer settings who has also done this
  training (`canTrain` in `src/lib/trainings/can-train.ts`), or an admin.
- **Experienced** = more than 5 shifts before this one (the roadmap's measure),
  counted on the Attendance tab.
- **Coordinated a shift** = attended a shift whose role name contains
  "coordinator". Roles are typed per event, so this only counts if the role
  is named that way; a coordinator role in the data model would make it exact.
- **Message audiences** are AND-ed filters over the same data
  (`audience.ts`), e.g. "did a coordinator shift on a Tuesday in the last 90
  days" or "did 3+ shifts and does not have Kitchen basics". Weekdays use
  Amsterdam time.

## Data model

New collections (admin group **Volunteers**):

- `skills`: title, badge (the name of a drawn mark, picked visually),
  active, description (the teaching guide: shown on the skill's page at
  `/skills/<id>` and printable from there), facts (the short label lines at
  the top), sections with their photos (an uploaded Notion photo is kept as
  its block id and shown through `/api/training-photos/<block id>`, which asks
  Notion for a current address: Notion's own addresses expire within the
  hour),
  sections (Food prep, Kitchen service, FOH service, The space; several
  allowed), sort order, length, type, prerequisites, "invite after N shifts".
  For a skill from Notion, the sync sets sections, sort order and
  prerequisites (Notion's _Section_, _Sort order_ and _Builds on_), and the
  badge when the page's emoji matches a mark. Builds on the open skills PRs
  (#343–#346), keeping the same `skills` collection and `events.skills` link.
- `skill-awards`: who has which skill, how (training / coordinator / steps), when, by
  whom. One row per person per skill. **Differs from PR #344's
  `users-skills` + `learnt` checkbox on purpose**: only admins and the job can
  create rows, because a badge a volunteer can tick for themselves cannot be
  used for perks or for pairing newcomers with experienced people.
- `training-step-ticks`: one row per learner, skill and step, with the time
  the learner ticked it, the trainer who ticked it and when. Volunteers write
  rows only through the `tickTrainingStep` server action, which refuses any
  section that is not a step. A learner tick goes on the signed-in user's own
  row; a trainer tick names the learner, needs `canTrain`, and is refused on
  the trainer's own row. Awards made this way carry source "steps", so admins
  can tell them apart from training and coordinator awards and take one back.
- `messages` and `message-deliveries`: a message and one row per email sent.
  A delivery row is also what stops a retried job from emailing someone twice.
- `regular-card-views`: card openings, at most one per person per 4 hours. Not
  proof of a meal, but the only signal of what the perk costs.
- Global `volunteer-settings`.

New fields: `events.skills` and `event-templates.skills` ("Skills taught",
which makes the event a training), `signups.attendance` (admins and editors),
`signups.afterShiftProcessedAt` (job bookkeeping), `users.regularOverride`
(admin-only).

See the [ER diagram](../reference/er-diagram.md).

## Background jobs

Both run on the existing Payload jobs queue (`autoRun` every 5 minutes).

- `process-ended-shifts` (scheduled every 5 minutes): for each signup whose
  shift ended more than `afterShiftDelayHours` ago (default 3, time to mark
  no-shows), awards the training's skills and, if switched on, sends the
  thank-you email. Each signup is _claimed_ with a conditional `UPDATE … WHERE
afterShiftProcessedAt IS NULL` first, so overlapping runs cannot double-send.
  It never looks back more than 7 days, so deploying this does not email people
  about old shifts. The email is **off by default**; shifts that end while it is
  off never get one later. A failed email is recorded, not retried (a late or
  repeated thank-you is worse than none), unless the mail provider looks down:
  after three failures in a row, or when nothing in the run went out, the
  failed signups are released for the next run. One or two failures at the end
  of a run that did send are treated as bad addresses.
- `send-volunteer-message` (queued by the Send button): works the audience out
  again and emails everyone who has not switched off invitations, skipping
  anyone with a `sent` delivery for that message. If some emails went out and
  the last attempt still fails, the message becomes _partly sent_: its text is
  locked, and Send again only mails the people who did not get it.

Admins and editors mark attendance. Marking a no-show after a training has
ended takes back the badges that training gave; marking someone as came gives
them straight away (`syncTrainingAwards`). Awarding any other skill by hand
stays with admins.

## Security notes

- Every new collection sets all four access rules (create, read, update,
  delete) explicitly instead of relying on Payload's defaults. Volunteers can
  read only their own skill awards and nothing else new; admin-only fields use
  field-level access.
- Every new server action checks the user's role itself (`requireAdmin()`, or
  admin or editor for `setAttendance`), following Next.js' advice to treat
  server actions like public API endpoints.
- `src/lib/engagement/load.ts` reads with Drizzle (typed by the generated
  schema) instead of `payload.find`, because the Signups collection computes
  `title` and `totalShifts` with an extra query per row. It bypasses access
  control, so it is only called after an access check.
- The public event details (`/api/events/[id]`) read with the Local API,
  which skips field access too, so `getEventDetails` passes on an allow-list
  of signup fields (never `attendance` or `afterShiftProcessedAt`) and leaves
  skill awards out of the event's skills. `get-event-details.spec.ts` checks
  it.

## Decisions made for this proposal (change freely)

- Regular = 4 shifts in 60 days; perks text "Free meal" and "30% off food and
  drinks". Both are settings, not code.
- Perks are shown, not enforced: there is no "one free meal per day" counter.
  The card log shows how often it is used; enforce later if needed.
- Email only. The audience spreadsheet is the WhatsApp route for now.
- Admins and editors can mark attendance, since editors run the events. Only
  `admin` users can award skills and send messages.

## Not included

- A coordinator role and coordinator-only screens.
- WhatsApp or push messages.
- Automatic invitations when a new training session is published (today they
  ride along in the thank-you email).
- Data deletion for a leaving volunteer (issues #272, #424) — more urgent now
  that more is stored per person.

## Suggested split into small PRs

1. Skills + skill awards + `events.skills` (supersedes #343–#346).
2. Attendance on signups + the Attendance tab.
3. `src/lib/engagement` core + tests + loader.
4. Volunteer settings + My volunteering page + regular card.
5. After-shift job + email + notification types.
6. Messages + deliveries + preview/send + audience export.
7. Insights view + volunteer spreadsheet + volunteer record on users.
8. Skill pages and printable teaching guides, then the insights' skills
   table and coordinator step (needs 1 and 7).

Each step works on its own, and the migration can be regenerated per step with
`bun run --bun payload migrate:create <name>`.
