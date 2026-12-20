"use client";

import type { Message } from "@payload-types";
import { toast, useDocumentInfo, useFormModified } from "@payloadcms/ui";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { css } from "styled-system/css";
import { button } from "styled-system/recipes";
import { sendMessage } from "@/actions/admin/send-message";
import { Button } from "@/components/ui/button";
import { muted } from "@/components/ui/utils";
import type { previewAudience } from "@/lib/engagement/messages";
import { format } from "@/utils/tz-format";

type Preview = Pick<Message, "status"> &
  Awaited<ReturnType<typeof previewAudience>>;

const box = css({
  borderWidth: "1px",
  borderColor: "border.default",
  borderRadius: "l2",
  padding: "4",
  marginY: "6",
  display: "flex",
  flexDirection: "column",
  gap: "3",
});

export const MessageAudienceClient = () => {
  const { id } = useDocumentInfo();
  const modified = useFormModified();
  const router = useRouter();

  const [confirming, setConfirming] = useState(false);

  const audience = useQuery({
    queryKey: ["message-audience", id],
    queryFn: async (): Promise<Preview> => {
      const response = await fetch(
        `/api/admin/messages/${id}/audience/preview`,
      );
      if (!response.ok) {
        throw new Error(`Audience preview failed with ${response.status}`);
      }
      return response.json();
    },
    enabled: Boolean(id),
    refetchOnMount: "always",
  });

  const preview = audience.data;
  const reachable = preview ? preview.matching - preview.optedOut : 0;
  const volunteers = reachable === 1 ? "volunteer" : "volunteers";
  const partlySent = preview?.status === "partly-sent";
  const sendable = preview?.status === "draft" || partlySent;

  const send = useMutation({
    mutationFn: () => sendMessage({ messageId: Number(id) }),
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(
        `Sending to ${reachable} ${volunteers}. This takes a few minutes.`,
      );
      setConfirming(false);
      router.refresh();
      void audience.refetch();
    },
    onError: () => toast.error("Could not send"),
  });

  if (!id) {
    return (
      <div className={box}>
        <strong>Who will get this</strong>
        <p>Save the draft to see who this message will reach.</p>
      </div>
    );
  }

  return (
    <div className={box}>
      <strong>Who will get this</strong>
      {modified && (
        <p className={css({ color: "orange.11" })}>
          You have unsaved changes. Save first: the preview and Send use the
          last saved version.
        </p>
      )}
      {audience.isLoading && <p>Working it out…</p>}
      {audience.isError && <p>Could not load the audience</p>}
      {preview && (
        <>
          <p>{preview.description}.</p>
          <p className={css({ fontSize: "xl" })}>
            <strong>{reachable}</strong> {volunteers}
            {preview.optedOut > 0 &&
              ` (${preview.optedOut} more match but switched off invitations)`}
          </p>
          {preview.sample.length > 0 && (
            <ul
              className={css({
                columns: { base: 1, md: 2 },
                listStyle: "none",
                padding: 0,
                margin: 0,
                fontSize: "sm",
              })}
            >
              {preview.sample.map((volunteer) => (
                <li key={volunteer.id}>
                  {volunteer.name}{" "}
                  <span className={muted}>
                    · {volunteer.shifts} shifts
                    {volunteer.lastShift &&
                      ` · last ${format(new Date(volunteer.lastShift), "d MMM yyyy")}`}
                  </span>
                </li>
              ))}
              {reachable > preview.sample.length && (
                <li>…and {reachable - preview.sample.length} more</li>
              )}
            </ul>
          )}
          <div className={css({ display: "flex", gap: "2", flexWrap: "wrap" })}>
            <Button
              variant="outline"
              size="xs"
              onClick={() => audience.refetch()}
              disabled={audience.isFetching}
            >
              Refresh
            </Button>
            <a
              href={`/api/admin/messages/${id}/audience`}
              className={button({ variant: "outline", size: "xs" })}
            >
              Download list (for WhatsApp etc.)
            </a>
            {sendable && !confirming && (
              <Button
                size="xs"
                disabled={reachable === 0 || modified}
                onClick={() => setConfirming(true)}
              >
                {partlySent
                  ? "Send to everyone who did not get it…"
                  : `Send to ${reachable} ${volunteers}…`}
              </Button>
            )}
            {sendable && confirming && (
              <>
                <Button
                  size="xs"
                  disabled={send.isPending}
                  onClick={() => send.mutate()}
                >
                  {partlySent
                    ? "Yes, send it now"
                    : `Yes, email ${reachable} ${volunteers} now`}
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setConfirming(false)}
                >
                  Cancel
                </Button>
              </>
            )}
            {!sendable && (
              <p>
                This message is {preview.status}. Duplicate it to send something
                similar.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
