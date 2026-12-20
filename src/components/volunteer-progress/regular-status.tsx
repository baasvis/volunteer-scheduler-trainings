import { HStack, panda, VStack } from "styled-system/jsx";
import { Card } from "@/components/card";
import { RegularEmblem } from "@/components/marks/regular-emblem";
import { ProgressBar } from "@/components/progress-bar";
import { SectionHeading } from "@/components/section-heading";
import { formatDay } from "@/lib/engagement/shifts";
import type { VolunteerProgress } from "@/lib/services/get-volunteer-progress";

type Props = Pick<VolunteerProgress, "regular" | "rule" | "perks">;

export const RegularStatusCard = ({ regular, rule, perks }: Props) => {
  if (regular.isRegular) {
    return (
      <Card padding="4">
        <VStack alignItems="start" gap="2">
          <HStack gap="3" marginBottom="1">
            <RegularEmblem size={44} still />
            <SectionHeading>You are a regular volunteer</SectionHeading>
          </HStack>
          <Perks perks={perks} />
          <panda.p color="fg.muted" fontSize="sm">
            {regular.validUntil
              ? `Valid until ${formatDay(regular.validUntil)}. Every shift you do moves that date.`
              : "Set by the team."}
          </panda.p>
        </VStack>
      </Card>
    );
  }

  return (
    <Card padding="4">
      <VStack alignItems="start" gap="2">
        <SectionHeading>Become a regular</SectionHeading>
        <panda.p>
          Do {rule.minShifts} shifts within {rule.windowDays} days.
          {regular.basis === "rule" &&
            ` You did ${regular.shiftsInWindow} in the last ${rule.windowDays} days: ${regular.shiftsNeeded} to go.`}
        </panda.p>
        {regular.basis === "rule" && (
          <ProgressBar value={regular.shiftsInWindow} max={rule.minShifts} />
        )}
        {perks.length > 0 && (
          <panda.div color="fg.muted" fontSize="sm">
            Regulars get:
            <Perks perks={perks} />
          </panda.div>
        )}
      </VStack>
    </Card>
  );
};

const Perks = ({ perks }: { perks: string[] }) => {
  if (perks.length === 0) {
    return null;
  }

  return (
    <panda.ul listStyleType="disc" paddingLeft="5">
      {perks.map((perk) => (
        <li key={perk}>{perk}</li>
      ))}
    </panda.ul>
  );
};
