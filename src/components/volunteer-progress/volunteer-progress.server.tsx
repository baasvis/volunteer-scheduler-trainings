import { IdCardIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Grid, HStack, panda, VStack } from "styled-system/jsx";
import { button } from "styled-system/recipes";
import { Card } from "@/components/card";
import { formatDay } from "@/lib/engagement/shifts";
import { eventHref } from "@/lib/engagement/urls";
import { getVolunteerProgress } from "@/lib/services/get-volunteer-progress";
import { format } from "@/utils/tz-format";
import { BadgeList } from "./badge-list";
import { RegularStatusCard } from "./regular-status";
import { SignedOffByMe } from "./signed-off-by-me";
import { TrainingList } from "./training-list";

type Props = {
  userId: number;
};

export const VolunteerProgressServer = async ({ userId }: Props) => {
  const progress = await getVolunteerProgress(userId);

  if (!progress) {
    notFound();
  }

  const { summary, regular, skills } = progress;

  return (
    <VStack gap="6" alignItems="stretch">
      <HStack justifyContent="space-between" flexWrap="wrap" gap="3">
        <panda.h1 fontSize="xl" fontWeight="medium">
          My volunteering
        </panda.h1>
        {regular.isRegular && (
          <Link href="/card" className={button()}>
            <IdCardIcon />
            Show my regular card
          </Link>
        )}
      </HStack>

      <Grid
        gridTemplateColumns={{ base: "1fr 1fr", md: "repeat(4, 1fr)" }}
        gap="3"
      >
        <Stat label="Shifts done" value={summary.totalShifts} />
        <Stat label="Last 90 days" value={summary.shiftsLast90} />
        <Stat
          label="Volunteering since"
          value={formatDay(summary.firstShift) ?? "—"}
        />
        <Stat
          label="Next shift"
          value={
            summary.nextShift ? (
              <Link href={eventHref(summary.nextShift)}>
                {format(summary.nextShift.start, "EEE d MMM")}
              </Link>
            ) : (
              "—"
            )
          }
        />
      </Grid>

      <RegularStatusCard
        regular={regular}
        rule={progress.rule}
        perks={progress.perks}
      />
      <BadgeList skills={skills.earned} milestones={progress.milestones} />
      <TrainingList skills={skills} />
      <SignedOffByMe userId={userId} />

      <panda.p>
        <Link href="/account/past-events">See all my past shifts →</Link>
      </panda.p>
    </VStack>
  );
};

type StatProps = {
  label: string;
  value: ReactNode;
};

const Stat = ({ label, value }: StatProps) => (
  <Card padding="4">
    <panda.p color="fg.muted" fontSize="sm">
      {label}
    </panda.p>
    <panda.p fontSize="xl" fontWeight="semibold">
      {value}
    </panda.p>
  </Card>
);
