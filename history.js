import { getWeekKey, sum } from "./utils.js";

export const weeklySummary = history => {
  const key = getWeekKey(new Date());
  const week = history.filter(session => getWeekKey(session.startedAt) === key);
  return {
    sessions: week.length,
    volume: sum(week.map(session => session.volume)),
    tonnage: sum(week.map(session => session.tonnage)),
    sets: sum(week.map(session => session.setCount)),
    last: history[history.length - 1] || null
  };
};

export const historyByDate = history =>
  history.reduce((acc, session) => {
    const day = session.startedAt.slice(0, 10);
    acc[day] = acc[day] || [];
    acc[day].push(session);
    return acc;
  }, {});
