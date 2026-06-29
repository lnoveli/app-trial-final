export const compareWithLast = (history, session, exerciseName) => {
  const previous = [...history]
    .reverse()
    .flatMap(item => item.exercises || [])
    .find(exercise => exercise.name === exerciseName);
  const current = session.exercises.find(exercise => exercise.name === exerciseName);
  if (!previous || !current) return { label: "Primeira sessao", tone: "neutral" };

  const prevBest = bestSet(previous.logs);
  const currBest = bestSet(current.logs);
  const loadDelta = currBest.weight - prevBest.weight;
  const repDelta = currBest.reps - prevBest.reps;

  if (loadDelta > 0) return { label: `↑ +${loadDelta} kg`, tone: "positive" };
  if (repDelta > 0) return { label: `↑ +${repDelta} reps`, tone: "positive" };
  if (loadDelta < 0 || repDelta < 0) return { label: `${loadDelta < 0 ? `${loadDelta} kg` : `${repDelta} reps`}`, tone: "warning" };
  return { label: "Estavel", tone: "neutral" };
};

export const records = history => {
  const all = history.flatMap(session =>
    (session.exercises || []).flatMap(exercise =>
      exercise.logs.map(log => ({ ...log, exercise: exercise.name, sessionDate: session.startedAt, tonnage: Number(log.weight || 0) * Number(log.reps || 0) }))
    )
  );
  return {
    biggestLoad: maxBy(all, item => Number(item.weight || 0)),
    biggestTonnage: maxBy(history, item => Number(item.tonnage || 0)),
    biggestVolume: maxBy(history, item => Number(item.volume || 0))
  };
};

const bestSet = logs => logs.reduce((best, log) => {
  const weight = Number(log.weight || 0);
  const reps = Number(log.reps || 0);
  return weight * reps > best.weight * best.reps ? { weight, reps } : best;
}, { weight: 0, reps: 0 });

const maxBy = (items, getter) => items.reduce((best, item) => (getter(item) > getter(best || {}) ? item : best), null);
