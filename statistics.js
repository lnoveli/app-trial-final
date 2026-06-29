import { average, getWeekKey, groupBy, sum } from "./utils.js";

export const buildStats = state => {
  const history = state.history || [];
  const weights = state.bodyWeight || [];
  const byWeek = groupBy(history, session => getWeekKey(session.startedAt));
  const weekly = Object.entries(byWeek).map(([week, sessions]) => ({
    label: week.slice(-3),
    volume: sum(sessions.map(item => item.volume)),
    tonnage: sum(sessions.map(item => item.tonnage)),
    sessions: sessions.length
  }));

  const groups = {};
  history.forEach(session => {
    (session.exercises || []).forEach(exercise => {
      groups[exercise.group] = (groups[exercise.group] || 0) + exercise.logs.filter(log => log.done).length;
    });
  });

  const heightM = Number(state.user?.bodyHeightCm || 178) / 100;
  const lastWeightEntry = weights[weights.length - 1];
  const lastWeight = Number(lastWeightEntry?.weight || 0);

  return {
    weekly,
    monthly: aggregateMonth(history),
    bodyWeight: weights.map(item => ({ label: item.date.slice(5), value: Number(item.weight) })),
    avgLoad: average(history.flatMap(session => (session.exercises || []).flatMap(exercise => exercise.logs.map(log => Number(log.weight || 0))))),
    consistency: weekly.length ? Math.round(average(weekly.map(item => Math.min(100, item.sessions / 3 * 100)))) : 0,
    frequency: weekly[weekly.length - 1]?.sessions || 0,
    muscleGroups: Object.entries(groups).map(([label, value]) => ({ label, value })),
    bmi: lastWeight && heightM ? lastWeight / (heightM * heightM) : 0,
    weeklyWeightAverage: average(weights.slice(-7).map(item => Number(item.weight)))
  };
};

const aggregateMonth = history => {
  const grouped = groupBy(history, session => session.startedAt.slice(0, 7));
  return Object.entries(grouped).map(([month, sessions]) => ({
    label: month.slice(5),
    volume: sum(sessions.map(item => item.volume)),
    tonnage: sum(sessions.map(item => item.tonnage)),
    sessions: sessions.length
  }));
};
