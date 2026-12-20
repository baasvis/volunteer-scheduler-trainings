# Style guide

How the volunteer scheduler looks and why, read from the code: De Sering's brand colours in `src/theme/brand.ts`, the scales built from them in `src/theme/brand-colors.ts`, `panda.config.ts`, the Park UI preset it installs (`@park-ui/panda-preset` 0.43.1, radius 2xl) and `src/components`. Token names below are the guide's; the Panda name is in the usage note where it differs (the grey is `gray.N` in code, `fg-muted` is `fg.muted`).

The volunteer scheduler is where De Sering's volunteers find a shift, sign up and see what they have done; the admin side is where coordinators run events, mark attendance and send messages. It wears De Sering's brand (Brand Guidelines 2026): the brand olive as the one accent on a warm off-white page, and the brand's red, yellow and black only in the badge stickers, the regular card and the sign-up confetti. Everything else stays quiet: one typeface, generous rounding.

When this page and the code disagree, the code wins and this page is out of date.

## Two surfaces, two looks

- **The scheduler** (`/`, `/account/*`, `/skills`, `/card`) is built with Panda CSS and Park UI. Everything on this page applies there.
- **The admin panel** (`/admin`) is Payload's own interface. Keep its look: custom admin components use Payload's `--theme-elevation-*` variables and its `Button`, and only borrow Panda for layout. The one exception is the marks, which look the same in both.

## Voice

Write like a coordinator talking to a volunteer at the counter.

