import type { ReactNode } from "react";
import { MarkLabel } from "@/components/marks/mark-label";
import type { computeInsights } from "@/lib/engagement/insights";

type SkillRowProps = {
  row: ReturnType<typeof computeInsights>["skillDemand"][number];
  children: ReactNode;
};

export const SkillRow = ({ row, children }: SkillRowProps) => (
  <tr>
    <td>
      <MarkLabel
        mark={row.skill.badge}
        label={row.skill.title}
        href={`/admin/collections/skills/${row.skill.id}`}
        size={24}
      />
    </td>
    <td>{row.have}</td>
    <td>{row.ready}</td>
    <td>{children}</td>
  </tr>
);
