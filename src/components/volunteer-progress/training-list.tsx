import Link from "next/link";
import { Box, HStack, panda, VStack } from "styled-system/jsx";
import { Card } from "@/components/card";
import { Mark } from "@/components/marks/mark";
import { ProgressBar } from "@/components/progress-bar";
import { SectionHeading } from "@/components/section-heading";
import { SessionSignUpLink } from "@/components/session-sign-up-link";
import { isSession, sessionNote } from "@/lib/engagement/sessions";
import type { VolunteerProgress } from "@/lib/services/get-volunteer-progress";

type Props = {
  skills: VolunteerProgress["skills"];
};

// The list itself is on the skills page; here only the count, and the
// sessions with a date to sign up for.
export const TrainingList = ({ skills }: Props) => {
  const done = skills.earned.filter((skill) => skill.active).length;
  const open = [...skills.ready, ...skills.locked].filter(
    ({ skill }) => skill.written,
  );
  const total = done + open.length;
  const planned = skills.ready.filter(
    ({ skill, next }) => isSession(skill) && next,
  );

  if (total === 0) {
    return null;
  }

  return (
    <section>
      <SectionHeading marginBottom="2">Trainings</SectionHeading>
      <VStack gap="3" alignItems="stretch">
        <Card padding="4">
          <HStack
            justifyContent="space-between"
            flexWrap="wrap"
            gap="3"
            marginBottom="2"
          >
            <panda.p fontWeight="semibold">
              You have done {done} of {total}{" "}
              {total === 1 ? "training" : "trainings"}
            </panda.p>
            <Link href="/skills">See what you can learn next →</Link>
          </HStack>
          <ProgressBar value={done} max={total} />
        </Card>
        {planned.map(({ skill, next }) => (
          <Card key={skill.id} padding="4">
            <HStack justifyContent="space-between" flexWrap="wrap" gap="3">
              <HStack gap="3">
                <Mark mark={skill.badge} size={44} />
                <Box>
                  <panda.p fontWeight="medium">
                    <Link href={`/skills/${skill.id}`}>{skill.title}</Link>
                  </panda.p>
                  <panda.p color="fg.muted" fontSize="sm">
                    {sessionNote(skill, next)}
                  </panda.p>
                </Box>
              </HStack>
              <SessionSignUpLink skill={skill} next={next} />
            </HStack>
          </Card>
        ))}
      </VStack>
    </section>
  );
};
