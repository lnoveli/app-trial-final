import { ShapeRugbyUI } from "./ui.js";
import { storage } from "./storage.js";
import { RestTimer } from "./timer.js";
import { $, todayISO } from "./utils.js";

const bootstrap = async () => {
  storage.load();
  const response = await fetch(new URL("./workouts.json", import.meta.url));
  if (!response.ok) throw new Error(`workouts.json ${response.status}`);
  const data = await response.json();
  const workouts = data.workouts;
  workouts.program = data.program;

  seedDemoIfEmpty();

  const timer = new RestTimer({});
  const ui = new ShapeRugbyUI({
    app: $("#app"),
    bottomNav: $("#bottom-nav"),
    toast: $("#toast"),
    photoInput: $("#photo-input"),
    storage,
    workouts,
    timer
  });

  ui.init();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js"));
  }
};

const seedDemoIfEmpty = () => {
  const state = storage.get();
  if (state.history.length || state.bodyWeight.length) return;
  storage.update(draft => {
    draft.bodyWeight = [
      { date: offsetDate(-6), weight: 83.8 },
      { date: offsetDate(-5), weight: 83.6 },
      { date: offsetDate(-4), weight: 83.9 },
      { date: offsetDate(-2), weight: 84.1 },
      { date: todayISO(), weight: 84.0 }
    ];
  });
};

const offsetDate = days => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

bootstrap().catch(error => {
  console.error(error);
  $("#app").innerHTML = `
    <section class="screen">
      <div class="empty">
        <strong>Nao foi possivel iniciar o Shape Rugby.</strong>
        <p>Confira se as pastas data, js, styles e icons foram enviadas para a raiz do GitHub Pages.</p>
      </div>
    </section>`;
});
