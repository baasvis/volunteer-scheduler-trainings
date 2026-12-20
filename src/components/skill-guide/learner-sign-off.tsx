import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { HStack, panda, VStack } from "styled-system/jsx";
import { button } from "styled-system/recipes";
import { Card } from "@/components/card";
import type { LearnerSignOff } from "@/lib/services/get-learner-sign-off";
import { type GuideSection, stepState } from "@/lib/services/get-skill-guide";
import type { TrainingView } from "./skill-guide.server";
import { StepBadge } from "./step-badge";
import { TrainerTick } from "./step-ticks";
import { viewHref } from "./view-href";

type Props = {
  skillId: number;
  steps: GuideSection[];
  signOff: LearnerSignOff;
  view: TrainingView;
};

export const LearnerSignOffCard = ({
  skillId,
  steps,
  signOff,
  view,
}: Props) => {
  const { learners, learner } = signOff;

  return (
    <Card padding="4" _print={{ display: "none" }}>
      <panda.p fontSize="sm" fontWeight="semibold">
        Sign off a learner
      </panda.p>
      <panda.p fontSize="sm" color="fg.muted" marginTop="1">
        Pick who you are training.
      </panda.p>
      <HStack gap="2" flexWrap="wrap" marginTop="3">
        {learners.map(({ id, name, done }) => (
          <Link
            key={id}
            href={viewHref({ ...view, learner: id })}
            scroll={false}
            aria-current={id === learner?.id ? "true" : undefined}
            className={button({
              variant: id === learner?.id ? "solid" : "outline",
              size: "sm",
            })}
          >
            {done && <CheckIcon aria-label="done" />}
            {name}
          </Link>
        ))}
      </HStack>
      {learner && (
        <VStack gap="3" alignItems="stretch" marginTop="4">
          {learner.done && (
            <panda.p fontSize="sm" color="fg.muted">
              {learner.name} has done this training.
            </panda.p>
          )}
          {steps.map((step, index) => {
            const tick = learner.ticks.find(
              (candidate) => candidate.step === step.title,
            );

            return (
              <HStack key={step.id} gap="3">
                <StepBadge number={index + 1} state={stepState(tick)} />
                <VStack
                  rowGap="0.5"
                  alignItems="flex-start"
                  flex="1"
                  minWidth="0"
                >
                  <panda.span fontWeight="semibold" lineHeight="snug">
                    {step.heading}
                  </panda.span>
                  <panda.span fontSize="xs" color="fg.muted">
                    {tick?.learnerTickedAt
                      ? `${learner.name} ticked it`
                      : `${learner.name} has not ticked it yet`}
                  </panda.span>
                </VStack>
                <TrainerTick
                  skillId={skillId}
                  step={step.title}
                  learnerId={learner.id}
                  ticked={Boolean(tick?.trainerTickedAt)}
                />
              </HStack>
            );
          })}
        </VStack>
      )}
    </Card>
  );
};
