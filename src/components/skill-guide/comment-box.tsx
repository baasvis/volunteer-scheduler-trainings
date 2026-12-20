"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { panda } from "styled-system/jsx";
import { commentOnTraining } from "@/actions/comment-on-training";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { toaster } from "@/components/ui/toast";
import { COMMENT_MAX_LENGTH } from "@/lib/notion-limits";

type Props = {
  skillId: number;
};

export const CommentBox = ({ skillId }: Props) => {
  const [text, setText] = useState("");

  const send = useMutation({
    mutationFn: (text: string) => commentOnTraining({ skillId, text }),
    onSuccess: (result) => {
      if (!result.success) {
        toaster.create({ type: "error", title: result.message });
        return;
      }
      setText("");
      toaster.create({
        type: "success",
        title:
          "Sent. Thank you: whoever keeps this training up to date will see it.",
      });
    },
    onError: () =>
      toaster.create({
        type: "error",
        title: "It could not be sent. Please tell a staff member instead.",
      }),
  });

  return (
    <panda.form
      borderTopWidth="1px"
      borderColor="border.subtle"
      paddingTop="5"
      _print={{ display: "none" }}
      onSubmit={(event) => {
        event.preventDefault();
        send.mutate(text);
      }}
    >
      <Field.Root>
        <Field.Label fontWeight="semibold">Something to change?</Field.Label>
        <Field.HelperText>
          Something missing, wrong or unclear in this training? Write it here.
          It goes, with your name, to whoever keeps the training up to date.
        </Field.HelperText>
        <Field.Textarea
          value={text}
          maxLength={COMMENT_MAX_LENGTH}
          rows={3}
          bg="bg.default"
          onChange={(event) => setText(event.target.value)}
        />
      </Field.Root>
      <Button
        type="submit"
        size="sm"
        marginTop="2"
        loading={send.isPending}
        disabled={!text.trim()}
      >
        Send
      </Button>
    </panda.form>
  );
};
