import { css } from "styled-system/css";
import { panda } from "styled-system/jsx";
import { MarkLabelList } from "@/components/marks/mark-label-list";
import type { Need } from "@/lib/engagement/role-needs";

type Props = {
  needs: Need[];
};

export const NeedsLine = ({ needs }: Props) => (
  <panda.p fontSize="sm" color="fg.muted" whiteSpace="normal">
    Needs first:{" "}
    <MarkLabelList
      items={needs.map((need) => ({
        id: need.id,
        mark: need.badge,
        label: need.title,
        href: `/skills/${need.id}`,
      }))}
      size={18}
      className={css({ textDecoration: "underline" })}
    />
  </panda.p>
);
