import { describe, expect, it } from "bun:test";
import { trainingSummary } from "./summary";

describe("trainingSummary", () => {
  it("says how long it takes and how it is taught", () => {
    expect(trainingSummary({ length: "long", trainingType: "on-shift" })).toBe(
      "About 1 to 2 hours, taught during a real shift.",
    );
  });

  it("says what it can when a field is missing", () => {
    expect(trainingSummary({ length: "short", trainingType: null })).toBe(
      "About 30 minutes.",
    );
    expect(trainingSummary({ length: null, trainingType: "sit-down" })).toBe(
      "A sit-down session in the weekly cycle.",
    );
    expect(trainingSummary({ length: null, trainingType: null })).toBeNull();
  });
});
