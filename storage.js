import { deepClone } from "./utils.js";

const KEY = "shape-rugby-state-v1";

const defaults = {
  user: { name: "Atleta", bodyHeightCm: 178 },
  settings: { sound: true, haptics: true },
  history: [],
  activeSession: null,
  bodyWeight: [],
  photos: [],
  checklist: {},
  lastWorkoutId: "A"
};

let state = deepClone(defaults);

export const storage = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      state = raw ? { ...deepClone(defaults), ...JSON.parse(raw) } : deepClone(defaults);
    } catch {
      state = deepClone(defaults);
    }
    return state;
  },
  get() {
    return state;
  },
  set(next) {
    state = { ...state, ...next };
    localStorage.setItem(KEY, JSON.stringify(state));
    return state;
  },
  update(mutator) {
    const draft = deepClone(state);
    mutator(draft);
    state = draft;
    localStorage.setItem(KEY, JSON.stringify(state));
    return state;
  },
  export() {
    return { exportedAt: new Date().toISOString(), version: 1, state };
  },
  import(payload) {
    state = payload.state ? { ...deepClone(defaults), ...payload.state } : { ...deepClone(defaults), ...payload };
    localStorage.setItem(KEY, JSON.stringify(state));
    return state;
  },
  clear() {
    localStorage.removeItem(KEY);
    state = deepClone(defaults);
    return state;
  }
};
