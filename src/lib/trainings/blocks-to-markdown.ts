import type { NotionBlock } from "@/lib/notion";
import {
  type RichSpan,
  richTextToMarkdown,
  safeHref,
} from "./rich-text-to-markdown";

type BlockContent = {
  rich_text?: RichSpan[];
  caption?: RichSpan[];
  type?: string;
  external?: { url?: string };
  url?: string;
  checked?: boolean;
  icon?: { emoji?: string };
  expression?: string;
  title?: string;
  page_id?: string;
  database_id?: string;
  cells?: RichSpan[][];
};

export type TrainingPhoto = {
  notionBlockId: string | null;
  url: string | null;
  caption: string;
};

// Without photos, images stay in the markdown.
type Context = { warnings: string[]; photos?: TrainingPhoto[] };

const FILE_LABELS: Record<string, string> = {
  video: "🎬 Video",
  file: "📎 File",
  pdf: "📄 PDF",
  audio: "🔊 Recording",
};

const content = (block: NotionBlock) =>
  (block as unknown as Record<string, BlockContent>)[block.type];

export const plainText = (block: NotionBlock) =>
  (content(block).rich_text ?? []).map((span) => span.plain_text).join("");

const richText = (block: NotionBlock) =>
  richTextToMarkdown(content(block).rich_text);

const caption = (block: NotionBlock) =>
  richTextToMarkdown(content(block).caption);

// Only linked files are kept: Notion's own addresses expire within the hour.
const externalUrl = (block: NotionBlock) => {
  const { type, external, url } = content(block);
  if (type === "external") return safeHref(external?.url);
  return safeHref(url);
};

const prefixLines = (markdown: string, prefix: string) =>
  markdown
    .split("\n")
    .map((line) => prefix + line)
    .join("\n");

const notionLink = (id: string) =>
  `https://www.notion.so/${id.replace(/-/g, "")}`;

const cellToMarkdown = (cell: RichSpan[]) =>
  richTextToMarkdown(cell).replace(/\|/g, "\\|").replace(/\n/g, " ") || " ";

const tableToMarkdown = (children: NotionBlock[], indent: string) => {
  const rows = children
    .filter((row) => row.type === "table_row")
    .map((row) => {
      const { cells = [] } = content(row);
      return cells.map(cellToMarkdown);
    });
  if (rows.length === 0) return null;

  const width = Math.max(...rows.map((row) => row.length));
  const line = (row: string[]) =>
    `${indent}| ${[...row, ...Array(width - row.length).fill(" ")].join(" | ")} |`;

  return [
    line(rows[0]),
    `${indent}|${" --- |".repeat(width)}`,
    ...rows.slice(1).map(line),
  ].join("\n");
};

const quoteToMarkdown = (
  block: NotionBlock,
  context: Context,
  indent: string,
) => {
  const emoji = block.type === "callout" && content(block).icon?.emoji;
  const text = (emoji ? `${emoji} ` : "") + richText(block);
  if (!block._children?.length) return prefixLines(text, `${indent}> `);

  const inner = blocksToMarkdown(block._children, context, "");
  return prefixLines(`${text}\n\n${inner}`, `${indent}> `);
};

const imageToMarkdown = (
  block: NotionBlock,
  context: Context,
  indent: string,
) => {
  const url = externalUrl(block);
  const text = caption(block);

  if (context.photos && content(block).type === "file" && block.id) {
    context.photos.push({ notionBlockId: block.id, url: null, caption: text });
    return null;
  }
  if (context.photos && url) {
    context.photos.push({ notionBlockId: null, url, caption: text });
    return null;
  }

  if (url) return `${indent}![${text || "Photo"}](${url})`;
  if (text) return `${indent}*📷 Photo in the Notion page: ${text}*`;
  return `${indent}*📷 Photo in the Notion page*`;
};

const fileToMarkdown = (block: NotionBlock, indent: string) => {
  const url = externalUrl(block);
  const text = caption(block);
  const label = FILE_LABELS[block.type];
  const suffix = text ? `: ${text}` : "";

  if (url) return `${indent}[${label}${suffix}](${url})`;
  return `${indent}*${label} in the Notion page${suffix}*`;
};

const linkToMarkdown = (block: NotionBlock, indent: string) => {
  const url = externalUrl(block);
  if (!url) return null;
  return `${indent}🔗 [${caption(block) || url}](${url})`;
};

const childPageToMarkdown = (block: NotionBlock, indent: string) => {
  const name = content(block).title || "Untitled";
  if (!block.id) return `${indent}📄 ${name}`;
  return `${indent}📄 [${name}](${notionLink(block.id)})`;
};

const pageLinkToMarkdown = (block: NotionBlock, indent: string) => {
  const id = content(block).page_id || content(block).database_id;
  if (!id) return null;
  return `${indent}📄 [Linked Notion page](${notionLink(id)})`;
};

// Headings become `### ` so text inside a section can never start a new one.
const blockToMarkdown = (
  block: NotionBlock,
  context: Context,
  indent: string,
): string | null => {
  const children = block._children ?? [];
  const withChildren = (line: string, childIndent = indent) => {
    if (children.length === 0) return line;
    return `${line}\n${blocksToMarkdown(children, context, childIndent)}`;
  };

  switch (block.type) {
    case "paragraph":
      return withChildren(indent + richText(block));
    case "bulleted_list_item":
      return withChildren(`${indent}- ${richText(block)}`, `${indent}  `);
    case "numbered_list_item":
      return withChildren(`${indent}1. ${richText(block)}`, `${indent}  `);
    case "to_do": {
      const box = content(block).checked ? "[x]" : "[ ]";
      return withChildren(
        `${indent}- ${box} ${richText(block)}`,
        `${indent}  `,
      );
    }
    case "heading_1":
    case "heading_2":
    case "heading_3":
    case "toggle":
      return withChildren(`${indent}### ${plainText(block)}`);
    case "quote":
    case "callout":
      return quoteToMarkdown(block, context, indent);
    case "code": {
      const code = plainText(block).replace(/```/g, "'''");
      return `${indent}\`\`\`\n${prefixLines(code, indent)}\n${indent}\`\`\``;
    }
    case "equation": {
      const { expression = "" } = content(block);
      return `${indent}\`${expression.replace(/`/g, "'")}\``;
    }
    case "divider":
      return "---";
    case "table":
      return tableToMarkdown(children, indent);
    case "image":
      return imageToMarkdown(block, context, indent);
    case "video":
    case "file":
    case "pdf":
    case "audio":
      return fileToMarkdown(block, indent);
    case "bookmark":
    case "embed":
    case "link_preview":
      return linkToMarkdown(block, indent);
    case "child_page":
    case "child_database":
      return childPageToMarkdown(block, indent);
    case "link_to_page":
      return pageLinkToMarkdown(block, indent);
    case "column_list":
    case "column":
    case "synced_block":
      return blocksToMarkdown(children, context, indent) || null;
    case "table_of_contents":
    case "breadcrumb":
      return null;
    default:
      context.warnings.push(`unsupported block: ${block.type}`);
      return null;
  }
};

const isListItem = (part: string) => /^\s*(- |1\. )/.test(part);

export const blocksToMarkdown = (
  blocks: NotionBlock[],
  context: Context,
  indent = "",
) => {
  const parts = blocks
    .map((block) => blockToMarkdown(block, context, indent))
    .filter((part) => part !== null);

  return parts
    .map((part, i) => {
      if (i === 0) return part;
      if (isListItem(parts[i - 1]) && isListItem(part)) return `\n${part}`;
      return `\n\n${part}`;
    })
    .join("");
};
