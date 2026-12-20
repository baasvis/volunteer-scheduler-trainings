import { describe, expect, it } from "bun:test";
import { FALLBACK_MARK, toMarkKey } from "./marks";

describe("toMarkKey", () => {
  it("keeps known names and falls back to the star", () => {
    expect(toMarkKey("knife")).toBe("knife");
    expect(toMarkKey("unicorn")).toBe(FALLBACK_MARK);
    expect(toMarkKey(null)).toBe(FALLBACK_MARK);
  });
});
