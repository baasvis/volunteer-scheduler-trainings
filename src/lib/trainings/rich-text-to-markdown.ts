export type RichSpan = {
  plain_text: string;
  href?: string | null;
  annotations?: {
    bold?: boolean;
    italic?: boolean;
    code?: boolean;
    strikethrough?: boolean;
  };
};

const MARKS = [
  ["bold", "**"],
  ["italic", "*"],
  ["strikethrough", "~~"],
] as const;

const splitSpace = (text: string) => {
  const start = text.length - text.trimStart().length;
  const end = text.trimEnd().length;
  return [text.slice(0, start), text.slice(start, end), text.slice(end)];
};

// Only http(s) and mailto links are kept, so no javascript: link is stored.
export const safeHref = (href: string | null | undefined) => {
  if (!href) return null;

  const trimmed = href.trim();
  // A link to another page in the same workspace arrives as "/<id>".
  if (/^\/[0-9a-f]{32}/i.test(trimmed)) {
    return `https://www.notion.so${trimmed}`;
  }
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
  return null;
};

// Notion splits text wherever a mark changes; wrapping each span printed "****".
const marksToMarkdown = (spans: RichSpan[]) => {
  let out = "";
  let pendingSpace = "";
  const open: string[] = [];
  const closeFrom = (index: number) => {
    for (let i = open.length - 1; i >= index; i--) out += open[i];
    open.length = index;
  };

  for (const span of spans) {
    if (!span.plain_text.trim()) {
      pendingSpace += span.plain_text;
      continue;
    }

    const [lead, core, trail] = splitSpace(span.plain_text);
    const wanted: string[] = MARKS.filter(
      ([key]) => span.annotations?.[key],
    ).map(([, marker]) => marker);

    const firstUnwanted = open.findIndex((marker) => !wanted.includes(marker));
    if (firstUnwanted >= 0) closeFrom(firstUnwanted);

    out += pendingSpace + lead;
    for (const marker of wanted.filter((marker) => !open.includes(marker))) {
      open.push(marker);
      out += marker;
    }
    out += span.annotations?.code ? `\`${core.replace(/`/g, "'")}\`` : core;
    pendingSpace = trail;
  }

  closeFrom(0);
  return out + pendingSpace;
};

const linkToMarkdown = (spans: RichSpan[], href: string | null) => {
  const markdown = marksToMarkdown(spans);
  if (!href) return markdown;

  const [lead, inner, trail] = splitSpace(markdown);
  if (!inner) return markdown;

  return `${lead}[${inner}](${href.replace(/\)/g, "%29").replace(/ /g, "%20")})${trail}`;
};

export const richTextToMarkdown = (spans: RichSpan[] = []) => {
  const runs: { href: string | null; spans: RichSpan[] }[] = [];

  for (const span of spans.filter((span) => span.plain_text)) {
    const href = safeHref(span.href);
    const last = runs.at(-1);
    if (last?.href === href) {
      last.spans.push(span);
      continue;
    }
    runs.push({ href, spans: [span] });
  }

  return runs.map((run) => linkToMarkdown(run.spans, run.href)).join("");
};
