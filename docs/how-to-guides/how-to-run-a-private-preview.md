# How to run a private, clickable preview

A preview is a normal deployment of this app with three switches turned on:
a password in front of everything, made-up volunteers and shifts to click
through, and no outgoing email. Nothing here changes a deployment that does
not set these variables.

## The switches

| Variable                          | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PREVIEW_GATE=on`                 | Puts a browser password prompt (basic auth) in front of every page, the admin panel and the API. Only `/health/*` stays open, for the platform's health check. While no password is set, everything else answers "This preview is locked until its password is set."                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `PREVIEW_PASSWORD`                | The password the prompt asks for. Setting it also turns the gate on. Set it through Railway's dashboard or a variable ticket, never in chat or in a commit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `PREVIEW_USER`                    | The user name the prompt asks for. Defaults to `desering`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `PREVIEW_SEED_DEMO=true`          | On the first start against an **empty** database (no users at all), fills it with made-up volunteers, shifts, trainings, badges, a draft message and a banner saying it is a preview. On later starts it only adds what is missing (skill guides, the special events, the placeholder trainings), hides the made-up skills once Notion's trainings are there, and keeps the placeholders' prerequisites in step with `src/lib/preview/placeholder-trainings.ts`. The placeholders are planned trainings with no text yet, from the chunk candidate inventory and the five weekly sessions, so the skills list shows every section's tree. It also adds, once, an example schedule (`src/lib/preview/example-schedule.ts`): three weeks of shifts shaped like the real schedule of 9 Dec 2026 (times, places and roles, no people), some roles needing a training first, and the five weekly sessions on Thursday 18:00 to 19:00; sessions still to come follow that slot if it changes. The made-up shifts from that day on make way, and whoever was signed up for one moves to an example shift. |
| `PREVIEW_ADMIN_EMAIL`             | The demo admin's email. Defaults to `admin@example.org`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `NOTION_TOKEN`                    | Optional. A Notion key that can **read content** and **insert comments** (for _Something to change?_ under a training; without that capability the volunteer is told the comment could not be sent), connected to the Training Database (titled "Training material" in Notion) and nothing else. With the next variable it turns on the training sync (`src/lib/trainings/`). Set it in Railway, never in chat or a commit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `NOTION_TRAININGS_DATA_SOURCE_ID` | Optional. The data source id of the Training Database.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `PREVIEW_DEMO_PASSWORD`           | Optional. The demo accounts' password; defaults to `PREVIEW_PASSWORD`, so there is one password to remember.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `PREVIEW_VISITOR_PASSWORD`        | Optional. A second password for people the preview is shared with. It opens the browser prompt beside `PREVIEW_PASSWORD`, and at the next start every made-up account except the owner's admin takes it, and a second admin, `visitor@example.org`, is added with it. Share this one, never `PREVIEW_PASSWORD`, which is also the database's. To change it later, set the new value and redeploy.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `TRAINING_COMMENTS=off`           | Optional. Hides _Something to change?_ under a training and refuses its action, so visitors don't write comments into the real Notion pages.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `PREVIEW_REGISTRATION=off`        | Optional. Closes the register page and its action, so visitors use the made-up accounts and leave no real name, email or phone number behind.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

Leave `SMTP_HOST` unset. Payload then sends mail to a throwaway
[Ethereal](https://ethereal.email) test inbox that never delivers it, and the
demo accounts use `@example.org` addresses, which receive nothing either way.

The code: `src/proxy.ts` and `src/lib/preview/` (`basic-auth.ts` for the gate,
`seed-demo.ts` for the data, `boot.ts` to run it at start-up, `preview.spec.ts`
for the tests), wired in through `onInit` in `src/payload.config.ts` and
`src/instrumentation.ts`.

## Who is in the demo data

All accounts use the preview password. Once `PREVIEW_VISITOR_PASSWORD` is
set, every account below except `admin@example.org` uses that one instead, and
`visitor@example.org` is the admin to share. That account is a full admin: it
can change or delete anything in the preview, the owner's admin account and
its password included, and it can add accounts while registration is closed.
Share it only with people you would let do that. Taking the variable away
later removes neither that admin nor the shared passwords.

- `admin@example.org` (or `PREVIEW_ADMIN_EMAIL`): an admin, for `/admin`,
  attendance, messages and volunteer insights.
- `sam@example.org`: a regular with 25 shifts and four skills, ready to lead a
  shift. Open **My volunteering** and **Regular card** as Sam.
- `amira@example.org`: three shifts, ready for Kitchen basics.
- `eva@example.org`: signed up for her first shift (shows "first shift" in the
  attendance tab).
- Others for the insights: `noor`, `mo` (one no-show), `sophie` and `lotte`
  (gone quiet), `ravi`, `yusuf`, `femke` (staff, always a regular), `julia`,
  `ines`, `tom`, `lucas`, all `@example.org`.

Shifts run ten weeks back and three weeks ahead: lunch kitchen Tuesday,
Thursday and Saturday, a Friday bar evening, a Sunday community dinner, plus
four trainings (two past, two coming up).

## On Railway

Project `volunteer-scheduler-preview`, two services.

**`Postgres`** runs the plain `postgres:16-alpine` image with a volume at
`/var/lib/postgresql/data`. (Railway's ready-made Postgres template works
just as well when you click it together in the dashboard.)

- `POSTGRES_USER=postgres`, `POSTGRES_DB=railway`
- `PGDATA` = `${{RAILWAY_VOLUME_MOUNT_PATH}}/pgdata` (a folder inside the
  volume, because a fresh volume is not empty enough for Postgres to start in)
- `POSTGRES_PASSWORD` = `${{shared.PREVIEW_PASSWORD}}`

**`scheduler`** builds this repo's `main` from the `Dockerfile`.

- `DATABASE_URI` is left **unset**. The app then hands the database driver an
  empty connection string, and the driver reads the separate `PG*` variables
  below instead. That way a password with `@`, `:` or `/` in it never has to
  be squeezed into a web address.
- `PGHOST` = `${{Postgres.RAILWAY_PRIVATE_DOMAIN}}`, `PGPORT=5432`,
  `PGUSER` = `${{Postgres.POSTGRES_USER}}`, `PGDATABASE` =
  `${{Postgres.POSTGRES_DB}}`, `PGPASSWORD` = `${{shared.PREVIEW_PASSWORD}}`
- `PREVIEW_PASSWORD` and `PAYLOAD_SECRET` = `${{shared.PREVIEW_PASSWORD}}`
  (one password typed once, in a browser form. Reusing it as the secret that
  signs sign-in cookies is fine for a demo, not for a real deployment)
- `SERVER_URL` = `https://${{RAILWAY_PUBLIC_DOMAIN}}`
- `PORT=3000`, `ORG_NAME`, `NEXT_TELEMETRY_DISABLED=1`, `PREVIEW_GATE=on`,
  `PREVIEW_SEED_DEMO=true`, `PREVIEW_USER=desering`
- Health check: `/health/ready`.

The shared variable `PREVIEW_PASSWORD` is the only one typed by hand: in the
Railway dashboard (project → Variables → Shared) or through a one-time
variable ticket.

Changing that password later takes more than editing the variable. Postgres
stores its password when the volume is first filled, and the demo accounts
store theirs when they are seeded; neither picks up a new value. So set the
new value, then replace the `Postgres` volume and redeploy both services: the
database, the demo data and the gate all start fresh on the new password.

With `PREVIEW_SEED_DEMO=true` the app starts Payload as soon as the server
boots (`src/lib/preview/boot.ts`, called from `src/instrumentation.ts`), so the
migrations and the demo data are done, and visible in the deploy logs
("Demo data: 15 people, 70 events seeded."), before anyone opens the preview.
It also starts the timed jobs (`jobs.autoRun`: the training sync, ended
shifts, queued emails). Without that they wait until someone opens the admin,
which is how they start upstream.
Without it, Payload starts on the first page request, as upstream does.

To start over with fresh demo data, empty the database (or replace the
Postgres service) and redeploy.
