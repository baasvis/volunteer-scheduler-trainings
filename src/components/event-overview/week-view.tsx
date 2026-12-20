import { ChevronRightIcon } from "lucide-react";
import { Grid, HStack, panda, VStack } from "styled-system/jsx";
import { IconButton } from "@/components/ui/icon-button";
import { daysOfWeek, isSameCalendarDay } from "@/lib/mappers/calendar";
import type { Event } from "@/payload-types";
import { format } from "@/utils/tz-format";
import { CalendarEvent, DayNumber } from "./calendar-event";

export type PeriodViewProps = {
  date: Date;
  eventsOn: (day: Date) => Event[];
  onEventSelect: (eventId: number) => void;
  onDaySelect: (day: Date) => void;
};

export const WeekView = ({
  date,
  eventsOn,
  onEventSelect,
  onDaySelect,
}: PeriodViewProps) => {
  const today = new Date();

  return (
    <Grid
      gridTemplateColumns={{ base: "1fr", md: "repeat(7, minmax(0, 1fr))" }}
      gap={{ base: "5", md: "2" }}
    >
      {daysOfWeek(date).map((day) => {
        const events = eventsOn(day);

        return (
          <section key={day.getTime()}>
            <DayHeading
              day={day}
              isToday={isSameCalendarDay(day, today)}
              onClick={() => onDaySelect(day)}
            />
            <VStack gap="2" alignItems="stretch">
              {events.length > 0 ? (
                events.map((event) => (
                  <CalendarEvent
                    key={event.id}
                    event={event}
                    day={day}
                    onSelect={onEventSelect}
                  />
                ))
              ) : (
                <panda.p fontSize="sm" color="fg.muted">
                  Nothing planned
                </panda.p>
              )}
            </VStack>
          </section>
        );
      })}
    </Grid>
  );
};

type DayHeadingProps = {
  day: Date;
  isToday: boolean;
  onClick: () => void;
};

const DayHeading = ({ day, isToday, onClick }: DayHeadingProps) => (
  <HStack gap="1" marginBottom="2">
    <panda.h3
      display="inline-flex"
      alignItems="center"
      gap="2"
      fontSize="md"
      fontWeight="semibold"
    >
      <panda.span hideFrom="md">{format(day, "EEEE")}</panda.span>
      <panda.span hideBelow="md">{format(day, "EEE")}</panda.span>
      <DayNumber day={day} isToday={isToday} />
      <panda.span hideFrom="md" fontWeight="normal" color="fg.muted">
        {format(day, "MMMM")}
      </panda.span>
    </panda.h3>
    <IconButton
      variant="ghost"
      size="xs"
      aria-label="Show this day"
      onClick={onClick}
    >
      <ChevronRightIcon />
    </IconButton>
  </HStack>
);
