import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";
import type { Payload } from "payload";
import type { NotionBlock, NotionPage } from "@/lib/notion";

mock.module("@payloadcms/richtext-lexical", () => ({
  editorConfigFactory: { default: async () => ({}) },
  convertMarkdownToLexical: ({ markdown }: { markdown: string }) => ({
    markdown,
  }),
}));

const { matchLocations, syncTrainingsFromNotion } = await import("./sync");

const EDITED = "2026-11-20T10:00:00.000Z";
const realFetch = globalThis.fetch;

const notionPage = (
  id: string,
  name: string,
  extra: NotionPage["properties"] = {},
) => ({
  id,
  last_edited_time: EDITED,
  properties: {
    ...extra,
    Name: { title: [{ plain_text: name }] },
    Goal: { rich_text: [{ plain_text: "Close the building safely." }] },
    Type: { select: { name: "on shift" } },
  },
});

const body = {
  type: "paragraph",
  paragraph: { rich_text: [{ plain_text: "Body" }] },
} as NotionBlock;

const toggle = {
  type: "toggle",
  id: "toggle",
  has_children: true,
  toggle: { rich_text: [{ plain_text: "1. The close is a way of working" }] },
} as NotionBlock;

const run = (
  payload: ReturnType<typeof fakePayload>,
  pages: NotionPage[],
  blocks: NotionBlock[] = [toggle],
) => {
  globalThis.fetch = mock(async (url: string) => {
    const path = new URL(url).pathname;
    const results = path.endsWith("/query")
      ? pages
      : path.includes("/toggle/")
        ? [body]
        : blocks;
    return Response.json({ results, has_more: false, next_cursor: null });
  }) as unknown as typeof fetch;
  return syncTrainingsFromNotion(payload as unknown as Payload);
};

const fakePayload = (docs: object[] = []) => ({
  find: mock(async ({ collection }: { collection: string }) =>
    collection === "locations"
      ? { docs: [{ id: 8, title: "Sering West" }], totalDocs: 1 }
      : { docs, totalDocs: docs.length },
  ),
  create: mock(async (_args: object) => ({ id: 99 })),
  update: mock(async (_args: object) => ({})),
});

