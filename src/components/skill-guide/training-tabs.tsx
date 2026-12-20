import { Box, HStack, panda } from "styled-system/jsx";
import { SegmentedNav } from "@/components/segmented-nav";
import { PrintButton } from "./print-button";
import { viewHref } from "./view-href";

type Props = {
  tab: "steps" | "full";
  learner?: number;
  trainer?: number;
};

export const TrainingTabs = ({ tab, learner, trainer }: Props) => (
  <Box marginBottom="4" _print={{ display: "none" }}>
    <SegmentedNav
      label="Training"
      items={[
        {
          href: viewHref({ learner, trainer }),
          label: "Do it step by step",
          selected: tab === "steps",
        },
        {
          href: viewHref({ tab: "full", learner, trainer }),
          label: "Read it all",
          selected: tab === "full",
        },
      ]}
    />
    <HStack justifyContent="space-between" gap="3" marginTop="2" marginX="1.5">
      <panda.p fontSize="sm" color="fg.muted">
        {tab === "full"
          ? "The whole training on one page, to read before or after."
          : "Do the training together, one step at a time, and tick each step."}
      </panda.p>
      {tab === "full" && <PrintButton />}
    </HStack>
  </Box>
);
