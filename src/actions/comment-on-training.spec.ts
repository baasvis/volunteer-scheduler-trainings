import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  mock,
  setSystemTime,
} from "bun:test";

const mockGetUser = mock();
const mockFindByID = mock();
const mockFetch = mock();
const realFetch = globalThis.fetch;

mock.module("payload", () => ({
  getPayload: async () => ({ findByID: mockFindByID }),
}));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));

const { commentOnTraining } = await import("./comment-on-training");

const PAGE = "42b8f154-9962-8183-9525-e93e6a3beb82";

const sentText = () =>
  JSON.parse(mockFetch.mock.calls[0][1].body).rich_text[0].text.content;

describe("commentOnTraining", () => {
  beforeEach(() => {
    for (const fn of [mockGetUser, mockFindByID, mockFetch]) fn.mockReset();
    setSystemTime(Date.now() + 120_000);
    process.env.NOTION_TOKEN = "t";
    process.env.NOTION_TRAININGS_DATA_SOURCE_ID = PAGE;
    globalThis.fetch = mockFetch as unknown as typeof fetch;
    mockGetUser.mockResolvedValue({ user: { id: 7, preferredName: "Sam" } });
    mockFindByID.mockResolvedValue({ notionPageId: PAGE });
    mockFetch.mockResolvedValue(Response.json({ object: "comment" }));
  });

  afterAll(() => {
    globalThis.fetch = realFetch;
    setSystemTime();
    delete process.env.NOTION_TOKEN;
    delete process.env.NOTION_TRAININGS_DATA_SOURCE_ID;
  });

  it("sends the text to the training's Notion page, with the name", async () => {
    const result = await commentOnTraining({
      skillId: 3,
      text: "  Step 6: the soap moved.  ",
    });
    expect(result).toEqual({ success: true });
    expect(mockFetch.mock.calls[0][0]).toBe(
      "https://api.notion.com/v1/comments",
    );
    expect(sentText()).toBe("Sam: Step 6: the soap moved.");
  });

  it("needs a signed-in user", async () => {
    mockGetUser.mockResolvedValue({ user: null });
    const result = await commentOnTraining({ skillId: 3, text: "Hi" });
    expect(result.success).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("sends nothing where comments are switched off", async () => {
    process.env.TRAINING_COMMENTS = "off";
    const result = await commentOnTraining({ skillId: 1, text: "Hello" });
    delete process.env.TRAINING_COMMENTS;

    expect(result).toEqual({
      success: false,
      message: "Comments are switched off here.",
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("refuses an empty comment", async () => {
    const result = await commentOnTraining({ skillId: 3, text: "   " });
    expect(result.success).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("refuses a skill without a Notion page", async () => {
    mockFindByID.mockResolvedValue({ notionPageId: null });
    const result = await commentOnTraining({ skillId: 3, text: "Hi" });
    expect(result.success).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("says so when Notion refuses, without Notion's words", async () => {
    mockFetch.mockResolvedValue(
      Response.json({ code: "restricted_resource" }, { status: 403 }),
    );
    const result = await commentOnTraining({ skillId: 3, text: "Hi" });
    expect(result).toEqual({
      success: false,
      message: "It could not be sent. Please tell a staff member instead.",
    });
  });

  it("lets one account send a comment once a minute", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 8, preferredName: "Mo" } });
    await commentOnTraining({ skillId: 3, text: "First" });

    const result = await commentOnTraining({ skillId: 3, text: "Second" });

    expect(result.success).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
