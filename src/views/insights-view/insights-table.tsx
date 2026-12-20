import type { ReactNode } from "react";
import { css } from "styled-system/css";

type Props = {
  head: string[];
  children: ReactNode;
};

export const InsightsTable = ({ head, children }: Props) => (
  <div className={css({ overflowX: "auto" })}>
    <table
      className={css({
        borderCollapse: "collapse",
        marginTop: "3",
        "& th, & td": {
          textAlign: "right",
          paddingY: "1.5",
          paddingX: "3",
          borderBottom: "1px solid {colors.border.muted}",
          whiteSpace: "nowrap",
        },
        "& th:first-child, & td:first-child": { textAlign: "left" },
      })}
    >
      <thead>
        <tr>
          {head.map((cell) => (
            <th key={cell}>{cell}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
