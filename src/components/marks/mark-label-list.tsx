import type { MarkKey } from "@/lib/engagement/marks";
import { MarkLabel } from "./mark-label";

type Props = {
  items: { id: number; mark: MarkKey; label: string; href?: string }[];
  size?: number;
  className?: string;
};

export const MarkLabelList = ({ items, size, className }: Props) =>
  items.map((item, index) => (
    <span key={item.id}>
      {index > 0 && ", "}
      <MarkLabel
        mark={item.mark}
        label={item.label}
        href={item.href}
        size={size}
        className={className}
      />
    </span>
  ));
