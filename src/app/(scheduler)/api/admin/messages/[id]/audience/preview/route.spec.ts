import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { NextRequest } from "next/server";

const mockGetPayload = mock();
const mockGetUser = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));

const { GET } = await import("./route");

const request = new Request(
  "http://localhost/api/admin/messages/7/audience/preview",
) as NextRequest;
const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("GET /api/admin/messages/[id]/audience/preview", () => {
  const mockPayload = { findByID: mock() };

  beforeEach(() => {
    mockPayload.findByID.mockResolvedValue(null);
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: { id: 1, roles: "admin" } });
  });

  it("returns 401 without a user", async () => {
    mockGetUser.mockResolvedValue({ user: null });

    const response = await GET(request, params("7"));

    expect(response.status).toBe(401);
  });

  it("returns 403 for someone who is not an admin", async () => {
    mockGetUser.mockResolvedValue({ user: { id: 2, roles: "volunteer" } });

    const response = await GET(request, params("7"));

    expect(response.status).toBe(403);
  });

  it("returns 400 for an id that is not a number", async () => {
    const response = await GET(request, params("abc"));

    expect(response.status).toBe(400);
  });

  it("returns 404 for a message that does not exist", async () => {
    const response = await GET(request, params("7"));

    expect(response.status).toBe(404);
    expect(mockPayload.findByID).toHaveBeenCalledWith(
      expect.objectContaining({ collection: "messages", id: 7 }),
    );
  });
});
