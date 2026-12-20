"use client";

import { useMutation } from "@tanstack/react-query";
import { signOffTraining } from "@/actions/sign-off-training";
import { Button } from "@/components/ui/button";
import { toaster } from "@/components/ui/toast";
import type { Trainer } from "@/lib/services/get-trainers";

type Props = {
  skillId: number;
  trainer: Trainer;
};

export const SignOffAll = ({ skillId, trainer }: Props) => {
  const signOff = useMutation({
    mutationFn: () => signOffTraining({ skillId, trainerId: trainer.id }),
    onSuccess: (result) => {
      if (!result.success) {
        toaster.create({ type: "error", title: result.message });
      }
    },
    onError: () =>
      toaster.create({ type: "error", title: "Could not save the sign-off" }),
  });

  return (
    <Button
      size="sm"
      disabled={signOff.isPending}
      onClick={() => signOff.mutate()}
    >
      {trainer.name} signs off the whole training
    </Button>
  );
};
