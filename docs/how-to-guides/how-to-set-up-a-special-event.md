# How to set up a special event

For admins. A special event is one where guests come along and volunteers
help in shifts, such as a party or a market weekend. Background:
[Calendar views and special events](../explanation/calendar-views-and-special-events.md).

## Make the event

1. **Event Management → Events → Create new**: title, start and end. A
   weekend stall can run from Friday 16:00 to Sunday 18:00; it shows on all
   three days in the calendar.
2. Add the tag _Special event_ (create it under Tags once) so people can
   filter for it.
3. Save.

## Add the guests

Only if guests sign up in the scheduler.

1. Event → **Sections → Create new**: a title such as _Come along_.
2. **People here are**: _Taking part_. Leave the times empty.
3. Add one role, e.g. _Guest_, with **Max Signups** 0 (no limit).

Guests never count as volunteer shifts.

## Add the shifts

One section per shift.

1. Event → **Sections → Create new**: a title such as _Setting up_.
2. **People here are**: _Helping out_.
3. **Shift starts** and **Shift ends**: e.g. 14:00 and 17:00 on the day.
   Fill in both, or leave both empty to use the event's times.
4. Add its roles with their maximum, e.g. _Decorating_ 4 and _Kitchen prep_
   3. A role named _Coordinator_ counts towards "Coordinated a shift" in the
   insights.

Volunteers see the shifts in time order and can help in more than one, with
one role per shift. Their thank-you email, badges and shift count follow the
shift's own times.

Moving the event, start and end together, moves its shifts with it.
Changing only the start or only the end leaves the shifts where they are.

When the time someone signed up for changes, they get their confirmation
email again with the new time, and its calendar invite replaces the one they
have. That happens when you:

- move the event, or change only its start or end (for roles without a
  shift of their own);
- change or clear a shift's own times, or delete a shift that had them;
- move a role to another shift.

Shifts that have already ended get no email, and neither do volunteers who
turned off signup emails. The emails go out in batches every 5 minutes.
Change the time again before the first batch and only the last time is
sent; change it back and nobody is emailed. Changing the role of one signup
by hand sends nothing.

## Check it

Open the scheduler, find the day, open the event. You should see _Come
along_ first and _Help out_ folded up below it.
