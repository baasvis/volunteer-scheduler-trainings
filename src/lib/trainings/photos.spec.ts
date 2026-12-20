import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  mock,
  setSystemTime,
} from "bun:test";
import type { Payload } from "payload";
import { trainingPhoto } from "./photos";

const BLOCK = "6008f154-9962-8266-b6e0-012db820265a";
const NOW = Date.parse("2026-12-09T12:00:00Z");
const realFetch = globalThis.fetch;

const fetchMock = mock(async () =>
  Response.json({
    type: "image",
    image: {
      type: "file",
      file: {
        url: "https://file.notion.so/a.jpg",
        expiry_time: new Date(NOW + 60 * 60_000).toISOString(),
      },
    },
  }),
);
const payload = {
  count: mock(async () => ({ totalDocs: 1 })),
} as unknown as Payload;

describe("trainingPhoto", () => {
  beforeEach(() => {
    fetchMock.mockClear();
    process.env.NOTION_TOKEN = "t";
    process.env.NOTION_TRAININGS_DATA_SOURCE_ID = "d";
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    setSystemTime(NOW);
  });

  afterAll(() => {
    globalThis.fetch = realFetch;
    setSystemTime();
    delete process.env.NOTION_TOKEN;
    delete process.env.NOTION_TRAININGS_DATA_SOURCE_ID;
  });

  it("reuses an address until shortly before it expires", async () => {
    expect(await trainingPhoto(payload, BLOCK)).toEqual({
      url: "https://file.notion.so/a.jpg",
      maxAge: 55 * 60,
    });
    setSystemTime(NOW + 30 * 60_000);
    expect(await trainingPhoto(payload, BLOCK)).toMatchObject({
      maxAge: 25 * 60,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    setSystemTime(NOW + 58 * 60_000);
    await trainingPhoto(payload, BLOCK);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks Notion for at most three photos at once", async () => {
    let open = 0;
    let most = 0;
    fetchMock.mockImplementation(async () => {
      open++;
      most = Math.max(most, open);
      await new Promise((resolve) => setTimeout(resolve, 5));
      open--;
      return Response.json({
        type: "image",
        image: {
          type: "file",
          file: {
            url: "https://file.notion.so/b.jpg",
            expiry_time: new Date(NOW + 60 * 60_000).toISOString(),
          },
        },
      });
    });
    const blocks = Array.from(
      { length: 6 },
      (_, i) => `6008f154-9962-8266-b6e0-012db82026${i}b`,
    );

    await Promise.all(blocks.map((block) => trainingPhoto(payload, block)));

    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(most).toBe(3);
  });
});
