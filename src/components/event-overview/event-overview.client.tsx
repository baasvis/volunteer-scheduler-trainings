"use client";

import { utc } from "@date-fns/utc";
import { useQuery } from "@tanstack/react-query";
import { addMonths, endOfDay, max, min, startOfDay, subMonths } from "date-fns";
import {
  CalendarDaysIcon,
  CalendarIcon,
  CalendarRangeIcon,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Box, type BoxProps, Container, HStack } from "styled-system/jsx";
import { EventDetailsDrawer } from "@/components/event-details-sheet";
import { SegmentedNav } from "@/components/segmented-nav";
import {
  CALENDAR_VIEWS,
  type CalendarView,
  dayKey,
  daysBetween,
  groupByDay,
  parseDay,
  periodEnd,
  periodStart,
  toCalendarView,
  today,
} from "@/lib/mappers/calendar";
import type { Event } from "@/payload-types";
import { DayView } from "./day-view";
import { MonthView } from "./month-view";
import { PeriodNav } from "./period-nav";
import { type Filter, TagFilter } from "./tag-filter";
import { WeekView } from "./week-view";

type Props = {
  placeholder?: Event[];
};

const viewIcons = {
  day: <CalendarIcon />,
  week: <CalendarRangeIcon />,
  month: <CalendarDaysIcon />,
};

export const EventOverviewClient = ({
  placeholder: initialEvents,
  ...cssProps
}: Props & BoxProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedEventId, setSelectedEventId] = useState<number | undefined>(
    getInitialEventId(),
  );
  const [selectedFilters, setSelectedFilters] = useState<Filter[]>([]);

  // separation of selectedEvent and isDrawerOpen, otherwise breaks exitAnim
  const [isDrawerOpen, setIsDrawerOpen] = useState(
    selectedEventId !== undefined,
  );

  const view = toCalendarView(searchParams.get("view"));
  const selectedDate = parseDay(searchParams.get("date"));
  const start = today(); // add some disabled buttons
  const earliestShownDate = min([subMonths(start, 1), selectedDate]);
  const latestShownDate = max([addMonths(start, 1), selectedDate]);
  const minDate = startOfDay(
    min([earliestShownDate, periodStart(selectedDate, view)]),
    { in: utc },
  ).toISOString();
  const maxDate = endOfDay(
    max([latestShownDate, periodEnd(selectedDate, view)]),
    { in: utc },
  ).toISOString();

  const {
    data: events = [],
    refetch,
    error,
  } = useQuery<Event[]>({
    queryKey: ["events", initialEvents, selectedFilters, minDate, maxDate],
    queryFn: async () => {
      const url = "/api/events?";
      const searchParams = new URLSearchParams({
        min_date: minDate,
        max_date: maxDate,
      });

      if (selectedFilters.length > 0) {
        selectedFilters.forEach((filter) => {
          if (filter.type === "tag") {
            searchParams.append("tags", filter.label);
          } else {
            searchParams.append("locations", filter.label);
          }
        });
      }

      const res = await fetch(url + searchParams);
      return (await res.json()) as Event[];
    },
    placeholderData: initialEvents,
  });

  const eventsByDay = useMemo(() => groupByDay(events), [events]);

  const completeDateRange = daysBetween(earliestShownDate, latestShownDate).map(
    (date) => ({ date, hasEvents: eventsByDay.has(dayKey(date)) }),
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: getInitialEventId reads searchParams
  useEffect(() => {
    const eventId = getInitialEventId();
    if (eventId !== undefined) setSelectedEventId(eventId);
    setIsDrawerOpen(eventId !== undefined);
  }, [searchParams]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset selected tags on date change
  useEffect(() => {}, [selectedDate]);

  if (error) {
    return `Something went wrong, please try again later. ${error.message}`;
  }

  function getInitialEventId(): number | undefined {
    const value = searchParams.get("eventId");
    if (!value) return undefined;

    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? undefined : parsed;
  }

  function eventsOn(day: Date) {
    return eventsByDay.get(dayKey(day)) ?? [];
  }

  function hrefWith(values: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(values)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    return params.size ? `${pathname}?${params}` : pathname;
  }

  function setParams(values: Record<string, string | null>) {
    router.push(hrefWith(values), { scroll: false });
  }

  function viewParam(nextView: CalendarView) {
    return nextView === "day" ? null : nextView;
  }

  function handleDateSelect(date: Date, nextView = view) {
    setParams({ date: dayKey(date), view: viewParam(nextView) });
  }

  function handleEventSelect(eventId: number) {
    setParams({ eventId: eventId.toString() });
    setSelectedEventId(eventId);
    setIsDrawerOpen(true);
  }

  // A shared event link has no date yet: show the event's day behind it
  function handleEventLoaded(eventDay: Date) {
    if (!searchParams.has("date")) {
      router.replace(hrefWith({ date: dayKey(eventDay) }), { scroll: false });
    }
  }

  function handleGoToToday() {
    setIsDrawerOpen(false);
    setParams({ eventId: null, date: null });
  }

  const PeriodView = view === "month" ? MonthView : WeekView;

  return (
    <Box {...(cssProps as BoxProps)}>
      <Container>
        <HStack
          justifyContent="space-between"
          alignItems="flex-start"
          flexWrap="wrap"
          gap="2"
        >
          <TagFilter
            selectedFilters={selectedFilters}
            onFilterChange={setSelectedFilters}
          />
          <SegmentedNav
            label="Calendar view"
            textTransform="capitalize"
            items={CALENDAR_VIEWS.map((option) => ({
              href: hrefWith({ view: viewParam(option) }),
              label: option,
              icon: viewIcons[option],
              selected: option === view,
            }))}
          />
        </HStack>
      </Container>
      {view === "day" ? (
        <DayView
          date={selectedDate}
          days={completeDateRange}
          events={eventsOn(selectedDate)}
          tagsSelected={selectedFilters.length > 0}
          onDaySelect={handleDateSelect}
          onEventSelect={handleEventSelect}
        />
      ) : (
        <Container marginTop="4" paddingBottom="8">
          <PeriodNav
            date={selectedDate}
            view={view}
            onDateChange={handleDateSelect}
          />
          <PeriodView
            date={selectedDate}
            eventsOn={eventsOn}
            onEventSelect={handleEventSelect}
            onDaySelect={(day) => handleDateSelect(day, "day")}
          />
        </Container>
      )}
      <EventDetailsDrawer
        open={isDrawerOpen}
        eventId={selectedEventId}
        onEventLoaded={handleEventLoaded}
        onClose={(eventStartDate) => {
          setIsDrawerOpen(false);
          setParams({
            eventId: null,
            date: dayKey(eventStartDate ?? selectedDate),
          });
          refetch();
        }}
        onExitComplete={() => setSelectedEventId(undefined)}
        onGoToToday={handleGoToToday}
      />
    </Box>
  );
};
