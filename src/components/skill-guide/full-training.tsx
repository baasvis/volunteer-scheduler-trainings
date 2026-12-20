import { Fragment } from "react";
import { Box, HStack, panda, VStack } from "styled-system/jsx";
import { Card } from "@/components/card";
import { RichText } from "@/components/lexical/rich-text";
import { SectionHeading } from "@/components/section-heading";
import type { GuideSection, SkillGuide } from "@/lib/services/get-skill-guide";
import { Facts } from "./facts";
import { MustTiles } from "./must-tiles";
import { SectionBody } from "./section-body";
import { StepBadge } from "./step-badge";

type Props = {
  guide: SkillGuide;
};

export const FullTraining = ({ guide }: Props) => (
  <VStack gap="4" alignItems="stretch">
    <Facts facts={guide.facts} />
    {guide.description && <RichText data={guide.description} />}
    {guide.sections.map((section) => {
      if (guide.steps.length === 0) {
        return <SectionDetails key={section.id} section={section} />;
      }
      if (section.isStep) {
        const index = guide.steps.indexOf(section);
        return (
          <Fragment key={section.id}>
            {index === 0 && <SectionHeading>The steps</SectionHeading>}
            <SectionDetails section={section} number={index + 1} />
          </Fragment>
        );
      }
      if (section.isMustList) {
        return <MustTiles key={section.id} section={section} />;
      }
      return (
        <Box key={section.id}>
          <SectionHeading marginBottom="2">{section.title}</SectionHeading>
          <SectionBody section={section} />
        </Box>
      );
    })}
  </VStack>
);

type SectionDetailsProps = {
  section: GuideSection;
  number?: number;
};

const SectionDetails = ({ section, number }: SectionDetailsProps) => (
  <Card
    as="details"
    paddingX="4"
    paddingY="3"
    _print={{ borderWidth: "0", paddingX: "0" }}
  >
    <panda.summary
      fontWeight="medium"
      cursor="pointer"
      css={
        number
          ? {
              listStyle: "none",
              "&::-webkit-details-marker": { display: "none" },
            }
          : undefined
      }
    >
      {number ? (
        <HStack display="inline-flex" gap="3" verticalAlign="middle">
          <StepBadge number={number} state="open" />
          {section.heading}
        </HStack>
      ) : (
        section.title
      )}
    </panda.summary>
    <Box marginTop="3">
      <SectionBody section={section} />
    </Box>
  </Card>
);
