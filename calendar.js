import { historyByDate } from "./history.js";

export const buildCalendar = (history, date = new Date()) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  const byDate = historyByDate(history);

  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    const iso = day.toISOString().slice(0, 10);
    return {
      iso,
      day: day.getDate(),
      currentMonth: day.getMonth() === month,
      sessions: byDate[iso] || [],
      trained: Boolean(byDate[iso]),
      missed: day < new Date() && day.getMonth() === month && !byDate[iso]
    };
  });
};
