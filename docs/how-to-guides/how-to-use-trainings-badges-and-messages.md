# How to use trainings, badges, regulars and messages

For admins. Everything below is in the admin panel under **Volunteers**,
except the insights, which have their own link in the sidebar. Background:
[Volunteer engagement](../explanation/volunteer-engagement.md).

## Set the rules once

1. Open **Volunteers → Volunteer settings**.
2. **Regular volunteers**: how many shifts in how many days make someone a
   regular, what regulars get (shown on their card), and a note for the card.
3. **Shift badges**: the milestones (e.g. 10 shifts, the sapling). Pick each
   badge from the drawn set; the round, growing ones are meant for milestones.
4. **Trainings**: pick the skill trainers need (_Training and coordination_).
   See [who can sign off a training](#who-can-sign-off-a-training).
5. **After a shift**: write the thank-you email and tick _Send a thank-you
   email after each shift_ when you are happy with it. It is off until you do.

To give someone the perks regardless of shifts (staff, coordinators), open
the user and set **Regular volunteer** to _Always_.

## Run a training

1. **Volunteers → Skills → Create new**: a title, a badge (click **Change**
   and pick one of the skill marks) and a description of what people learn.
   Write the description as the teaching guide: one line on why, then the
   steps as a numbered list. Optionally: skills they need first, and after
   how many shifts we invite people.
2. Create the training event as usual (or from a template) and pick the skill
   under **Skills taught**.
3. Everyone who attends gets the badge automatically a few hours after it
   ends. If someone did not come, open the event → **Attendance** → _No-show_.

Taught someone a skill during a normal shift? Event → **Attendance** → pick
the skill next to their name → _Add_.

## Who can sign off a training

A training with steps ("Step 1", "Step 2", ...) is done once the learner and
a trainer have both ticked every step. The learner ticks _Me_ on their own
phone. A trainer signs off in one of two ways.

On the learner's phone: under **Do this training** the learner taps the
trainer's name under _Who is training you?_ and hands over the phone. The
trainer taps their name next to a step, or _signs off the whole training_.
The phone is trusted, so every trainer sees **Signed off in your name** on
**My volunteering**, with the last 30 days and _Not me, undo_, which also
takes the skill back. The training that makes someone a trainer is left out:
that one is only signed off from the trainer's own account.

From the trainer's own account:

1. Open the training's page in the scheduler. Trainers see **Sign off a
   learner** at the top, with everyone who has ticked a step of it, most
   recent first.
2. Tap the learner's name, then _Trainer_ next to each step you did together.

Trainers are volunteers who have the skill set under **Volunteer settings →
Trainings → Trainers need this skill** and have done this training
themselves. Admins can always sign off. Nobody can sign off their own
training. While the setting is empty, or its skill is deleted, only admins
can sign off. Trainers can sign off the trainer skill too, so trainers make
new trainers without an admin.

A step signed off by one trainer can only be changed by that trainer or an
admin. Learners who have finished stay in the list as _done_.

## Take a training out of the list

For a training from Notion: untick **Active** on its page in Notion's Training
Database. Within 15 minutes it leaves the scheduler's skills list; people who
have it keep the badge. Tick it again to bring it back. For a skill made here:
untick **Active** on the skill in the admin panel.

## Put a training in a section, a tree, and give it an icon

All three are set on the training's page in Notion's Training Database, and
the scheduler follows within 15 minutes:

- **Section**: Food prep, Kitchen service, FOH service or The space. Pick more
  than one if the training belongs in more than one; it then shows in each.
- **Builds on**: the trainings someone needs first. In the skills list the
  training sits one row below them, and volunteers are only invited once they
  have them. **Sort order** puts trainings on the same row in order.
- **The page's emoji** picks the badge, for example 🧽 the dishes, 💳 the till,
  🍲 the pot, 💡 the bulb, 🔊 the speaker, 📋 the clipboard. An emoji without a
  matching badge keeps the badge chosen in the admin panel. The full list is
  `EMOJI_MARKS` in `src/lib/engagement/marks.ts`.

## Make a shift need a training first

On the role in the admin panel (or on the role in an event template, so every
event made from it gets it), pick the trainings under **Trainings needed
first**. Volunteers without all of them see the role greyed out with "Needs
first:" and a link to the training, and cannot sign up for it themselves. You
can still add anyone to it in the admin panel.

Keep one role open to people who are still learning, because the 30-minute
trainings are taught on a shift: for example, ask for Tebi on "Bar alone" but
not on "Bar with a buddy".

## Print a teaching guide

In the scheduler (not the admin panel): menu → **Skills** → the skill →
**Read it all** → **Print**. The paper shows the skill, what to learn first and the guide,
without the menu. Volunteers find the same page under **Skills** and see
whether they have it, can learn it now, or what they need first.

## Mark a no-show

Event → **Attendance** → _No-show_. The line at the top also counts
first-timers and experienced people (more than 5 shifts), so you can pair them. You only need to do this for people who
did not come; everyone else counts as attended once the shift is over. Do it
within a few hours of the end if you can (see _Hours to wait_ in the
settings): the thank-you email and badges go out after that.

## Email a group of volunteers

1. **Volunteers → Messages → Create new**: subject and text. `{name}` becomes
   each person's name.
2. Fill in only the filters you need under **Audience**, e.g. _At least 3
   shifts_ and _Has none of these skills: Kitchen basics_.
3. **Save**. The box _Who will get this_ lists exactly who receives it.
4. Press **Send to … volunteers**, then confirm. It goes out within a few
   minutes; each email sent appears under **Deliveries**.

Want to invite the same people on WhatsApp? Use **Download list** in the same
box for a spreadsheet with phone numbers.

A sent message can no longer be edited. Duplicate it to send something
similar.

## See how volunteering is going

Sidebar → **Volunteer insights**: who is active, who comes back after their
first shift, the busiest days, and people who used to come often but have not
for a month. **Download all volunteers** gives the same numbers per person as
a spreadsheet.

**Sessions to plan** lists the 1–2 hour sessions, the only trainings planned
as an event: how many people have each, how many are ready to learn it now, and
the next session planned. A session with many people ready and _None planned_
is the one to schedule next.

**Trainings on the shift** lists the 30-minute trainings, which are taught
during a normal shift and never planned: how many have each, how many are
ready, and how many of those have a shift coming up. Pair them on that shift
with someone who has it.

The pipeline ends with **Coordinated a shift**. It counts people who did a
shift in a role whose name contains "Coordinator", so name that role that way
when you set up an event.
