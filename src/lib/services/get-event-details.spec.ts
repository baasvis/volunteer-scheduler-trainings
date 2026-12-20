import { beforeEach, describe, expect, it, mock } from "bun:test";

const mockGetPayload = mock();
const mockGetUser = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
mock.module("@/lib/services/get-user", () => ({ getUser: mockGetUser }));

const { getEventDetails } = await import("./get-event-details");

const makeSignup = (overrides = {}) => ({
  id: 7,
  event: 1,
  role: 3,
  user: 42,
  title: "Sam",
  totalShifts: 4,
  attendance: "no-show",
  afterShiftProcessedAt: "2026-10-01T12:00:00.000Z",
  updatedAt: "2026-09-30T10:00:00.000Z",
  createdAt: "2026-09-30T10:00:00.000Z",
  ...overrides,
});

const makeEvent = () => ({
  id: 1,
  title: "Kitchen shift",
  sections: { docs: [{ id: 2, title: "Kitchen" }] },
  roles: {
    docs: [
      { id: 3, title: "Cook", section: 2 },
      { id: 4, title: "Host", section: null },
    ],
  },
  signups: {
    docs: [
      makeSignup(),
      makeSignup({ id: 8, role: 4, user: 43, attendance: "attended" }),
    ],
  },
});

describe("getEventDetails", () => {
  const mockPayload = {
    findByID: mock(),
    find: mock(),
  };

  beforeEach(() => {
    mockPayload.findByID.mockReset();
    mockPayload.find.mockReset();
    mockGetPayload.mockResolvedValue(mockPayload);
    mockGetUser.mockResolvedValue({ user: null });
  });

  it("passes on only the public signup fields", async () => {
    mockPayload.findByID.mockResolvedValueOnce(makeEvent());

    const details = await getEventDetails(1);
    const signups = [
      ...details.signups.docs,
      ...details.roles.docs.flatMap((role) => role.signups.docs),
      ...details.sections.docs.flatMap((section) =>
        section.roles.docs.flatMap((role) => role.signups.docs),
      ),
    ];

    expect(signups).toHaveLength(4);
    for (const signup of signups) {
      expect(signup).not.toHaveProperty("attendance");
      expect(signup).not.toHaveProperty("afterShiftProcessedAt");
    }
    expect(details.signups.docs[0]).toEqual({
      id: 7,
      event: 1,
      role: 3,
      user: 42,
      title: "Sam",
      totalShifts: 4,
      updatedAt: "2026-09-30T10:00:00.000Z",
      createdAt: "2026-09-30T10:00:00.000Z",
    });
  });

  it("leaves the event's skills out", async () => {
    mockPayload.findByID.mockResolvedValueOnce(makeEvent());

    await getEventDetails(1);

    expect(mockPayload.findByID).toHaveBeenCalledWith(
      expect.objectContaining({ select: { skills: false } }),
    );
  });

  it("lists the trainings each role needs that this volunteer lacks", async () => {
    const event = makeEvent();
    event.roles.docs = [
      { id: 3, title: "Cook", section: 2, requiredSkills: [5, { id: 6 }] },
      { id: 4, title: "Host", section: null },
    ] as typeof event.roles.docs;
    mockPayload.findByID.mockResolvedValueOnce(event);
    mockPayload.find.mockResolvedValueOnce({
      docs: [
        { id: 5, title: "Dishwasher", badge: "dishes" },
        { id: 6, title: "Tebi: the till", badge: "till" },
      ],
    });
    mockPayload.find.mockResolvedValueOnce({ docs: [{ skill: 5 }] });
    mockGetUser.mockResolvedValueOnce({ user: { id: 42 } });

    const details = await getEventDetails(1);

    expect(mockPayload.find).toHaveBeenLastCalledWith(
      expect.objectContaining({
        collection: "skill-awards",
        where: { user: { equals: 42 }, skill: { in: [5, 6] } },
      }),
    );
    expect(details.sections.docs[0].roles.docs[0].needs).toEqual([
      { id: 6, title: "Tebi: the till", badge: "till" },
    ]);
    expect(details.roles.docs[0].needs).toEqual([]);
  });
});
