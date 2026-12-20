import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { css } from "styled-system/css";
import { panda, VStack } from "styled-system/jsx";
import { Card } from "@/components/card";
import { Mark } from "@/components/marks/mark";
import { MarkTile } from "@/components/marks/mark-tile";
import { linkCard } from "@/components/ui/utils";
import { isSession } from "@/lib/engagement/sessions";
import type { TreeEntry } from "@/lib/engagement/skill-tree";
import { LENGTH_TEXT } from "@/lib/trainings/summary";

type Props = {
  entry: TreeEntry;
};

export const TrainingTile = ({ entry }: Props) => {
  const { skill, state } = entry;
  const locked = state === "locked" || state === "soon";
  const note =
    state === "done" ? (
      <panda.span
        display="inline-flex"
        alignItems="center"
        gap="1"
        fontWeight="semibold"
        color="colorPalette.text"
      >
        <CheckIcon size="1em" aria-hidden /> Done
      </panda.span>
    ) : (
      entry.note
    );

  if (!isSession(skill)) {
    return (
      <MarkTile
        href={`/skills/${skill.id}`}
        mark={skill.badge}
        label={skill.title}
        note={note}
        locked={locked}
      />
    );
  }

  return (
    <Link
      href={`/skills/${skill.id}`}
      className={css(linkCard, { gridColumn: "span 2" })}
    >
      <Card
        display="flex"
        alignItems="center"
        height="full"
        gap="4"
        padding="4"
        borderStyle={locked ? "dashed" : "solid"}
        borderColor={locked ? undefined : "colorPalette.8"}
        bg={locked ? "transparent" : "colorPalette.a3"}
      >
        <Mark mark={skill.badge} size={56} locked={locked} />
        <VStack gap="1" alignItems="flex-start" minWidth="0">
          <panda.span
            fontSize="xs"
            fontWeight="semibold"
            paddingX="2"
            paddingY="0.5"
            borderRadius="full"
            bg="bg.default"
            borderWidth="1px"
            borderColor="border.default"
          >
            Session, {LENGTH_TEXT.long}
          </panda.span>
          <panda.span
            fontWeight="semibold"
            color={locked ? "fg.muted" : undefined}
          >
            {skill.title}
          </panda.span>
          <panda.span color="fg.muted" fontSize="xs">
            {note}
          </panda.span>
        </VStack>
      </Card>
    </Link>
  );
};
