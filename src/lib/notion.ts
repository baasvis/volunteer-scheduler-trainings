import { switchedOff } from "@/lib/switched-off";

const API = "https://api.notion.com/v1";
// Stops one deeply nested page from turning a sync into hundreds of requests.
const MAX_BLOCK_DEPTH = 8;

type NotionSettings = { token: string; dataSourceId: string };

// Notion allows about three requests a second; more at once only meet its rate limit.
const MAX_PARALLEL_REQUESTS = 3;
let running = 0;
const waiting: (() => void)[] = [];

const acquire = async () => {
  if (running < MAX_PARALLEL_REQUESTS) {
    running++;
    return;
  }
  await new Promise<void>((resolve) => waiting.push(resolve));
};

// Hands the slot straight to the next request in line
const release = () => {
  const next = waiting.shift();
  if (next) {
    next();
  } else {
    running--;
  }
};

export type NotionPage = {
  id: string;
  last_edited_time: string;
  archived?: boolean;
  in_trash?: boolean;
  icon?: { type: string; emoji?: string } | null;
  properties: Record<
    string,
    {
      title?: { plain_text: string }[];
      rich_text?: { plain_text: string }[];
      select?: { name: string } | null;
      multi_select?: { name: string }[];
      relation?: { id: string }[];
      has_more?: boolean;
      number?: number | null;
      checkbox?: boolean;
    }
  >;
};

export type NotionBlock = {
  type: string;
  id?: string;
  has_children?: boolean;
  _children?: NotionBlock[];
};

type List<T> = {
  results: T[];
  has_more: boolean;
  next_cursor: string | null;
};

export const notionSettings = () => {
  const token = process.env.NOTION_TOKEN?.trim();
  const dataSourceId = process.env.NOTION_TRAININGS_DATA_SOURCE_ID?.trim();
  if (!token || !dataSourceId) return null;
  return { token, dataSourceId };
};

// A demo copy turns the comment box off, so visitors don't write into the real pages
export const commentsOn = () => !switchedOff(process.env.TRAINING_COMMENTS);

const request = async <T>(
  settings: NotionSettings,
  path: string,
  body?: object,
  { retries = 2, timeout = 15_000 } = {},
): Promise<T> => {
  await acquire();
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${settings.token}`,
      "Notion-Version": "2025-09-03",
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  }).finally(release);

  if (response.status === 429 && retries > 0) {
    const seconds = Number(response.headers.get("Retry-After")) || 1;
    await new Promise((resolve) =>
      setTimeout(resolve, Math.min(seconds, 10) * 1000),
    );
    return request(settings, path, body, { retries: retries - 1, timeout });
  }

  if (!response.ok) {
    const { code = "" }: { code?: string } = await response
      .json()
      .catch(() => ({}));
    throw new Error(
      `Notion refused the request: ${response.status} ${code}`.trim(),
    );
  }

  return (await response.json()) as T;
};

const listAll = async <T>(next: (cursor?: string) => Promise<List<T>>) => {
  const results: T[] = [];
  let list = await next();
  results.push(...list.results);

  while (list.has_more && list.next_cursor) {
    list = await next(list.next_cursor);
    results.push(...list.results);
  }

  return results;
};

export const listTrainingPages = (settings: NotionSettings) =>
  listAll((cursor) =>
    request<List<NotionPage>>(
      settings,
      `/data_sources/${settings.dataSourceId}/query`,
      { page_size: 100, start_cursor: cursor },
    ),
  );

export const fetchPageBlocks = async (
  settings: NotionSettings,
  pageId: string,
  warnings: string[],
  depth = 0,
) => {
  const blocks = await listAll((cursor) => {
    const query = new URLSearchParams({ page_size: "100" });
    if (cursor) query.set("start_cursor", cursor);
    return request<List<NotionBlock>>(
      settings,
      `/blocks/${pageId}/children?${query}`,
    );
  });

  for (const block of blocks) {
    if (!block.has_children || !block.id) continue;

    if (depth === MAX_BLOCK_DEPTH) {
      warnings.push(
        `nested too deep under a ${block.type}; some content was not imported`,
      );
      continue;
    }

    block._children = await fetchPageBlocks(
      settings,
      block.id,
      warnings,
      depth + 1,
    );
  }

  return blocks;
};

// The photo route redirects the browser here, so only Notion's own hosts pass.
export const isNotionFileUrl = (url: string) => {
  const parsed = URL.parse(url);
  if (parsed?.protocol !== "https:") return false;

  return (
    parsed.hostname === "file.notion.so" ||
    /^prod-files-secure\.s3[.-][a-z0-9-]*\.?amazonaws\.com$/.test(
      parsed.hostname,
    )
  );
};

export const fetchPhotoUrl = async (
  settings: NotionSettings,
  blockId: string,
) => {
  const block = await request<{
    type: string;
    image?: { file?: { url: string; expiry_time: string } };
  }>(settings, `/blocks/${blockId}`);

  const file = block.image?.file;
  if (block.type !== "image" || !file || !isNotionFileUrl(file.url)) {
    return null;
  }

  return { url: file.url, expiresAt: Date.parse(file.expiry_time) };
};

export const addPageComment = (
  settings: NotionSettings,
  pageId: string,
  text: string,
) =>
  // A volunteer is waiting for this one, so no retries and a shorter wait
  request(
    settings,
    "/comments",
    {
      parent: { page_id: pageId },
      rich_text: [{ type: "text", text: { content: text } }],
    },
    { retries: 0, timeout: 5_000 },
  );
