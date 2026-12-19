// ---------- Workouts page ----------
const WorkoutsPage = (() => {
  const MUSCLES = [
    ['chest', 'Chest'], ['delts', 'Shoulders'], ['traps', 'Traps'], ['biceps', 'Biceps'], ['triceps', 'Triceps'],
    ['forearms', 'Forearms'], ['abs', 'Abs'], ['obliques', 'Obliques'], ['lats', 'Lats'], ['lowerback', 'Lower back'],
    ['glutes', 'Glutes'], ['quads', 'Quads'], ['hamstrings', 'Hamstrings'], ['calves', 'Calves']
  ];
  // Exercise: [main muscles, helping muscles]
  const EXERCISES = {
    'Bench press': [['chest'], ['triceps', 'delts']],
    'Incline dumbbell press': [['chest', 'delts'], ['triceps']],
    'Incline barbell bench press': [['chest', 'delts'], ['triceps']],
    'Overhead press': [['delts'], ['triceps', 'traps']],
    'Lateral raise': [['delts'], ['traps']],
    'Tricep pushdown': [['triceps'], []],
    'Bicep curl': [['biceps'], ['forearms']],
    'EZ bar curl': [['biceps'], ['forearms']],
    'Hammer curl': [['biceps', 'forearms'], []],
    'Pull-up': [['lats'], ['biceps', 'forearms', 'traps']],
    'Lat pulldown': [['lats'], ['biceps']],
    'Barbell row': [['lats', 'traps'], ['biceps', 'delts', 'lowerback']],
    'Deadlift': [['hamstrings', 'glutes', 'lowerback'], ['traps', 'forearms', 'quads', 'lats']],
    'Romanian deadlift': [['hamstrings', 'glutes'], ['lowerback']],
    'Squat': [['quads', 'glutes'], ['hamstrings', 'lowerback', 'abs']],
    'Leg press': [['quads'], ['glutes', 'hamstrings']],
    'Calf raise': [['calves'], []],
    'Plank': [['abs'], ['obliques']],
    'Crunch': [['abs'], ['obliques']],
    'Push-up': [['chest'], ['triceps', 'delts', 'abs']],
    'Sit-up': [['abs'], ['obliques']],
    'Ab wheel rollout': [['abs'], ['obliques', 'lats', 'delts']]
  };
  const CARDIO = {
    'Running': [[], ['quads', 'hamstrings', 'calves', 'glutes']],
    'Cycling': [[], ['quads', 'calves', 'glutes']],
    'Rowing machine': [[], ['lats', 'quads', 'hamstrings', 'biceps']],
    'Walking': [[], ['calves', 'quads']],
    'Swimming': [[], ['lats', 'delts', 'triceps']]
  };
  // Colours for the model. Main muscles red; helping muscles brighter blue the more exercises use them.
  const PAL = {
    main: { fill: '#2EAD68', glow: 'drop-shadow(0 0 6px rgba(76,217,138,0.75))', stroke: '#13502F', sw: 1.6, chipBorder: '#2EAD68', chipBg: 'rgba(46,173,104,0.2)', chipText: '#D5F7E3' },
    // Used when nothing is selected: has each muscle been worked in the last 7 days?
    recent: { fill: '#2EAD68', glow: 'drop-shadow(0 0 6px rgba(76,217,138,0.75))', stroke: '#13502F', sw: 1.4, chipBorder: '#2EAD68', chipBg: 'rgba(46,173,104,0.2)', chipText: '#D5F7E3' },
    overdue: { fill: '#B83A3A', glow: 'drop-shadow(0 0 6px rgba(201,60,60,0.7))', stroke: '#5E1414', sw: 1.4, chipBorder: '#C93C3C', chipBg: 'rgba(201,60,60,0.18)', chipText: '#F6D6D6' },
    h3: { fill: '#7FD6EE', glow: 'drop-shadow(0 0 5px rgba(127,214,238,0.75))', stroke: '#2E4A63', sw: 0.7, chipBorder: '#7FD6EE', chipBg: 'rgba(127,214,238,0.18)', chipText: '#EAF3F9' },
    h2: { fill: '#4FA3BE', glow: 'drop-shadow(0 0 4px rgba(127,214,238,0.5))', stroke: '#2E4A63', sw: 0.7, chipBorder: '#4FA3BE', chipBg: 'rgba(79,163,190,0.15)', chipText: '#CDEFF8' },
    h1: { fill: '#2C6A80', glow: 'drop-shadow(0 0 3px rgba(127,214,238,0.3))', stroke: '#2E4A63', sw: 0.7, chipBorder: '#2C6A80', chipBg: 'rgba(44,106,128,0.15)', chipText: '#A9D9E8' },
    off: { fill: '#13263A', glow: 'none', stroke: '#2E4A63', sw: 0.7, chipBorder: '#1C2B3A', chipBg: 'transparent', chipText: '#7F93A6' }
  };
  const palFor = (l) => (l === 'recent' ? PAL.recent : l === 'overdue' ? PAL.overdue : l === 'main' ? PAL.main : l >= 3 ? PAL.h3 : l === 2 ? PAL.h2 : l === 1 ? PAL.h1 : PAL.off);

  // Phones can't hover, so the hints talk about tapping there.
  const TOUCH = window.matchMedia && window.matchMedia('(hover: none)').matches;
  const state = { hover: null, pinned: undefined, showCount: 9, muscle: null, added: '', progEx: null, progRange: 'all' };   // muscle: the body part clicked on the model   // hover/pinned: workout id or 'draft'
  let root;
  const $ = (sel) => root.querySelector(sel);

  // ---------- Data helpers ----------
  const look = (name) => EXERCISES[name] || CARDIO[name] || [[], []];
  const label = (k) => (MUSCLES.find((m) => m[0] === k) || [k, k])[1];
  const fmtKg = (v) => { const n = U.num(v); return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100); };
  // Bodyweight exercises start at 0 kg (add weight if you use a vest or plate).
  const BODYWEIGHT = ['Push-up', 'Sit-up', 'Crunch', 'Ab wheel rollout', 'Pull-up'];
  // Timed holds: each set is a number of seconds instead of weight × reps.
  const TIMED = ['Plank'];
  const isTimed = (name) => TIMED.includes(name);
  const newSet = (name) => (isTimed(name) ? { secs: 30 } : { kg: BODYWEIGHT.includes(name) ? '0' : '20', reps: 10 });
  const newStrength = (name = 'Bench press') => ({ kind: 'strength', name, sets: [newSet(name)] });
  const fmtSecs = (n) => (n >= 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')} min` : `${n} s`);

  // Older saved data used short cardio names - bring them up to date.
  const RENAMED = { Run: 'Running', Cycle: 'Cycling', Walk: 'Walking', Swim: 'Swimming' };
  function updateOldNames() {
    let changed = false;
    const fix = (items) => (items || []).forEach((it) => {
      if (it.kind === 'cardio' && RENAMED[it.name]) { it.name = RENAMED[it.name]; changed = true; }
      // Planks logged before they became timed: treat the old reps number as seconds.
      if (it.kind === 'strength' && isTimed(it.name) && it.sets.some((st) => st.secs === undefined)) {
        it.sets = it.sets.map((st) => (st.secs !== undefined ? st : { secs: Number(st.reps) || 0 }));
        changed = true;
      }
    });
    Store.data.workouts.forEach((w) => fix(w.items));
    if (Store.data.workoutDraft) { fix(Store.data.workoutDraft.items); if (Store.data.workoutDraft.stash) fix(Store.data.workoutDraft.stash.items); }
    if (changed) Store.save();
  }

  const emptyDraft = () => ({ name: '', date: U.today(), copiedFrom: '', items: [newStrength()] });

  function draft() {
    if (!Store.data.workoutDraft) Store.data.workoutDraft = emptyDraft();
    return Store.data.workoutDraft;
  }
  const workoutsNewestFirst = () => Store.data.workouts.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.savedAt || 0) - (a.savedAt || 0));
  const findWorkout = (id) => Store.data.workouts.find((w) => w.id === id);

  function levelsOf(items) {
    const lv = {};
    items.forEach((it) => {
      const [main, help] = look(it.name);
      help.forEach((k) => { if (lv[k] !== 'main') lv[k] = (lv[k] || 0) + 1; });
      main.forEach((k) => { lv[k] = 'main'; });
    });
    return lv;
  }

  function statsOf(items) {
    let sets = 0, vol = 0;
    items.forEach((it) => {
      if (it.kind === 'strength') it.sets.forEach((s) => { sets++; if (!isTimed(it.name)) vol += U.num(s.kg) * (Number(s.reps) || 0); });
    });
    return { sets, vol: Math.round(vol).toLocaleString('en-GB') + ' kg lifted' };
  }

  function lineOf(it) {
    if (it.kind === 'cardio') return { name: it.name, detail: `${it.mins} min · ${it.km} km` };
    if (isTimed(it.name)) return { name: it.name, detail: it.sets.length ? 'Held ' + it.sets.map((s) => fmtSecs(Number(s.secs) || 0)).join(', ') : 'No sets' };
    const same = it.sets.every((s) => U.num(s.kg) === U.num(it.sets[0].kg));
    const detail = !it.sets.length ? 'No sets'
      : same ? `${fmtKg(it.sets[0].kg)} kg × ${it.sets.map((s) => s.reps).join(', ')}`
      : it.sets.map((s) => `${fmtKg(s.kg)}×${s.reps}`).join(' · ');
    return { name: it.name, detail };
  }

  // ---------- Exercise history (for "Last time" and the progress chart) ----------
  // Every saved time an exercise was done, oldest first: [{ w, it }]
  function sessionsOf(name, skipId) {
    const out = [];
    Store.data.workouts.forEach((w) => {
      if (w.id === skipId) return;
      w.items.forEach((it) => { if (it.name === name) out.push({ w, it }); });
    });
    return out.sort((a, b) => a.w.date.localeCompare(b.w.date) || (a.w.savedAt || 0) - (b.w.savedAt || 0));
  }
  // What the progress chart measures for an exercise.
  function metricOf(name) {
    if (CARDIO[name]) return 'km';
    if (isTimed(name)) return 'secs';
    const anyWeight = sessionsOf(name).some(({ it }) => (it.sets || []).some((s) => U.num(s.kg) > 0));
    return anyWeight ? 'kg' : 'reps';
  }
  // One number per session for the chart, plus a short description of it.
  function topOf(it, metric) {
    if (metric === 'km') return { v: Number(it.km) || 0, text: `${it.km} km in ${it.mins} min` };
    const sets = it.sets || [];
    if (metric === 'secs') { const v = Math.max(0, ...sets.map((s) => Number(s.secs) || 0)); return { v, text: `${fmtSecs(v)} hold` }; }
    if (metric === 'reps') { const v = Math.max(0, ...sets.map((s) => Number(s.reps) || 0)); return { v, text: `${v} reps` }; }
    const kg = Math.max(0, ...sets.map((s) => U.num(s.kg)));
    const reps = Math.max(0, ...sets.filter((s) => U.num(s.kg) === kg).map((s) => Number(s.reps) || 0));
    return { v: kg, text: `${fmtKg(kg)} kg × ${reps}` };
  }
  const UNIT = { kg: 'kg', reps: 'reps', secs: 's', km: 'km' };
  const fmtMetric = (v, m) => (m === 'secs' ? fmtSecs(Math.round(v)) : m === 'kg' ? fmtKg(v) + ' kg' : m === 'km' ? `${Math.round(v * 10) / 10} km` : `${Math.round(v)} reps`);

  // The most recent earlier time you did this exercise (ignores the workout being edited).
  function lastTimeOf(name) {
    const d = draft();
    const list = sessionsOf(name, d.editingId).filter(({ w }) => w.date <= (d.date || U.today()));
    return list[list.length - 1] || null;
  }
  function lastTimeHtml(it, i) {
    const prev = lastTimeOf(it.name);
    if (!prev) return `<div class="last-time none">First time logging ${U.esc(it.name)}. It'll show here next time.</div>`;
    const when = prev.w.date === U.today() ? 'earlier today' : U.niceDate(prev.w.date);
    const detail = lineOf(prev.it).detail;
    return `<div class="last-time">
        <span class="lt-label">Last time</span>
        <span class="faint">${U.esc(when)}</span>
        <span class="lt-sets mono">${U.esc(detail)}</span>
        <span class="lt-actions">
          <button type="button" class="link-btn" data-act="use-last" data-i="${i}">Use these</button>
          <button type="button" class="link-btn" data-act="see-progress" data-name="${U.esc(it.name)}">See progress</button>
        </span>
      </div>`;
  }

  // ---------- Rendering ----------
  function render(el) {
    root = el;
    updateOldNames();
    root.innerHTML = `
      <div class="wo-frozen">
      <div class="page-head"><h1 class="page-title">Workouts <span class="sub">// ${U.esc(U.niceDate(U.today()))}</span></h1></div>

      <section class="card model-card" aria-labelledby="model-h">
        <div class="model-stage">
          <figure class="model-fig" id="wo-fig-front"></figure>
          <figure class="model-fig" id="wo-fig-back"></figure>
        </div>
        <div class="model-info">
          <div class="section-head">
            <h2 id="model-h" class="card-title">Muscles worked</h2>
            <button type="button" class="btn-ghost" data-act="clear" id="wo-clear" hidden>Clear</button>
          </div>
          <div aria-live="polite" class="model-status">
            <span class="model-mode" id="wo-mode"></span>
            <div class="model-title one-line" id="wo-title"></div>
            <div class="muted one-line" style="font-size:13px" id="wo-sub"></div>
          </div>
          <div class="chips" id="wo-chips" role="group" aria-label="Muscles: click one to see its exercises"></div>
          <div class="legend" id="wo-legend-workout">
            <span><span class="swatch" style="background:${PAL.main.fill}; outline:1.5px solid ${PAL.main.stroke}; outline-offset:-1.5px"></span>Main muscles</span>
            <span><span class="swatch" style="background:${PAL.h1.fill}; margin-right:0; border-radius:2px 0 0 2px"></span><span class="swatch" style="background:${PAL.h2.fill}; margin-right:0; border-radius:0"></span><span class="swatch" style="background:${PAL.h3.fill}; border-radius:0 2px 2px 0"></span>Helping muscles (brighter = used in more exercises)</span>
          </div>
          <div class="legend" id="wo-legend-week" hidden>
            <span><span class="swatch" style="background:${PAL.recent.fill}; box-shadow:0 0 6px ${PAL.recent.fill}"></span>Worked in the last 7 days</span>
            <span><span class="swatch" style="background:${PAL.overdue.fill}; box-shadow:0 0 6px ${PAL.overdue.fill}"></span>Not worked in the last 7 days</span>
          </div>
          <div class="ex-list-box">
            <div class="ex-list-head" id="wo-list-head"></div>
            <ul class="ex-list" id="wo-list" aria-label="Exercises"></ul>
          </div>
        </div>
        <details class="pb-panel" id="wo-last" open>
          <summary class="section-head" style="align-items:baseline">
            <h2 id="last-h" class="card-title" style="color:var(--amber)">Last worked</h2>
            <span class="pb-summary-hint"><span id="wo-overdue"></span><span class="pb-tap"> · tap to see all</span></span>
          </summary>
          <span class="faint" style="font-size:11px">The last workout where each muscle was a main muscle. ${TOUCH ? 'Tap' : 'Hover over'} one to see it on the model.</span>
          <ul class="pb-list" id="wo-recency" aria-labelledby="last-h"></ul>
        </details>
        <div class="pb-ticker" role="region" aria-label="Personal bests">
          <span class="ticker-label">Personal bests</span>
          <div class="ticker-window"><div class="ticker-track" id="wo-ticker"></div></div>
        </div>
      </section>
      </div>

      <section class="card live-card" id="wo-live" aria-label="Live workout"></section>

      <section class="card" aria-labelledby="log-h" id="wo-log"></section>

      <details class="card fold" id="wo-prog-fold">
        <summary class="fold-sum"><span class="card-title">Exercise progress</span><span class="fold-hint faint">Graph of each exercise over time</span></summary>
        <div class="fold-body" id="wo-progress"></div>
      </details>

      <details class="card fold" id="wo-hist-fold">
        <summary class="fold-sum"><span class="card-title">Recent workouts</span><span class="fold-hint faint">${TOUCH ? 'Tap one to see it on the model' : 'Hover to preview · click to keep it selected'}</span></summary>
        <div class="fold-body" style="display:flex; flex-direction:column; gap:14px">
          <div class="history-grid" id="wo-history"></div>
          <div id="wo-more"></div>
        </div>
      </details>`;

    // Live workout and routines (handled first)
    root.addEventListener('click', (e) => { if (liveClick(e)) e.stopImmediatePropagation(); }, true);
    root.addEventListener('input', (e) => { if (e.target.dataset.lf) liveInput(e); });
    root.addEventListener('change', (e) => { if (e.target.dataset.lsel) liveChange(e); });
    // Clicks
    root.addEventListener('click', onClick);
    // Typing in the weight boxes and name/date fields
    root.addEventListener('input', onInput);
    setUpExerciseSearch();
    root.addEventListener('change', onChange);
    // Hover / focus previews
    root.addEventListener('mouseover', (e) => {
      const h = e.target.closest('[data-hover]');
      if (h && state.hover !== h.dataset.hover) { state.hover = h.dataset.hover; drawModel(); drawHistoryHighlight(); }
    });
    root.addEventListener('mouseout', (e) => {
      const h = e.target.closest('[data-hover]');
      if (h && !h.contains(e.relatedTarget)) { state.hover = null; drawModel(); drawHistoryHighlight(); }
    });
    root.addEventListener('focusin', (e) => {
      const h = e.target.closest('[data-hover]');
      if (h) { state.hover = h.dataset.hover; drawModel(); drawHistoryHighlight(); }
    });
    root.addEventListener('focusout', (e) => {
      const h = e.target.closest('[data-hover]');
      if (h && !h.contains(e.relatedTarget)) { state.hover = null; drawModel(); drawHistoryHighlight(); }
    });

    // On a computer "Last worked" is always open; on a phone it starts closed.
    const narrow = window.matchMedia('(max-width: 700px)');
    const setLast = () => { $('#wo-last').open = !narrow.matches; };
    setLast();
    if (narrow.addEventListener) narrow.addEventListener('change', setLast);
    $('#wo-last').addEventListener('toggle', (e) => { if (!narrow.matches && !e.target.open) e.target.open = true; });

    drawFigures();
    draw();
    drawExerciseList();
    drawLive();
    syncTimers();
  }

  // Draw the two figures.
  function drawFigures() {
    $('#wo-fig-front').innerHTML = `${BodyModel.photoFront()}<figcaption>Front</figcaption>`;
    $('#wo-fig-back').innerHTML = `${BodyModel.photoBack()}<figcaption>Back</figcaption>`;
  }

  function draw() {
    if (state.pinned === undefined) {
      const latest = workoutsNewestFirst()[0];
      state.pinned = null;   // start with nothing selected, showing the 7-day view
    }
    if (state.pinned && state.pinned !== 'draft' && !findWorkout(state.pinned)) state.pinned = null;
    drawLog();
    drawProgress();
    drawHistory();
    drawModel();
    drawPBs();
  }

  // ----- Progress chart for one exercise -----
  function drawProgress() {
    const box = $('#wo-progress');
    const names = [...new Set(Store.data.workouts.flatMap((w) => w.items.map((it) => it.name)))].sort((a, b) => a.localeCompare(b));
    if (!names.length) {
      box.innerHTML = `<h2 id="prog-h" class="card-title">Exercise progress</h2>
        <div class="placeholder" style="padding:40px 20px">Save a workout and you'll be able to see a graph of each exercise here.</div>`;
      return;
    }
    if (!names.includes(state.progEx)) {
      // Start on the exercise you've done most recently.
      const newest = workoutsNewestFirst().find((w) => w.items.length);
      state.progEx = newest ? newest.items[0].name : names[0];
    }
    const name = state.progEx;
    const metric = metricOf(name);
    const all = sessionsOf(name).map(({ w, it }) => ({ date: w.date, wname: w.name || 'Workout', ...topOf(it, metric) }));
    // One point per day (the best one that day).
    const byDay = {};
    all.forEach((p) => { if (!byDay[p.date] || p.v > byDay[p.date].v) byDay[p.date] = p; });
    const today = U.today();
    const RANGES = { '3m': ['3 months', 91], year: ['Year', 365], all: ['All time', 0] };
    const [rangeName, days] = RANGES[state.progRange];
    const from = days ? U.addDays(today, -(days - 1)) : (Object.keys(byDay).sort()[0] || today);
    const shown = Object.values(byDay).filter((p) => p.date >= from).sort((a, b) => a.date.localeCompare(b.date));

    const select = `<div class="field"><label class="label" for="prog-ex">Exercise</label>
      <select class="select" id="prog-ex" data-field="prog" style="height:40px; min-width:220px">${names.map((n) => `<option${n === name ? ' selected' : ''}>${U.esc(n)}</option>`).join('')}</select></div>`;
    const toggle = `<div class="toggle" role="group" aria-label="Time range">${Object.entries(RANGES).map(([k, [t]]) =>
      `<button type="button" class="toggle-btn${state.progRange === k ? ' on' : ''}" aria-pressed="${state.progRange === k}" data-act="prog-range" data-range="${k}">${t}</button>`).join('')}</div>`;
    const what = { kg: 'Heaviest weight each session', reps: 'Most reps in one set each session', secs: 'Longest hold each session', km: 'Distance each session' }[metric];

    // Stats along the top
    const best = all.reduce((b, p) => (!b || p.v > b.v ? p : b), null);
    const firstP = shown[0], lastP = shown[shown.length - 1];
    const change = shown.length > 1 ? lastP.v - firstP.v : null;
    const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±');
    const stats = `<div class="prog-stats">
        <div><span class="label">Sessions</span><span class="mono">${all.length}</span></div>
        <div><span class="label">Last session</span><span class="mono">${U.esc(sessionsOf(name).length ? topOf(sessionsOf(name).slice(-1)[0].it, metric).text : '–')}</span><span class="faint">${U.esc(U.niceDate(sessionsOf(name).slice(-1)[0].w.date))}</span></div>
        <div><span class="label">Best ever</span><span class="mono" style="color:var(--green)">${U.esc(best.text)}</span><span class="faint">${U.esc(U.niceDate(best.date))}</span></div>
        <div><span class="label">Change · ${U.esc(rangeName.toLowerCase())}</span><span class="mono" style="color:${change > 0 ? 'var(--green)' : change < 0 ? 'var(--red)' : 'var(--muted)'}">${change === null ? '–' : sign(change) + fmtMetric(Math.abs(change), metric)}</span></div>
      </div>`;

    let chart;
    if (!shown.length) {
      chart = `<div class="placeholder" style="padding:50px 20px">You haven't done ${U.esc(name)} in this period. Try All time.</div>`;
    } else {
      const H = 220;
      const t0 = U.parseDate(days ? from : shown[0].date).getTime();
      const t1 = U.parseDate(today).getTime();
      const spanDays = Math.max(1, Math.round((t1 - t0) / 86400000));
      const dx = (date) => Math.round((U.parseDate(date).getTime() - t0) / 86400000) / spanDays;   // 0..1
      // Tidy axis: 4 equal steps of a round size (1, 2, 2.5, 5, 10…)
      const vMin = Math.min(...shown.map((p) => p.v)), vMax = Math.max(...shown.map((p) => p.v));
      const want = Math.max((vMax - vMin) * 1.3, metric === 'km' ? 1 : 4) / 4;
      const step = [0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((x) => x >= want) || 1000;
      let lo = Math.max(0, Math.floor((vMin - step * 0.4) / step) * step);
      while (lo + 4 * step < vMax + step * 0.3) lo += step;   // keep the top point off the very edge
      if (lo > vMin) lo = Math.max(0, lo - step);
      let hi = lo + 4 * step;
      while (hi < vMax + step * 0.3) hi += step;
      const nice = (v) => Math.round(v * 100) / 100;
      const dy = (v) => (v - lo) / (hi - lo);   // 0..1 from the bottom
      const pts = shown.map((p) => `${(dx(p.date) * 1000).toFixed(1)},${(H - dy(p.v) * H).toFixed(1)}`).join(' ');
      const area = `${(dx(shown[0].date) * 1000).toFixed(1)},${H} ${pts} ${(dx(lastP.date) * 1000).toFixed(1)},${H}`;
      const ticks = [0, 1, 2, 3, 4].map((k) => nice(hi - ((hi - lo) * k) / 4));
      const bestShown = shown.reduce((b, p) => (p.v > b.v ? p : b), shown[0]);
      const dots = shown.map((p) => {
        const isBest = p === bestShown;
        return `<span class="wdot${isBest ? ' best' : ''}" style="left:${dx(p.date) * 100}%; bottom:${dy(p.v) * 100}%" title="${U.esc(U.niceDate(p.date))} · ${U.esc(p.wname)}: ${U.esc(p.text)}${isBest ? ' (best in this view)' : ''}"></span>`;
      }).join('');
      // About six date labels spread across the period
      const labels = [];
      for (let k = 0; k <= 5; k++) {
        const d = U.addDays(U.dateStr(new Date(t0)), Math.round((spanDays * k) / 5));
        labels.push(`<span style="left:${(k / 5) * 100}%">${U.esc(U.parseDate(d).toLocaleDateString('en-GB', spanDays > 300 ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }))}</span>`);
      }
      chart = `
        <div class="table-wrap">
          <div class="wchart" role="img" aria-label="${U.esc(name)}: ${U.esc(what.toLowerCase())}, ${shown.length} sessions, from ${U.esc(firstP.text)} to ${U.esc(lastP.text)}">
            <div class="chart-axis" style="height:${H}px">${ticks.map((t) => `<span>${t}</span>`).join('')}</div>
            <div class="wchart-main">
              <div class="wchart-plot" style="height:${H}px">
                <div class="grid-line" style="top:25%"></div><div class="grid-line" style="top:50%"></div><div class="grid-line" style="top:75%"></div>
                <svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" aria-hidden="true">
                  ${shown.length > 1 ? `<polygon points="${area}" style="fill:rgba(var(--accent-rgb),0.10)"></polygon>
                  <polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></polyline>` : ''}
                </svg>
                ${dots}
              </div>
              <div class="wchart-x">${labels.join('')}</div>
            </div>
          </div>
        </div>
        ${shown.length === 1 ? `<p class="faint" style="margin:0; font-size:12px">Only one session in this period so far. Do it again and a line will appear.</p>` : ''}`;
    }

    box.innerHTML = `
      <div class="section-head" style="align-items:flex-end">
        <div style="display:flex; flex-direction:column; gap:4px">
          <h2 id="prog-h" class="card-title">Exercise progress</h2>
          <div class="muted" style="font-size:13px">${U.esc(what)} (${UNIT[metric]}) · <span class="legend" style="display:inline-flex"><span><span class="swatch" style="background:var(--green); border-radius:50%; box-shadow:0 0 6px var(--green)"></span>Best in this view</span></span></div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:flex-end">${select}${toggle}</div>
      </div>
      ${stats}
      ${chart}`;
  }

  // ----- Personal bests -----
  // For each exercise: the heaviest weight ever lifted; if that weight was lifted more than once,
  // the most reps done at it. Bodyweight sets (0 kg) only win if nothing heavier was ever logged,
  // so for push-ups etc. it's simply the most reps. The date is the first time that best was set.
  function personalBests() {
    const best = {};
    Store.data.workouts.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.savedAt || 0) - (b.savedAt || 0))
      .forEach((w) => w.items.forEach((it) => {
        if (it.kind !== 'strength') return;
        if (isTimed(it.name)) {
          // Timed holds: the longest hold wins.
          it.sets.forEach((s) => {
            const secs = Number(s.secs) || 0;
            const b = best[it.name];
            if (secs > 0 && (!b || secs > b.secs)) best[it.name] = { secs, date: w.date };
          });
          return;
        }
        it.sets.forEach((s) => {
          const kg = U.num(s.kg), reps = Number(s.reps) || 0;
          if (reps <= 0) return;
          const b = best[it.name];
          if (!b || kg > b.kg || (kg === b.kg && reps > b.reps)) best[it.name] = { kg, reps, date: w.date };
        });
      }));
    return Object.entries(best).sort((a, b) => a[0].localeCompare(b[0]));
  }

  // When each muscle was last a main muscle in a saved workout.
  function lastWorked() {
    const last = {};
    Store.data.workouts.forEach((w) => w.items.forEach((it) => {
      look(it.name)[0].forEach((k) => { if (!last[k] || w.date > last[k]) last[k] = w.date; });
    }));
    return last;
  }

  function drawPBs() {
    // Right-hand column: each muscle group and when it was last worked
    const last = lastWorked();
    const today = U.today();
    const overdue = MUSCLES.filter(([k]) => { const d = last[k]; return !d || (U.parseDate(today) - U.parseDate(d)) / 86400000 > 7; }).length;
    $('#wo-overdue').innerHTML = overdue ? `<span style="color:var(--red)">${overdue} overdue</span>` : 'All worked this week';
    $('#wo-recency').innerHTML = MUSCLES.map(([k, name]) => {
      const d = last[k];
      const days = d ? Math.round((U.parseDate(today) - U.parseDate(d)) / 86400000) : null;
      const ago = days === null ? 'Not yet' : days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
      const cls = days === null ? 'never' : days <= 3 ? 'fresh' : days <= 7 ? 'week' : 'stale';
      return `<li data-hover="mus:${k}">
        <span class="hist-ex">${name}</span>
        <span class="recency ${cls}"><span class="recency-ago">${ago}</span>${d ? `<span class="faint">${U.esc(U.niceDate(d))}</span>` : ''}</span>
      </li>`;
    }).join('');

    // Ticker along the bottom: personal bests on a loop
    const pbs = personalBests();
    const weekAgo = U.addDays(today, -7);
    const items = pbs.length ? pbs.map(([name, b]) =>
      `<span class="tick-item"><span class="tick-name">${U.esc(name)}</span> <span class="tick-value">${b.secs ? fmtSecs(b.secs) + ' hold' : (b.kg > 0 ? fmtKg(b.kg) + ' kg' : 'Bodyweight') + ' × ' + b.reps}</span>${b.date >= weekAgo ? ' <span class="pb-new">New</span>' : ''}</span>`).join('<span class="tick-sep" aria-hidden="true">◆</span>')
      : `<span class="tick-item">Your personal bests will scroll here once you've saved a workout.</span>`;
    const track = $('#wo-ticker');
    // Two copies side by side so the loop is seamless.
    track.innerHTML = `<span class="tick-run">${items}<span class="tick-sep" aria-hidden="true">◆</span></span><span class="tick-run" aria-hidden="true">${items}<span class="tick-sep">◆</span></span>`;
    track.classList.toggle('moving', pbs.length > 0);
    track.style.animationDuration = `${Math.max(20, pbs.length * 5)}s`;
  }

  // ----- Model -----
  function drawModel() {
    const lw = live();
    const showing = state.hover !== null ? state.hover : (lw ? 'live' : state.pinned);
    let items = [], title = 'No workout selected', sub = TOUCH ? 'Tap a workout to see it on the model.' : 'Hover over a workout to preview it, or click one to keep it selected.';
    let mode = 'Nothing selected', modeColour = '#7F93A6';
    let only = null;
    if (typeof showing === 'string' && showing.startsWith('mus:')) {
      only = showing.slice(4);
      const d = lastWorked()[only];
      title = label(only);
      sub = d ? `Last worked ${U.niceDate(d)}` : 'Not worked as a main muscle yet';
      mode = 'Muscle preview'; modeColour = 'var(--muted)';
    } else if (typeof showing === 'string' && showing.startsWith('ex:')) {
      const name = showing.slice(3);
      const [main, help] = look(name);
      items = [{ name }]; title = name;
      sub = (main.length ? 'Main: ' + main.map(label).join(', ') : 'Cardio') + (help.length ? ' · Helps: ' + help.map(label).join(', ') : '');
      mode = 'Exercise preview'; modeColour = 'var(--muted)';
    } else if (showing === 'live') {
      const it = lw.items[currentIndex()];
      items = it ? [it] : [];
      title = it ? it.name : 'Live workout';
      sub = it ? musclesText(it.name) || 'Cardio' : 'Add an exercise to see it on the model';
      mode = 'Live workout · now doing'; modeColour = 'var(--green)';
    } else if (showing === 'draft') {
      items = draft().items; title = 'Workout being logged';
      sub = items.map((i) => i.name).join(' · ') || 'Nothing added yet';
      mode = 'Previewing'; modeColour = 'var(--muted)';
    } else if (showing) {
      const w = findWorkout(showing);
      if (w) {
        items = w.items; title = w.name || 'Workout';
        sub = U.niceDate(w.date) + ' · ' + w.items.map((i) => i.name).join(' · ');
        const pinnedView = state.hover === null || state.hover === state.pinned;
        mode = pinnedView ? 'Selected' : 'Previewing';
        modeColour = pinnedView ? 'var(--accent)' : 'var(--muted)';
      }
    }
    // Nothing selected or hovered: colour every muscle by whether it was worked (as a main muscle) in the last 7 days.
    const idle = !showing;
    let lv = only ? { [only]: 'main' } : levelsOf(items);
    if (idle) {
      const last = lastWorked();
      const weekAgo = U.addDays(U.today(), -6);   // today and the 6 days before it
      lv = {};
      MUSCLES.forEach(([k]) => { lv[k] = last[k] && last[k] >= weekAgo ? 'recent' : 'overdue'; });
      const done = MUSCLES.filter(([k]) => lv[k] === 'recent').length;
      title = 'Last 7 days';
      sub = `${done} of ${MUSCLES.length} muscle groups worked · ${TOUCH ? 'tap' : 'hover or click'} a workout to see it`;
      mode = 'Weekly check';
    }
    $('#wo-legend-workout').hidden = idle;
    $('#wo-legend-week').hidden = !idle;
    root.querySelectorAll('[data-m]').forEach((p) => {
      const pal = palFor(lv[p.dataset.m] || 0);
      p.setAttribute('fill', pal.fill);
      p.setAttribute('stroke', pal.stroke);
      p.setAttribute('stroke-width', pal.sw);
      p.style.filter = pal.glow;
    });
    // Pose clips, when you look at an exercise, workout or muscle (not in the weekly check).
    // Front figure: biceps flex, then chest, abs, quads, whichever is a main muscle first.
    // Back figure: a rear double-biceps when the lats, traps or lower back are a main muscle.
    const poses = [];
    if (!idle) {
      const front = ['biceps', 'chest', 'abs', 'quads'].find((m) => lv[m] === 'main');
      if (front) poses.push(front);
      if (['lats', 'traps', 'lowerback'].some((m) => lv[m] === 'main')) poses.push('back');
    }
    BodyModel.pose(poses, String(showing) + (showing === 'live' ? ':' + currentIndex() : ''));
    $('#wo-mode').textContent = mode;
    $('#wo-mode').style.color = modeColour;
    $('#wo-title').textContent = title;
    $('#wo-sub').textContent = sub;
    $('#wo-sub').title = sub;      // full text on hover if it's cut short
    $('#wo-title').title = title;
    $('#wo-clear').hidden = !state.pinned;
    // The body part you clicked gets a white outline.
    if (state.muscle) {
      root.querySelectorAll(`[data-m="${state.muscle}"]`).forEach((p) => {
        p.setAttribute('stroke', '#F2F7FB');
        p.setAttribute('stroke-width', 1.8);
      });
    }
    $('#wo-chips').innerHTML = MUSCLES.map(([k, name]) => {
      const p = palFor(lv[k] || 0);
      const on = state.muscle === k;
      return `<button type="button" class="chip${on ? ' picked' : ''}" data-act="muscle" data-k="${k}" aria-pressed="${on}" style="border-color:${on ? '#F2F7FB' : p.chipBorder}; background:${p.chipBg}; color:${p.chipText}">${name}</button>`;
    }).join('');
    root.querySelectorAll('#wo-list [data-hover]').forEach((li) => li.classList.toggle('hovered', li.dataset.hover === state.hover));
  }

  // ----- Exercise list (right-hand side of the model box) -----
  // Shows every exercise, or just the ones for the muscle you clicked. Hover one to see it on the model.
  function drawExerciseList() {
    const k = state.muscle;
    const strength = Object.entries(EXERCISES).sort((a, b) => a[0].localeCompare(b[0]));
    const shown = k ? strength.filter(([, [m]]) => m.includes(k)) : strength;
    const helps = k ? strength.filter(([, [m, h]]) => !m.includes(k) && h.includes(k)).map(([n]) => n) : [];
    const item = ([n, [m, h]], cardio) => `<li data-hover="ex:${U.esc(n)}">
        <span class="muscle-ex"><span class="hist-ex">${U.esc(n)}</span>
          <span class="faint" style="font-size:12px">${cardio ? 'Cardio' : U.esc(m.map(label).join(', '))}${h.length ? ' · also ' + U.esc(h.map(label).join(', ')) : ''}</span></span>
        ${live() ? `<button type="button" class="btn-ghost small-add" data-act="add-named" data-name="${U.esc(n)}" data-kind="${cardio ? 'cardio' : 'strength'}" aria-label="Add ${U.esc(n)} to your workout">+ Add</button>` : ''}
      </li>`;

    $('#wo-list-head').innerHTML = k
      ? `<span><strong>${U.esc(label(k))}</strong> exercises</span><button type="button" class="link-btn" data-act="muscle" data-k="${k}" style="font-size:11px">Show all</button>`
      : `<span><strong>All exercises</strong> · ${TOUCH ? 'tap' : 'hover'} to see them on the model</span>`;
    $('#wo-list').innerHTML =
      (shown.length ? shown.map((e) => item(e, false)).join('')
        : `<li class="ex-empty">No exercises in the list use ${U.esc(label(k))} as the main muscle.</li>`) +
      (helps.length ? `<li class="ex-group">Also helps in</li>` + strength.filter(([n]) => helps.includes(n)).map((e) => item(e, false)).join('') : '') +
      (!k ? `<li class="ex-group">Cardio</li>` + Object.entries(CARDIO).map((e) => item(e, true)).join('') : '') +
      (state.added ? `<li class="ex-added" role="status">Added ${U.esc(state.added)} to the workout you’re logging.</li>` : '');
    $('#wo-list').scrollTop = 0;
  }

  // ----- Log a workout -----
  function drawLog() {
    const d = draft();
    const opts = (list, current) => list.map((n) => `<option${n === current ? ' selected' : ''}>${U.esc(n)}</option>`).join('');
    const numOpts = (from, to, step, current, unit) => {
      let out = '';
      for (let v = from; v <= to + 1e-9; v = Math.round((v + step) * 100) / 100) out += `<option value="${v}"${v === current ? ' selected' : ''}>${v} ${unit}</option>`;
      return out;
    };

    const rows = d.items.map((it, i) => {
      const [main, help] = look(it.name);
      const muscles = (main.length ? main : help).map(label).join(', ');
      const head = `
        <div class="ex-head">
          <span class="ex-kind">${it.kind === 'cardio' ? 'Cardio' : 'Exercise ' + (i + 1)}</span>
          <label class="sr-only" for="ex-${i}">Exercise ${i + 1} (type to search)</label>
          <div class="ex-combo">
            <input class="input ex-input" id="ex-${i}" type="text" value="${U.esc(it.name)}" data-i="${i}" autocomplete="off"
              role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="exlist-${i}">
            <span class="ex-caret" aria-hidden="true">▾</span>
            <ul class="ex-suggest" id="exlist-${i}" role="listbox" hidden></ul>
          </div>
          <span class="faint" style="font-size:12px">${U.esc(muscles)}</span>
          <button type="button" class="icon-btn small" data-act="remove-item" data-i="${i}" aria-label="Remove ${U.esc(it.name)}">×</button>
        </div>`;
      const last = lastTimeHtml(it, i);
      if (it.kind === 'cardio') {
        return `<div class="ex-row">${head}${last}
          <div class="cardio-fields">
            <label class="label" for="mins-${i}">Time</label>
            <select class="select small" id="mins-${i}" data-field="mins" data-i="${i}">${numOpts(5, 180, 5, it.mins, 'min')}</select>
            <label class="label" for="km-${i}">Distance</label>
            <select class="select small" id="km-${i}" data-field="km" data-i="${i}">${numOpts(0, 42, 0.5, it.km, 'km')}</select>
          </div></div>`;
      }
      const timed = isTimed(it.name);
      const sets = it.sets.map((s, j) => timed ? `
        <div class="set-box">
          <div class="set-head"><span>Set ${j + 1}</span>
            <button type="button" class="set-x" data-act="remove-set" data-i="${i}" data-j="${j}" aria-label="Remove set ${j + 1}">×</button></div>
          <div class="set-fields">
            <span class="label" style="font-size:11px">Held for</span>
            <span class="kg-box reps-box secs-box">
              <button type="button" data-act="secs-minus" data-i="${i}" data-j="${j}" aria-label="5 seconds less for set ${j + 1}">−</button>
              <label class="sr-only" for="secs-${i}-${j}">Set ${j + 1} seconds held</label>
              <input id="secs-${i}-${j}" type="text" inputmode="numeric" value="${U.esc(s.secs)}" data-field="secs" data-i="${i}" data-j="${j}">
              <span class="kg-unit" aria-hidden="true">secs</span>
              <button type="button" data-act="secs-plus" data-i="${i}" data-j="${j}" aria-label="5 seconds more for set ${j + 1}">+</button>
            </span>
          </div>
        </div>` : `
        <div class="set-box">
          <div class="set-head"><span>Set ${j + 1}</span>
            <button type="button" class="set-x" data-act="remove-set" data-i="${i}" data-j="${j}" aria-label="Remove set ${j + 1}">×</button></div>
          <div class="set-fields">
            <span class="kg-box">
              <button type="button" data-act="kg-minus" data-i="${i}" data-j="${j}" aria-label="Decrease set ${j + 1} weight by 0.25 kg">−</button>
              <label class="sr-only" for="kg-${i}-${j}">Set ${j + 1} weight in kg</label>
              <input id="kg-${i}-${j}" type="text" inputmode="decimal" value="${U.esc(s.kg)}" data-field="kg" data-i="${i}" data-j="${j}">
              <span class="kg-unit" aria-hidden="true">kg</span>
              <button type="button" data-act="kg-plus" data-i="${i}" data-j="${j}" aria-label="Increase set ${j + 1} weight by 0.25 kg">+</button>
            </span>
            <span class="faint" aria-hidden="true">×</span>
            <span class="kg-box reps-box">
              <button type="button" data-act="reps-minus" data-i="${i}" data-j="${j}" aria-label="One fewer rep for set ${j + 1}">−</button>
              <label class="sr-only" for="reps-${i}-${j}">Set ${j + 1} reps</label>
              <input id="reps-${i}-${j}" type="text" inputmode="numeric" value="${U.esc(s.reps)}" data-field="reps" data-i="${i}" data-j="${j}">
              <span class="kg-unit" aria-hidden="true">reps</span>
              <button type="button" data-act="reps-plus" data-i="${i}" data-j="${j}" aria-label="One more rep for set ${j + 1}">+</button>
            </span>
          </div>
        </div>`).join('');
      return `<div class="ex-row">${head}${last}
        <div class="sets">${sets}<button type="button" class="add-set" data-act="add-set" data-i="${i}">+ Set</button></div></div>`;
    }).join('');

    // There's no separate "Log a workout" form any more: this box only appears when you edit a past workout.
    $('#wo-log').hidden = !!live() || !d.editingId;
    $('#wo-log').dataset.hover = 'draft';
    $('#wo-log').classList.toggle('editing', !!d.editingId);
    $('#wo-log').innerHTML = `
      <div class="section-head" style="align-items:flex-end">
        <div style="display:flex; flex-direction:column; gap:4px">
          <h2 id="log-h" class="card-title">${d.editingId ? 'Edit workout' : 'Log a workout'}</h2>
          ${d.editingId ? `<span class="muted" role="status" style="font-size:12px">Editing <strong style="color:var(--amber)">${U.esc(d.editingLabel)}</strong>. Make your changes, then press Save changes.</span>` : ''}
          ${!d.editingId && d.copiedFrom ? `<span class="muted" role="status" style="font-size:12px">Copied from <strong style="color:var(--text-hi)">${U.esc(d.copiedFrom)}</strong>. Change the weights and reps, then save.</span>` : ''}
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:flex-end">
          <div class="field"><label class="label" for="wo-name">Workout name</label>
            <input class="input" id="wo-name" type="text" placeholder="e.g. Push" value="${U.esc(d.name)}" data-field="wname" style="width:180px; height:40px"></div>
          <div class="field"><label class="label" for="wo-date">Date</label>
            <input class="input mono date-input" id="wo-date" type="date" value="${U.esc(d.date)}" max="${U.today()}" data-field="wdate" style="height:40px"></div>
        </div>
      </div>
      ${rows || `<p class="faint" style="margin:0">No exercises yet. Add one below.</p>`}
      <div class="log-actions">
        <button type="button" class="btn-ghost tall" data-act="add-ex">+ Exercise</button>
        <button type="button" class="btn-ghost tall" data-act="add-cardio">+ Cardio</button>
        <span class="mono muted" style="font-size:13px" id="wo-summary"></span>
        <span class="status error" id="wo-msg" role="status"></span>
        ${d.editingId ? `<button type="button" class="btn-ghost tall" data-act="cancel-edit" style="margin-left:auto">Cancel</button>` : ''}
        <button type="button" class="btn-primary" data-act="save" style="${d.editingId ? '' : 'margin-left:auto'}">${d.editingId ? 'Save changes' : 'Save workout'}</button>
      </div>`;
    drawSummary();
  }

  // ----- Exercise box: type to search, with suggestions (A–Z) -----
  function namesFor(i) {
    const it = draft().items[i];
    // Every exercise, cardio included, A–Z. (The row changes to the right kind when you pick one.)
    return Object.keys(EXERCISES).concat(Object.keys(CARDIO)).sort((a, b) => a.localeCompare(b));
  }
  function matches(i, text) {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const all = namesFor(i);
    if (!words.length) return all;
    const hits = all.filter((n) => words.every((w) => n.toLowerCase().includes(w)));
    // Names starting with what you typed come first, then the rest, each A–Z.
    return hits.filter((n) => n.toLowerCase().startsWith(words[0])).concat(hits.filter((n) => !n.toLowerCase().startsWith(words[0])));
  }
  function showSuggestions(input, list, active) {
    const ul = input.parentElement.querySelector('.ex-suggest');
    input.dataset.active = String(active);
    ul.innerHTML = list.length
      ? list.map((n, k) => `<li role="option" id="${input.id}-opt-${k}" data-name="${U.esc(n)}" aria-selected="${k === active}" class="${k === active ? 'active' : ''}">${U.esc(n)}${CARDIO[n] ? ' <span class="tag">Cardio</span>' : isTimed(n) ? ' <span class="tag">Timed</span>' : ''}</li>`).join('')
      : `<li class="none">No matching exercise</li>`;
    ul.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (list.length) input.setAttribute('aria-activedescendant', `${input.id}-opt-${active}`);
    const el = ul.querySelector('.active');
    if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function hideSuggestions(input) {
    const ul = input.parentElement.querySelector('.ex-suggest');
    if (ul) ul.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function chooseExercise(input, name) {
    const i = Number(input.dataset.i);
    const d = draft();
    hideSuggestions(input);
    if (!d.items[i] || !name) return;
    if (d.items[i].name !== name) {
      const old = d.items[i];
      if (CARDIO[name]) {
        d.items[i] = old.kind === 'cardio' ? { ...old, name } : { kind: 'cardio', name, mins: 30, km: 5 };
      } else if (old.kind === 'cardio' || isTimed(name) !== isTimed(old.name)) {
        d.items[i] = newStrength(name);     // switching between cardio / weights / timed: start fresh sets
      } else {
        old.name = name;
      }
      Store.save();
      drawLog(); drawModel();
      const next = $(`#kg-${i}-0`) || $(`#secs-${i}-0`) || $(`#mins-${i}`);   // jump to the first box ready to type
      if (next) next.focus();
    } else {
      input.value = name;
    }
  }
  function setUpExerciseSearch() {
    root.addEventListener('focusin', (e) => {
      const input = e.target.closest('.ex-input');
      if (!input) return;
      input.select();
      showSuggestions(input, namesFor(Number(input.dataset.i)), Math.max(0, namesFor(Number(input.dataset.i)).indexOf(input.value)));
    });
    root.addEventListener('input', (e) => {
      const input = e.target.closest('.ex-input');
      if (input) showSuggestions(input, matches(Number(input.dataset.i), input.value), 0);
    });
    root.addEventListener('keydown', (e) => {
      const input = e.target.closest('.ex-input');
      if (!input) return;
      const list = matches(Number(input.dataset.i), input.value === draft().items[input.dataset.i].name ? '' : input.value);
      let active = Number(input.dataset.active || 0);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % Math.max(1, list.length);
        showSuggestions(input, list, active);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (list[active]) chooseExercise(input, list[active]);
      } else if (e.key === 'Escape') {
        input.value = draft().items[input.dataset.i].name;
        hideSuggestions(input);
      }
    });
    // mousedown (not click) so the box doesn't lose focus before the choice is made
    root.addEventListener('mousedown', (e) => {
      const li = e.target.closest('.ex-suggest li[data-name]');
      if (!li) return;
      e.preventDefault();
      chooseExercise(li.closest('.ex-combo').querySelector('.ex-input'), li.dataset.name);
    });
    root.addEventListener('focusout', (e) => {
      const input = e.target.closest('.ex-input');
      if (!input) return;
      const d = draft();
      const i = Number(input.dataset.i);
      if (!d.items[i]) return;
      // Leaving the box: keep an exact match, otherwise put the previous exercise back.
      const exact = namesFor(i).find((n) => n.toLowerCase() === input.value.trim().toLowerCase());
      if (exact && exact !== d.items[i].name) chooseExercise(input, exact);
      else { input.value = d.items[i].name; hideSuggestions(input); }
    });
  }

  function drawSummary() {
    const s = statsOf(draft().items);
    const el = $('#wo-summary');
    if (el) el.textContent = `${s.sets} sets · ${s.vol}`;
  }

  // ----- Recent workouts -----
  function drawHistory() {
    const list = workoutsNewestFirst();
    const shown = list.slice(0, state.showCount);
    $('#wo-history').innerHTML = shown.length ? shown.map((w) => {
      const s = statsOf(w.items);
      return `<div class="hist-wrap" data-hover="${U.esc(w.id)}">
        <div class="hist-tools">
          <button type="button" class="tool-btn" data-act="copy" data-id="${U.esc(w.id)}" aria-label="Do this workout again (starts it live)">
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>
            <span class="tool-tip" aria-hidden="true">Do this workout again</span>
          </button>
          <button type="button" class="tool-btn" data-act="edit" data-id="${U.esc(w.id)}" aria-label="Edit this workout">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>
            <span class="tool-tip" aria-hidden="true">Edit this workout</span>
          </button>
          <button type="button" class="tool-btn" data-act="delete" data-id="${U.esc(w.id)}" aria-label="Delete this workout">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>
            <span class="tool-tip" aria-hidden="true">Delete this workout</span>
          </button>
        </div>
        <button type="button" class="hist-card" data-act="pin" data-id="${U.esc(w.id)}" aria-pressed="false">
          <span class="hist-top"><span class="hist-name">${U.esc(w.name || 'Workout')}</span><span class="hist-date">${U.esc(U.niceDate(w.date))}</span></span>
          <span class="hist-badges"><span class="hist-badge">Selected</span><span class="hist-badge edit-badge">Editing</span></span>
          <span class="hist-lines">${w.items.map((it) => {
            const l = lineOf(it);
            return `<span class="hist-line"><span class="hist-ex">${U.esc(l.name)}</span><span class="hist-detail">${U.esc(l.detail)}</span></span>`;
          }).join('')}</span>
          <span class="hist-foot"><span>${s.sets} sets</span><span>${s.vol}</span></span>
        </button>
      </div>`;
    }).join('') : `<div class="card placeholder" style="grid-column:1/-1">No workouts saved yet. Log one above and press Save.</div>`;

    $('#wo-more').innerHTML = list.length > state.showCount
      ? `<button type="button" class="btn-ghost" data-act="more">Show older workouts (${list.length - state.showCount} more)</button>` : '';
    drawHistoryHighlight();
  }

  function drawHistoryHighlight() {
    root.querySelectorAll('.hist-wrap').forEach((wrap) => {
      const id = wrap.dataset.hover;
      const card = wrap.querySelector('.hist-card');
      card.classList.toggle('pinned', state.pinned === id);
      card.classList.toggle('hovered', state.hover === id && state.pinned !== id);
      card.setAttribute('aria-pressed', String(state.pinned === id));
      card.classList.toggle('being-edited', draft().editingId === id);
    });
    const log = $('#wo-log');
    if (log) log.classList.toggle('previewing', state.hover === 'draft');
  }

  // ---------- Events ----------
  function onClick(e) {
    // Clicking a muscle on the model
    const part = e.target.closest('[data-m]');
    if (part) {
      state.muscle = state.muscle === part.dataset.m ? null : part.dataset.m;
      state.added = '';
      drawModel(); drawExerciseList();
      return;
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const d = draft();
    const i = Number(btn.dataset.i), j = Number(btn.dataset.j);
    switch (btn.dataset.act) {
      case 'clear': state.pinned = null; drawModel(); drawHistoryHighlight(); return;
      case 'pin': {
        const id = btn.dataset.id;
        state.pinned = state.pinned === id ? null : id;
        drawModel(); drawHistoryHighlight(); return;
      }
      case 'more': state.showCount += 9; drawHistory(); return;
      case 'muscle':
        state.muscle = state.muscle === btn.dataset.k ? null : btn.dataset.k;
        state.added = '';
        drawModel(); drawExerciseList(); return;
      case 'add-named':
        if (live()) {
          live().items.push(liveItem(btn.dataset.name));
          live().current = live().items.length - 1;
          state.added = btn.dataset.name;
          Store.save(); drawLive(); drawModel(); drawExerciseList(); return;
        }
        d.items.push(btn.dataset.kind === 'cardio' ? { kind: 'cardio', name: btn.dataset.name, mins: 30, km: 5 } : newStrength(btn.dataset.name));
        state.added = btn.dataset.name;
        Store.save(); drawLog(); drawModel(); drawExerciseList(); return;
      case 'copy': {
        // Do this workout again: starts a live workout with the same exercises and number of sets.
        const w = findWorkout(btn.dataset.id);
        if (!w || live()) return;
        startLive({ id: null, name: w.name || '', items: w.items.map((it) => ({ name: it.name, sets: it.kind === 'cardio' ? 1 : it.sets.length })) });
        return;
      }
      case 'edit': {
        const w = findWorkout(btn.dataset.id);
        if (!w) return;
        // Keep whatever you were part-way through logging, so Cancel / Save can put it back.
        const stash = d.editingId ? d.stash : (d.items.length || d.name ? JSON.parse(JSON.stringify(d)) : null);
        Store.data.workoutDraft = {
          name: w.name, date: w.date, editingId: w.id,
          editingLabel: `${w.name || 'Workout'} (${U.niceDate(w.date)})`,
          items: JSON.parse(JSON.stringify(w.items)), stash
        };
        state.pinned = w.id;
        Store.save(); drawLog(); drawModel(); drawHistoryHighlight();
        $('#wo-log').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      case 'cancel-edit':
        Store.data.workoutDraft = d.stash || emptyDraft();
        Store.save(); drawLog(); drawModel(); drawHistoryHighlight(); return;
      case 'delete': {
        const w = findWorkout(btn.dataset.id);
        if (!w || !confirm(`Delete "${w.name || 'Workout'}" from ${U.niceDate(w.date)}? This can't be undone.`)) return;
        Store.data.workouts = Store.data.workouts.filter((x) => x.id !== w.id);
        if (d.editingId === w.id) { Store.data.workoutDraft = d.stash || emptyDraft(); drawLog(); }
        if (state.pinned === w.id) state.pinned = null;
        state.hover = null;
        Store.save(); drawHistory(); drawProgress(); drawModel(); drawPBs(); return;
      }
      case 'add-ex': d.items.push(newStrength(d.items.filter((x) => x.kind === 'strength').length ? 'Squat' : 'Bench press')); break;
      case 'add-cardio': d.items.push({ kind: 'cardio', name: 'Running', mins: 30, km: 5 }); break;
      case 'remove-item': d.items.splice(i, 1); break;
      case 'add-set': {
        const sets = d.items[i].sets;
        const last = sets[sets.length - 1] || newSet(d.items[i].name);
        sets.push({ ...last });
        break;
      }
      case 'remove-set': d.items[i].sets.splice(j, 1); break;
      case 'kg-plus':
      case 'kg-minus': {
        const s = d.items[i].sets[j];
        const step = btn.dataset.act === 'kg-plus' ? 0.25 : -0.25;
        s.kg = String(Math.max(0, Math.round((U.num(s.kg) + step) * 100) / 100));
        Store.save();
        const input = $(`#kg-${i}-${j}`);
        if (input) input.value = s.kg;
        drawSummary();
        return;
      }
      case 'secs-plus':
      case 'secs-minus': {
        const s = d.items[i].sets[j];
        const step = btn.dataset.act === 'secs-plus' ? 5 : -5;
        s.secs = Math.max(5, Math.min(3600, (parseInt(s.secs, 10) || 0) + step));
        Store.save();
        const input = $(`#secs-${i}-${j}`);
        if (input) input.value = s.secs;
        drawSummary();
        return;
      }
      case 'reps-plus':
      case 'reps-minus': {
        const s = d.items[i].sets[j];
        const step = btn.dataset.act === 'reps-plus' ? 1 : -1;
        s.reps = Math.max(1, Math.min(999, (parseInt(s.reps, 10) || 0) + step));
        Store.save();
        const input = $(`#reps-${i}-${j}`);
        if (input) input.value = s.reps;
        drawSummary();
        return;
      }
      case 'save': saveWorkout(); return;
      case 'use-last': {
        // Fill this exercise with the sets from last time.
        const prev = lastTimeOf(d.items[i].name);
        if (!prev) return;
        if (d.items[i].kind === 'cardio') { d.items[i].mins = prev.it.mins; d.items[i].km = prev.it.km; }
        else d.items[i].sets = JSON.parse(JSON.stringify(prev.it.sets));
        break;
      }
      case 'see-progress':
        state.progEx = btn.dataset.name;
        drawProgress();
        $('#wo-prog-fold').open = true;   // the box starts folded away
        $('#wo-prog-fold').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      case 'prog-range': state.progRange = btn.dataset.range; drawProgress(); return;
      default: return;
    }
    Store.save();
    drawLog();
    drawModel();
  }

  function onInput(e) {
    const f = e.target.dataset.field;
    if (!f) return;
    const d = draft();
    if (f === 'kg') {
      let v = e.target.value.replace(',', '.');
      if (!/^\d*\.?\d{0,2}$/.test(v)) { v = d.items[e.target.dataset.i].sets[e.target.dataset.j].kg; e.target.value = v; }
      d.items[e.target.dataset.i].sets[e.target.dataset.j].kg = v;
      drawSummary();
    } else if (f === 'reps') {
      // Whole numbers only (up to 3 digits). An empty box is allowed while you type.
      const set = d.items[e.target.dataset.i].sets[e.target.dataset.j];
      const v = e.target.value.trim();
      if (!/^\d{0,3}$/.test(v)) { e.target.value = set.reps; return; }
      set.reps = v === '' ? '' : parseInt(v, 10);
      drawSummary();
    } else if (f === 'secs') {
      const set = d.items[e.target.dataset.i].sets[e.target.dataset.j];
      const v = e.target.value.trim();
      if (!/^\d{0,4}$/.test(v)) { e.target.value = set.secs; return; }
      set.secs = v === '' ? '' : parseInt(v, 10);
    } else if (f === 'wname') {
      d.name = e.target.value;
    } else return;
    Store.save();
  }

  function onChange(e) {
    const f = e.target.dataset.field;
    if (f === 'prog') { state.progEx = e.target.value; drawProgress(); $('#prog-ex').focus(); return; }
    if (!f || f === 'kg' || f === 'reps' || f === 'secs' || f === 'wname') return;
    const d = draft();
    const i = Number(e.target.dataset.i), j = Number(e.target.dataset.j);
    if (f === 'wdate') { d.date = e.target.value || U.today(); Store.save(); drawLog(); $('#wo-date').focus(); return; }
    if (f === 'name') d.items[i].name = e.target.value;
    if (f === 'mins') d.items[i].mins = Number(e.target.value);
    if (f === 'km') d.items[i].km = Number(e.target.value);
    Store.save();
    drawLog();
    drawModel();
    const again = $('#' + e.target.id);   // keep keyboard focus where it was
    if (again) again.focus();
  }

  function saveWorkout() {
    const d = draft();
    const msg = $('#wo-msg');
    if (!d.items.length) { msg.textContent = 'Add at least one exercise first.'; return; }
    const items = d.items
      .map((it) => it.kind === 'cardio' ? { ...it }
        : isTimed(it.name) ? { ...it, sets: it.sets.filter((s) => Number(s.secs) > 0).map((s) => ({ secs: Number(s.secs) })) }
        : { ...it, sets: it.sets.filter((s) => U.num(s.kg) >= 0 && s.reps > 0).map((s) => ({ kg: fmtKg(s.kg), reps: s.reps })) })
      .filter((it) => it.kind === 'cardio' || it.sets.length);
    if (!items.length) { msg.textContent = 'Add at least one set first.'; return; }
    const existing = d.editingId && findWorkout(d.editingId);
    let workout;
    if (existing) {
      // Editing: change the saved workout in place (same id, so it stays in the same spot).
      existing.name = d.name.trim() || 'Workout';
      existing.date = d.date || existing.date;
      existing.items = items;
      existing.editedAt = Date.now();
      workout = existing;
      Store.data.workoutDraft = d.stash || emptyDraft();
    } else {
      workout = {
        id: 'w-' + U.uid(),
        name: d.name.trim() || 'Workout',
        date: d.date || U.today(),
        savedAt: Date.now(),
        items
      };
      Store.data.workouts.push(workout);
      Store.data.workoutDraft = emptyDraft();
    }
    Store.save();
    state.pinned = workout.id;
    state.hover = null;
    drawLog();
    drawProgress();
    drawHistory();
    drawModel();
    drawPBs();
  }


  // =====================================================================
  // ---------- Routines and live workouts ----------
  // Routines: saved lists of exercises with a number of sets (e.g. "Push").
  // Live workout: start one, tick sets off as you go, a rest timer runs after each set, then save it.
  // Everything is saved after every change, so closing the app never loses a workout.
  // Battery: nothing animates during a workout, and the clocks only update while you're looking at them.
  // =====================================================================
  const REST_DEFAULT = 105;          // 1 min 45 s
  const KG_STEP = 0.25;
  const live = () => Store.data.liveWorkout || null;
  const routines = () => { if (!Array.isArray(Store.data.routines)) Store.data.routines = []; return Store.data.routines; };
  const lv = { editing: null, confirm: null, confirmTimer: null, saved: '', offer: null };
  let curPage = '';
  let tick = null;
  let flashUntil = 0;
  const clock = (secs) => {
    secs = Math.max(0, Math.round(secs));
    const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0');
  };
  const allNames = () => ({
    strength: Object.keys(EXERCISES).sort((a, b) => a.localeCompare(b)),
    cardio: Object.keys(CARDIO).sort((a, b) => a.localeCompare(b))
  });
  const exOptions = (current, placeholder) => {
    const n = allNames();
    return (placeholder ? `<option value="">${U.esc(placeholder)}</option>` : '') +
      `<optgroup label="Exercises">${n.strength.map((x) => `<option${x === current ? ' selected' : ''}>${U.esc(x)}</option>`).join('')}</optgroup>` +
      `<optgroup label="Cardio">${n.cardio.map((x) => `<option${x === current ? ' selected' : ''}>${U.esc(x)}</option>`).join('')}</optgroup>`;
  };
  const musclesText = (name) => {
    const [main, help] = look(name);
    if (!main.length && !help.length) return '';
    return (main.length ? main.map(label).join(', ') : 'Cardio') + (help.length ? ' · also ' + help.map(label).join(', ') : '');
  };

  // What you did last time for an exercise (the most recent saved workout that had it).
  function lastSession(name) { const s = sessionsOf(name); return s.length ? s[s.length - 1].it : null; }
  // Fill set number j from the same set last time (or the last set if you're doing more sets this time).
  function prefill(name, j) {
    const p = (lastSession(name) || {}).sets || [];
    const src = p[j] || p[p.length - 1];
    if (isTimed(name)) return { secs: src ? Number(src.secs) || 30 : 30, done: false };
    return src ? { kg: fmtKg(src.kg), reps: Number(src.reps) || 10, done: false } : { ...newSet(name), done: false };
  }
  function prevText(name, j) {
    const p = (lastSession(name) || {}).sets || [];
    const s = p[j];
    if (!s) return '—';
    return isTimed(name) ? fmtSecs(Number(s.secs) || 0) : `${fmtKg(s.kg)} × ${s.reps}`;
  }
  function liveItem(name, sets) {
    if (CARDIO[name]) {
      const last = lastSession(name);
      return { kind: 'cardio', name, mins: last ? Number(last.mins) || 30 : 30, km: last ? Number(last.km) || 0 : 5, done: false };
    }
    const count = Math.max(1, Number(sets) || ((lastSession(name) || {}).sets || []).length || 3);
    return { kind: 'strength', name, sets: Array.from({ length: count }, (_, j) => prefill(name, j)) };
  }
  const itemDone = (it) => (it.kind === 'cardio' ? it.done : it.sets.length > 0 && it.sets.every((s) => s.done));
  // The exercise you're on: the one you tapped, otherwise the first with sets still to do.
  function currentIndex() {
    const w = live();
    if (!w || !w.items.length) return -1;
    if (w.current != null && w.items[w.current]) return w.current;
    const i = w.items.findIndex((it) => !itemDone(it));
    return i === -1 ? w.items.length - 1 : i;
  }
  function liveStats() {
    const w = live();
    let done = 0, total = 0, vol = 0;
    w.items.forEach((it) => {
      if (it.kind === 'cardio') { total++; if (it.done) done++; return; }
      it.sets.forEach((s) => { total++; if (s.done) { done++; if (!isTimed(it.name)) vol += U.num(s.kg) * (Number(s.reps) || 0); } });
    });
    return { done, total, vol: Math.round(vol).toLocaleString('en-GB') };
  }

  function startLive(routine) {
    Store.data.liveWorkout = {
      startedAt: Date.now(), date: U.today(), name: routine ? routine.name : '', routineId: routine ? routine.id : null,
      items: routine ? routine.items.map((r) => liveItem(r.name, r.sets)) : [],
      current: null, restEndsAt: null, restTotal: REST_DEFAULT
    };
    lv.editing = null; lv.saved = ''; lv.offer = null; lv.note = '';
    state.pinned = null; state.hover = null; state.muscle = null;
    Store.save();
    refreshLive();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function finishLive() {
    const w = live();
    const items = w.items.map((it) => {
      if (it.kind === 'cardio') return it.done ? { kind: 'cardio', name: it.name, mins: Number(it.mins) || 0, km: Number(it.km) || 0 } : null;
      const sets = it.sets.filter((s) => s.done).map((s) => (isTimed(it.name) ? { secs: Number(s.secs) || 0 } : { kg: fmtKg(s.kg), reps: Number(s.reps) || 0 }));
      return sets.length ? { kind: 'strength', name: it.name, sets } : null;
    }).filter(Boolean);
    if (!items.length) { setLiveMsg('Tick off at least one set before saving, or abandon the workout.'); return; }
    // Sets you didn't tick aren't saved, so check first.
    const unticked = w.items.reduce((n, it) => n + (it.kind === 'cardio' ? (it.done ? 0 : 1) : it.sets.filter((s) => !s.done).length), 0);
    if (unticked && lv.confirm !== 'finish') {
      askTwice('finish');
      setLiveMsg(`${unticked} ${unticked === 1 ? 'set isn\u2019t' : 'sets aren\u2019t'} ticked and won\u2019t be saved. Press Save anyway to finish.`);
      return;
    }
    if (lv.confirm === 'finish') { clearTimeout(lv.confirmTimer); lv.confirm = null; }
    // If the workout came from a routine and you changed it (added sets or exercises, reordered), offer to update the routine.
    const routine = w.routineId && routines().find((r) => r.id === w.routineId);
    const shape = w.items.map((it) => ({ name: it.name, sets: it.kind === 'cardio' ? 1 : it.sets.length }));
    const same = routine && routine.items.length === shape.length && routine.items.every((x, k) => x.name === shape[k].name && (CARDIO[x.name] || x.sets === shape[k].sets));
    lv.offer = routine && !same && shape.length ? { id: routine.id, name: routine.name, items: shape } : null;
    const workout = { id: 'w-' + U.uid(), name: (w.name || '').trim() || 'Workout', date: w.date || U.today(), savedAt: Date.now(), items };
    Store.data.workouts.push(workout);
    Store.data.liveWorkout = null;
    Store.save();
    lv.saved = workout.name; lv.note = '';
    state.pinned = workout.id; state.hover = null;
    refreshLive();
    drawProgress(); drawHistory(); drawPBs(); drawModel();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function abandonLive() {
    Store.data.liveWorkout = null;
    Store.save();
    lv.confirm = null; lv.saved = '';
    refreshLive();
    drawModel();
  }

  function setLiveMsg(text) { const m = root && root.querySelector('#lv-msg'); if (m) m.textContent = text; }
  function askTwice(key) {   // first press asks "Sure?", second press within 4 s does it
    if (lv.confirm === key) { clearTimeout(lv.confirmTimer); lv.confirm = null; return true; }
    lv.confirm = key;
    clearTimeout(lv.confirmTimer);
    lv.confirmTimer = setTimeout(() => { lv.confirm = null; drawLive(); }, 4000);
    drawLive();
    return false;
  }

  // ----- Drawing -----
  function refreshLive() {
    drawLive();
    drawModel();
    drawExerciseList();
    updateBars();
    syncTimers();
  }

  function drawLive() {
    if (!root) return;
    const box = root.querySelector('#wo-live');
    if (!box) return;
    const w = live();
    document.documentElement.classList.toggle('live-on', !!w);
    ['#wo-prog-fold', '#wo-hist-fold'].forEach((s) => { const el = root.querySelector(s); if (el) el.hidden = !!w; });
    const log = root.querySelector('#wo-log');
    if (log) log.hidden = !!w || !draft().editingId;
    box.classList.toggle('live-active', !!w);
    box.innerHTML = w ? liveHtml(w) : (lv.editing ? routineEditorHtml() : startHtml());
  }

  function startHtml() {
    const list = routines();
    const rows = list.map((r) => `
      <li class="routine">
        <div class="routine-info">
          <div class="routine-name">${U.esc(r.name)}</div>
          <div class="faint routine-ex">${r.items.length ? r.items.map((x) => U.esc(x.name) + (CARDIO[x.name] ? '' : ' ×' + x.sets)).join(' · ') : 'No exercises yet'}</div>
        </div>
        <div class="routine-btns">
          <button type="button" class="btn-ghost" data-act="lv-edit" data-id="${U.esc(r.id)}">Edit</button>
          <button type="button" class="btn-primary" data-act="lv-start" data-id="${U.esc(r.id)}"${r.items.length ? '' : ' disabled'}>Start</button>
        </div>
      </li>`).join('');
    return `
      <div class="section-head">
        <h2 class="card-title">Start a workout</h2>
        <span class="faint" style="font-size:12px">Tick sets off as you go · rest timer after each set</span>
      </div>
      ${lv.saved ? `<p class="status ok" role="status" style="margin:0">Saved <strong>${U.esc(lv.saved)}</strong>. It's in Recent workouts below.</p>` : ''}
      ${lv.note ? `<p class="status ok" role="status" style="margin:0">${U.esc(lv.note)}</p>` : ''}
      ${lv.offer ? `<div class="routine-offer" role="status">
          <div><strong>Update ${U.esc(lv.offer.name)} to match today?</strong>
          <div class="faint routine-ex">${lv.offer.items.map((x) => U.esc(x.name) + (CARDIO[x.name] ? '' : ' ×' + x.sets)).join(' · ')}</div></div>
          <div class="routine-btns"><button type="button" class="btn-ghost" data-act="lv-offer-no">No thanks</button><button type="button" class="btn-primary" data-act="lv-offer-yes">Update routine</button></div>
        </div>` : ''}
      ${rows ? `<ul class="routine-list">${rows}</ul>` : `<p class="faint" style="margin:0">Make a routine once (e.g. Push: bench press × 4, overhead press × 3), then start it in one tap with last time's weights already filled in.</p>`}
      <div class="log-actions">
        <button type="button" class="btn-ghost tall" data-act="lv-new-routine">+ New routine</button>
        <button type="button" class="btn-ghost tall" data-act="lv-start-empty" style="margin-left:auto">Start empty workout</button>
      </div>`;
  }

  function routineEditorHtml() {
    const r = lv.editing;
    const recent = workoutsNewestFirst().slice(0, 12);
    const rows = r.items.map((x, i) => `
      <div class="rt-row">
        <label class="sr-only" for="rt-ex-${i}">Exercise ${i + 1}</label>
        <select class="select rt-ex" id="rt-ex-${i}" data-lsel="rex" data-i="${i}">${exOptions(x.name)}</select>
        ${CARDIO[x.name] ? '<span class="faint rt-cardio">Cardio</span>' : `
        <span class="kg-box reps-box rt-sets">
          <button type="button" data-act="lv-rsets" data-i="${i}" data-d="-1" aria-label="One fewer set of ${U.esc(x.name)}">−</button>
          <span class="rt-sets-n mono">${x.sets}</span>
          <span class="kg-unit">sets</span>
          <button type="button" data-act="lv-rsets" data-i="${i}" data-d="1" aria-label="One more set of ${U.esc(x.name)}">+</button>
        </span>`}
        <span class="move-btns">
          <button type="button" class="icon-btn small" data-act="lv-rmove" data-i="${i}" data-d="-1" aria-label="Move ${U.esc(x.name)} up"${i === 0 ? ' disabled' : ''}>↑</button>
          <button type="button" class="icon-btn small" data-act="lv-rmove" data-i="${i}" data-d="1" aria-label="Move ${U.esc(x.name)} down"${i === r.items.length - 1 ? ' disabled' : ''}>↓</button>
        </span>
        <button type="button" class="icon-btn small" data-act="lv-rremove" data-i="${i}" aria-label="Remove ${U.esc(x.name)}">×</button>
      </div>`).join('');
    return `
      <div class="section-head">
        <h2 class="card-title">${r.id ? 'Edit routine' : 'New routine'}</h2>
      </div>
      <div class="field"><label class="label" for="rt-name">Routine name</label>
        <input class="input" id="rt-name" type="text" placeholder="e.g. Push" value="${U.esc(r.name)}" data-lf="rname" maxlength="40"></div>
      ${recent.length ? `<div class="field"><label class="label" for="rt-copy">Copy exercises from a past workout (optional)</label>
        <select class="select" id="rt-copy" data-lsel="rcopy"><option value="">Choose a workout…</option>${recent.map((w) => `<option value="${U.esc(w.id)}">${U.esc(w.name || 'Workout')} · ${U.esc(U.niceDate(w.date))}</option>`).join('')}</select></div>` : ''}
      <div class="rt-list">${rows || '<p class="faint" style="margin:0">No exercises yet.</p>'}</div>
      <div class="log-actions">
        <button type="button" class="btn-ghost tall" data-act="lv-radd">+ Exercise</button>
        <span class="status error" id="lv-msg" role="status"></span>
        ${r.id ? `<button type="button" class="btn-ghost tall${lv.confirm === 'del' ? ' danger' : ''}" data-act="lv-rdelete">${lv.confirm === 'del' ? 'Sure? Delete' : 'Delete routine'}</button>` : ''}
        <button type="button" class="btn-ghost tall" data-act="lv-rcancel" style="margin-left:auto">Cancel</button>
        <button type="button" class="btn-primary" data-act="lv-rsave">Save routine</button>
      </div>`;
  }

  function liveHtml(w) {
    const st = liveStats();
    const cur = currentIndex();
    const cards = w.items.map((it, i) => {
      const isCur = i === cur;
      const head = `
        <div class="lv-ex-head">
          <button type="button" class="lv-ex-title" data-act="lv-current" data-i="${i}" aria-pressed="${isCur}">
            <span class="lv-ex-name">${U.esc(it.name)}</span>
            <span class="faint lv-ex-mus">${U.esc(musclesText(it.name))}</span>
          </button>
          ${isCur ? '<span class="lv-now">Now</span>' : itemDone(it) ? '<span class="lv-done-tag">Done</span>' : ''}
          <span class="move-btns">
            <button type="button" class="icon-btn small" data-act="lv-move" data-i="${i}" data-d="-1" aria-label="Move ${U.esc(it.name)} up"${i === 0 ? ' disabled' : ''}>↑</button>
            <button type="button" class="icon-btn small" data-act="lv-move" data-i="${i}" data-d="1" aria-label="Move ${U.esc(it.name)} down"${i === w.items.length - 1 ? ' disabled' : ''}>↓</button>
          </span>
          <button type="button" class="icon-btn small" data-act="lv-remove-ex" data-i="${i}" aria-label="Remove ${U.esc(it.name)}">×</button>
        </div>`;
      if (it.kind === 'cardio') {
        const last = lastSession(it.name);
        return `<div class="lv-ex${isCur ? ' current' : ''}">${head}
          <div class="lv-row lv-cardio${it.done ? ' done' : ''}">
            <span class="lv-prev mono">${last ? `${last.mins} min · ${last.km} km` : '—'}</span>
            <span class="kg-box reps-box"><button type="button" data-act="lv-step" data-f="mins" data-i="${i}" data-d="-1" aria-label="1 minute less">−</button>
              <input type="text" inputmode="numeric" value="${U.esc(it.mins)}" data-lf="mins" data-i="${i}" aria-label="Minutes"><span class="kg-unit">min</span>
              <button type="button" data-act="lv-step" data-f="mins" data-i="${i}" data-d="1" aria-label="1 minute more">+</button></span>
            <span class="kg-box reps-box"><button type="button" data-act="lv-step" data-f="km" data-i="${i}" data-d="-0.5" aria-label="0.5 km less">−</button>
              <input type="text" inputmode="decimal" value="${U.esc(it.km)}" data-lf="km" data-i="${i}" aria-label="Distance in km"><span class="kg-unit">km</span>
              <button type="button" data-act="lv-step" data-f="km" data-i="${i}" data-d="0.5" aria-label="0.5 km more">+</button></span>
            <button type="button" class="lv-tick" data-act="lv-tick" data-i="${i}" aria-pressed="${!!it.done}" aria-label="${it.done ? 'Done' : 'Mark done'}">✓</button>
          </div></div>`;
      }
      const timed = isTimed(it.name);
      const rows = it.sets.map((s, j) => `
        <div class="lv-row${s.done ? ' done' : ''}${timed ? ' timed' : ''}">
          <span class="lv-n mono">${j + 1}</span>
          <span class="lv-prev mono">${U.esc(prevText(it.name, j))}</span>
          ${timed ? `
          <span class="kg-box reps-box lv-wide"><button type="button" data-act="lv-step" data-f="secs" data-i="${i}" data-j="${j}" data-d="-5" aria-label="5 seconds less">−</button>
            <input type="text" inputmode="numeric" value="${U.esc(s.secs)}" data-lf="secs" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1} seconds"><span class="kg-unit">s</span>
            <button type="button" data-act="lv-step" data-f="secs" data-i="${i}" data-j="${j}" data-d="5" aria-label="5 seconds more">+</button></span>` : `
          <span class="kg-box"><button type="button" data-act="lv-step" data-f="kg" data-i="${i}" data-j="${j}" data-d="-${KG_STEP}" aria-label="Less weight, set ${j + 1}">−</button>
            <input type="text" inputmode="decimal" value="${U.esc(s.kg)}" data-lf="kg" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1} weight in kg">
            <button type="button" data-act="lv-step" data-f="kg" data-i="${i}" data-j="${j}" data-d="${KG_STEP}" aria-label="More weight, set ${j + 1}">+</button></span>
          <span class="kg-box reps-box"><button type="button" data-act="lv-step" data-f="reps" data-i="${i}" data-j="${j}" data-d="-1" aria-label="One fewer rep, set ${j + 1}">−</button>
            <input type="text" inputmode="numeric" value="${U.esc(s.reps)}" data-lf="reps" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1} reps">
            <button type="button" data-act="lv-step" data-f="reps" data-i="${i}" data-j="${j}" data-d="1" aria-label="One more rep, set ${j + 1}">+</button></span>`}
          <button type="button" class="lv-tick" data-act="lv-tick" data-i="${i}" data-j="${j}" aria-pressed="${!!s.done}" aria-label="${s.done ? 'Set ' + (j + 1) + ' done' : 'Tick off set ' + (j + 1)}">✓</button>
        </div>`).join('');
      return `<div class="lv-ex${isCur ? ' current' : ''}">${head}
        <div class="lv-sets">
          <div class="lv-row lv-headrow${timed ? ' timed' : ''}" aria-hidden="true"><span><span class="lv-long">Set</span><span class="lv-short">#</span></span><span><span class="lv-long">Previous</span><span class="lv-short">Last</span></span>${timed ? '<span class="lv-wide">Held</span>' : '<span>kg</span><span>Reps</span>'}<span>✓</span></div>
          ${rows}
        </div>
        <div class="lv-ex-foot">
          <button type="button" class="add-set" data-act="lv-add-set" data-i="${i}">+ Set</button>
          ${it.sets.length > 1 ? `<button type="button" class="link-btn" data-act="lv-remove-set" data-i="${i}">Remove last set</button>` : ''}
        </div></div>`;
    }).join('');
    const started = new Date(w.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return `
      <div class="lv-top">
        <div class="lv-title">
          <span class="lv-badge"><span class="lv-dot" aria-hidden="true"></span>Live workout</span>
          <label class="sr-only" for="lv-name">Workout name</label>
          <input class="input lv-name" id="lv-name" type="text" value="${U.esc(w.name)}" placeholder="Workout name" data-lf="name" maxlength="40">
        </div>
        <div class="lv-stats">
          <div><span class="lv-stat mono" id="lv-elapsed">${clock((Date.now() - w.startedAt) / 1000)}</span><span class="lv-stat-l">since ${started}</span></div>
          <div><span class="lv-stat mono" id="lv-sets">${st.done}/${st.total}</span><span class="lv-stat-l">sets</span></div>
          <div><span class="lv-stat mono" id="lv-vol">${st.vol}</span><span class="lv-stat-l">kg lifted</span></div>
        </div>
      </div>
      ${cards || '<p class="faint" style="margin:0">No exercises yet. Add one below.</p>'}
      <div class="field lv-add"><label class="label" for="lv-add">Add an exercise</label>
        <select class="select" id="lv-add" data-lsel="add">${exOptions('', 'Choose an exercise…')}</select></div>
      <div class="log-actions lv-actions">
        <button type="button" class="btn-ghost tall${lv.confirm === 'abandon' ? ' danger' : ''}" data-act="lv-abandon">${lv.confirm === 'abandon' ? 'Sure? Abandon' : 'Abandon workout'}</button>
        <span class="status error" id="lv-msg" role="status"></span>
        <button type="button" class="btn-primary" data-act="lv-finish" style="margin-left:auto">${lv.confirm === 'finish' ? 'Save anyway' : 'Finish &amp; save'}</button>
      </div>`;
  }

  function updateLiveNumbers() {
    const w = live();
    if (!w || !root) return;
    const st = liveStats();
    const a = root.querySelector('#lv-sets'), b = root.querySelector('#lv-vol');
    if (a) a.textContent = `${st.done}/${st.total}`;
    if (b) b.textContent = st.vol;
  }

  // ----- Clicks, typing and pickers -----
  function liveClick(e) {
    const btn = e.target.closest('[data-act^="lv-"]');
    if (!btn) return false;
    const act = btn.dataset.act;
    const i = Number(btn.dataset.i), j = Number(btn.dataset.j);
    const w = live();
    switch (act) {
      case 'lv-start': { const r = routines().find((x) => x.id === btn.dataset.id); if (r) startLive(r); return true; }
      case 'lv-start-empty': startLive(null); return true;
      case 'lv-new-routine': lv.editing = { id: null, name: '', items: [] }; lv.saved = ''; drawLive(); return true;
      case 'lv-edit': {
        const r = routines().find((x) => x.id === btn.dataset.id);
        if (r) { lv.editing = JSON.parse(JSON.stringify(r)); lv.saved = ''; drawLive(); }
        return true;
      }
      case 'lv-radd': lv.editing.items.push({ name: 'Bench press', sets: 3 }); drawLive(); return true;
      case 'lv-rsets': { const x = lv.editing.items[i]; x.sets = Math.min(12, Math.max(1, x.sets + Number(btn.dataset.d))); drawLive(); return true; }
      case 'lv-rremove': lv.editing.items.splice(i, 1); drawLive(); return true;
      case 'lv-rmove': {
        const k = i + Number(btn.dataset.d), list = lv.editing.items;
        if (k >= 0 && k < list.length) [list[i], list[k]] = [list[k], list[i]];
        drawLive(); return true;
      }
      case 'lv-offer-yes': {
        const r = lv.offer && routines().find((x) => x.id === lv.offer.id);
        if (r) { r.items = lv.offer.items; Store.save(); }
        lv.offer = null; lv.saved = ''; lv.note = r ? `${r.name} routine updated to match today.` : ''; drawLive(); return true;
      }
      case 'lv-offer-no': lv.offer = null; drawLive(); return true;
      case 'lv-rcancel': lv.editing = null; lv.confirm = null; drawLive(); return true;
      case 'lv-rdelete':
        if (askTwice('del')) {
          Store.data.routines = routines().filter((x) => x.id !== lv.editing.id);
          Store.save(); lv.editing = null; drawLive();
        }
        return true;
      case 'lv-rsave': {
        const r = lv.editing;
        r.name = (r.name || '').trim();
        if (!r.name) { setLiveMsg('Give the routine a name first.'); root.querySelector('#rt-name').focus(); return true; }
        if (!r.items.length) { setLiveMsg('Add at least one exercise.'); return true; }
        if (r.id) { const k = routines().findIndex((x) => x.id === r.id); if (k >= 0) routines()[k] = r; }
        else { r.id = 'r-' + U.uid(); routines().push(r); }
        Store.save(); lv.editing = null; drawLive();
        return true;
      }
    }
    if (!w) return true;
    switch (act) {
      case 'lv-current': w.current = i; break;
      case 'lv-tick': {
        const it = w.items[i];
        const target = it.kind === 'cardio' ? it : it.sets[j];
        target.done = !target.done;
        if (target.done) {
          w.current = null;   // move on to the next exercise with sets left (or stay if this one isn't finished)
          if (it.kind !== 'cardio' && !itemDone(it)) w.current = i;
          startRest();
        }
        break;
      }
      case 'lv-step': {
        const it = w.items[i];
        const f = btn.dataset.f, d = Number(btn.dataset.d);
        const obj = it.kind === 'cardio' ? it : it.sets[j];
        const v = Math.max(0, Math.round((U.num(obj[f]) + d) * 100) / 100);
        obj[f] = f === 'kg' ? fmtKg(v) : v;
        const input = btn.parentElement.querySelector('input');
        if (input) input.value = obj[f];
        Store.save(); updateLiveNumbers();
        return true;
      }
      case 'lv-add-set': {
        const it = w.items[i];
        const last = it.sets[it.sets.length - 1];
        const n = it.sets.length;
        const fresh = prefill(it.name, n);
        // If last time had fewer sets, copy the set above instead.
        if (!((lastSession(it.name) || {}).sets || [])[n] && last) Object.assign(fresh, isTimed(it.name) ? { secs: last.secs } : { kg: last.kg, reps: last.reps });
        it.sets.push(fresh);
        w.current = i;
        break;
      }
      case 'lv-remove-set': w.items[i].sets.pop(); break;
      case 'lv-move': {
        const k = i + Number(btn.dataset.d);
        if (k < 0 || k >= w.items.length) return true;
        [w.items[i], w.items[k]] = [w.items[k], w.items[i]];
        if (w.current === i) w.current = k; else if (w.current === k) w.current = i;
        break;
      }
      case 'lv-remove-ex':
        w.items.splice(i, 1);
        if (w.current != null && w.current >= w.items.length) w.current = null;
        break;
      case 'lv-abandon': if (askTwice('abandon')) abandonLive(); return true;
      case 'lv-finish': finishLive(); return true;
      default: return true;
    }
    Store.save();
    drawLive(); drawModel();
    return true;
  }

  function liveInput(e) {
    const f = e.target.dataset.lf;
    if (f === 'rname') { lv.editing.name = e.target.value; return; }
    const w = live();
    if (!w) return;
    if (f === 'name') { w.name = e.target.value; Store.save(); return; }
    const i = Number(e.target.dataset.i), j = Number(e.target.dataset.j);
    const it = w.items[i];
    const obj = it.kind === 'cardio' ? it : it.sets[j];
    let v = e.target.value.replace(',', '.');
    const ok = f === 'kg' || f === 'km' ? /^\d*\.?\d{0,2}$/.test(v) : /^\d*$/.test(v);
    if (!ok) { e.target.value = obj[f]; return; }
    obj[f] = f === 'kg' || f === 'km' ? v : (v === '' ? '' : Number(v));
    Store.save(); updateLiveNumbers();
  }

  function liveChange(e) {
    const s = e.target.dataset.lsel;
    if (s === 'rex') { const x = lv.editing.items[Number(e.target.dataset.i)]; x.name = e.target.value; drawLive(); return; }
    if (s === 'rcopy') {
      const wk = findWorkout(e.target.value);
      if (wk) {
        lv.editing.items = wk.items.map((it) => ({ name: it.name, sets: it.kind === 'cardio' ? 1 : Math.max(1, it.sets.length) }));
        if (!lv.editing.name) lv.editing.name = wk.name || '';
        drawLive();
      }
      return;
    }
    if (s === 'add') {
      const w = live();
      if (!w || !e.target.value) return;
      w.items.push(liveItem(e.target.value));
      w.current = w.items.length - 1;
      Store.save(); drawLive(); drawModel();
      const cards = root.querySelectorAll('.lv-ex');
      if (cards.length) cards[cards.length - 1].scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  // ----- Rest timer and the "workout in progress" bar -----
  // They live outside the Workouts page so they still show when you look at another page.
  function startRest() {
    const w = live();
    w.restTotal = REST_DEFAULT;
    w.restEndsAt = Date.now() + REST_DEFAULT * 1000;
    flashUntil = 0;
    updateBars(); syncTimers();
  }
  function bars() {
    let rest = document.getElementById('rest-bar');
    if (!rest) {
      const host = document.querySelector('.app') || document.body;
      rest = document.createElement('div');
      rest.id = 'rest-bar'; rest.className = 'rest-bar'; rest.hidden = true;
      rest.setAttribute('role', 'timer'); rest.setAttribute('aria-live', 'off');
      rest.innerHTML = `<div class="rest-fill"></div>
        <span class="rest-label">Rest</span><span class="rest-time mono">0:00</span>
        <span class="rest-btns"><button type="button" data-rest="-15">−15s</button><button type="button" data-rest="15">+15s</button><button type="button" data-rest="skip">Skip</button></span>`;
      rest.addEventListener('click', (e) => {
        const b = e.target.closest('[data-rest]');
        const w = live();
        if (!b || !w) return;
        if (b.dataset.rest === 'skip') { w.restEndsAt = null; flashUntil = 0; }
        else if (w.restEndsAt) {
          const d = Number(b.dataset.rest) * 1000;
          w.restEndsAt = Math.max(Date.now() + 1000, w.restEndsAt + d);
          w.restTotal = Math.max(15, w.restTotal + d / 1000);
        }
        Store.save(); updateBars(); syncTimers();
      });
      host.appendChild(rest);
      const lb = document.createElement('a');
      lb.id = 'live-bar'; lb.className = 'live-bar'; lb.href = '#workouts'; lb.hidden = true;
      host.appendChild(lb);
      document.addEventListener('visibilitychange', syncTimers);
    }
    return { rest, liveBar: document.getElementById('live-bar') };
  }
  function updateBars() {
    const { rest, liveBar } = bars();
    const w = live();
    // Workout in progress (on other pages only)
    if (w && curPage && curPage !== 'workouts') {
      const started = new Date(w.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      liveBar.innerHTML = `<span class="lv-dot" aria-hidden="true"></span><span class="lb-text">${U.esc(w.name || 'Workout')} in progress · started ${started}</span><span class="lb-go">Back to workout ›</span>`;
      liveBar.hidden = false;
    } else liveBar.hidden = true;
    // Rest timer
    const now = Date.now();
    if (w && w.restEndsAt) {
      const left = (w.restEndsAt - now) / 1000;
      if (left <= 0) {
        const late = -left;
        w.restEndsAt = null; Store.save();
        flashUntil = now + 4000;
        if (late < 5 && navigator.vibrate) navigator.vibrate([250, 120, 250]);   // no permission needed
      } else {
        rest.hidden = false;
        rest.classList.remove('over');
        rest.querySelector('.rest-label').textContent = 'Rest';
        rest.querySelector('.rest-time').textContent = clock(left);
        rest.querySelector('.rest-fill').style.width = Math.min(100, (left / w.restTotal) * 100) + '%';
        rest.querySelector('.rest-btns').hidden = false;
      }
    }
    if (!(w && w.restEndsAt)) {
      if (w && now < flashUntil) {
        rest.hidden = false;
        rest.classList.add('over');
        rest.querySelector('.rest-label').textContent = 'Rest over';
        rest.querySelector('.rest-time').textContent = 'Next set!';
        rest.querySelector('.rest-fill').style.width = '0%';
        rest.querySelector('.rest-btns').hidden = true;
      } else { rest.hidden = true; rest.classList.remove('over'); }
    }
    document.documentElement.classList.toggle('rest-on', !rest.hidden);
    document.documentElement.classList.toggle('livebar-on', !liveBar.hidden);
  }
  function onTick() {
    const w = live();
    const el = root && root.querySelector('#lv-elapsed');
    if (el && w) el.textContent = clock((Date.now() - w.startedAt) / 1000);
    updateBars();
    if (!needsTick()) syncTimers();
  }
  // Only tick (once a second) while it's worth it: the screen is on, and you're on the workout or resting.
  const needsTick = () => {
    const w = live();
    return !!w && document.visibilityState === 'visible' && (curPage === 'workouts' || !!w.restEndsAt || Date.now() < flashUntil);
  };
  function syncTimers() {
    if (needsTick()) { if (!tick) tick = setInterval(onTick, 1000); }
    else if (tick) { clearInterval(tick); tick = null; }
    updateBars();
  }
  // Called by app.js every time a page is shown.
  function pageChanged(key) {
    curPage = key;
    document.documentElement.classList.toggle('live-on', !!live());
    updateBars();
    syncTimers();
  }

  return { render, refresh: () => { if (root) { draw(); drawLive(); } }, pageChanged };
})();
