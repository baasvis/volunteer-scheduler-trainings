import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { css } from "styled-system/css";
import { Box, HStack, panda } from "styled-system/jsx";
import { Card } from "@/components/card";
import { SectionHeading } from "@/components/section-heading";
import { IconButton } from "@/components/ui/icon-button";
import type { GuideSection } from "@/lib/services/get-skill-guide";
import type { Trainer } from "@/lib/services/get-trainers";
import { SectionBody } from "./section-body";
import { StepTicks } from "./step-ticks";
import { viewHref } from "./view-href";

type Props = {
  skillId: number;
  earned: boolean;
  steps: GuideSection[];
  index: number;
  learner?: number;
  trainer?: Trainer;
};

export const StepDetail = ({
  skillId,
  earned,
  steps,
  index,
  learner,
  trainer,
}: Props) => {
  const step = steps[index];
  const keep = { learner, trainer: trainer?.id };

  return (
    <Card>
      <HStack
        justifyContent="space-between"
        paddingX="4"
        paddingY="3"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        fontSize="sm"
      >
        <Link
          href={viewHref(keep)}
          scroll={false}
          className={css({
            display: "inline-flex",
            alignItems: "center",
            gap: "1",
            fontWeight: "medium",
          })}
        >
          <ChevronLeftIcon size="1em" />
          All steps
        </Link>
        <panda.span color="fg.muted">
          Step {index + 1} of {steps.length}
        </panda.span>
      </HStack>
      <Box padding="4">
        <SectionHeading marginBottom="3">{step.heading}</SectionHeading>
        <SectionBody section={step} />
      </Box>
      <HStack
        gap="2"
        padding="3"
        borderTopWidth="1px"
        borderColor="border.subtle"
        justifyContent="space-between"
        flexWrap={{ base: "wrap", sm: "nowrap" }}
      >
        <StepLink
          href={viewHref({ step: index - 1, ...keep })}
          disabled={index === 0}
          label="Previous step"
        >
          <ChevronLeftIcon />
        </StepLink>
        <Box
          flexGrow="1"
          flexBasis={{ base: "full", sm: "0" }}
          minWidth="0"
          order={{ base: "-1", sm: "0" }}
        >
          {earned ? (
            <panda.p fontSize="sm" color="fg.muted" textAlign="center">
              You have done this training.
            </panda.p>
          ) : (
            <StepTicks
              skillId={skillId}
              step={step.title}
              learnerTicked={step.learnerTicked}
              trainerTicked={step.trainerTicked}
              trainer={trainer}
            />
          )}
        </Box>
        <StepLink
          href={viewHref({ step: index + 1, ...keep })}
          disabled={index === steps.length - 1}
          label="Next step"
        >
          <ChevronRightIcon />
        </StepLink>
      </HStack>
    </Card>
  );
};

type StepLinkProps = {
  href: string;
  disabled: boolean;
  label: string;
  children: ReactNode;
};

const StepLink = ({ href, disabled, label, children }: StepLinkProps) => {
  if (disabled) {
    return (
      <IconButton variant="outline" size="lg" disabled aria-label={label}>
        {children}
      </IconButton>
    );
  }

  return (
    <IconButton asChild variant="outline" size="lg">
      <Link href={href} scroll={false} aria-label={label}>
        {children}
      </Link>
    </IconButton>
  );
};
