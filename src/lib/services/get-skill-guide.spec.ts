import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { SkillSummary } from "@/lib/engagement/types";

const mockGetPayload = mock();
const mockLoadSkills = mock();
const mockLoadShifts = mock();
const mockLoadAwards = mock();
const mockLoadNextTrainings = mock();

mock.module("payload", () => ({ getPayload: mockGetPayload }));
mock.module("@payload-config", () => ({ default: {} }));
const load = await import("@/lib/engagement/load");
mock.module("@/lib/engagement/load", () => ({
  ...load,
  loadSkills: mockLoadSkills,
  loadShifts: mockLoadShifts,
  loadAwards: mockLoadAwards,
  loadNextTrainings: mockLoadNextTrainings,
}));

const { getSkillGuide } = await import("./get-skill-guide");

const knife: SkillSummary = {
  id: 1,
  title: "Knife skills",
  badge: "knife",
  prerequisiteIds: [],
  inviteAfterShifts: 0,
  active: true,
  sections: [],
  locationIds: [],
  length: null,
  sortOrder: null,
  written: true,
};
const lead: SkillSummary = {
  ...knife,
  id: 2,
  title: "Leading a shift",
  badge: "compass",
  prerequisiteIds: [1],
  inviteAfterShifts: 10,
};

describe("getSkillGuide", () => {
  const mockPayload = { findByID: mock(), find: mock() };

  beforeEach(() => {
    mockPayload.findByID.mockReset();
    mockPayload.find.mockReset();
    mockPayload.find.mockResolvedValue({ docs: [] });
    mockGetPayload.mockResolvedValue(mockPayload);
    mockLoadSkills.mockResolvedValue([knife, lead]);
    mockLoadShifts.mockResolvedValue([]);
    mockLoadAwards.mockResolvedValue([]);
    mockLoadNextTrainings.mockReset();
    mockLoadNextTrainings.mockResolvedValue(new Map());
  });

  it("returns null for a skill that doesn't exist", async () => {
    mockPayload.findByID.mockResolvedValue(null);

    expect(await getSkillGuide(99, 42)).toBeNull();
  });

  it("tells a volunteer what is still missing", async () => {
    mockPayload.findByID.mockResolvedValue({ ...lead, prerequisites: [knife] });

    expect(await getSkillGuide(2, 42)).toMatchObject({
      prerequisites: [{ id: 1, title: "Knife skills", badge: "knife" }],
      earned: false,
      next: undefined,
      locked: { skill: lead, shiftsToGo: 10, missing: [knife] },
    });
    expect(mockLoadNextTrainings).not.toHaveBeenCalled();
  });

  it("passes on the next training for a volunteer who is ready", async () => {
    const next = { eventId: 5, title: "Knife training", start: new Date() };
    mockPayload.findByID.mockResolvedValue(knife);
    mockLoadNextTrainings.mockResolvedValue(new Map([[1, next]]));

    expect(await getSkillGuide(1, 42)).toMatchObject({
      earned: false,
      next,
      locked: undefined,
    });
  });

  it("knows when the volunteer already has the skill", async () => {
    mockPayload.findByID.mockResolvedValue(knife);
    mockLoadAwards.mockResolvedValue([{ userId: 42, skillId: 1 }]);

    expect(await getSkillGuide(1, 42)).toMatchObject({
      earned: true,
      next: undefined,
      locked: undefined,
    });
  });

  it("marks numbered steps and who has ticked them", async () => {
    mockPayload.findByID.mockResolvedValue({
      ...knife,
      steps: [
        { id: "a", title: "Never miss these" },
        { id: "b", title: "Step 1. Wash your hands" },
        { id: "c", title: "Step 2. Pick the right knife" },
      ],
    });
    mockPayload.find.mockResolvedValue({
      docs: [
        {
          step: "Step 1. Wash your hands",
          learnerTickedAt: "2026-12-05T10:00:00.000Z",
          trainerTickedAt: null,
        },
      ],
    });

    expect(await getSkillGuide(1, 42)).toMatchObject({
      sections: [
        { isStep: false, isMustList: true, heading: "Never miss these" },
        { isStep: true, learnerTicked: true, heading: "Wash your hands" },
        { isStep: true, learnerTicked: false, heading: "Pick the right knife" },
      ],
    });
    expect(mockPayload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { user: { equals: 42 }, skill: { equals: 1 } },
      }),
    );
  });
});
