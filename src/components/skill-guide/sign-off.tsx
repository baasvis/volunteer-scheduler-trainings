import Link from "next/link";
import { HStack, panda } from "styled-system/jsx";
import { button } from "styled-system/recipes";
import { Card } from "@/components/card";
import { ProgressBar } from "@/components/progress-bar";
import type { GuideSection } from "@/lib/services/get-skill-guide";
import type { Trainer } from "@/lib/services/get-trainers";
import { SignOffAll } from "./sign-off-all";
import { viewHref } from "./view-href";

type Props = {
  skillId: number;
  earned: boolean;
  steps: GuideSection[];
  trainers: Trainer[];
  trainer?: Trainer;
};

export const SignOff = ({
  skillId,
  earned,
  steps,
  trainers,
  trainer,
}: Props) => {
  const done = steps.filter((step) => earned || step.state === "done").length;

  return (
    <Card padding="4" _print={{ display: "none" }}>
      <panda.p fontSize="sm" fontWeight="semibold">
        Do this training
      </panda.p>
      <panda.p fontSize="sm" color="fg.muted" marginTop="1">
        {earned
          ? "You have done this training."
          : "You and your trainer both tick each step."}
      </panda.p>
      {!earned && trainers.length > 0 && (
        <>
          <panda.p fontSize="sm" fontWeight="medium" marginTop="3">
            Who is training you?
          </panda.p>
          <HStack gap="2" flexWrap="wrap" marginTop="2">
            {trainers.map(({ id, name }) => (
              <Link
                key={id}
                href={viewHref({ trainer: id })}
                scroll={false}
                aria-current={id === trainer?.id ? "true" : undefined}
                className={button({
                  variant: id === trainer?.id ? "solid" : "outline",
                  size: "sm",
                })}
              >
                {name}
              </Link>
            ))}
          </HStack>
        </>
      )}
      {!earned && trainer && (
        <panda.div marginTop="3">
          <panda.p fontSize="sm" color="fg.muted" marginBottom="2">
            Hand your phone to {trainer.name} to sign off: step by step, or the
            whole training at once.
          </panda.p>
          <SignOffAll skillId={skillId} trainer={trainer} />
        </panda.div>
      )}
      <panda.p fontSize="sm" color="fg.muted" marginTop="3" marginBottom="1.5">
        {done} of {steps.length} steps done
      </panda.p>
      <ProgressBar value={done} max={steps.length} />
    </Card>
  );
};
