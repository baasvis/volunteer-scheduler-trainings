import { markForEmoji } from "@/lib/engagement/marks";
import type { NotionPage } from "@/lib/notion";
import type { Skill } from "@/payload-types";
import { TRAINING_SECTIONS } from "./sections";

// Notion's option names start with "Short" or "Long" and go on with the duration
const LENGTHS: Record<string, Skill["length"]> = {
  short: "short",
  long: "long",
};

const TYPES: Record<string, Skill["trainingType"]> = {
  "on shift": "on-shift",
  practical: "practical",
  "sit-down": "sit-down",
};

const text = (spans: { plain_text: string }[] = []) =>
  spans
    .map((span) => span.plain_text)
    .join("")
    .trim();

const selected = (page: NotionPage, property: string) =>
  page.properties[property]?.select?.name ?? "";

export const isLive = (page: NotionPage) => !page.archived && !page.in_trash;

export const pageTitle = (page: NotionPage) =>
  text(page.properties.Name?.title);

// Null when Notion cut the list short, so the sync leaves the prerequisites alone.
export const pageBuildsOn = (page: NotionPage) => {
  const field = page.properties["Builds on"];
  if (!field?.relation || field.has_more) return null;
  return field.relation.map((item) => item.id);
};

const optionNames = (page: NotionPage, property: string) =>
  (page.properties[property]?.multi_select ?? []).map((option) => option.name);

export const pageLocationNames = (page: NotionPage) =>
  optionNames(page, "Location");

export const pageFields = (page: NotionPage) => {
  const badge = page.icon?.emoji && markForEmoji(page.icon.emoji);

  return {
    active: page.properties.Active?.checkbox ?? true,
    sections: optionNames(page, "Section")
      .map((name) => TRAINING_SECTIONS.find((item) => item.label === name))
      .filter((item) => item !== undefined)
      .map((item) => item.value),
    sortOrder: page.properties["Sort order"]?.number ?? null,
    ...(badge ? { badge } : {}),
    notionPageId: page.id,
    notionEditedAt: page.last_edited_time,
    goal: text(page.properties.Goal?.rich_text) || null,
    length:
      LENGTHS[selected(page, "Length").split(" ")[0].toLowerCase()] ?? null,
    trainingType: TYPES[selected(page, "Type")] ?? null,
  };
};
