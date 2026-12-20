import {
  convertMarkdownToLexical,
  editorConfigFactory,
  type SanitizedServerEditorConfig,
} from "@payloadcms/richtext-lexical";
import type { Payload, PayloadRequest } from "payload";
import { SKILL_TEXT_LIMITS as max } from "@/collections/skills/limits";
import { FALLBACK_MARK } from "@/lib/engagement/marks";
import { logger } from "@/lib/logger";
import {
  fetchPageBlocks,
  listTrainingPages,
  type NotionPage,
  notionSettings,
} from "@/lib/notion";
import { relationIds } from "@/lib/relations";
import type { Skill } from "@/payload-types";
import { blocksToTraining } from "./blocks-to-training";
import {
  isLive,
  pageBuildsOn,
  pageFields,
  pageLocationNames,
  pageTitle,
} from "./notion-page";

const normalise = (name: string) => name.trim().toLowerCase();

// Notion's "Location" names against the scheduler's own locations, by title
export const matchLocations = (
  names: string[],
  byName: Map<string, number>,
) => ({
  ids: names
    .map((name) => byName.get(normalise(name)))
    .filter((id) => id !== undefined),
  unknown: names.filter((name) => !byName.has(normalise(name))),
});

const trainingFields = (
  training: ReturnType<typeof blocksToTraining>,
  editorConfig: SanitizedServerEditorConfig,
) => ({
  description: training.intro
    ? convertMarkdownToLexical({ editorConfig, markdown: training.intro })
    : null,
  facts: training.facts.map((fact) => ({
    label: fact.label.slice(0, max.label),
    value: fact.value.slice(0, max.value),
  })),
  steps: training.steps.map((step) => ({
    title: step.title.slice(0, max.title),
    body: step.markdown
      ? convertMarkdownToLexical({ editorConfig, markdown: step.markdown })
      : null,
    photos: step.photos.map((photo) => ({
      ...photo,
      caption: photo.caption.slice(0, max.caption),
    })),
  })),
});

// Never deletes a skill, since volunteers may hold it; a page that leaves the
// list only hides its training.
export const syncTrainingsFromNotion = async (
  payload: Payload,
  req?: PayloadRequest,
) => {
  const settings = notionSettings();

  if (!settings) {
    return {
      ok: false as const,
      reason:
        "Notion is not set up: NOTION_TOKEN and NOTION_TRAININGS_DATA_SOURCE_ID are needed",
    };
  }

  const pages = (await listTrainingPages(settings)).filter(isLive);

  const existing = await payload.find({
    collection: "skills",
    where: { notionPageId: { exists: true } },
    pagination: false,
    depth: 0,
    select: {
      notionPageId: true,
      notionEditedAt: true,
      active: true,
      prerequisites: true,
      locations: true,
    },
    req,
  });
  const byPage = new Map(existing.docs.map((doc) => [doc.notionPageId, doc]));

  // Notion's "Location" names are matched to the scheduler's own locations
  const locations = await payload.find({
    collection: "locations",
    pagination: false,
    depth: 0,
    select: { title: true },
    req,
  });
  const locationByName = new Map(
    locations.docs.map((location) => [normalise(location.title), location.id]),
  );

  let editorConfig: SanitizedServerEditorConfig | undefined;

  const report = {
    ok: true as const,
    created: 0,
    updated: 0,
    unchanged: 0,
    hidden: 0,
    linked: 0,
    skipped: [] as { title: string; reason: string }[],
    warnings: [] as { title: string; warnings: string[] }[],
  };

  for (const page of pages) {
    const title = pageTitle(page);
    const known = byPage.get(page.id);

    if (!title) {
      report.skipped.push({
        title: "(no name)",
        reason: "the page has no name",
      });
      continue;
    }

    const matched = matchLocations(pageLocationNames(page), locationByName);
    const warnings = matched.unknown.map(
      (name) => `No location in the scheduler is called ${name}`,
    );

    // Unedited in Notion, but hidden meanwhile or a location added here: copy it again
    if (
      known?.notionEditedAt &&
      new Date(known.notionEditedAt).getTime() ===
        new Date(page.last_edited_time).getTime() &&
      (known.active ?? true) === pageFields(page).active &&
      relationIds(known.locations).join() === matched.ids.join()
    ) {
      if (warnings.length > 0) report.warnings.push({ title, warnings });
      report.unchanged++;
      continue;
    }

    try {
      const training = blocksToTraining(
        await fetchPageBlocks(settings, page.id, warnings),
      );
      warnings.push(...training.warnings);

      if (warnings.length > 0) report.warnings.push({ title, warnings });

      editorConfig ??= await editorConfigFactory.default({
        config: payload.config,
      });
      const data = {
        title,
        ...pageFields(page),
        locations: matched.ids,
        ...trainingFields(training, editorConfig),
      };

      if (known) {
        await payload.update({
          collection: "skills",
          id: known.id,
          data,
          depth: 0,
          req,
        });
        report.updated++;
        continue;
      }

      const created = await payload.create({
        collection: "skills",
        data: { badge: FALLBACK_MARK, ...data, inviteAfterShifts: 0 },
        depth: 0,
        req,
      });
      byPage.set(page.id, created);
      report.created++;
    } catch (err) {
      logger.error(
        { err, notionPageId: page.id },
        "Failed to sync training from Notion",
      );
      report.skipped.push({
        title,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }

  report.hidden = await hideMissing(payload, existing.docs, pages, req);
  report.linked = await linkPrerequisites(payload, pages, byPage, req);

  logger.info(
    {
      created: report.created,
      updated: report.updated,
      unchanged: report.unchanged,
      hidden: report.hidden,
      linked: report.linked,
      skipped: report.skipped.length,
    },
    "Trainings synced from Notion",
  );

  return report;
};

const hideMissing = async (
  payload: Payload,
  known: Pick<Skill, "id" | "notionPageId" | "active">[],
  pages: NotionPage[],
  req?: PayloadRequest,
) => {
  // An empty or broken read must never empty the list.
  if (pages.length === 0) return 0;

  const listed = new Set(pages.map((page) => page.id));
  const gone = known.filter(
    (doc) =>
      (doc.active ?? true) && doc.notionPageId && !listed.has(doc.notionPageId),
  );

  for (const doc of gone) {
    await payload.update({
      collection: "skills",
      id: doc.id,
      data: { active: false },
      depth: 0,
      req,
    });
  }

  return gone.length;
};

// Runs for unchanged pages too: a training that builds on a page synced later
// only finds its skill once that one exists.
const linkPrerequisites = async (
  payload: Payload,
  pages: NotionPage[],
  byPage: Map<string | null | undefined, Pick<Skill, "id" | "prerequisites">>,
  req?: PayloadRequest,
) => {
  let linked = 0;

  for (const page of pages) {
    const buildsOn = pageBuildsOn(page);
    const skill = byPage.get(page.id);
    if (!buildsOn || !skill) continue;

    const ids = buildsOn
      .map((pageId) => byPage.get(pageId)?.id)
      .filter((id) => id !== undefined);
    const wanted = [...new Set(ids)].filter((id) => id !== skill.id);
    const current = relationIds(skill.prerequisites);
    if (
      wanted.length === current.length &&
      wanted.every((id) => current.includes(id))
    ) {
      continue;
    }

    await payload.update({
      collection: "skills",
      id: skill.id,
      data: { prerequisites: wanted },
      depth: 0,
      req,
    });
    linked++;
  }

  return linked;
};
