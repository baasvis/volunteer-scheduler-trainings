import Link from "next/link";
import type { ReactNode } from "react";
import { css } from "styled-system/css";
import { linkCard } from "@/components/ui/utils";

type Props = {
  href: string;
  current: boolean;
  children: ReactNode;
};

export const FilterChip = ({ href, current, children }: Props) => (
  <Link
    href={href}
    scroll={false}
    aria-current={current ? "page" : undefined}
    className={chipClass}
  >
    {children}
  </Link>
);

const chipClass = css(linkCard, {
  display: "inline-flex",
  alignItems: "center",
  gap: "1.5",
  minHeight: "10",
  paddingX: "3.5",
  borderRadius: "full",
  borderWidth: "1px",
  borderColor: "border.default",
  bg: "bg.default",
  fontSize: "sm",
  fontWeight: "medium",
  color: "fg.default",
  fontVariantNumeric: "tabular-nums",
  _hover: { borderColor: "colorPalette.default" },
  "&[aria-current=page]": {
    bg: "colorPalette.default",
    borderColor: "colorPalette.default",
    color: "colorPalette.fg",
  },
});
