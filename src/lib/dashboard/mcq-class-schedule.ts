/*
|-----------------------------------------
| setting up weekly batch schedule dates
| @author: Codex
|-----------------------------------------
*/
export const CLASS_WEEKDAYS = [
  { value: 6, label: "Saturday", short: "Sat" },
  { value: 0, label: "Sunday", short: "Sun" },
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
] as const;

export function classWeek(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (name: string) => parts.find((entry) => entry.type === name)?.value ?? "";
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  const start = new Date(`${today}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 1) % 7));
  return CLASS_WEEKDAYS.map((day, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index);
    return { ...day, date: date.toISOString().slice(0, 10), today };
  });
}
