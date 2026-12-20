import Link from "next/link";
import { css, cx } from "styled-system/css";
import type { MarkKey } from "@/lib/engagement/marks";
import { Mark } from "./mark";

type Props = {
  mark: MarkKey;
  label: string;
  href?: string;
  size?: number;
  className?: string;
};

export const MarkLabel = ({
  mark,
  label,
  href,
  size = 20,
  className,
}: Props) => {
  const content = (
    <>
      <Mark mark={mark} size={size} />
      {label}
    </>
  );

  if (!href) {
    return <span className={cx(labelClass, className)}>{content}</span>;
  }

  return (
    <Link href={href} className={cx(labelClass, className)}>
      {content}
    </Link>
  );
};

const labelClass = css({
  display: "inline-flex",
  alignItems: "center",
  gap: "1.5",
  verticalAlign: "middle",
});
