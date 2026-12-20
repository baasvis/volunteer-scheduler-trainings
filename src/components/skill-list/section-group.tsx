import { Box, Grid, HStack, panda, VStack } from "styled-system/jsx";
import { ProgressBar } from "@/components/progress-bar";
import { SectionHeading } from "@/components/section-heading";
import type { SectionTree } from "@/lib/engagement/skill-tree";
import { TrainingTile } from "./training-tile";

type Props = {
  tree: SectionTree;
};

export const SectionGroup = ({ tree }: Props) => (
  <section>
    <HStack
      justifyContent="space-between"
      alignItems="baseline"
      gap="3"
      marginBottom="2"
    >
      <SectionHeading as="h3">{tree.label}</SectionHeading>
      {tree.total > 0 && (
        <panda.span
          fontSize="sm"
          color="fg.muted"
          fontVariantNumeric="tabular-nums"
          flexShrink="0"
        >
          {tree.done} of {tree.total} done, {tree.percent}%
        </panda.span>
      )}
    </HStack>
    {tree.total > 0 && <ProgressBar value={tree.done} max={tree.total} />}
    <Box marginTop="4">
      {tree.levels.map((level, index) => (
        <Box key={level.map((entry) => entry.skill.id).join("-")}>
          {index > 0 && (
            <VStack gap="1" paddingY="2" alignItems="center">
              <Box width="2px" height="3" bg="border.default" />
              <panda.span fontSize="xs" color="fg.muted">
                Then
              </panda.span>
              <Box width="2px" height="3" bg="border.default" />
            </VStack>
          )}
          <Grid
            gridTemplateColumns={
              index === 0
                ? "repeat(auto-fill, minmax(8.5rem, 1fr))"
                : "repeat(auto-fit, minmax(8.5rem, 11rem))"
            }
            justifyContent="center"
            gap="3"
          >
            {level.map((entry) => (
              <TrainingTile key={entry.skill.id} entry={entry} />
            ))}
          </Grid>
        </Box>
      ))}
    </Box>
  </section>
);
