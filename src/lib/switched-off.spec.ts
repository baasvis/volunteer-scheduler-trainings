import { describe, expect, it } from "bun:test";
import { switchedOff } from "./switched-off";

describe("switchedOff", () => {
  it("reads off, false and 0, however they are typed", () => {
    for (const value of ["off", "Off", " OFF ", "false", "0"]) {
      expect(switchedOff(value)).toBe(true);
    }
  });

  it("leaves everything else on", () => {
    for (const value of [undefined, "", "on", "true", "1"]) {
      expect(switchedOff(value)).toBe(false);
    }
  });
});
