import { Grid, HStack, panda } from "styled-system/jsx";
import {
  isSameCalendarDay,
  isSameCalendarMonth,
  weeksOfMonth,
} from "@/lib/mappers/calendar";
import type { Event } from "@/payload-types";
import { format } from "@/utils/tz-format";
import { CalendarEvent, DayNumber } from "./calendar-event";
import type { PeriodViewProps } from "./week-view";

export const MonthView = ({
  date,
  eventsOn,
  onEventSelect,
  onDaySelect,
}: PeriodViewProps) => {
  const weeks = weeksOfMonth(date);
  const today = new Date();

  return (
    <>
      <Grid
        gridTemplateColumns="repeat(7, minmax(0, 1fr))"
        gap="1"
        marginBottom="1"
        aria-hidden="true"
      >
        {weeks[0].map((day) => (
          <panda.div
            key={day.getTime()}
            textAlign="center"
            fontSize="sm"
            fontWeight="medium"
            color="fg.muted"
          >
            <panda.span hideFrom="md">{format(day, "EEEEE")}</panda.span>
            <panda.span hideBelow="md">{format(day, "EEE")}</panda.span>
          </panda.div>
        ))}
      </Grid>
      <Grid gridTemplateColumns="repeat(7, minmax(0, 1fr))" gap="1">
        {weeks.flat().map((day) => (
          <MonthDay
            key={day.getTime()}
            day={day}
            events={eventsOn(day)}
            inMonth={isSameCalendarMonth(day, date)}
            isToday={isSameCalendarDay(day, today)}
            onEventSelect={onEventSelect}
            onDaySelect={onDaySelect}
          />
        ))}
      </Grid>
    </>
  );
};

const dayLabel = (day: Date, count: number) => {
  if (count === 0) return `${format(day, "EEEE d MMMM")}, nothing planned`;
  return `${format(day, "EEEE d MMMM")}, ${count} ${count === 1 ? "shift" : "shifts"}`;
};

type MonthDayProps = {
  day: Date;
  events: Event[];
  inMonth: boolean;
  isToday: boolean;
  onEventSelect: (eventId: number) => void;
  onDaySelect: (day: Date) => void;
};

const MonthDay = ({
  day,
  events,
  inMonth,
  isToday,
  onEventSelect,
  onDaySelect,
}: MonthDayProps) => {
  const shown = events.slice(0, 3);
  const more = events.length - shown.length;

  return (
    <panda.div
      display="flex"
      flexDirection="column"
      gap="1"
      minWidth="0"
      minHeight={{ base: "12", md: "28" }}
      padding={{ md: "1.5" }}
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="l2"
      backgroundColor={inMonth ? "bg.default" : "transparent"}
      color={inMonth ? undefined : "fg.muted"}
    >
      <panda.button
        type="button"
        onClick={() => onDaySelect(day)}
        aria-label={dayLabel(day, events.length)}
        display="flex"
        flexDirection="column"
        alignItems="center"
        alignSelf={{ md: "flex-start" }}
        gap="1"
        width={{ base: "full", md: "auto" }}
        height={{ base: "full", md: "auto" }}
        paddingY={{ base: "1.5", md: "0" }}
        fontSize="sm"
        fontWeight="semibold"
        cursor="pointer"
      >
        <DayNumber day={day} isToday={isToday} />
        <HStack hideFrom="md" columnGap="0.5" height="1.5" aria-hidden="true">
          {shown.map((event) => (
            <panda.span
              key={event.id}
              width="1.5"
              height="1.5"
              borderRadius="full"
              backgroundColor="colorPalette.default"
            />
          ))}
        </HStack>
      </panda.button>
      <panda.div hideBelow="md" display="flex" flexDirection="column" gap="1">
        {shown.map((event) => (
          <CalendarEvent
            key={event.id}
            event={event}
            day={day}
            compact
            onSelect={onEventSelect}
          />
        ))}
        {more > 0 && (
          <panda.button
            type="button"
            onClick={() => onDaySelect(day)}
            alignSelf="flex-start"
            paddingX="2"
            fontSize="sm"
            color="fg.muted"
            cursor="pointer"
            _hover={{ textDecoration: "underline" }}
          >
            {more} more
          </panda.button>
        )}
      </panda.div>
    </panda.div>
  );
};
