# volunteer-scheduler-trainings

The [De Sering volunteer scheduler](https://github.com/desering/volunteer-scheduler)
with trainings added: skills and trainings per location, step-by-step sign-off by a
trainer, shift attendance, messages, the regular-volunteer card and the insights view.

- What was added and how it works: [`docs/explanation/volunteer-engagement.md`](docs/explanation/volunteer-engagement.md)
  and [`docs/explanation/calendar-views-and-special-events.md`](docs/explanation/calendar-views-and-special-events.md).
- How to use it: [`docs/how-to-guides/how-to-use-trainings-badges-and-messages.md`](docs/how-to-guides/how-to-use-trainings-badges-and-messages.md).
- Setting up for development: [`docs/README.md`](docs/README.md).

## Preview with demo data

`src/proxy.ts` and `src/lib/preview/` hold a password gate and made-up demo data for a
private preview. They do nothing unless the `PREVIEW_*` variables are set. See
[`docs/how-to-guides/how-to-run-a-private-preview.md`](docs/how-to-guides/how-to-run-a-private-preview.md).
