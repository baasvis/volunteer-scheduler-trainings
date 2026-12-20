import { TZDate } from "@date-fns/tz";
import { TIME_ZONE } from "@/utils/tz-format";

export const at = (day: Date, [hour, minute]: [number, number]) => {
  const d = new TZDate(day, TIME_ZONE);
  return new TZDate(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    hour,
    minute,
    TIME_ZONE,
  );
};

export const weekdayOf = (day: Date) => new TZDate(day, TIME_ZONE).getDay();
