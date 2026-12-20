import Link from "next/link";
import { button } from "styled-system/recipes";
import { isSession } from "@/lib/engagement/sessions";
import { eventHref } from "@/lib/engagement/urls";
import type { Skill } from "@/payload-types";

type Props = {
  skill: Pick<Skill, "length">;
  next?: { eventId: number; start: Date };
};

export const SessionSignUpLink = ({ skill, next }: Props) => {
  if (!next || !isSession(skill)) {
    return null;
  }

  return (
    <Link
      href={eventHref(next)}
      className={button({ variant: "outline", size: "sm" })}
    >
      Sign up
    </Link>
  );
};
