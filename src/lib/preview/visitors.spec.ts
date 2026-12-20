import { afterEach, describe, expect, it, mock } from "bun:test";
import type { Payload } from "payload";
import { openForVisitors, VISITOR_ADMIN_EMAIL } from "./visitors";

const fakePayload = ({ login = false, visitorAdmin = 0 } = {}) => ({
  logger: { info: mock(() => {}) },
  count: mock(async () => ({ totalDocs: visitorAdmin })),
  create: mock(async () => ({ id: 50 })),
  login: mock(async () => {
    if (!login) throw new Error("wrong password");
    return {};
  }),
  find: mock(async () => ({ docs: [{ id: 1 }, { id: 2 }] })),
  update: mock(async () => ({})),
});

const run = (payload: ReturnType<typeof fakePayload>) =>
  openForVisitors(payload as unknown as Payload);

describe("openForVisitors", () => {
  afterEach(() => {
    delete process.env.PREVIEW_VISITOR_PASSWORD;
  });

  it("does nothing without a visitors' password", async () => {
    const payload = fakePayload();
    await run(payload);
    expect(payload.count).not.toHaveBeenCalled();
    expect(payload.update).not.toHaveBeenCalled();
  });

  it("adds a visitor admin and moves the made-up accounts, not the owner's", async () => {
    process.env.PREVIEW_VISITOR_PASSWORD = "tulip";
    const payload = fakePayload();
    await run(payload);

    expect(payload.create).toHaveBeenCalledWith({
      collection: "users",
      data: expect.objectContaining({
        email: VISITOR_ADMIN_EMAIL,
        password: "tulip",
        roles: "admin",
      }),
    });
    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          and: [
            { email: { like: "@example.org" } },
            { email: { not_equals: "admin@example.org" } },
          ],
        },
      }),
    );
    expect(payload.update).toHaveBeenCalledTimes(2);
    expect(payload.update).toHaveBeenCalledWith({
      collection: "users",
      id: 1,
      data: { password: "tulip" },
    });
  });

  it("leaves the accounts alone once the password already works", async () => {
    process.env.PREVIEW_VISITOR_PASSWORD = "tulip";
    const payload = fakePayload({ login: true, visitorAdmin: 1 });
    await run(payload);
    expect(payload.create).not.toHaveBeenCalled();
    expect(payload.update).not.toHaveBeenCalled();
  });
});
