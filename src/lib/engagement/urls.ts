import { dayKey } from "@/lib/mappers/calendar";
import type { MarkKey } from "./marks";

export const eventHref = (event: { eventId: number; start: Date }) =>
  `/?date=${dayKey(event.start)}&eventId=${event.eventId}`;

export const appUrls = {
  schedule: () => `${process.env.SERVER_URL}/`,
  progress: () => `${process.env.SERVER_URL}/account/progress`,
  account: () => `${process.env.SERVER_URL}/account`,
  mark: (key: MarkKey) => `${process.env.SERVER_URL}/marks/${key}.png`,
  event: (event: { eventId: number; start: Date }) =>
    `${process.env.SERVER_URL}${eventHref(event)}`,
};
