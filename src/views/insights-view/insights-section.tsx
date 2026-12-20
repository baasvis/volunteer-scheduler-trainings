import type { ReactNode } from "react";
import { css, cx } from "styled-system/css";
import { divider, muted } from "@/components/ui/utils";

type Props = {
  title?: string;
  description?: ReactNode;
  children: ReactNode;
};

export const InsightsSection = ({ title, description, children }: Props) => (
  <div className={cx(divider, css({ paddingY: "6" }))}>
    {title && (
      <h2 className={css({ fontSize: "xl", marginBottom: "1" })}>{title}</h2>
    )}
    {description && <p className={muted}>{description}</p>}
    {children}
  </div>
);

type StatTileProps = {
  label: string;
  value: ReactNode;
  note?: string;
};

export const StatTile = ({ label, value, note }: StatTileProps) => (
  <div
    className={css({
      borderWidth: "1px",
      borderColor: "border.default",
      borderRadius: "l2",
      paddingY: "3",
      paddingX: "4",
    })}
  >
    <div className={muted}>{label}</div>
    <div className={css({ fontSize: "3xl", fontWeight: "semibold" })}>
      {value}
    </div>
    {note && <div className={cx(muted, css({ fontSize: "sm" }))}>{note}</div>}
  </div>
);
