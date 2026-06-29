export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const uid = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const deepClone = value => {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const formatDate = (date = new Date(), options = {}) =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long", ...options }).format(new Date(date));

export const formatShortDate = value =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" }).format(new Date(value));

export const formatTime = seconds => {
  const safe = Math.max(0, Math.round(seconds || 0));
  const min = String(Math.floor(safe / 60)).padStart(2, "0");
  const sec = String(safe % 60).padStart(2, "0");
  return `${min}:${sec}`;
};

export const sum = values => values.reduce((total, value) => total + Number(value || 0), 0);

export const average = values => (values.length ? sum(values) / values.length : 0);

export const groupBy = (items, keyGetter) =>
  items.reduce((acc, item) => {
    const key = keyGetter(item);
    acc[key] = acc[key] || [];
    acc[key].push(item);
    return acc;
  }, {});

export const getWeekKey = dateValue => {
  const date = new Date(dateValue);
  const first = new Date(date.getFullYear(), 0, 1);
  const days = Math.floor((date - first) / 86400000);
  return `${date.getFullYear()}-W${String(Math.ceil((days + first.getDay() + 1) / 7)).padStart(2, "0")}`;
};

export const parseRepTarget = reps => {
  const match = String(reps).match(/(\d+)(?:-(\d+))?/);
  if (!match) return 10;
  return Number(match[2] || match[1]);
};

export const haptic = (pattern = 12) => {
  if ("vibrate" in navigator) navigator.vibrate(pattern);
};

export const readFileAsDataURL = file =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const safeUUID = () => {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return uid("local");
};

export const downloadJson = (filename, data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

export const loadJsonFile = file =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(JSON.parse(reader.result));
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });

export const svgTechnique = name => {
  const label = name.slice(0, 2).toUpperCase();
  return `
    <svg class="tech-svg" viewBox="0 0 220 132" aria-hidden="true">
      <defs>
        <linearGradient id="tech-${label}" x1="0" x2="1">
          <stop offset="0" stop-color="#B5F23A"/>
          <stop offset="1" stop-color="#F6F7F5"/>
        </linearGradient>
      </defs>
      <rect x="8" y="8" width="204" height="116" rx="24" fill="#121412" stroke="#2A2D29"/>
      <path d="M38 92 C62 42 86 42 110 86 S158 98 182 38" fill="none" stroke="url(#tech-${label})" stroke-width="10" stroke-linecap="round"/>
      <circle cx="48" cy="86" r="10" fill="#B5F23A"/>
      <circle cx="110" cy="86" r="10" fill="#F6F7F5"/>
      <circle cx="180" cy="42" r="10" fill="#B5F23A"/>
      <text x="110" y="72" text-anchor="middle" fill="#0A0A0A" font-size="28" font-weight="900">${label}</text>
    </svg>`;
};
