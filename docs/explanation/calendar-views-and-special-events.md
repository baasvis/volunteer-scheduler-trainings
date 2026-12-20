# Calendar views and special events

> **Status: prototype.** Built on behalf of De Sering's director to show what
> the roadmap's "Full calendar view" and "Special event" items could look
> like, for the refinement session. Like the
> [engagement proposal](volunteer-engagement.md), it is meant to be taken
> apart, not merged as one piece.

## Why

The [roadmap](vision-strategy-and-roadmap.md) lists two items under _TBD_:

- **Full calendar view**: "Today the Scheduler has a 'Daily' view, but no
  option to view on a Monthly basis (nor Weekly, Multi Day)."
- **Special event**: "a simplified overview of an event (e.g. participation
  vs helping out) that isn't overwhelming", and "shifts within an event".

## Calendar views

The schedule's home page gets a **Day / Week / Month** switch next to the
filter. Day is the view that was already there.

- **Week** shows Monday to Sunday: seven columns on a wide screen, one day
  under the next on a phone.
- **Month** shows the month in whole weeks. On a wide screen each day lists
  up to three events and "N more"; on a phone each day is a button with a dot
  per event, because a 320px-wide month has no room for titles.
- Tapping a day (its heading in the week, its date in the month) opens the
  day view for that date. Tapping an event opens the same event panel as
  before.
- The address remembers the view and the date (`?view=week&date=…`), so a
  link to "the week of the market" works.
- The tag and location filter applies to every view.

**Multi-day events** show on every day they cover, in all three views
(`eventsOnDay` in `src/lib/mappers/calendar.ts`): "16:00" on the first day,
"all day" in between, "until 18:00" on the last. Before this, an event that
ran from Friday to Sunday only appeared on Friday, and its card said
"16:00 - 18:00" as if it were two hours. Days are Amsterdam days, so an event
from 22:00 to midnight does not spill into the next day.

## Special events

A special event is an ordinary event whose sections say more about
themselves. Each section gets two optional settings:

- **People here are**: _Helping out_ (the default, what every section was
  until now) or _Taking part_, for guests.
- **Shift starts / Shift ends**: the section's own times, which make it a
  shift inside the event. Empty means the event's times.
  Moving the whole event (start and end by the same amount) moves these
  times with it (`src/collections/events/hooks/move-sections-with-event.ts`).
  A change to the times someone signed up for sends them the confirmation
  again with the new time. The events, sections and roles hooks each queue
  one `queue-new-time-emails` job (`src/collections/signups/tasks/`) with the
  times from before, unless one for the same event, shift or role is still
  waiting. That job pages through the signups and queues their emails, all on
  the `new-times` queue, so a big event does not hold up other people's
  confirmations.

An event with a _Taking part_ section, or with a section that has its own
times, opens differently (`isSpecialEvent` in
`src/lib/mappers/special-event.ts`):

1. **Come along** first: the guest role with how many are coming and an
   _I'm coming_ button.
2. **Help out** below it, folded up as one line ("3 shifts, 16 spots open")
   with a _Show the shifts_ button. Only someone who wants to help sees the
   shifts, each with its times and roles. That is the "not overwhelming"
   part: a guest never has to read a rota.

Anyone may take part and help in several shifts, but take only one role per
shift. Ordinary events keep their rule of one role per event, and look the
same as before.

### What counts as a shift

Taking part is not volunteering. `loadShifts` (`src/lib/engagement/load.ts`)
leaves out sign-ups in a _Taking part_ section, so a party guest gets no
shift count, no regular status, no badges and no thank-you email, and does
not show in the insights or the Attendance tab.

A helper's shift is measured by its section's times when it has them: the
after-shift job, "shifts on a Tuesday" filters and the insights all see
"Saturday 14:00–17:00 setting up" rather than the whole party. The
confirmation email and the personal calendar feed use the same times
(`build-signup-ical-event-data.ts`).

## Data model

One migration (`20261008_180940_special_events`), three new columns on
`sections`: `kind` (`help` or `join`, default `help`), `start_date` and
`end_date` (both optional; both or neither, end after start). Existing
sections become _Helping out_ with no times, so nothing changes for them.
Event templates are untouched: sections made from a template are _Helping
out_ with the event's times.

Also: `createSignup` now refuses a second sign-up by the same person for the
same role. The old screen made that impossible; the special screen has more
buttons, and a double tap should not create two sign-ups.

## Not included

- Times or _Taking part_ on event templates.
- A guest limit warning. A _Taking part_ role usually has no maximum; the
  event panel loads the first 100 sign-ups (an existing limit), so above 100
  guests the count stops at 100.
- Marking special events in the calendar by itself. The demo uses a
  "Special event" tag, which the filter can already find.
- Showing who is coming. Guest names are not listed; helpers' names are, as
  before.

## Suggested split into small PRs

1. `eventsOnDay` and the multi-day fix in the day view (small, useful alone).
2. The Day / Week / Month switch with the week and month views.
3. Section kind and times, the migration, and `loadShifts` leaving guests out.
4. The special-event panel.
