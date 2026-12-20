import { describe, expect, it } from "bun:test";
import { relationIds } from "./relations";

describe("relationIds", () => {
  it("reads ids and documents alike", () => {
    expect(relationIds([1, { id: 2 }])).toEqual([1, 2]);
    expect(relationIds(null)).toEqual([]);
  });
});
