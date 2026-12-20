import { describe, expect, it } from "bun:test";
import { fillPlaceholders, toParagraphs } from "./placeholders";

describe("fillPlaceholders", () => {
  it("fills known placeholders and leaves unknown ones visible", () => {
    expect(fillPlaceholders("Hi {name}, {oops}", { name: "Sam" })).toBe(
      "Hi Sam, {oops}",
    );
  });

  it("leaves names that only exist on every object alone", () => {
    expect(fillPlaceholders("{constructor}", {})).toBe("{constructor}");
  });
});

describe("toParagraphs", () => {
  it("splits paragraphs on blank lines", () => {
    expect(toParagraphs("a\nb\n\n\n c \n")).toEqual(["a\nb", "c"]);
  });
});
