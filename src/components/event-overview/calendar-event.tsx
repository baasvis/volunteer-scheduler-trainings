import { panda } from "styled-system/jsx";
import { EventButton } from "@/components/event-button";
import { timeOnDay } from "@/lib/mappers/calendar";
import type { Event } from "@/payload-types";
import { format } from "@/utils/tz-format";

type Props = {
  event: Event;
  day: Date;
  compact?: boolean;
  onSelect: (eventId: number) => void;
};

export const CalendarEvent = ({ event, day, compact, onSelect }: Props) => (
  <EventButton.Root
    onClick={() => onSelect(event.id)}
    width="full"
    minWidth="0"
    fontSize="sm"
    lineHeight="tight"
    paddingX="2"
    paddingY={compact ? "1" : "2"}
    borderRadius="l2"
  >
    <panda.span
      display="block"
      color="fg.muted"
      fontVariantNumeric="tabular-nums"
    >
      {timeOnDay(event, day)}
    </panda.span>
    <panda.span
      display="block"
      fontWeight="semibold"
      color="colorPalette.12"
      overflowWrap="anywhere"
      lineClamp={compact ? "2" : "3"}
    >
      {event.title}
    </panda.span>
  </EventButton.Root>
);

type DayNumberProps = {
  day: Date;
  isToday: boolean;
};

export const DayNumber = ({ day, isToday }: DayNumberProps) => (
  <panda.span
    display="inline-grid"
    placeItems="center"
    minWidth="7"
    height="7"
    borderRadius="full"
    fontVariantNumeric="tabular-nums"
    backgroundColor={isToday ? "colorPalette.default" : undefined}
    color={isToday ? "colorPalette.fg" : undefined}
  >
    {format(day, "d")}
  </panda.span>
);
