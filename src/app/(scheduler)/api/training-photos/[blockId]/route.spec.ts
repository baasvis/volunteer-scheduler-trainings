import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetUser = mock();
const mockCount = mock();
const mockFetch = mock();
const realFetch = globalThis.fetch;

mock.module("payload", () => ({
  getPayload: mock(async () => ({ count: mockCount })),
}));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));

const { GET } = await import("./route");

const PHOTO = "https://prod-files-secure.s3.us-west-2.amazonaws.com/a/b.jpg";
let block = 0;
const call = (
  blockId = `6008f154-9962-8266-b6e0-${String(++block).padStart(12, "0")}`,
) =>
  GET(new Request(`http://localhost/api/training-photos/${blockId}`), {
    params: Promise.resolve({ blockId }),
  });

describe("GET /api/training-photos/[blockId]", () => {
  beforeEach(() => {
    for (const fn of [mockGetUser, mockCount, mockFetch]) fn.mockReset();
    process.env.NOTION_TOKEN = "t";
    process.env.NOTION_TRAININGS_DATA_SOURCE_ID = "d";
    globalThis.fetch = mockFetch as unknown as typeof fetch;
    mockGetUser.mockResolvedValue({ user: { id: 1 } });
    mockCount.mockResolvedValue({ totalDocs: 1 });
    mockFetch.mockResolvedValue(
      Response.json({
        type: "image",
        image: {
          type: "file",
          file: { url: PHOTO, expiry_time: "2099-01-01T00:00:00Z" },
        },
      }),
    );
  });

  afterAll(() => {
    globalThis.fetch = realFetch;
    delete process.env.NOTION_TOKEN;
    delete process.env.NOTION_TRAININGS_DATA_SOURCE_ID;
  });

  it("needs a signed-in user", async () => {
    mockGetUser.mockResolvedValue({ user: null });
    expect((await call()).status).toBe(401);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("answers 400 for something that is not a Notion id", async () => {
    expect((await call("..%2Fusers")).status).toBe(400);
    expect(mockCount).not.toHaveBeenCalled();
  });

  it("sends the browser on to the photo's current address", async () => {
    const response = await call();
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe(PHOTO);
  });

  it("answers 404 for a block that is no training's photo", async () => {
    mockCount.mockResolvedValue({ totalDocs: 0 });
    expect((await call()).status).toBe(404);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("answers 502 when Notion can't be asked", async () => {
    mockFetch.mockResolvedValue(Response.json({}, { status: 500 }));
    expect((await call()).status).toBe(502);
  });
});
