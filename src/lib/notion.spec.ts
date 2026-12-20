import { afterAll, describe, expect, it, mock } from "bun:test";
import { fetchPageBlocks, isNotionFileUrl, notionSettings } from "./notion";

const realFetch = globalThis.fetch;
const settings = { token: "t", dataSourceId: "d" };

const fakeNotion = (children: (blockId: string) => object[]) => {
  const fetchMock = mock(async (url: string) =>
    Response.json({
      results: children(new URL(url).pathname.split("/")[3]),
      has_more: false,
      next_cursor: null,
    }),
  );
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
};

afterAll(() => {
  globalThis.fetch = realFetch;
});

describe("notionSettings", () => {
  it("is off unless both settings are there", () => {
    process.env.NOTION_TOKEN = "x";
    delete process.env.NOTION_TRAININGS_DATA_SOURCE_ID;
    expect(notionSettings()).toBeNull();

    process.env.NOTION_TRAININGS_DATA_SOURCE_ID = "y";
    expect(notionSettings()).toEqual({ token: "x", dataSourceId: "y" });

    delete process.env.NOTION_TOKEN;
    delete process.env.NOTION_TRAININGS_DATA_SOURCE_ID;
  });
});

describe("fetchPageBlocks", () => {
  it("attaches nested children", async () => {
    const children: Record<string, object[]> = {
      page: [{ type: "toggle", id: "t", has_children: true }],
      t: [{ type: "paragraph", id: "p" }],
    };
    fakeNotion((id) => children[id]);
    const blocks = await fetchPageBlocks(settings, "page", []);
    expect(blocks[0]._children).toEqual([{ type: "paragraph", id: "p" }]);
  });

  it("stops at the depth limit and says so", async () => {
    const fetchMock = fakeNotion((id) => [
      { type: "toggle", id: `${id}-child`, has_children: true },
    ]);
    const warnings: string[] = [];
    await fetchPageBlocks(settings, "page", warnings);
    expect(fetchMock).toHaveBeenCalledTimes(9);
    expect(warnings).toHaveLength(1);
  });
});

describe("isNotionFileUrl", () => {
  it("only accepts Notion's own file addresses", () => {
    expect(
      isNotionFileUrl(
        "https://prod-files-secure.s3.us-west-2.amazonaws.com/a/b.jpg?X-Amz=1",
      ),
    ).toBe(true);
    expect(isNotionFileUrl("https://file.notion.so/f/a.jpg")).toBe(true);
    expect(isNotionFileUrl("https://evil.example.org/a.jpg")).toBe(false);
    expect(isNotionFileUrl("https://my-bucket.s3.amazonaws.com/a.jpg")).toBe(
      false,
    );
    expect(isNotionFileUrl("http://file.notion.so/a.jpg")).toBe(false);
    expect(isNotionFileUrl("not a url")).toBe(false);
  });
});
