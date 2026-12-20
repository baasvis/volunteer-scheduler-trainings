import { CheckIcon } from "lucide-react";
import { panda } from "styled-system/jsx";
import type { GuideSection } from "@/lib/services/get-skill-guide";

type Props = {
  number: number;
  state: GuideSection["state"];
};

export const StepBadge = ({ number, state }: Props) => (
  <panda.span
    flex="none"
    width="8"
    height="8"
    borderRadius="full"
    display="inline-flex"
    alignItems="center"
    justifyContent="center"
    fontWeight="semibold"
    fontSize="sm"
    bg={state === "done" ? "colorPalette.default" : "colorPalette.a3"}
    color={state === "done" ? "colorPalette.fg" : "colorPalette.text"}
    borderWidth={state === "half" ? "2px" : undefined}
    borderColor="colorPalette.default"
    aria-hidden="true"
  >
    {state === "done" ? (
      <panda.span display="inline-flex" width="4" height="4">
        <CheckIcon />
      </panda.span>
    ) : (
      number
    )}
  </panda.span>
);
