import { describe, expect, it } from "bun:test";
import { allStepsTicked, isTrainingStep } from "./steps";

describe("isTrainingStep", () => {
  it("knows a step by its title", () => {
    expect(isTrainingStep("Step 1. Why")).toBe(true);
    expect(isTrainingStep("Step 2 – Start up")).toBe(true);
    expect(isTrainingStep("step 10: closing")).toBe(true);
  });

  it("leaves the other sections out", () => {
    expect(isTrainingStep("Never miss these")).toBe(false);
    expect(isTrainingStep("For the trainer")).toBe(false);
    expect(isTrainingStep("Steps to take")).toBe(false);
  });
});

describe("allStepsTicked", () => {
  const steps = ["Step 1. Why", "Step 2. Start up"];
  const both = { learnerTickedAt: "2026-12-05", trainerTickedAt: "2026-12-05" };

  it("is done when both people ticked every step", () => {
    expect(
      allStepsTicked(steps, [
        { step: "Step 1. Why", ...both },
        { step: "Step 2. Start up", ...both },
      ]),
    ).toBe(true);
  });

  it("is not done while one person has not ticked a step", () => {
    expect(
      allStepsTicked(steps, [
        { step: "Step 1. Why", ...both },
        { step: "Step 2. Start up", learnerTickedAt: "2026-12-05" },
      ]),
    ).toBe(false);
  });

  it("is not done while a step has no ticks", () => {
    expect(allStepsTicked(steps, [{ step: "Step 1. Why", ...both }])).toBe(
      false,
    );
  });

  it("is never done for a training without steps", () => {
    expect(allStepsTicked([], [])).toBe(false);
  });
});
