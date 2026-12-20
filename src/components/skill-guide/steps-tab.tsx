import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { css } from "styled-system/css";
import { panda, VStack } from "styled-system/jsx";
import { Card } from "@/components/card";
import { linkCard } from "@/components/ui/utils";
import type { SkillGuide } from "@/lib/services/get-skill-guide";
import type { Trainer } from "@/lib/services/get-trainers";
import { MustTiles } from "./must-tiles";
import { SignOff } from "./sign-off";
import { StepBadge } from "./step-badge";
import { StepDetail } from "./step-detail";
import { viewHref } from "./view-href";

type Props = {
  guide: SkillGuide;
  selected?: number;
  learner?: number;
  trainers: Trainer[];
  trainer?: Trainer;
};

export const StepsTab = ({
  guide,
  selected,
  learner,
  trainers,
  trainer,
}: Props) => {
  const { steps } = guide;

  if (selected !== undefined && steps[selected]) {
    return (
      <StepDetail
        skillId={guide.id}
        earned={guide.earned}
        steps={steps}
        index={selected}
        learner={learner}
        trainer={trainer}
      />
    );
  }

  const musts = guide.sections.find((section) => section.isMustList);

  return (
    <VStack gap="3" alignItems="stretch">
      <SignOff
        skillId={guide.id}
        earned={guide.earned}
        steps={steps}
        trainers={trainers}
        trainer={trainer}
      />
      {musts && <MustTiles section={musts} />}
      <VStack gap="2" alignItems="stretch">
        {steps.map((step, index) => (
          <StepRow
            key={step.id}
            step={step}
            index={index}
            earned={guide.earned}
            learner={learner}
            trainer={trainer?.id}
          />
        ))}
      </VStack>
    </VStack>
  );
};

type StepRowProps = {
  step: SkillGuide["steps"][number];
  index: number;
  earned: boolean;
  learner?: number;
  trainer?: number;
};

const StepRow = ({ step, index, earned, learner, trainer }: StepRowProps) => (
  <Link
    href={viewHref({ step: index, learner, trainer })}
    scroll={false}
    className={rowClass}
  >
    <Card display="flex" alignItems="center" gap="3" minHeight="16" padding="3">
      <StepBadge number={index + 1} state={step.state} />
      <VStack rowGap="0.5" alignItems="flex-start" flex="1" minWidth="0">
        <panda.span fontWeight="semibold" lineHeight="snug">
          {step.heading}
        </panda.span>
        {step.state !== "open" && !earned && (
          <panda.span fontSize="xs" color="fg.muted">
            {step.state === "done" ? "Done" : "Waiting for one more tick"}
          </panda.span>
        )}
      </VStack>
      <panda.span color="fg.muted" display="inline-flex" width="5">
        <ChevronRightIcon />
      </panda.span>
    </Card>
  </Link>
);

const rowClass = css(linkCard, {
  "&:hover > div": { borderColor: "colorPalette.default" },
});
