import { expect, test } from "bun:test";
import { volunteersCsv } from "./export";
import { regularStatus } from "./regular";
import { DEFAULT_SETTINGS } from "./settings";
import { summarize } from "./shifts";

const NOW = new Date("2026-10-07T12:00:00Z");

const volunteer = {
  id: 1,
  preferredName: "=HYPERLINK(1)",
  email: 'say"hi"@example.org',
  phoneNumber: "+31 6 1234 5678",
  createdAt: new Date("2026-01-05T12:00:00Z"),
  regularOverride: "auto" as const,
};

const skill = {
  id: 1,
  title: "Coffee bar",
  badge: "cup" as const,
  prerequisiteIds: [],
  inviteAfterShifts: 0,
  active: true,
  sections: [],
  locationIds: [],
  length: null,
  sortOrder: null,
  written: true,
};

test("writes CSV that spreadsheets cannot execute but keeps phone numbers", () => {
  const csv = volunteersCsv({
    now: NOW,
    records: [
      {
        volunteer,
        summary: summarize(1, [], NOW),
        skillIds: new Set([1]),
        regular: regularStatus([], DEFAULT_SETTINGS, "auto", NOW),
      },
    ],
    shifts: [],
    skills: [skill],
    awards: [],
    settings: DEFAULT_SETTINGS,
  });

  expect(csv.split("\r\n")[1]).toBe(
    '"\'=HYPERLINK(1)","say""hi""@example.org","+31 6 1234 5678","2026-01-05","","","0","0","0","0","no","","Coffee bar"',
  );
});
