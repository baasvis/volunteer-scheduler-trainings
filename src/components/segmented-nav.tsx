import Link from "next/link";
import type { ReactNode } from "react";
import { css } from "styled-system/css";
import { Grid, type GridProps, panda } from "styled-system/jsx";

type Props = GridProps & {
  label: string;
  items: { href: string; label: string; icon?: ReactNode; selected: boolean }[];
};

export const SegmentedNav = ({ label, items, ...gridProps }: Props) => (
  <Grid
    as="nav"
    aria-label={label}
    gridAutoFlow="column"
    gridAutoColumns="1fr"
    gap="1"
    padding="1"
    bg="bg.muted"
    borderWidth="1px"
    borderColor="border.default"
    borderRadius="l3"
    {...gridProps}
  >
    {items.map((item) => (
      <Link
        key={item.href}
        href={item.href}
        scroll={false}
        aria-current={item.selected ? "page" : undefined}
        className={itemClass}
      >
        {item.icon}
        <panda.span srOnly={item.icon ? { base: true, sm: false } : undefined}>
          {item.label}
        </panda.span>
      </Link>
    ))}
  </Grid>
);

const itemClass = css({
  minHeight: "10",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "1.5",
  textAlign: "center",
  borderRadius: "l2",
  fontSize: "sm",
  lineHeight: "tight",
  paddingX: "3",
  paddingY: "1.5",
  fontWeight: "medium",
  color: "fg.muted",
  "& svg": { width: "4", height: "4", display: { sm: "none" } },
  "&[aria-current=page]": {
    fontWeight: "semibold",
    color: "fg.default",
    bg: "bg.default",
    boxShadow: "xs",
  },
});
