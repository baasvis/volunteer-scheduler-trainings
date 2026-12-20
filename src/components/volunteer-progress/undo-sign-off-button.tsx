"use client";

import { useMutation } from "@tanstack/react-query";
import { undoSignOff } from "@/actions/undo-sign-off";
import { Button } from "@/components/ui/button";
import { toaster } from "@/components/ui/toast";

type Props = {
  skillId: number;
  learnerId: number;
};

export const UndoSignOffButton = ({ skillId, learnerId }: Props) => {
  const undo = useMutation({
    mutationFn: () => undoSignOff({ skillId, learnerId }),
    onSuccess: (result) => {
      if (!result.success) {
        toaster.create({ type: "error", title: result.message });
      }
    },
    onError: () =>
      toaster.create({ type: "error", title: "Could not undo the sign-off" }),
  });

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={undo.isPending}
      onClick={() => undo.mutate()}
    >
      Not me, undo
    </Button>
  );
};
