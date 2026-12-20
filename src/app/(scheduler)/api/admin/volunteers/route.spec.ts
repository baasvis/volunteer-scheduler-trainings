import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetUser = mock();
const mockLoadEngagement = mock();

mock.module("payload", () => ({ getPayload: async () => ({}) }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));
const load = await import("@/lib/engagement/load");
mock.module("@/lib/engagement/load", () => ({
  ...load,
  loadEngagement: mockLoadEngagement,
}));

const { GET } = await import("./route");

describe("GET /api/admin/volunteers", () => {
  beforeEach(() => {
    mockLoadEngagement.mockReset();
    mockLoadEngagement.mockResolvedValue({
      now: new Date("2026-12-10T12:00:00Z"),
      records: [],
      skills: [],
    });
    mockGetUser.mockResolvedValue({ user: { id: 1, roles: "admin" } });
  });

  it("returns 401 without a user", async () => {
    mockGetUser.mockResolvedValue({ user: null });

    const response = await GET();

    expect(response.status).toBe(401);
    expect(mockLoadEngagement).not.toHaveBeenCalled();
  });

  it("returns 403 for someone who is not an admin", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 2, roles: "editor" } });

    const response = await GET();

    expect(response.status).toBe(403);
    expect(mockLoadEngagement).not.toHaveBeenCalled();
  });

  it("sends an admin the CSV", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toContain(
      "volunteers-2026-12-10.csv",
    );
  });
});
