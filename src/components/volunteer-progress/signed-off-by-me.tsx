import Link from "next/link";
import { Box, HStack, panda, VStack } from "styled-system/jsx";
import { Card } from "@/components/card";
import { SectionHeading } from "@/components/section-heading";
import { getSignOffsBy } from "@/lib/services/get-sign-offs-by";
import { format } from "@/utils/tz-format";
import { UndoSignOffButton } from "./undo-sign-off-button";

type Props = {
  userId: number;
};

export const SignedOffByMe = async ({ userId }: Props) => {
  const { rows, more } = await getSignOffsBy(userId);

  if (rows.length === 0) {
    return null;
  }

  return (
    <section>
      <SectionHeading marginBottom="2">Signed off in your name</SectionHeading>
      <panda.p color="fg.muted" fontSize="sm" marginBottom="3">
        Trainings signed off with your name in the last 30 days, from your own
        account or on the learner's phone. Was one not you? Undo it.
      </panda.p>
      <VStack gap="2" alignItems="stretch">
        {rows.map(({ learner, skill, at }) => (
          <Card key={`${learner.id}-${skill.id}`} padding="3">
            <HStack justifyContent="space-between" flexWrap="wrap" gap="3">
              <Box>
                <panda.p fontWeight="medium">{learner.name}</panda.p>
                <panda.p color="fg.muted" fontSize="sm">
                  <Link href={`/skills/${skill.id}`}>{skill.title}</Link>,{" "}
                  {format(at, "d MMM")}
                </panda.p>
              </Box>
              <UndoSignOffButton skillId={skill.id} learnerId={learner.id} />
            </HStack>
          </Card>
        ))}
      </VStack>
      {more && (
        <panda.p color="fg.muted" fontSize="sm" marginTop="3">
          There are more than fit here. Ask an admin for the full list.
        </panda.p>
      )}
    </section>
  );
};
