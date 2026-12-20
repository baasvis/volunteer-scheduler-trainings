import { css } from "styled-system/css";
import { token } from "styled-system/tokens";
import { type MarkKey, markInfo } from "@/lib/engagement/marks";
import type { BrandColor } from "@/theme/brand";
import { Glyph, type MarkColors, Plate, stickerColors } from "./glyphs";

const brandVar = (name: BrandColor) => token.var(`colors.brand.${name}`);

// Grey alpha keeps an edge on light discs in light mode and dark discs in dark mode
const EDGE = token.var("colors.gray.a5");

const LOCKED_MARK_COLORS: MarkColors = {
  plate: "transparent",
  ring: token.var("colors.gray.7"),
  ink: token.var("colors.gray.8"),
  paper: token.var("colors.gray.1"),
};

type Props = {
  mark: MarkKey;
  size?: number;
  locked?: boolean;
  ariaLabel?: string;
};

export const Mark = ({ mark, size = 32, locked, ariaLabel }: Props) => {
  const colors = locked
    ? LOCKED_MARK_COLORS
    : stickerColors(markInfo(mark).sticker, brandVar, EDGE);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={css({
        flexShrink: 0,
        display: "inline-block",
        verticalAlign: "middle",
      })}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
    >
      <Plate colors={colors} dashed={locked} />
      <Glyph name={mark} colors={colors} />
    </svg>
  );
};