- Second person, sentence case, short sentences. "Show this screen at the bar." "Every shift you do moves that date." The older navigation (the account menu, "Edit Account Details") is Title Case; keep each list consistent with itself rather than mixing the two in one place.
- Say what happens next, with the number. "Do 4 shifts within 60 days." "25 more shifts."
- Thank people plainly; no exclamation marks except in a thank-you. "Thank you for your shift, Sam!"
- No emoji in the interface: the drawn marks replace them. (The footer's heart and the "be the first!" line are upstream copy; leave them.)
- Name things by what volunteers recognise: _shifts_, _trainings_, _badges_, _regular card_. Never _signups_, _awards_ or _jobs_ on volunteer screens.
- The interface is in English.

## Colour

De Sering's six brand colours are typed in once, in `src/theme/brand.ts`, and reach the interface two ways.

- **Two 12-step Park UI scales built from the brand**, each with a light and a dark value per step (`bun run generate:colors` writes them; how is explained at the top of `scripts/generate-brand-colors.ts`). Every step keeps the lightness of the Park UI scale it replaced, so the components keep the contrast they were designed with, and takes its hue from the brand.
  - **Olive**, the accent, built on the brand olive `#494C1A`: olive 9 _is_ the brand olive in light mode. Still called `olive` in code, so `colorPalette: olive` and every `olive.N` work as before.
  - **The grey**, warm, built on the brand off-white `#F3F1EC`: grey 4, the page ground, _is_ the off-white in light mode. The code calls it `gray` (the preset's `grayColor`), so `gray-4` here is `gray.4` in Panda.
- **The brand colours as they are**, as `brand.*` tokens (`brand.red`, `brand.offWhite`, `brand.olive`, `brand.yellow`, `brand.black`, `brand.burgundy`). They don't change with dark mode. Use them only for the stickers (the marks), the regular card and the confetti.

How to use them:

- The page ground is `page` (grey 4 light, grey 2 dark); cards are `bg-default` (white) on it.
- **Olive** is the only accent (`colorPalette: olive` on `<html>`). Use `olive-default` for the one main action on a screen (Sign up for … role, Show my regular card), the selected day and checked choices. Its label colour, `olive-fg`, is the brand off-white. Everything else is grey.
- Text is `fg-default`; secondary text `fg-muted`. Use `fg-subtle` only for placeholders and decorative icons.
- **Brand red** only on large things: a sticker's disc, a large heading. On the off-white it is 3.1:1, enough for shapes and for type of 24px (19px bold) and up, too faint for running text.
- **Brand yellow** only on olive or black (7.1:1 and 16.5:1). On the off-white it is 1.1:1: invisible.
- **Burgundy** is Sering Centraal's colour; nothing uses it yet.
- Status colours belong to alerts only: `blue` info, `green` success, `orange` warning, `red` error. They are Park UI's own, not brand colours. `tomato` marks the one destructive action, cancelling a signup.
- Never write a hex value in a component. Use the token; the theme switch depends on it. The one exception is the email (`src/email/templates/after-shift.tsx`), whose Tailwind needs the hex inside the class name.

### Contrast, measured

| Pair                                          | Light | Dark |
| --------------------------------------------- | ----- | ---- |
| `fg-default` on `page`                        | 14.4  | 15.2 |
| `fg-muted` on `page`                          | 5.4   | 8.4  |
| `fg-muted` on `bg-default`                    | 6.1   | 8.4  |
| `fg-subtle` on `bg-default`                   | 3.9   | 4.2  |
| `olive-fg` on `olive-default` (solid button)  | 8.0   | 6.2  |
| `olive-fg` on `olive-emphasized` (hover)      | 6.5   | 5.0  |
| `olive-text` (olive 11) on `page`             | 6.0   | 9.5  |
| White on `tomato-default`                     | 3.9   | 3.9  |
| Brand off-white on brand olive (regular card) | 8.0   | 8.0  |
| Brand yellow on brand olive (card details)    | 7.1   | 7.1  |

Everything people read is at 4.5:1 or more, the WCAG level for normal-size text, except white on `tomato-default` (3.9:1: Park UI's own tomato, on the cancel button only). The marks' drawings stand out at least 3:1 from their discs (see The marks), WCAG's level for graphics.

## Type

- **Inter**, loaded with `next/font` and set on `<html>`. One family, no second face.
- The brand face is **Neue Haas Grotesk Display Pro** (bold titles, medium highlights, light body). It is a commercial font, and a website may only use it with a web licence. None was on file when this was written (8 Oct 2026; the copies in Drive are unlicensed demo files), so the app uses Inter, the closest free grotesk. Swapping is one import in `src/app/(scheduler)/layout.tsx`.
- Weights: 400 for text, 500 for page titles and labels, 600 for section titles, buttons and numbers, 700 only on the regular card. No light weights for body text: the brand's light body is a print style and hard to read small on a phone.
- Sizes come from the Park UI text styles (`text-xs` to `text-4xl`). Page title `text-xl` medium; section title `text-lg` semibold; body `text-md`; secondary lines `text-sm` in `fg-muted`.
- Use tabular figures (`font-variant-numeric: tabular-nums`) wherever digits change in place: the clock, counts.
- Uppercase only for the `eyebrow` on the regular card, with letter-spacing.

## Space and shape

- Spacing comes from the Park UI scale: `space-3` between cards in a grid, `space-4` inside a card, `space-6` between sections.
- Side gutters: `gutter-base` on phones, `gutter-md` from 768px, `gutter-lg` from 1024px. Test every screen at 320px wide (the repo's frontend rule).
- Radius is set once in `panda.config.ts` (`radius: "2xl"`): `l2` for anything you press or type in, `l3` for anything that holds content (cards, alerts, dialogs, badge tiles, the regular card), `full` for pills and switches.
- Cards are a 1px `border-default` outline on `bg-default`, radius `l3`, padding `space-4`. No shadow on cards in the page; shadows (`shadow-lg`) are for things that float: dialogs, toasts, the regular card.

## Dark mode

Dark mode follows the system, or the moon/sun button in the navbar, or Payload's own setting in the admin (the `dark` condition matches `.dark` and `[data-theme="dark"]`). Every token has a dark value; use tokens and it works. In dark, cards and page share a colour, so the card's border carries the shape. The regular card and the stickers don't change: they are always the brand colours.

## Iconography

Two families, never mixed in one spot.

- **lucide-react** for everything generic: navigation, buttons, the theme switch, filters. Line icons at the button's text size (`1.1em`), in the text colour.
- **The De Sering marks** for anything earned or personal: shift milestones, skills, the regular card emblem. They are drawn for this app and live in `src/components/marks`.

### The marks

Every mark is a **sticker** from De Sering's brand sheet: a flat round disc in one brand colour with a bold drawing in a second, like the bowl, star and globe stickers in the brand kit.

- **Milestones are one plant growing:** sprout (first shift), sprig (5), sapling (10), tree (25), grove (50), all olive with a yellow drawing, then lilac (100) in the brand red. The lilac, De Sering's namesake, is the top of the climb and the centre of the regular emblem.
- **Skills** have 19 marks: 18 for the work at De Sering (knife, pot, bread, jar, cup, glass, bell, till, dishes, broom, crate, shield, first aid, key, compass, bulb, speaker, clipboard) plus the brand's four-pointed star for anything else. A training from Notion gets its mark from the page's emoji (`markForEmoji` in `marks.ts`). They are spread over the sticker colours, so a row of them looks like the sticker sheet.
- **Five colour pairs, fixed per mark** (`sticker` in `MARKS`, the pairs in `STICKERS`, both in `src/lib/engagement/marks.ts`), so a badge always looks the same. These are the sheet's pairs where the drawing stands out at least 3:1 from its disc:

  | Disc   | Drawing   | Contrast |
  | ------ | --------- | -------- |
  | Olive  | Yellow    | 7.1      |
  | Red    | Off-white | 3.1      |
  | Yellow | Olive     | 7.1      |
  | Black  | Yellow    | 16.5     |
  | Black  | Red       | 6.0      |

  Left out on purpose: the sheet's off-white disc (it vanishes on the off-white page) and red on yellow (2.8:1).
- **A faint edge** (`gray.a5`) runs round every disc, so a yellow disc on the off-white page and a black disc on the dark page keep their outline.
- **Milestones and skills are both round**, as all the brand's stickers are; the screen around them says which is which. The regular emblem is the one other shape: a scalloped seal.
- **Not earned yet** = no disc, a dashed ring and one grey for the drawing (`gray.8`). Don't fade or grey out an earned mark with filters.
- **Sizes:** 20px is the smallest (inline in admin tables); 28–36px in lists and pickers; 44–52px on tiles; the emblem at 88–104px on the regular card.
- **Always beside a word.** A mark sits next to the skill or milestone name; on its own it needs a `title` for screen readers.
- **Email uses the PNG copies** in `public/marks/` (mail clients don't show SVG), in the same brand colours.
- **Drawing a new mark:** 48 × 48 grid, drawing inside 8–40, lines `LINE` (2.4) thick with round ends and corners. Draw with the five roles in `glyphs.tsx` (ink lines, tone fills, paper cut-outs). On a sticker, ink and tone both become the drawing colour and paper becomes the disc: that is what turns a line drawing into the sheet's solid shape. Add it to `MARKS` with a sticker pair, draw it in `glyphs.tsx`, run `bun run generate:marks`.

## The regular card

The card a regular shows at the bar for their perks. It is a pass, so it looks the same on every phone: the brand olive with off-white text (8.0:1) and yellow small print (7.1:1), radius `l3`, `shadow-lg`. The emblem is a yellow seal with the lilac drawn in olive. Its ring of florets turns slowly and the clock ticks in seconds: together they show bar staff it is live, not a screenshot. With reduced motion the ring stands still and the clock alone does that job.

## Do and don't

- Do use one `olive-default` button per screen, for the thing the screen is for. Other buttons are `outline` or `ghost`.
- Do let content set a card's height; grids wrap to one column on phones.
- Do pair every status colour with words; never colour alone.
- Do use `Mark` for anything earned; it draws the star for an empty or unknown name, so nothing renders blank.
- Don't add colours beyond the brand's. A new state is a new word or a new mark, not a new hue.
- Don't put brand red or yellow on the interface itself (buttons, text, borders): they belong to the stickers, the regular card and the confetti.
- Don't put shadows on cards that sit in the page.
- Don't use lucide icons as badges, or marks as buttons.
- Don't style the admin panel with Park UI.
- Don't use `fg-subtle` for text people must read.

## Known gaps in the current code

Recorded so nobody copies them; none blocks anything.

- White on `tomato-default` is below 4.5:1 (see Contrast).
- `src/components/ui/recipes/alert.tsx` styles its `solid`, `surface` and `outline` variants with token names this Park UI version does not have (`colorPalette.solid.bg` and friends), so those variants render unstyled. The announcement banner works because it sets `bg="colorPalette.a3"` itself. Use `subtle` and set the background the same way.
- The switch's checked thumb uses `colorPalette.solid.fg`, which also does not exist.
- The Park UI input recipe's focus ring is written as `var(--colors-color-palette-default)`, but this app prefixes variables (`--panda-…`), so inputs show the olive border on focus without the extra 1px ring.

## Components

### Button

The app's buttons are Park UI's `button` recipe: `solid` olive for the one main action, `outline` for secondary actions, `ghost` for quiet ones, `subtle` for toggles like Filter.

- Use one `solid` button per screen, for what the screen is for: _Sign up for … role_ in the event sheet, _Show my regular card_ on My volunteering, _Sign in_ on the sign-in form.
- Label with a verb, sentence case: "Sign up", "Show my regular card". Put a lucide icon before the label only when it helps recognition.
- Sizes: `md` (40px tall) by default, `sm` (36px) inside cards and lists, `lg` only on its own on a page.
- Destructive: the event sheet's button turns `colorPalette="tomato"` once you are signed up (_Sign out of … role_). Nothing else is tomato.
- Disabled buttons drop to `bg-disabled` / `fg-disabled`, and the label says what is missing ("Select a role").
- Focus: a 2px `olive-default` outline, 2px away. Don't remove it.
- Contrast: the off-white label on `olive-default` is 8.0:1 in light, 6.2:1 in dark.

Consumer provides: the label (children), `variant`, `size`, `onClick` or `asChild` with a Next `Link`, `loading` while an action runs. Code: `src/components/ui/button.tsx`.

### IconButton

A square button with only a lucide icon: the theme switch in the navbar, close buttons on sheets and banners.

- Always give it an `aria-label` that says the action ("Switch theme", "Dismiss announcement").
- `outline` in the navbar, `ghost` for close buttons. Never `solid`: an icon alone is never the main action.
- Same heights as Button (`sm` 36px, `md` 40px).

Consumer provides: the icon (children), `aria-label`, `variant`, `size`. Code: `src/components/ui/icon-button.tsx`, `src/components/theme-switch-button.tsx`.

### Link

Text links in `fg-default`, medium weight, with an underline that appears in `olive-default` on hover.

- Use for moving to another page ("See all my past shifts →"); use a Button for doing something.
- Keep the arrow for links that leave the current flow.

Code: `src/components/ui/link.tsx`.

### Field

A label, an input and an optional helper or error line: Park UI's `field` and `input` recipes.

- Labels are `text-sm` medium above the input, never placeholders instead of labels.
- Helper text in `fg-muted`; errors in `fg-error`, always in words that say how to fix it.
- Inputs are 40px tall, radius `l2`, border `border-default`; on focus the border turns `olive-default`.
- Known gap: the recipe's extra 1px focus ring does not render in this app (variable prefix); the border change is the focus signal.

Code: `src/components/ui/field.tsx`, the auth forms in `src/components/auth/`.

### Switch

An on/off setting that applies at once: the notification preferences under Account, one switch per kind of email ("Event Signup Confirmation", "Thank-you and progress after a shift", "Invitations to trainings and get-togethers"), each labelled with its channel.

- The heading above says what the switch controls; saving shows a toast ("Notification preference updated").
- The track is grey (`gray-6`, `gray-10` when on), not olive: a switch is a setting, not an action.
- Known gap: the checked thumb's colour token (`colorPalette.solid.fg`) does not exist in this Park UI version.

Code: `src/components/ui/switch.tsx`, `src/components/edit-user-notifications-preference-button.tsx`.

### RadioButtonGroup

Choosing one option from a few, shown as buttons: picking a role in the event sheet.

- The chosen one fills `olive-default`; the others are outlined like a Button.
- The event sheet stacks roles vertically (the app adds a `vertical` direction) with the role name on the left and "Open (1/3)" or "Filled" on the right; a filled role is disabled.
- Under each role the sheet lists who already signed up, so people can join friends.

Code: `src/components/ui/radio-button-group.tsx`, `src/components/event-details-sheet/role-radio-items.tsx`.

### Alert

A message across the top of a page: the announcement banner (set by admins under Announcements) and auth errors.

- Status picks the palette: `info` blue, `success` green, `warning` orange, `error` red, `neutral` grey.
- Use the `subtle` variant with `bg="colorPalette.a3"` and `color="colorPalette.text"`, as the announcement banner does. The recipe's `solid`, `surface` and `outline` variants use tokens this Park UI version doesn't have and render unstyled.
- The title is 20px bold, which holds up on the tint (about 3.5:1, fine for large bold text). Keep the description short; regular-size text on the tint is fainter than the 4.5:1 body text should have.
- Dismissible banners get a close IconButton labelled "Dismiss announcement".

Code: `src/components/ui/recipes/alert.tsx`, `src/components/announcement-banner/`.

### Toast

A short confirmation after an action: saving account details ("Updated successfully"), changing a notification preference ("Notification preference updated"), or an error from the calendar link.

- The title says what happened, in past tense. Errors use `type: "error"` and say what failed.
- Never put the only copy of important information in a toast; it disappears.

Code: `src/components/ui/toast.tsx`, `src/components/ui/recipes/toast.tsx`.

### Spinner

An olive ring with two sides open, turning. Shown while shifts or a page section load, and inside buttons via `loading`.

- Always with a label for screen readers (the component adds "Loading…").
- If loading takes long enough to need words, say what is loading next to it.

Code: `src/components/ui/spinner.tsx`.

### Dialog

A centred panel for a short task that needs focus: editing your account details, notification settings, the calendar link.

- Title `text-lg` semibold, description `fg-muted`. Content on `bg-subtle`, radius `l3`, `shadow-lg`, over a `backdrop`.
- Footer: Cancel (outline) then the main action (solid) on the right.
- One task per dialog. If it needs scrolling, it should be a page.

Code: `src/components/ui/dialog.tsx`, `src/components/edit-user-info-button.tsx`.

### Sheet

A panel that slides in from the bottom on phones (and the side on wider screens): the event details, where volunteers pick a role and sign up.

- Header: time, title (`text-xl` semibold), tags and location as Badges.
- The main action is a full-width solid button at the bottom, in thumb reach.
- Content on `bg-default`; the backdrop blurs the schedule behind it.
- A special event (a section for guests, or sections with their own times) has no bottom button. It shows **Come along** first, then **Help out** folded to one line ("3 shifts, 16 spots open") with _Show the shifts_ (outline). Each shift is a card with `border-subtle`, its title (`text-lg` semibold) and times (`fg-muted`, tabular figures) on one line, and one row per role: name, a `fg-muted` status ("1 of 3 taken", "Full", "You're on this shift") and a small button: _Sign up_ or _I'm coming_ (solid), _Cancel_ (outline). A full role, or a second role in a shift you are already on, is disabled.

Code: `src/components/ui/sheet.tsx`, `src/components/event-details-sheet/` (`special-event-signup.tsx` for special events).

### Menu

The account menu behind your name in the navbar.

- Items are `text-sm` medium with a muted lucide icon; hover and keyboard focus fill `bg-muted`.
- The items today: Account, My Volunteering, Regular Card, Upcoming Shifts, Past Shifts, Manage Shifts (admins only), Sign out. They are Title Case; keep that when adding one, so the menu reads as one list.
- Sign out comes last.

Code: `src/components/ui/menu.tsx`, `src/components/navbar.tsx`.

### Badge

A small pill naming a tag or a location on an event card and in the event sheet. Park UI `badge`, `subtle`.

- One or two words, sentence case.
- Not for earned achievements: those are Marks. The word "badge" in the volunteer pages means a Mark.

Code: `src/components/ui/badge.tsx`.

### Card

The container for a block of content on the volunteer pages and the schedule: a 1px `border-default` outline on `bg-default`, radius `l3`, padding `space-4`.

- Cards sit in grids with `space-3` gaps; two columns on phones, four from md.
- No shadow: cards are part of the page. Shadows are for things that float.
- A stat card is a `fg-muted` label over a `text-xl` semibold value.

Code: `SectionCard` in `src/components/volunteer-progress/section-card.tsx` and `Stat` in `volunteer-progress-view.tsx` beside it.

### Calendar views

The schedule's home page shows one of three views, picked with three small buttons next to the filter: the selected one solid, the others outline (_Day_, _Week_, _Month_). Week and month have a heading with the period ("5 – 11 October 2026", "October 2026") and _previous_, _Today_ and _next_ (outline, small) on the right.

- **Event in a calendar** (`CalendarEvent`): the time in `fg-muted` tabular figures above the title in semibold `olive-12`, on `olive-1` (`olive-4` dark), radius `l2`. The title wraps to three lines in the week, two in a month cell. A multi-day event says "16:00", "all day" or "until 18:00" depending on the day.
- **Week**: seven columns from `md` up, headed "Thu 8"; below `md`, one day under the next, headed "Thursday 8 October". An empty day says "Nothing planned" in `fg-muted`.
- **Month**: whole weeks, Monday first, days of other months in `fg-muted` without a fill. From `md` up a day lists up to three events and "N more". Below `md` a day is one button with an olive dot per event (up to three), opening that day.
- **Today**: the date in an olive disc with off-white figures, in both views.

Code: `src/components/event-overview/` (`view-switch.tsx`, `period-nav.tsx`, `week-view.tsx`, `month-view.tsx`, `calendar-event.tsx`), rules in `src/lib/mappers/calendar.ts`.

### Mark

One of De Sering's badge stickers: a shift milestone or a skill, in its fixed pair of brand colours. Rendered by `<Mark name="knife" />`.

- `name` is a mark name (`sprout` … `lilac`, `knife` … `star`); an empty or unknown value draws the star.
- `locked` draws a mark not earned yet: no disc, a dashed ring, one grey.
- `size` in px: 20 inline in admin tables, 28–36 in lists and the admin picker, 44–52 on tiles.
- Put the name beside it. Give `title` only when the mark stands alone (it then becomes an image with that label).
- The admin picker groups milestones and skills.
- In email, use the PNG in `public/marks/<name>.png`, shown at 36px.
- Colours come from the mark's sticker pair (`markColors` in `mark.tsx`); never restyle a mark with filters or opacity.

Code: `src/components/marks/mark.tsx`, drawings in `src/components/marks/glyphs.tsx`, names and sticker pairs in `src/lib/engagement/marks.ts`.

### BadgeTile

A mark with its name, in the "My badges" grid on My volunteering. Skills first, then milestones, then the next milestone as a locked tile with how many shifts to go.

- Earned: solid `border-subtle` outline on `bg-default`, mark at 52px.
- Locked: dashed `border-default`, no fill, the mark `locked`, the name in `fg-muted`, a note with the distance ("25 more shifts").
- The grid fills columns of at least 7rem and wraps; never fixed counts per row.

- With `href` the whole tile is a link: skill tiles open the skill's page, on My volunteering and on `/skills`.

Code: `BadgeTile` in `src/components/volunteer-progress/badge-list.tsx`.

### SkillGuide

A skill's own page (`/skills/<id>`): the mark at 56px and the title, the volunteer's status in one `fg-muted` line (with _Sign up_ when a training is planned), _Learn first_ with the prerequisite marks at 28px, then the teaching guide.

- The guide is the skill's description, written in the admin panel. Numbered steps keep their numbers and paragraphs their spacing: the CSS reset removes both, so the wrapper puts them back.
- It is meant for paper. **Print** opens the browser's print dialog; on paper the menu, the footer, _All skills_, _Print_ and the status line are hidden (Panda's `_print` condition), so only the mark, title, _Learn first_ and the guide remain.
- `/skills` lists the trainings by section (Food prep, Kitchen service, FOH service, The space), each a small tree of tiles; a 1–2 hour session is a wide card. A tile says _Done_, _Learn it on a shift_ (an on-shift training you are ready for), the next session's date, _No session planned yet_, what is still needed, or _Not written yet_.

Code: `src/components/skill-guide/`, `src/components/skill-list/`.

### RegularCard

The full-screen card a regular volunteer shows at the bar for their perks (`/card`).

- Always the brand olive with off-white text and yellow small print, in light and dark mode alike: it is a pass and must look the same on every phone.
- The emblem: a yellow scalloped seal whose ring of lilac florets turns slowly around the still lilac, all drawn in olive. With the ticking clock (seconds, tabular figures) it shows the card is live, not a screenshot. With reduced motion the ring stands still.
- Order: emblem, eyebrow, name, perks, date and clock, validity and the note ("Show this screen at the bar."). Perks and the note come from Volunteer settings.
- Opening the card is logged at most once per four hours per person; that log is how we see what the perk costs.

Code: `src/components/regular-card/` (the server part logs the view and picks the card or the not-yet message), `src/components/marks/regular-emblem.tsx`.

## Token reference

Values are exact, from `src/theme/brand-colors.ts` (olive and grey), `src/theme/brand.ts` (brand) and Park UI's own scales (tomato, red, green, blue, orange). Light / dark.

### Colour roles

| Token              | Light       | Dark        | Use                                                                                                                                                                                             |
| ------------------ | ----------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page`             | `#f3f1ec`   | `#1a1917`   | The scheduler's page ground (layout.tsx: gray.4 light, gray.2 dark). The brand off-white in light. Cards sit on it.                                                                             |
| `bg-canvas`        | `#fdfdfc`   | `#111110`   | Park UI bg.canvas (gray.1): the preset's body ground and the toast's light background.                                                                                                          |
| `bg-default`       | `#ffffff`   | `#1a1917`   | Park UI bg.default: cards, sheets, inputs. White in light; in dark the same as the page, so cards are told apart by their border.                                                               |
| `bg-subtle`        | `#fbfaf8`   | `#232220`   | bg.subtle: dialog panels, subtle badges.                                                                                                                                                        |
| `bg-muted`         | `#f7f6f2`   | `#2b2a27`   | bg.muted: progress-bar track, quiet fills.                                                                                                                                                      |
| `bg-emphasized`    | `#f3f1ec`   | `#32312e`   | bg.emphasized: pressed fills; the toast in dark.                                                                                                                                                |
| `bg-disabled`      | `#e3e1dc`   | `#3b3a36`   | bg.disabled: disabled solid buttons.                                                                                                                                                            |
| `fg-default`       | `#22201a`   | `#f1eee6`   | fg.default (gray.12): body text and headings. 14.4:1 on the page in light.                                                                                                                      |
| `fg-muted`         | `#65625c`   | `#b6b3ac`   | fg.muted (gray.11): secondary text and labels. 6.1:1 on bg-default light, 5.4:1 on page light, 8.4:1 dark.                                                                                      |
| `fg-subtle`        | `#84817b`   | `#7d7b75`   | fg.subtle (gray.10): placeholders and the tag filter's icons only. 3.9:1 on white: too faint for text people must read.                                                                         |
| `fg-disabled`      | `#8f8c87`   | `#6f6d68`   | fg.disabled (gray.9): disabled labels. Below 4.5:1 by design.                                                                                                                                   |
| `fg-error`         | `#e5484d`   | `#e5484d`   | fg.error (red.9): field errors, always with words, never colour alone.                                                                                                                          |
| `border-default`   | `#d0cec8`   | `#494844`   | border.default (gray.7): card and input outlines.                                                                                                                                               |
| `border-muted`     | `#dbd9d4`   | `#3b3a36`   | border.muted (gray.6): dividers between rows.                                                                                                                                                   |
| `border-subtle`    | `#f3f1ec`   | `#2b2a27`   | border.subtle (gray.4): the default border colour of every element, and subtle badges.                                                                                                          |
| `border-outline`   | `#110b0078` | `#fffaef65` | border.outline (gray.a9).                                                                                                                                                                       |
| `olive-default`    | `#494c1a`   | `#595c24`   | The accent (colorPalette.default = olive.9): solid buttons, the selected day, checked radio buttons. The brand olive in light; a touch lighter in dark so buttons stand out from the dark page. |
| `olive-emphasized` | `#565927`   | `#676b32`   | olive.10: hover on solid buttons.                                                                                                                                                               |
| `olive-fg`         | `#F3F1EC`   | `#F3F1EC`   | Text and icons on olive-default: the brand off-white. 8.0:1 light, 6.2:1 dark.                                                                                                                  |
| `olive-text`       | `#5b5f2d`   | `#bec38e`   | colorPalette.text (olive.11): olive text, and text on olive tints (a3 fills). 6.0:1 on the page in light.                                                                                       |
| `tomato-default`   | `#e54d2e`   | `#e54d2e`   | tomato.9. Cancel-signup button (the event sheet's solid button once you are signed up).                                                                                                         |
| `tomato-a3`        | `#f52b0018` | `#ff35232b` | tomato.a3: the tinted alert background.                                                                                                                                                         |
| `tomato-text`      | `#cd2200ea` | `#ff977d`   | tomato.a11 (colorPalette.text for this palette): text on the tomato-a3 tint, about 3.9:1 over the page in light.                                                                                |
| `red-default`      | `#e5484d`   | `#e5484d`   | red.9. Alert status error.                                                                                                                                                                      |
| `red-a3`           | `#f3000d14` | `#ff173f2d` | red.a3: the tinted alert background.                                                                                                                                                            |
| `red-text`         | `#c40006d3` | `#ff9592`   | red.a11 (colorPalette.text for this palette): text on the red-a3 tint, about 4.2:1 over the page in light.                                                                                      |
| `green-default`    | `#30a46c`   | `#30a46c`   | green.9. Alert status success.                                                                                                                                                                  |
| `green-a3`         | `#00a43319` | `#22ff991e` | green.a3: the tinted alert background.                                                                                                                                                          |
| `green-text`       | `#00713fde` | `#3dd68c`   | green.a11 (colorPalette.text for this palette): text on the green-a3 tint, about 3.9:1 over the page in light.                                                                                  |
| `blue-default`     | `#0090ff`   | `#0090ff`   | blue.9. Alert status info: the announcement banner.                                                                                                                                             |
| `blue-a3`          | `#008ff519` | `#0077ff3a` | blue.a3: the tinted alert background.                                                                                                                                                           |
| `blue-text`        | `#006dcbf2` | `#70b8ff`   | blue.a11 (colorPalette.text for this palette): text on the blue-a3 tint, about 3.8:1 over the page in light.                                                                                    |
| `orange-default`   | `#f76b15`   | `#f76b15`   | orange.9. Alert status warning.                                                                                                                                                                 |
| `orange-a3`        | `#ff9c0029` | `#fb6a0025` | orange.a3: the tinted alert background.                                                                                                                                                         |
| `orange-text`      | `#cc4e00`   | `#ffa057`   | orange.a11 (colorPalette.text for this palette): text on the orange-a3 tint, about 3.6:1 over the page in light.                                                                                |
| `brand-red`        | `#FF3F00`   | `#FF3F00`   | brand.red: sticker discs and drawings, the lilac milestone, confetti. Never text.                                                                                                               |
| `brand-offWhite`   | `#F3F1EC`   | `#F3F1EC`   | brand.offWhite: drawings on red stickers, text on the regular card, the label on olive buttons.                                                                                                 |
| `brand-olive`      | `#494C1A`   | `#494C1A`   | brand.olive: olive sticker discs and drawings, the regular card's ground.                                                                                                                       |
| `brand-yellow`     | `#ECEB01`   | `#ECEB01`   | brand.yellow: drawings on olive and black stickers, yellow discs, the regular card's seal and small print. Only ever on olive or black.                                                         |
| `brand-black`      | `#000000`   | `#000000`   | brand.black: black sticker discs.                                                                                                                                                               |
| `brand-burgundy`   | `#8F0500`   | `#8F0500`   | brand.burgundy: Sering Centraal's colour. Not used yet.                                                                                                                                         |
| `toast-bg`         | `#fdfdfc`   | `#32312e`   | The toast recipe's background: bg.canvas in light, bg.emphasized in dark.                                                                                                                       |
| `backdrop`         | `#00000085` | `#00000085` | black.a7: behind dialogs and sheets.                                                                                                                                                            |

### Olive (accent), 12 steps

Built on the brand olive: step 9 light is `#494C1A`.

| Step | Light     | Dark      | Alpha light | Alpha dark  |
| ---- | --------- | --------- | ----------- | ----------- |
| 1    | `#fdfdfa` | `#12120e` | `#99990005` | `#19190020` |
| 2    | `#f9faf4` | `#191913` | `#748b000b` | `#ffff6909` |
| 3    | `#f0f2e5` | `#222318` | `#6c7f001a` | `#f2ff7a13` |
| 4    | `#e8ebd7` | `#292b1a` | `#6c7f0028` | `#edff6c1c` |
| 5    | `#e1e4cb` | `#30321d` | `#6c7b0034` | `#f1ff6e23` |
| 6    | `#d9dcbe` | `#393c21` | `#6a760041` | `#eeff6e2e` |
| 7    | `#ced2ac` | `#474a28` | `#68750053` | `#f2ff743d` |
| 8    | `#bbc092` | `#606438` | `#606c006d` | `#f4ff8359` |
| 9    | `#494c1a` | `#595c24` | `#343800e5` | `#f5ff4f50` |
| 10   | `#565927` | `#676b32` | `#373b00d8` | `#f4ff6a60` |
| 11   | `#5b5f2d` | `#bec38e` | `#383d00d2` | `#f8ffb8bf` |
| 12   | `#27290e` | `#eef1de` | `#1a1d00f1` | `#fcffebf0` |

### Grey (`gray` in code), 12 steps

Built on the brand off-white: step 4 light is `#F3F1EC`.

| Step | Light     | Dark      | Alpha light | Alpha dark  |
| ---- | --------- | --------- | ----------- | ----------- |
| 1    | `#fdfdfc` | `#111110` | `#55550003` | `#11111000` |
| 2    | `#fbfaf8` | `#1a1917` | `#6d490007` | `#ffe5c90a` |
| 3    | `#f7f6f2` | `#232220` | `#624e000d` | `#fff2e413` |
| 4    | `#f3f1ec` | `#2b2a27` | `#5e430013` | `#fff6e31c` |
| 5    | `#e3e1dc` | `#32312e` | `#33240023` | `#fff8e823` |
| 6    | `#dbd9d4` | `#3b3a36` | `#2a1e002b` | `#fff9e72d` |
| 7    | `#d0cec8` | `#494844` | `#251c0037` | `#fffbed3c` |
| 8    | `#bdbbb5` | `#62605b` | `#1c15004a` | `#fff9ec57` |
| 9    | `#8f8c87` | `#6f6d68` | `#110b0078` | `#fffaef65` |
| 10   | `#84817b` | `#7d7b75` | `#110c0084` | `#fffbef74` |
| 11   | `#65625c` | `#b6b3ac` | `#0e0900a3` | `#fffbf1b1` |
| 12   | `#22201a` | `#f1eee6` | `#090700e5` | `#fffcf3f0` |

### Type

Family: Inter, from `next/font/google`, with the fallback stack next/font generates.

| Style      | Size / line                         | Weight | Use                                                                 |
| ---------- | ----------------------------------- | ------ | ------------------------------------------------------------------- |
| `text-xs`  | 0.75rem / 1.125rem                  | 400    | Notes under a badge, small print.                                   |
| `text-sm`  | 0.875rem / 1.25rem                  | 400    | Buttons, labels, secondary lines.                                   |
| `text-md`  | 1rem / 1.5rem                       | 400    | Body text.                                                          |
| `text-lg`  | 1.125rem / 1.75rem                  | 600    | Section titles (semibold).                                          |
| `text-xl`  | 1.25rem / 1.875rem                  | 500    | Page titles (medium) and stat values (semibold).                    |
| `text-2xl` | 1.5rem / 2rem                       | 600    | Rare; large numbers.                                                |
| `text-3xl` | 1.875rem / 2.375rem                 | 700    | The name on the regular card (phones).                              |
| `text-4xl` | 2.25rem / 2.75rem, tracking -0.02em | 700    | The regular card's clock and name (md up), tabular figures.         |
| `eyebrow`  | 0.875rem / 1.25rem, tracking 0.1em  | 600    | Uppercase label on the regular card; the only uppercase in the app. |

### Space, radius, shadow

| Token         | Value                                                                                                           | Use                                                                            |
| ------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `space-0.5`   | `0.125rem`                                                                                                      | spacing 0.5                                                                    |
| `space-1`     | `0.25rem`                                                                                                       | Tight stacks (a stat's label to its value).                                    |
| `space-1.5`   | `0.375rem`                                                                                                      | spacing 1.5                                                                    |
| `space-2`     | `0.5rem`                                                                                                        | Gap inside buttons; between a mark and its label.                              |
| `space-2.5`   | `0.625rem`                                                                                                      | spacing 2.5                                                                    |
| `space-3`     | `0.75rem`                                                                                                       | Gap in grids of cards and badge tiles; tile padding.                           |
| `space-3.5`   | `0.875rem`                                                                                                      | spacing 3.5                                                                    |
| `space-4`     | `1rem`                                                                                                          | Card padding; side gutter on phones.                                           |
| `space-5`     | `1.25rem`                                                                                                       | spacing 5                                                                      |
| `space-6`     | `1.5rem`                                                                                                        | Gap between sections of a page; regular-card padding on phones.                |
| `space-8`     | `2rem`                                                                                                          | spacing 8                                                                      |
| `space-10`    | `2.5rem`                                                                                                        | Button height (md) and regular-card padding from md up.                        |
| `space-12`    | `3rem`                                                                                                          | spacing 12                                                                     |
| `space-16`    | `4rem`                                                                                                          | spacing 16                                                                     |
| `gutter-base` | `16px`                                                                                                          | Side padding on phones (ui/utils.ts gutterX). Test every screen at 320px wide. |
| `gutter-md`   | `40px`                                                                                                          | Side padding from md (768px).                                                  |
| `gutter-lg`   | `60px`                                                                                                          | Side padding from lg (1024px).                                                 |
| `l1`          | `0.75rem`                                                                                                       | Small controls inside other controls (radii.xl).                               |
| `l2`          | `1rem`                                                                                                          | Buttons, inputs, radio buttons, the clock box on the regular card (radii.2xl). |
| `l3`          | `1.5rem`                                                                                                        | Cards, alerts, dialogs, toasts, badge tiles, the regular card (radii.3xl).     |
| `full`        | `9999px`                                                                                                        | Badges (pills), switches, avatar-like circles.                                 |
| `shadow-xs`   | `0px 1px 2px #33240023, 0px 0px 1px #251c0037` (dark: `0px 1px 1px #000000ed, 0px 0px 1px inset #fffbed3c`)     | Switch thumb.                                                                  |
| `shadow-sm`   | `0px 2px 4px #624e000d, 0px 0px 1px #251c0037` (dark: `0px 2px 4px #00000085, 0px 0px 1px inset #fffbed3c`)     | Rare.                                                                          |
| `shadow-md`   | `0px 4px 8px #624e000d, 0px 0px 1px #251c0037` (dark: `0px 4px 8px #00000085, 0px 0px 1px inset #fffbed3c`)     | Menus.                                                                         |
| `shadow-lg`   | `0px 8px 16px #624e000d, 0px 0px 1px #251c0037` (dark: `0px 8px 16px #00000085, 0px 0px 1px inset #fffbed3c`)   | Dialogs, toasts, the regular card.                                             |
| `shadow-xl`   | `0px 16px 24px #624e000d, 0px 0px 1px #251c0037` (dark: `0px 16px 24px #00000085, 0px 0px 1px inset #fffbed3c`) | Rare.                                                                          |

## Keeping this guide true

- Change a token in `panda.config.ts` or a recipe in `src/components/ui/recipes/`, and update the matching section here in the same commit.
- Change a brand colour in `src/theme/brand.ts`, or how the scales are built in `scripts/generate-brand-colors.ts`: run `bun run generate:colors` (it prints the contrast checks and fails below 4.5:1) and `bun run generate:marks`, then copy the new values into the tables above.
- Add or redraw a mark, or change its sticker pair: `src/lib/engagement/marks.ts`, `src/components/marks/glyphs.tsx`, then `bun run generate:marks`; the mark list above comes from `MARKS`.
- Contrast figures were measured with the WCAG 2 formula against the token values above.
