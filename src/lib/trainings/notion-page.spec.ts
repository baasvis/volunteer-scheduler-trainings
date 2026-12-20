import { describe, expect, it } from "bun:test";
import type { NotionPage } from "@/lib/notion";
import { isLive, pageBuildsOn, pageFields, pageTitle } from "./notion-page";

const page = (
  properties: NotionPage["properties"],
  extra: Partial<NotionPage> = {},
) => ({
  id: "p1",
  last_edited_time: "2026-11-20T10:00:00.000Z",
  properties,
  ...extra,
});

describe("pageTitle", () => {
  it("joins and trims the name", () => {
    const name = { title: [{ plain_text: "Dish" }, { plain_text: "washer " }] };
    expect(pageTitle(page({ Name: name }))).toBe("Dishwasher");
    expect(pageTitle(page({}))).toBe("");
  });
});

describe("isLive", () => {
  it("leaves out archived and binned pages", () => {
    expect(isLive(page({}))).toBe(true);
    expect(isLive(page({}, { archived: true }))).toBe(false);
    expect(isLive(page({}, { in_trash: true }))).toBe(false);
  });
});

describe("pageBuildsOn", () => {
  it("is null when the field is missing or cut short", () => {
    expect(
      pageBuildsOn(
        page({ "Builds on": { relation: [{ id: "a" }], has_more: false } }),
      ),
    ).toEqual(["a"]);
    expect(pageBuildsOn(page({}))).toBeNull();
    expect(
      pageBuildsOn(page({ "Builds on": { relation: [], has_more: true } })),
    ).toBeNull();
  });
});

describe("pageFields", () => {
  it("reads the page's fields", () => {
    const fields = pageFields(
      page(
        {
          Goal: { rich_text: [{ plain_text: "Run the pit alone." }] },
          Length: { select: { name: "Long · 1–2 h" } },
          Type: { select: { name: "practical" } },
          Active: { checkbox: false },
          Section: {
            multi_select: [
              { name: "The space" },
              { name: "Food prep" },
              { name: "Garden" },
            ],
          },
          Location: {
            multi_select: [{ name: "Sering West" }, { name: "Elsewhere" }],
          },
          "Sort order": { number: 6 },
        },
        { icon: { type: "emoji", emoji: "👋🏽" } },
      ),
    );
    expect(fields).toEqual({
      active: false,
      sections: ["the-space", "food-prep"],
      sortOrder: 6,
      badge: "bell",
      notionPageId: "p1",
      notionEditedAt: "2026-11-20T10:00:00.000Z",
      goal: "Run the pit alone.",
      length: "long",
      trainingType: "practical",
    });
  });

  it("copes with missing and unknown fields", () => {
    const fields = pageFields(
      page(
        {
          Length: { select: { name: "Other" } },
          Type: { select: { name: "other" } },
        },
        { icon: { type: "emoji", emoji: "🦄" } },
      ),
    );
    expect(fields).toEqual({
      active: true,
      sections: [],
      sortOrder: null,
      notionPageId: "p1",
      notionEditedAt: "2026-11-20T10:00:00.000Z",
      goal: null,
      length: null,
      trainingType: null,
    });
  });
});
