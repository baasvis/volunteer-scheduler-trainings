"use client";

import { useMutation } from "@tanstack/react-query";
import { CheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Grid, panda } from "styled-system/jsx";
import { signOffTraining } from "@/actions/sign-off-training";
import {
  type TickTrainingStepResponse,
  tickTrainingStep,
} from "@/actions/tick-training-step";
import { Button, type ButtonProps } from "@/components/ui/button";
import { toaster } from "@/components/ui/toast";
import type { Trainer } from "@/lib/services/get-trainers";

type Props = {
  skillId: number;
  step: string;
  learnerTicked: boolean;
  trainerTicked: boolean;
  // The trainer the learner picked, who signs off on this phone
  trainer?: Trainer;
};

export const StepTicks = ({
  skillId,
  step,
  learnerTicked,
  trainerTicked,
  trainer,
}: Props) => {
  useRefreshWhile(learnerTicked && !trainerTicked && !trainer);

  const signOff = useMutation({
    mutationFn: (trainerId: number) =>
      signOffTraining({ skillId, trainerId, step }),
    onSuccess: showRefusal,
    onError: showFailure,
  });

  const tick = useMutation({
    mutationFn: () =>
      tickTrainingStep({
        skillId,
        step,
        by: "learner",
        ticked: !learnerTicked,
      }),
    onSuccess: showRefusal,
    onError: showFailure,
  });

  return (
    <Grid
      gridTemplateColumns="1fr 1fr"
      gap="2"
      alignItems="center"
      _print={{ display: "none" }}
    >
      <TickButton
        label="Me"
        size="lg"
        ticked={learnerTicked}
        disabled={tick.isPending}
        onClick={() => tick.mutate()}
      />
      {trainer && !trainerTicked ? (
        <TickButton
          label={trainer.name}
          size="lg"
          ticked={false}
          disabled={signOff.isPending}
          onClick={() => signOff.mutate(trainer.id)}
        />
      ) : (
        <panda.p
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          gap="1.5"
          fontSize="sm"
          color="fg.muted"
          textAlign="center"
        >
          {trainerTicked && <CheckIcon size="1em" aria-hidden="true" />}
          {trainerTicked ? "Trainer ticked" : "Waiting for a trainer"}
        </panda.p>
      )}
    </Grid>
  );
};

type TrainerTickProps = {
  skillId: number;
  step: string;
  learnerId: number;
  ticked: boolean;
};

export const TrainerTick = ({
  skillId,
  step,
  learnerId,
  ticked,
}: TrainerTickProps) => {
  const tick = useMutation({
    mutationFn: () =>
      tickTrainingStep({
        skillId,
        step,
        by: "trainer",
        learnerId,
        ticked: !ticked,
      }),
    onSuccess: showRefusal,
    onError: showFailure,
  });

  return (
    <TickButton
      label="Trainer"
      size="md"
      ticked={ticked}
      disabled={tick.isPending}
      onClick={() => tick.mutate()}
    />
  );
};

// The trainer ticks on their own phone, so look for it now and then
const useRefreshWhile = (waiting: boolean) => {
  const router = useRouter();

  useEffect(() => {
    if (!waiting) {
      return;
    }
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, 15_000);

    return () => clearInterval(timer);
  }, [router, waiting]);
};

const showRefusal = (
  result: TickTrainingStepResponse | { success: boolean; message?: string },
) => {
  if (!result.success) {
    toaster.create({ type: "error", title: result.message });
  }
};

const showFailure = () =>
  toaster.create({ type: "error", title: "Could not save the tick" });

type TickButtonProps = {
  label: string;
  size: ButtonProps["size"];
  ticked: boolean;
  disabled: boolean;
  onClick: () => void;
};

const TickButton = ({
  label,
  size,
  ticked,
  disabled,
  onClick,
}: TickButtonProps) => (
  <Button
    minWidth="0"
    size={size}
    variant={ticked ? "solid" : "outline"}
    aria-pressed={ticked}
    disabled={disabled}
    onClick={onClick}
  >
    <panda.span display="inline-flex" width="4" height="4" aria-hidden="true">
      {ticked && <CheckIcon />}
    </panda.span>
    {label}
  </Button>
);
