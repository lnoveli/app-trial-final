import { deepClone, parseRepTarget, uid, sum, average } from "./utils.js";

export const nextWorkoutId = last => (last === "A" ? "B" : last === "B" ? "C" : "A");

export const createSession = workout => ({
  id: uid("session"),
  workoutId: workout.id,
  workoutName: `${workout.name} - ${workout.title}`,
  startedAt: new Date().toISOString(),
  endedAt: null,
  currentExercise: 0,
  currentSet: 0,
  checklistBefore: {},
  checklistAfter: {},
  exercises: workout.exercises.map(exercise => ({
    ...exercise,
    logs: Array.from({ length: exercise.sets }, (_, index) => ({
      set: index + 1,
      weight: exercise.lastLoad || "",
      reps: parseRepTarget(exercise.reps),
      rpe: 8,
      rir: exercise.rir,
      done: false,
      restSeconds: exercise.restSeconds
    }))
  }))
});

export const markSet = (session, exerciseIndex, setIndex, values) => {
  const next = deepClone(session);
  const log = next.exercises[exerciseIndex].logs[setIndex];
  next.exercises[exerciseIndex].logs[setIndex] = { ...log, ...values, done: true, completedAt: new Date().toISOString() };
  next.currentExercise = exerciseIndex;
  next.currentSet = setIndex;
  return next;
};

export const advanceSession = session => {
  const next = deepClone(session);
  const exercise = next.exercises[next.currentExercise];
  if (next.currentSet < exercise.logs.length - 1) {
    next.currentSet += 1;
    return next;
  }
  if (next.currentExercise < next.exercises.length - 1) {
    next.currentExercise += 1;
    next.currentSet = 0;
  }
  return next;
};

export const isSessionComplete = session => session.exercises.every(exercise => exercise.logs.every(log => log.done));

export const summarizeSession = session => {
  const finished = { ...session, endedAt: session.endedAt || new Date().toISOString() };
  const logs = finished.exercises.flatMap(exercise => exercise.logs.map(log => ({ ...log, group: exercise.group, exercise: exercise.name })));
  const completed = logs.filter(log => log.done);
  const volume = sum(completed.map(log => Number(log.reps || 0)));
  const tonnage = sum(completed.map(log => Number(log.weight || 0) * Number(log.reps || 0)));
  const duration = Math.max(60, Math.round((new Date(finished.endedAt) - new Date(finished.startedAt)) / 1000));
  const maxLoad = Math.max(0, ...completed.map(log => Number(log.weight || 0)));
  return {
    ...finished,
    duration,
    volume,
    tonnage,
    prs: detectSessionPrs(completed),
    avgRest: Math.round(average(completed.map(log => log.restSeconds || 0))),
    setCount: completed.length,
    maxLoad
  };
};

const detectSessionPrs = logs => {
  const byExercise = {};
  logs.forEach(log => {
    const weight = Number(log.weight || 0);
    if (!byExercise[log.exercise] || weight > byExercise[log.exercise].weight) {
      byExercise[log.exercise] = { exercise: log.exercise, weight, reps: Number(log.reps || 0) };
    }
  });
  return Object.values(byExercise).filter(pr => pr.weight > 0).slice(0, 5);
};