describe("syncTrainingsFromNotion", () => {
  beforeEach(() => {
    process.env.NOTION_TOKEN = "t";
    process.env.NOTION_TRAININGS_DATA_SOURCE_ID = "d";
  });

  afterAll(() => {
    globalThis.fetch = realFetch;
    delete process.env.NOTION_TOKEN;
    delete process.env.NOTION_TRAININGS_DATA_SOURCE_ID;
  });

  it("is off without Notion settings", async () => {
    delete process.env.NOTION_TOKEN;
    const payload = fakePayload();
    const report = await run(payload, []);
    expect(report.ok).toBe(false);
    expect(payload.find).not.toHaveBeenCalled();
  });

  it("writes nothing when Notion can't be read", async () => {
    const payload = fakePayload();
    globalThis.fetch = mock(async () =>
      Response.json({ code: "unauthorized" }, { status: 401 }),
    ) as unknown as typeof fetch;
    await expect(
      syncTrainingsFromNotion(payload as unknown as Payload),
    ).rejects.toThrow("Notion refused the request: 401 unauthorized");
    expect(payload.create).not.toHaveBeenCalled();
  });

  it("creates a skill with the page's goal and type", async () => {
    const payload = fakePayload();
    const report = await run(payload, [notionPage("p1", "Closing Centraal")]);

    expect(report).toMatchObject({ ok: true, created: 1, updated: 0 });
    const { data } = payload.create.mock.calls[0][0] as unknown as {
      data: Record<string, unknown>;
    };
    expect(data).toMatchObject({
      title: "Closing Centraal",
      notionPageId: "p1",
      goal: "Close the building safely.",
      trainingType: "on-shift",
      steps: [{ title: "1. The close is a way of working" }],
      inviteAfterShifts: 0,
    });
    expect(data).not.toHaveProperty("prerequisites");
  });

  it("updates a known skill and, without Builds on, leaves its prerequisites alone", async () => {
    const payload = fakePayload([
      { id: 7, notionPageId: "p1", notionEditedAt: "2026-11-01T00:00:00.000Z" },
    ]);
    const report = await run(payload, [notionPage("p1", "Closing Centraal")]);

    expect(report).toMatchObject({ ok: true, created: 0, updated: 1 });
    expect(payload.update).toHaveBeenCalledTimes(1);
    const { id, data } = payload.update.mock.calls[0][0] as unknown as {
      id: number;
      data: Record<string, unknown>;
    };
    expect(id).toBe(7);
    expect(data).not.toHaveProperty("prerequisites");
  });

  it("skips a page Notion hasn't changed", async () => {
    const payload = fakePayload([
      { id: 7, notionPageId: "p1", notionEditedAt: EDITED },
    ]);
    const report = await run(payload, [notionPage("p1", "Closing Centraal")]);

    expect(report).toMatchObject({ ok: true, unchanged: 1, updated: 0 });
    expect(payload.update).not.toHaveBeenCalled();
  });

  it("copies an unedited page again once its location exists here", async () => {
    const payload = fakePayload([
      { id: 7, notionPageId: "p1", notionEditedAt: EDITED, locations: [] },
    ]);
    const west = { Location: { multi_select: [{ name: "Sering West" }] } };
    const report = await run(payload, [notionPage("p1", "Closing West", west)]);

    expect(report).toMatchObject({ ok: true, unchanged: 0, updated: 1 });
    expect(payload.update.mock.calls[0][0]).toMatchObject({
      data: { locations: [8] },
    });
  });

  it("keeps warning about a location it cannot find", async () => {
    const payload = fakePayload([
      { id: 7, notionPageId: "p1", notionEditedAt: EDITED },
    ]);
    const report = await run(payload, [
      notionPage("p1", "Closing", {
        Location: { multi_select: [{ name: "Elsewhere" }] },
      }),
    ]);

    expect(report).toMatchObject({
      unchanged: 1,
      warnings: [
        {
          title: "Closing",
          warnings: ["No location in the scheduler is called Elsewhere"],
        },
      ],
    });
  });

  it("shows a training again when its unedited page is back in the list", async () => {
    const payload = fakePayload([
      { id: 7, notionPageId: "p1", notionEditedAt: EDITED, active: false },
    ]);
    const report = await run(payload, [notionPage("p1", "Closing Centraal")]);

    expect(report).toMatchObject({ ok: true, unchanged: 0, updated: 1 });
    const { data } = payload.update.mock.calls[0][0] as unknown as {
      data: Record<string, unknown>;
    };
    expect(data.active).toBe(true);
  });

  it("skips a page without a name", async () => {
    const payload = fakePayload();
    const report = await run(payload, [notionPage("p1", "")]);

    expect(report).toMatchObject({ ok: true, created: 0 });
    expect(report.ok && report.skipped).toEqual([
      { title: "(no name)", reason: "the page has no name" },
    ]);
  });

  it("takes a training whose page left the list out of the list", async () => {
    const payload = fakePayload([
      { id: 7, notionPageId: "p1", notionEditedAt: EDITED, active: true },
      { id: 8, notionPageId: "gone", notionEditedAt: EDITED, active: true },
      {
        id: 9,
        notionPageId: "also-gone",
        notionEditedAt: EDITED,
        active: false,
      },
    ]);
    const report = await run(payload, [notionPage("p1", "Dishwasher")]);

    expect(report).toMatchObject({ ok: true, hidden: 1 });
    expect(payload.update.mock.calls.map((call) => call[0])).toEqual([
      { collection: "skills", id: 8, data: { active: false }, depth: 0 },
    ]);
  });

  it("hides nothing when Notion returned no pages at all", async () => {
    const payload = fakePayload([
      { id: 8, notionPageId: "p1", notionEditedAt: EDITED, active: true },
    ]);
    const report = await run(payload, []);

    expect(report).toMatchObject({ ok: true, hidden: 0 });
    expect(payload.update).not.toHaveBeenCalled();
  });

  it("gives a new skill the default badge when the emoji matches none", async () => {
    const payload = fakePayload();
    await run(payload, [
      { ...notionPage("p1", "Odd one"), icon: { type: "emoji", emoji: "🦄" } },
    ]);
    const { data } = payload.create.mock.calls[0][0] as unknown as {
      data: Record<string, unknown>;
    };
    expect(data.badge).toBe("star");
  });

  it("keeps the badge chosen here when the emoji matches none", async () => {
    const payload = fakePayload([
      { id: 7, notionPageId: "p1", notionEditedAt: "2026-11-01T00:00:00.000Z" },
    ]);
    await run(payload, [
      { ...notionPage("p1", "Odd one"), icon: { type: "emoji", emoji: "🦄" } },
    ]);
    const { data } = payload.update.mock.calls[0][0] as unknown as {
      data: Record<string, unknown>;
    };
    expect(data).not.toHaveProperty("badge");
  });

  it("sets the prerequisites from Builds on, writing only what differs", async () => {
    const buildsOn = (...ids: string[]) => ({
      "Builds on": { relation: ids.map((id) => ({ id })), has_more: false },
    });
    const payload = fakePayload([
      { id: 1, notionPageId: "aa-01", notionEditedAt: EDITED },
      {
        id: 2,
        notionPageId: "aa-02",
        notionEditedAt: EDITED,
        prerequisites: [1],
      },
      {
        id: 3,
        notionPageId: "aa-03",
        notionEditedAt: EDITED,
        prerequisites: [1],
      },
      {
        id: 4,
        notionPageId: "aa-04",
        notionEditedAt: EDITED,
        prerequisites: [2],
      },
    ]);
    const report = await run(payload, [
      notionPage("aa-01", "Dishwasher", buildsOn("not-synced")),
      notionPage("aa-02", "Closing", buildsOn("aa-01")),
      notionPage("aa-03", "Sound", buildsOn()),
      notionPage("aa-04", "Fire alarm"),
    ]);

    expect(report).toMatchObject({ ok: true, unchanged: 4, linked: 1 });
    expect(payload.update.mock.calls.map((call) => call[0])).toEqual([
      { collection: "skills", id: 3, data: { prerequisites: [] }, depth: 0 },
    ]);
  });

  it("copies the facts at the top and each section's photos", async () => {
    const payload = fakePayload();
    await run(
      payload,
      [notionPage("p1", "Dishwasher")],
      [
        {
          type: "paragraph",
          paragraph: {
            rich_text: [
              { plain_text: "For:", annotations: { bold: true } },
              { plain_text: " staff and volunteers." },
            ],
          },
        } as NotionBlock,
        {
          type: "heading_2",
          heading_2: { rich_text: [{ plain_text: "Step 1. Start up" }] },
        } as NotionBlock,
        {
          type: "image",
          id: "6008f154-9962-8266-b6e0-012db820265a",
          image: {
            type: "file",
            file: { url: "https://file.notion.so/x" },
            caption: [{ plain_text: "All parts in place" }],
          },
        } as NotionBlock,
      ],
    );

    const { data } = payload.create.mock.calls[0][0] as unknown as {
      data: Record<string, unknown>;
    };
    expect(data).toMatchObject({
      description: null,
      facts: [{ label: "For", value: "staff and volunteers." }],
      steps: [
        {
          title: "Step 1. Start up",
          body: null,
          photos: [
            {
              notionBlockId: "6008f154-9962-8266-b6e0-012db820265a",
              url: null,
              caption: "All parts in place",
            },
          ],
        },
      ],
    });
  });
});

describe("matchLocations", () => {
  const byName = new Map([["sering west", 8]]);

  it("finds a location by its title, however it is typed", () => {
    expect(matchLocations([" Sering West"], byName)).toEqual({
      ids: [8],
      unknown: [],
    });
  });

  it("names what the scheduler does not have", () => {
    expect(matchLocations(["Sering West", "Elsewhere"], byName)).toEqual({
      ids: [8],
      unknown: ["Elsewhere"],
    });
  });
});
