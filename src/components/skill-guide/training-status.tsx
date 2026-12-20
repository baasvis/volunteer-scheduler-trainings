import type { ReactNode } from "react";
import { HStack, panda } from "styled-system/jsx";
import { SessionSignUpLink } from "@/components/session-sign-up-link";
import { unlockNote } from "@/lib/engagement/badges";
import { sessionNote } from "@/lib/engagement/sessions";
import type { SkillGuide } from "@/lib/services/get-skill-guide";

type Props = {
  guide: SkillGuide;
};

export const TrainingStatus = ({ guide }: Props) => {
  if (guide.earned) {
    return <StatusLine>You have this skill.</StatusLine>;
  }

  if (guide.locked) {
    return (
      <StatusLine>You can learn this {unlockNote(guide.locked)}.</StatusLine>
    );
  }

  return (
    <HStack
      justifyContent="space-between"
      gap="3"
      flexWrap="wrap"
      _print={{ display: "none" }}
    >
      <panda.p color="fg.muted">
        You're ready to learn this. {sessionNote(guide, guide.next)}
      </panda.p>
      <SessionSignUpLink skill={guide} next={guide.next} />
    </HStack>
  );
};

const StatusLine = ({ children }: { children: ReactNode }) => (
  <panda.p color="fg.muted" _print={{ display: "none" }}>
    {children}
  </panda.p>
);
