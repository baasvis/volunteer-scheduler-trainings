import Link from "next/link";
import type { ReactNode } from "react";
import { css } from "styled-system/css";
import { panda } from "styled-system/jsx";
import { Card } from "@/components/card";
import { linkCard } from "@/components/ui/utils";
import type { MarkKey } from "@/lib/engagement/marks";
import { Mark } from "./mark";

type Props = {
  mark: MarkKey;
  label: string;
  note?: ReactNode;
  locked?: boolean;
  href?: string;
};

export const MarkTile = ({ href, ...tile }: Props) => {
  if (!href) {
    return <Tile {...tile} />;
  }

  return (
    <Link href={href} className={linkClass}>
      <Tile {...tile} />
    </Link>
  );
};

const Tile = ({ mark, label, note, locked }: Omit<Props, "href">) => (
  <Card
    display="flex"
    flexDirection="column"
    alignItems="center"
    height="full"
    gap="1.5"
    padding="3"
    bg={locked ? "transparent" : undefined}
    borderStyle={locked ? "dashed" : "solid"}
    borderColor={locked ? undefined : "border.subtle"}
    textAlign="center"
  >
    <Mark mark={mark} size={52} locked={locked} />
    <panda.span
      fontWeight="medium"
      fontSize="sm"
      color={locked ? "fg.muted" : undefined}
    >
      {label}
    </panda.span>
    {note && (
      <panda.span color="fg.muted" fontSize="xs">
        {note}
      </panda.span>
    )}
  </Card>
);

const linkClass = css(linkCard, {
  "&:hover > div": { borderColor: "colorPalette.default" },
});
