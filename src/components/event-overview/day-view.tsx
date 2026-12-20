import { Box, Container, Grid } from "styled-system/jsx";
import { EventButton } from "@/components/event-button";
import { RichText } from "@/components/lexical/rich-text";
import { Badge } from "@/components/ui/badge";
import type { Event, Location, Tag } from "@/payload-types";
import { DateSelect } from "./date-select";
import { NoEventsMessage } from "./no-events-message";

type Props = {
  date: Date;
  days: { date: Date; hasEvents: boolean }[];
  events: Event[];
  tagsSelected: boolean;
  onDaySelect: (day: Date) => void;
  onEventSelect: (eventId: number) => void;
};

export const DayView = ({
  date,
  days,
  events,
  tagsSelected,
  onDaySelect,
  onEventSelect,
}: Props) => (
  <>
    <DateSelect selectedDate={date} items={days} onDateSelect={onDaySelect} />
    <Container>
      <Grid gap="4">
        {events.length === 0 && <NoEventsMessage tagsSelected={tagsSelected} />}
        {events.map((event) => {
          const signups = event.signups?.docs?.length;
          const tags = (event.tags ?? [])
            .filter((tag): tag is Tag => typeof tag === "object")
            .sort((a, b) => a.text.localeCompare(b.text));
          const locations = (event.locations ?? [])
            .filter(
              (location): location is Location => typeof location === "object",
            )
            .sort((a, b) => a.title.localeCompare(b.title));
          const badges = [
            ...tags.map((tag) => ({ key: `tag-${tag.id}`, text: tag.text })),
            ...locations.map((location) => ({
              key: `location-${location.id}`,
              text: location.title,
            })),
          ];

          return (
            <EventButton.Root
              key={event.id}
              onClick={() => {
                onEventSelect(event.id);
              }}
            >
              <EventButton.Time
                startDate={event.start_date}
                endDate={event.end_date}
              />
              <EventButton.Title>{event.title}</EventButton.Title>
              {badges.length > 0 && (
                <Box display="flex" gap="2" marginY="2" flexWrap="wrap">
                  {badges.map((badge) => (
                    <Badge key={badge.key}>{badge.text}</Badge>
                  ))}
                </Box>
              )}
              <EventButton.Description>
                {event.description && (
                  // The whole card is a button, so its links can't be clicked
                  <RichText
                    data={event.description}
                    css={{ "& a": { pointerEvents: "none" } }}
                  />
                )}
              </EventButton.Description>

              <Box marginTop="4">
                {signups === 0
                  ? "Nobody signed up yet :( be the first!"
                  : `${signups} ${signups === 1 ? "person" : "people"} signed up!`}
              </Box>
            </EventButton.Root>
          );
        })}
      </Grid>
    </Container>
  </>
);
