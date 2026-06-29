import { $, $$, downloadJson, formatDate, formatShortDate, haptic, loadJsonFile, readFileAsDataURL, safeUUID, svgTechnique, todayISO } from "./utils.js";
import { weeklySummary } from "./history.js";
import { buildStats } from "./statistics.js";
import { buildCalendar } from "./calendar.js";
import { compareWithLast, records } from "./progression.js";
import { createSession, markSet, advanceSession, isSessionComplete, summarizeSession } from "./workout.js";
import { drawBarChart, drawDonutChart, drawLineChart } from "./charts.js";

const nav = [
  { id: "home", label: "Inicio", icon: "⌂" },
  { id: "train", label: "Treino", icon: "◉" },
  { id: "stats", label: "Stats", icon: "▥" },
  { id: "calendar", label: "Agenda", icon: "□" },
  { id: "more", label: "Mais", icon: "＋" }
];

export class ShapeRugbyUI {
  constructor({ app, bottomNav, toast, photoInput, storage, workouts, timer }) {
    this.app = app;
    this.bottomNav = bottomNav;
    this.toast = toast;
    this.photoInput = photoInput;
    this.storage = storage;
    this.workouts = workouts;
    this.timer = timer;
    this.route = "home";
    this.selectedWorkout = workouts[0];
    this.timerSnapshot = { progress: 0, label: "00:00", remaining: 0 };
    this.bindTimer();
  }

  init() {
    this.renderNav();
    this.render();
    this.bindGlobal();
  }

  bindTimer() {
    this.timer.onTick = snapshot => {
      this.timerSnapshot = snapshot;
      this.updateTimerUI();
    };
    this.timer.onDone = () => this.notify("Descanso finalizado");
  }

  bindGlobal() {
    document.addEventListener("click", event => {
      const action = event.target.closest("[data-action]");
      if (!action) return;
      this.handleAction(action.dataset.action, action);
    });

    document.addEventListener("input", event => {
      const target = event.target;
      if (target.matches("[data-user]")) this.updateUser(target);
      if (target.matches("[data-weight-input]")) this.previewWeight(target.value);
      if (target.matches("[data-log]")) this.persistLogInput(target);
    });

    this.photoInput.addEventListener("change", async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      const dataUrl = await readFileAsDataURL(file);
      this.storage.update(state => state.photos.push({ id: safeUUID(), date: todayISO(), dataUrl }));
      this.notify("Foto salva localmente");
      this.render();
    });

