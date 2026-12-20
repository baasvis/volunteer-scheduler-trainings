import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { NextRequest } from "next/server";

const mockGetPayload = mock();
const mockGetUser = mock();
const mockLoadEngagement = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));
const load = await import("@/lib/engagement/load");
mock.module("@/lib/engagement/load", () => ({
  ...load,
  loadEngagement: mockLoadEngagement,
}));

const { GET } = await import("./route");

const request = new Request(
  "http://localhost/api/admin/messages/7/audience",
) as NextRequest;
const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("GET /api/admin/messages/[id]/audience", () => {
  const mockPayload = { findByID: mock() };

  beforeEach(() => {
    mockLoadEngagement.mockReset();
    mockPayload.findByID.mockResolvedValue(null);
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: { id: 1, roles: "admin" } });
  });

  it("returns 401 without a user", async () => {
    mockGetUser.mockResolvedValue({ user: null });

    const response = await GET(request, params("7"));

    expect(response.status).toBe(401);
    expect(mockLoadEngagement).not.toHaveBeenCalled();
  });

  it("returns 403 for someone who is not an admin", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 2, roles: "volunteer" } });

    const response = await GET(request, params("7"));

    expect(response.status).toBe(403);
    expect(mockLoadEngagement).not.toHaveBeenCalled();
  });

  it("returns 404 for a message that does not exist", async () => {
    const response = await GET(request, params("7"));

    expect(response.status).toBe(404);
    expect(mockLoadEngagement).not.toHaveBeenCalled();
  });
});
