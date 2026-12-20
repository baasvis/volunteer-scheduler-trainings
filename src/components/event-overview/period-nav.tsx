import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { HStack } from "styled-system/jsx";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import {
  type CalendarView,
  movePeriod,
  periodLabel,
  today,
} from "@/lib/mappers/calendar";

type Props = {
  date: Date;
  view: CalendarView;
  onDateChange: (date: Date) => void;
};

export const PeriodNav = ({ date, view, onDateChange }: Props) => (
  <HStack
    justifyContent="space-between"
    flexWrap="wrap"
    gap="2"
    marginBottom="4"
  >
    <SectionHeading aria-live="polite">
      {periodLabel(date, view)}
    </SectionHeading>
    <HStack gap="1">
      <IconButton
        variant="outline"
        size="sm"
        aria-label={`Previous ${view}`}
        onClick={() => onDateChange(movePeriod(date, view, -1))}
      >
        <ChevronLeftIcon />
      </IconButton>
      <Button variant="outline" size="sm" onClick={() => onDateChange(today())}>
        Today
      </Button>
      <IconButton
        variant="outline"
        size="sm"
        aria-label={`Next ${view}`}
        onClick={() => onDateChange(movePeriod(date, view, 1))}
      >
        <ChevronRightIcon />
      </IconButton>
    </HStack>
  </HStack>
);
