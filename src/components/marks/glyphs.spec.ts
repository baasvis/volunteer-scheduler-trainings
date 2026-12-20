import { describe, expect, it } from "bun:test";
import { MARKS } from "@/lib/engagement/marks";
import { BRAND } from "@/theme/brand";
import { stickerColors } from "./glyphs";

const luminance = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrast = (a: string, b: string) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
};

describe("stickerColors", () => {
  it("draws every mark at least 3:1 against its disc", () => {
    for (const mark of MARKS) {
      const colors = stickerColors(mark.sticker, (name) => BRAND[name], "");
      expect(contrast(colors.plate, colors.ink)).toBeGreaterThanOrEqual(3);
    }
    expect(contrast(BRAND.red, BRAND.yellow)).toBeLessThan(3);
  });
});
