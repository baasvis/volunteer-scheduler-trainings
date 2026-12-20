import type { NotionBlock } from "@/lib/notion";
import {
  blocksToMarkdown,
  plainText,
  type TrainingPhoto,
} from "./blocks-to-markdown";

// The colon is required, so a sentence that only starts in bold stays text.
const FACT_LINE = /^\*\*([^*\n]{1,40}?)(?::\*\*|\*\*:)\s+(\S.*)$/;

const splitFacts = (markdown: string) => {
  const facts: { label: string; value: string }[] = [];
  const rest: string[] = [];

  for (const line of markdown.split("\n")) {
    const match = FACT_LINE.exec(line.trim());
    if (match) {
      facts.push({ label: match[1].trim(), value: match[2].trim() });
    } else {
      rest.push(line);
    }
  }

  return { facts, rest: rest.join("\n").trim() };
};

export const blocksToTraining = (blocks: NotionBlock[]) => {
  const warnings: string[] = [];
  const intro: NotionBlock[] = [];
  const sections: { title: string; body: NotionBlock[] }[] = [];
  const sectionTypes = blocks.some((block) => block.type === "toggle")
    ? ["toggle"]
    : ["heading_1", "heading_2", "heading_3"];

  for (const block of blocks) {
    if (sectionTypes.includes(block.type)) {
      sections.push({
        title: plainText(block).trim() || "Untitled section",
        body: [...(block._children ?? [])],
      });
      continue;
    }

    if (sections.length === 0) {
      intro.push(block);
      continue;
    }

    sections[sections.length - 1].body.push(block);
  }

  const { facts, rest } = splitFacts(
    blocksToMarkdown(intro, { warnings }).trim(),
  );
  const steps = sections.map((section) => {
    const photos: TrainingPhoto[] = [];
    const markdown = blocksToMarkdown(section.body, { warnings, photos });
    return { title: section.title, markdown: markdown.trim(), photos };
  });

  return { facts, intro: rest, steps, warnings };
};