    let startX = 0;
    this.app.addEventListener("touchstart", event => (startX = event.touches[0].clientX), { passive: true });
    this.app.addEventListener("touchend", event => {
      const delta = event.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 80) this.moveRoute(delta < 0 ? 1 : -1);
    }, { passive: true });

    let pullStart = 0;
    this.app.addEventListener("touchstart", event => {
      if (window.scrollY === 0) pullStart = event.touches[0].clientY;
    }, { passive: true });
    this.app.addEventListener("touchend", event => {
      if (pullStart && event.changedTouches[0].clientY - pullStart > 120) {
        this.notify("Atualizado");
        this.render();
      }
      pullStart = 0;
    }, { passive: true });
  }

  renderNav() {
    this.bottomNav.innerHTML = nav.map(item => `
      <button class="nav-item ${this.route === item.id ? "active" : ""}" data-action="route" data-route="${item.id}" aria-label="${item.label}">
        <span>${item.icon}</span>
        <small>${item.label}</small>
      </button>
    `).join("");
  }

  render() {
    this.renderNav();
    const state = this.storage.get();
    const views = {
      home: () => this.home(state),
      train: () => this.train(state),
      stats: () => this.stats(state),
      calendar: () => this.calendar(state),
      more: () => this.more(state)
    };
    this.app.innerHTML = views[this.route]();
    requestAnimationFrame(() => this.afterRender());
  }

  afterRender() {
    const state = this.storage.get();
    if (this.route === "stats") {
      const stats = buildStats(state);
      drawBarChart($("#weekly-chart"), stats.weekly.slice(-6), { color: "#B5F23A" });
      drawBarChart($("#monthly-chart"), stats.monthly.slice(-6), { color: "#F6F7F5" });
      drawLineChart($("#weight-chart"), stats.bodyWeight.slice(-14), { color: "#B5F23A" });
      drawDonutChart($("#group-chart"), stats.muscleGroups);
    }
    this.updateTimerUI();
  }

  home(state) {
    const weekly = weeklySummary(state.history);
    const workout = this.workouts.find(item => item.id === state.lastWorkoutId) || this.workouts[0];
    return `
      <section class="screen enter">
        <header class="topbar">
          <div>
            <p class="eyebrow">Shape Rugby</p>
            <h1>Ola, <input class="name-input" data-user="name" value="${state.user.name}" aria-label="Nome do usuario"></h1>
            <p class="muted">${formatDate(new Date())}</p>
          </div>
          <div class="logo-mark">SR</div>
        </header>

        <section class="hero-panel">
          <div>
            <p class="eyebrow">Treino do dia</p>
            <h2>${workout.name}</h2>
            <p>${workout.title}</p>
          </div>
          <button class="primary big" data-action="start-workout" data-workout="${workout.id}">Iniciar treino</button>
        </section>

        <section class="metric-grid">
          ${this.metric("Volume semanal", weekly.volume, "reps")}
          ${this.metric("Tonelagem", Math.round(weekly.tonnage), "kg")}
          ${this.metric("Series", weekly.sets, "feitas")}
          ${this.metric("Frequencia", weekly.sessions, "treinos")}
        </section>

        <section class="content-band">
          <div class="section-head"><h3>Ultimo treino</h3><span>${weekly.last ? formatShortDate(weekly.last.startedAt) : "Sem registro"}</span></div>
          ${weekly.last ? this.historyCard(weekly.last) : `<div class="empty">Seu primeiro registro vai aparecer aqui assim que voce finalizar um treino.</div>`}
        </section>
      </section>`;
  }

  train(state) {
    if (state.activeSession) return this.session(state);
    return `
      <section class="screen enter">
        <header class="topbar compact">
          <div><p class="eyebrow">Treinos</p><h1>Bloco 10 semanas</h1></div>
        </header>
        <div class="workout-list">
          ${this.workouts.map(workout => `
            <article class="workout-card">
              <div>
                <p class="eyebrow">${workout.name}</p>
                <h2>${workout.title}</h2>
                <p>${workout.focus}</p>
              </div>
              <ul>${workout.warmup.map(item => `<li>${item}</li>`).join("")}</ul>
              <button class="secondary" data-action="start-workout" data-workout="${workout.id}">Comecar</button>
            </article>
          `).join("")}
        </div>
      </section>`;
  }

  session(state) {
    const session = state.activeSession;
    const exercise = session.exercises[session.currentExercise];
    const progress = session.exercises.filter(item => item.logs.every(log => log.done)).length / session.exercises.length;
    const comparison = compareWithLast(state.history, session, exercise.name);
    return `
      <section class="screen session-screen enter">
        <header class="session-header">
          <button class="icon-button" data-action="cancel-session" aria-label="Cancelar">×</button>
          <div>
            <p class="eyebrow">${session.workoutName}</p>
            <h1>${exercise.name}</h1>
          </div>
          <span class="pill ${comparison.tone}">${comparison.label}</span>
        </header>
        <div class="progress-line"><span style="width:${progress * 100}%"></span></div>

        <article class="exercise-focus">
          <p class="muscle">${exercise.group}</p>
          <h2>${exercise.sets}x${exercise.reps} · RIR ${exercise.rir}</h2>
          <p>${exercise.execution}</p>
          ${exercise.advancedTechnique ? `<strong>${exercise.advancedTechnique}</strong>` : ""}
          <small>${exercise.notes}</small>
        </article>

        <div class="set-list">
          ${exercise.logs.map((log, index) => this.setRow(log, session.currentExercise, index)).join("")}
        </div>

        <section class="timer-card">
          <div class="timer-ring" data-timer-ring>
            <span data-timer-label>${this.timerSnapshot.label}</span>
          </div>
          <div class="timer-actions">
            <button class="secondary" data-action="skip-rest">Pular descanso</button>
            <button class="ghost" data-action="reset-rest">Reiniciar</button>
          </div>
        </section>

        <button class="primary big" data-action="finish-session" ${isSessionComplete(session) ? "" : "disabled"}>Finalizar treino</button>
      </section>`;
  }

  stats(state) {
    const stats = buildStats(state);
    return `
      <section class="screen enter">
        <header class="topbar compact"><div><p class="eyebrow">Estatisticas</p><h1>Performance</h1></div></header>
        <section class="metric-grid">
          ${this.metric("Consistencia", stats.consistency, "%")}
          ${this.metric("Carga media", stats.avgLoad.toFixed(1), "kg")}
          ${this.metric("IMC", stats.bmi.toFixed(1), "")}
          ${this.metric("Media peso", stats.weeklyWeightAverage.toFixed(1), "kg")}
        </section>
        ${this.chartPanel("Volume semanal", "weekly-chart")}
        ${this.chartPanel("Volume mensal", "monthly-chart")}
        ${this.chartPanel("Peso corporal", "weight-chart")}
        ${this.chartPanel("Grupo muscular", "group-chart")}
      </section>`;
  }

  calendar(state) {
    const days = buildCalendar(state.history);
    return `
      <section class="screen enter">
        <header class="topbar compact"><div><p class="eyebrow">Calendario</p><h1>${new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date())}</h1></div></header>
        <div class="calendar-grid">
          ${["D","S","T","Q","Q","S","S"].map(day => `<b>${day}</b>`).join("")}
          ${days.map(day => `
            <button class="day ${day.currentMonth ? "" : "muted-day"} ${day.trained ? "trained" : ""} ${day.missed ? "missed" : ""}" data-action="open-day" data-date="${day.iso}">
              <span>${day.day}</span>
              ${day.sessions.length ? `<small>${day.sessions.length}</small>` : ""}
            </button>
          `).join("")}
        </div>
        <section class="content-band">
          <h3>Historico</h3>
          ${(state.history || []).slice(-8).reverse().map(item => this.historyCard(item)).join("") || `<div class="empty">Nenhum treino finalizado ainda.</div>`}
        </section>
      </section>`;
  }

  more(state) {
    const rec = records(state.history);
    return `
      <section class="screen enter">
        <header class="topbar compact"><div><p class="eyebrow">Mais</p><h1>Corpo, ciencia e dados</h1></div></header>
        <section class="content-band">
          <div class="section-head"><h3>Peso corporal</h3><span>${todayISO()}</span></div>
          <div class="inline-form">
            <input type="number" step="0.1" data-weight-input placeholder="kg">
            <button class="secondary" data-action="save-weight">Salvar</button>
          </div>
          <p class="muted" id="weight-preview">IMC calculado automaticamente.</p>
        </section>
        <section class="content-band">
          <div class="section-head"><h3>Fotos</h3><button class="ghost" data-action="add-photo">Adicionar</button></div>
          <div class="photo-strip">${state.photos.map(photo => `<img src="${photo.dataUrl}" alt="Foto de evolucao em ${photo.date}">`).join("") || `<div class="empty">Compare sua evolucao lado a lado salvando fotos locais.</div>`}</div>
        </section>
        <section class="content-band">
          <h3>Checklist</h3>
          <div class="check-grid">
            ${["Sono","Agua","Refeicao","Creatina","Motivacao","Pump","Energia","Dor"].map(item => `<label><input type="checkbox" data-action="toggle-check" data-check="${item}" ${state.checklist?.[todayISO()]?.[item] ? "checked" : ""}>${item}</label>`).join("")}
          </div>
        </section>
        <section class="content-band">
          <h3>Parametros</h3>
          <div class="parameter-list">
            <p><strong>Descanso compostos:</strong> 2-3 min</p>
            <p><strong>Descanso isoladores:</strong> 60-90 s</p>
            <p><strong>RIR semanas 1-4:</strong> 2</p>
            <p><strong>RIR semanas 5-10:</strong> 0-1</p>
            <p><strong>Cadencia excentrica:</strong> 2-3 s</p>
          </div>
        </section>
        <section class="technique-grid">
          ${this.workouts.program.techniques.map(tech => `
            <article class="technique-card">
              ${svgTechnique(tech.name)}
              <h3>${tech.name}</h3>
              <p>${tech.summary}</p>
              <small>${tech.science}</small>
            </article>
          `).join("")}
        </section>
        <section class="content-band">
          <h3>Recordes</h3>
          <p>Maior carga: ${rec.biggestLoad ? `${rec.biggestLoad.exercise} · ${rec.biggestLoad.weight} kg` : "Aguardando dados"}</p>
          <p>Maior volume: ${rec.biggestVolume ? `${rec.biggestVolume.volume} reps` : "Aguardando dados"}</p>
          <p>Maior tonelagem: ${rec.biggestTonnage ? `${Math.round(rec.biggestTonnage.tonnage)} kg` : "Aguardando dados"}</p>
        </section>
        <section class="content-band danger-zone">
          <h3>Backup</h3>
          <div class="button-row">
            <button class="secondary" data-action="export">Exportar JSON</button>
            <button class="ghost" data-action="import">Importar JSON</button>
            <button class="danger" data-action="clear">Limpar dados</button>
          </div>
          <input id="import-input" type="file" accept="application/json" hidden>
        </section>
      </section>`;
  }

  metric(label, value, suffix) {
    return `<article class="metric-card"><span>${label}</span><strong>${value}</strong><small>${suffix}</small></article>`;
  }

  chartPanel(title, id) {
    return `<section class="chart-panel"><div class="section-head"><h3>${title}</h3></div><canvas id="${id}" height="190"></canvas></section>`;
  }

  setRow(log, exerciseIndex, setIndex) {
    return `
      <article class="set-row ${log.done ? "done" : ""}">
        <strong>Serie ${log.set}</strong>
        <label>kg<input data-log="weight" data-exercise="${exerciseIndex}" data-set="${setIndex}" type="number" inputmode="decimal" value="${log.weight}"></label>
        <label>reps<input data-log="reps" data-exercise="${exerciseIndex}" data-set="${setIndex}" type="number" inputmode="numeric" value="${log.reps}"></label>
        <label>RPE<input data-log="rpe" data-exercise="${exerciseIndex}" data-set="${setIndex}" type="number" inputmode="decimal" min="1" max="10" value="${log.rpe}"></label>
        <label>RIR<input data-log="rir" data-exercise="${exerciseIndex}" data-set="${setIndex}" type="number" inputmode="numeric" min="0" max="5" value="${log.rir}"></label>
        <button class="icon-button" data-action="complete-set" data-exercise="${exerciseIndex}" data-set="${setIndex}" aria-label="Concluir serie">✓</button>
      </article>`;
  }

  historyCard(item) {
    return `
      <article class="history-card">
        <div><strong>${item.workoutName}</strong><span>${formatShortDate(item.startedAt)} · ${Math.round(item.duration / 60)} min</span></div>
        <div><b>${Math.round(item.tonnage)}</b><small>kg</small></div>
      </article>`;
  }

  handleAction(action, element) {
    haptic(8);
    const handlers = {
      route: () => { this.route = element.dataset.route; this.render(); },
      "start-workout": () => this.startWorkout(element.dataset.workout),
      "complete-set": () => this.completeSet(Number(element.dataset.exercise), Number(element.dataset.set)),
      "skip-rest": () => this.timer.stop(false),
      "reset-rest": () => this.timer.reset(),
      "finish-session": () => this.finishSession(),
      "cancel-session": () => this.cancelSession(),
      "save-weight": () => this.saveWeight(),
      "add-photo": () => this.photoInput.click(),
      export: () => downloadJson(`shape-rugby-backup-${todayISO()}.json`, this.storage.export()),
      import: () => this.importBackup(),
      clear: () => this.clearData(),
      "open-day": () => this.openDay(element.dataset.date),
      "toggle-check": () => this.toggleChecklist(element)
    };
    handlers[action]?.();
  }

  startWorkout(id) {
    const workout = this.workouts.find(item => item.id === id);
    this.storage.update(state => {
      state.activeSession = createSession(workout);
      state.lastWorkoutId = workout.id;
    });
    this.route = "train";
    this.render();
  }

  completeSet(exerciseIndex, setIndex) {
    const state = this.storage.get();
    let session = markSet(state.activeSession, exerciseIndex, setIndex, this.readLogValues(exerciseIndex, setIndex));
    const rest = session.exercises[exerciseIndex].logs[setIndex].restSeconds || session.exercises[exerciseIndex].restSeconds;
    session = advanceSession(session);
    this.storage.set({ activeSession: session });
    this.timer.start(rest);
    this.render();
  }

  readLogValues(exerciseIndex, setIndex) {
    const root = this.app;
    const get = key => root.querySelector(`[data-log="${key}"][data-exercise="${exerciseIndex}"][data-set="${setIndex}"]`)?.value || 0;
    return { weight: Number(get("weight")), reps: Number(get("reps")), rpe: Number(get("rpe")), rir: Number(get("rir")) };
  }

  persistLogInput(target) {
    const state = this.storage.get();
    if (!state.activeSession) return;
    this.storage.update(draft => {
      draft.activeSession.exercises[target.dataset.exercise].logs[target.dataset.set][target.dataset.log] = Number(target.value);
    });
  }

  finishSession() {
    const summary = summarizeSession(this.storage.get().activeSession);
    this.storage.update(state => {
      state.history.push(summary);
      state.activeSession = null;
      state.lastWorkoutId = summary.workoutId === "A" ? "B" : summary.workoutId === "B" ? "C" : "A";
    });
    this.timer.stop(false);
    this.route = "home";
    this.notify("Treino salvo com sucesso");
    this.render();
  }

  cancelSession() {
    this.storage.set({ activeSession: null });
    this.timer.stop(false);
    this.render();
  }

  saveWeight() {
    const input = $("[data-weight-input]");
    const weight = Number(input?.value || 0);
    if (!weight) return this.notify("Informe um peso valido");
    this.storage.update(state => state.bodyWeight.push({ date: todayISO(), weight }));
    this.notify("Peso registrado");
    this.render();
  }

  previewWeight(value) {
    const weight = Number(value);
    const height = Number(this.storage.get().user.bodyHeightCm) / 100;
    const bmi = weight && height ? weight / (height * height) : 0;
    $("#weight-preview").textContent = bmi ? `IMC estimado: ${bmi.toFixed(1)}` : "IMC calculado automaticamente.";
  }

  updateUser(target) {
    this.storage.update(state => {
      state.user[target.dataset.user] = target.value || "Atleta";
    });
  }

  async importBackup() {
    const input = $("#import-input");
    input.onchange = async () => {
      try {
        const payload = await loadJsonFile(input.files[0]);
        this.storage.import(payload);
        this.notify("Backup importado");
        this.render();
      } catch {
        this.notify("Arquivo invalido");
      }
    };
    input.click();
  }

  clearData() {
    if (!confirm("Limpar todos os dados locais do Shape Rugby?")) return;
    this.storage.clear();
    this.route = "home";
    this.render();
  }

  openDay(date) {
    const sessions = this.storage.get().history.filter(item => item.startedAt.startsWith(date));
    this.notify(sessions.length ? `${sessions.length} treino(s) em ${date}` : "Nenhum treino nesse dia");
  }

  toggleChecklist(element) {
    const key = element.dataset.check;
    this.storage.update(state => {
      state.checklist[todayISO()] = state.checklist[todayISO()] || {};
      state.checklist[todayISO()][key] = element.checked;
    });
    this.notify("Checklist atualizado");
  }

  moveRoute(direction) {
    const index = nav.findIndex(item => item.id === this.route);
    this.route = nav[Math.max(0, Math.min(nav.length - 1, index + direction))].id;
    this.render();
  }

  updateTimerUI() {
    const label = $("[data-timer-label]");
    const ring = $("[data-timer-ring]");
    if (label) label.textContent = this.timerSnapshot.label;
    if (ring) ring.style.setProperty("--timer-progress", `${this.timerSnapshot.progress * 360}deg`);
  }

  notify(message) {
    this.toast.textContent = message;
    this.toast.classList.add("show");
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove("show"), 2200);
  }
}
