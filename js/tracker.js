// ---------- Tracker page: calendar, surplus/deficit and charts ----------
const TrackerPage = (() => {
  const GREY = 'var(--estimate)';
  const TODAY_BAR = 'var(--today-bar)';
  const AMBER = 'var(--amber)';

  const state = {
    month: U.today().slice(0, 7),   // 'YYYY-MM'
    kcalRange: 'month',
    proteinRange: 'month'
  };
  let root;
  const $ = (sel) => root.querySelector(sel);

  // ---------- Working out each day ----------
  function loggedTotals(date) {
    const log = Store.data.foodLog[date];
    if (!log || !log.length) return null;
    const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    log.forEach((e) => {
      const v = FoodPage.forGrams(e.per100, e.grams);
      Object.keys(t).forEach((k) => { t[k] += v[k]; });
    });
    return t;
  }

  function firstLoggedDate() {
    const days = Object.keys(Store.data.foodLog).filter((d) => Store.data.foodLog[d].length).sort();
    return days[0] || null;
  }

  function weekStart(date) {
    const d = U.parseDate(date);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));   // back to Monday
    return U.dateStr(d);
  }

  // Returns { status, kcal, protein, carbs, fat } where status is
  // 'logged' | 'estimated' | 'today' | 'future' | 'none'
  function dayInfo(date, cache) {
    if (cache && cache[date]) return cache[date];
    const today = U.today();
    const goals = Store.data.settings.goals;
    let info;
    const logged = loggedTotals(date);

    if (date > today) info = { status: 'future' };
    else if (date === today) info = { status: 'today', ...(logged || { kcal: 0, protein: 0, carbs: 0, fat: 0 }) };
    else if (logged) info = { status: 'logged', ...logged };
    else {
      // Not logged: use the average of the logged days in the same Mon–Sun week.
      const first = firstLoggedDate();
      info = { status: 'none' };
      if (first && date >= first) {
        const mon = weekStart(date);
        const sums = { kcal: 0, carbs: 0, fat: 0 };
        let n = 0;
        for (let i = 0; i < 7; i++) {
          const d = U.addDays(mon, i);
          if (d >= today) break;
          const t = loggedTotals(d);
          if (t) { n++; sums.kcal += t.kcal; sums.carbs += t.carbs; sums.fat += t.fat; }
        }
        if (n) {
          info = {
            status: 'estimated',
            kcal: sums.kcal / n, carbs: sums.carbs / n, fat: sums.fat / n,
            protein: goals.protein * 0.5      // unlogged days count as 50% of the protein goal
          };
        }
      }
    }
    if (cache) cache[date] = info;
    return info;
  }

  const counts = (s) => s === 'logged' || s === 'estimated';   // days that go into totals

  function periodSummary(dates, cache) {
    const goal = Store.data.settings.goals.kcal;
    let diff = 0, kcal = 0, n = 0, logged = 0, est = 0, onTarget = 0;
    dates.forEach((d) => {
      const i = dayInfo(d, cache);
      if (!counts(i.status)) return;
      n++; kcal += i.kcal; diff += i.kcal - goal;
      if (i.status === 'logged') {
        logged++;
        const pct = (i.kcal / goal) * 100;
        if (pct >= 95 && pct <= 105) onTarget++;
      } else est++;
    });
    return { diff, avg: n ? kcal / n : 0, n, logged, est, onTarget };
  }

  // ---------- Helpers ----------
  function monthDates(month) {
    const [y, m] = month.split('-').map(Number);
    const count = new Date(y, m, 0).getDate();
    return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  }
  function monthName(month) {
    const [y, m] = month.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }
  function shiftMonth(month, n) {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    return U.dateStr(d).slice(0, 7);
  }
  const signed = (n) => (Math.round(n) > 0 ? '+' : Math.round(n) < 0 ? '−' : '') + U.kcal(Math.abs(n));
  const signColour = (n) => (Math.round(n) > 0 ? 'var(--red)' : 'var(--green)');

  // Dates shown on a chart: the month, or 7 days (ending today, or at the end of a past month).
  function chartDates(range) {
    const today = U.today();
    const dates = monthDates(state.month);
    const last = dates[dates.length - 1];
    // Ends today (or at the end of the month you're looking at, if it's in the past).
    const end = today < last && today >= dates[0] ? today : (today < dates[0] ? dates[6] : last);
    const days = range === 'month' ? 30 : 7;   // "month" button = last 30 days
    return Array.from({ length: days }, (_, i) => U.addDays(end, i - (days - 1)));
  }

  // Top of the chart: 4 × a round step, so the axis labels are tidy numbers.
  function niceMax(v) {
    const steps = [5, 10, 20, 25, 50, 60, 75, 100, 150, 200, 250, 500, 750, 1000, 1500, 2000];
    for (const s of steps) if (s * 4 >= v) return s * 4;
    return Math.ceil(v / 4000) * 4000;
  }

  // ---------- Rendering ----------
  function render(el) {
    root = el;
    root.innerHTML = `
      <div class="page-head">
        <button type="button" class="icon-btn" data-act="prev" aria-label="Previous month">‹</button>
        <h1 class="page-title" id="tr-title"></h1>
        <button type="button" class="icon-btn" data-act="next" aria-label="Next month">›</button>
        <button type="button" class="btn-ghost" data-act="this-month" id="tr-this" hidden>This month</button>
      </div>
      <section class="summary-grid" aria-label="Summary" id="tr-summary"></section>
      <section class="card" aria-labelledby="kc-h" id="tr-kcal"></section>
      <section class="card" aria-labelledby="pr-h" id="tr-protein"></section>
      <section class="card" aria-labelledby="cal-h" id="tr-calendar"></section>`;

    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'prev') { state.month = shiftMonth(state.month, -1); draw(); }
      else if (act === 'next') { if (state.month < U.today().slice(0, 7)) { state.month = shiftMonth(state.month, 1); draw(); } }
      else if (act === 'this-month') { state.month = U.today().slice(0, 7); draw(); }
      else if (act === 'day') { FoodPage.setDate(btn.dataset.date); location.hash = '#food'; }
      else if (act === 'kcal-range') { state.kcalRange = btn.dataset.range; draw(); }
      else if (act === 'protein-range') { state.proteinRange = btn.dataset.range; draw(); }
      else if (act === 'toggle-goals') { state.showGoals = !state.showGoals; draw(); if (state.showGoals) { const i = $('#tr-goal-kcal'); if (i) i.focus(); } }
    });
    // Phone: swipe the calendar left/right to change month (right = back in time).
    let swipe = null;
    root.addEventListener('touchstart', (e) => {
      if (!e.target.closest('#tr-calendar .cal-grid') || e.touches.length !== 1) { swipe = null; return; }
      swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    root.addEventListener('touchend', (e) => {
      if (!swipe) return;
      const dx = e.changedTouches[0].clientX - swipe.x, dy = e.changedTouches[0].clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx > 0) state.month = shiftMonth(state.month, -1);
      else if (state.month < U.today().slice(0, 7)) state.month = shiftMonth(state.month, 1);
      else return;
      draw();
    }, { passive: true });
    root.addEventListener('change', (e) => {
      if (e.target.id === 'tr-goal-kcal' || e.target.id === 'tr-goal-protein') {
        const key = e.target.id === 'tr-goal-kcal' ? 'kcal' : 'protein';
        const v = U.num(e.target.value);
        if (v > 0) { Store.data.settings.goals[key] = v; Store.save(); }
        draw();
      }
    });
    draw();
  }

  function draw() {
    const cache = {};
    const today = U.today();
    const isThisMonth = state.month === today.slice(0, 7);
    $('#tr-title').innerHTML = `Tracker <span class="sub">// ${U.esc(monthName(state.month))}</span>`;
    $('#tr-this').hidden = isThisMonth;
    root.querySelector('.page-head [data-act="next"]').disabled = isThisMonth;
    drawSummary(cache, isThisMonth);
    drawCalendar(cache);
    drawKcalChart(cache);
    drawProteinChart(cache);
  }

  function drawSummary(cache, isThisMonth) {
    const goals = Store.data.settings.goals;
    const today = U.today();
    const last7 = Array.from({ length: 7 }, (_, i) => U.addDays(today, i - 7));   // the 7 full days before today
    const w = periodSummary(last7, cache);
    const monthPast = monthDates(state.month).filter((d) => d < today);
    const m = periodSummary(monthPast, cache);

    const card = (label, s, extra) => `
      <div class="card stat">
        <div class="stat-label">${label}</div>
        ${s.n ? `<div class="stat-value" style="color:${signColour(s.diff)}">${signed(s.diff)} <span class="unit">kcal</span></div>
        <div class="stat-sub">${s.diff > 0 ? 'Surplus' : 'Deficit'} · ${extra}</div>`
        : `<div class="stat-value faint">—</div><div class="stat-sub">No food logged yet</div>`}
      </div>`;

    // Your goals: one line you can open to edit, so the page leads with how you're doing.
    const goalsRow = `
      <div class="card tr-goals">
        <div class="tr-goals-line">
          <span class="stat-label">Daily goals</span>
          <span class="tr-goals-vals">${U.kcal(goals.kcal)} kcal · ${U.grams(goals.protein)} g protein</span>
          <button type="button" class="link-btn" data-act="toggle-goals" aria-expanded="${!!state.showGoals}">${state.showGoals ? 'Done' : 'Edit goals ▸'}</button>
        </div>
        ${state.showGoals ? `<div class="goal-inputs">
          <div class="field"><label class="label" for="tr-goal-kcal">Calories</label>
            <input class="input mono goal-input" id="tr-goal-kcal" type="text" inputmode="decimal" value="${goals.kcal}"></div>
          <div class="field"><label class="label" for="tr-goal-protein">Protein (g)</label>
            <input class="input mono goal-input" id="tr-goal-protein" type="text" inputmode="decimal" value="${goals.protein}"></div>
        </div>` : ''}
      </div>`;

    $('#tr-summary').classList.add('tr-summary');
    $('#tr-summary').innerHTML = `
      ${card(`Last 7 days · ${U.esc(U.niceDate(last7[0]).replace(/^\w+ /, ''))}–${U.esc(U.niceDate(last7[6]).replace(/^\w+ /, ''))}`, w, `avg ${U.kcal(w.avg)} kcal/day`)}
      ${card(isThisMonth ? `${U.esc(monthName(state.month).split(' ')[0])} so far` : U.esc(monthName(state.month)), m,
        `${m.logged} logged, ${m.est} estimated, ${m.onTarget} on target`)}
      ${goalsRow}`;
  }

  function drawCalendar(cache) {
    const goal = Store.data.settings.goals.kcal;
    const dates = monthDates(state.month);
    const lead = (U.parseDate(dates[0]).getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(`<div class="cal-blank" aria-hidden="true"></div>`);
    // Days with a saved workout get a small dumbbell in the corner.
    const workoutsOn = {};
    (Store.data.workouts || []).forEach((w) => { (workoutsOn[w.date] = workoutsOn[w.date] || []).push(w.name || 'Workout'); });
    dates.forEach((d) => {
      const i = dayInfo(d, cache);
      const day = Number(d.slice(8));
      const names = workoutsOn[d];
      const gym = names ? `<span class="cal-gym" title="Workout: ${U.esc(names.join(', '))}" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/></svg></span>` : '';
      const label = U.esc(U.niceDate(d)) + (names ? `, workout: ${U.esc(names.join(', '))}` : '');
      if (i.status === 'future') {
        cells.push(`<div class="cal-cell future">${day}${gym}</div>`);
      } else if (i.status === 'today') {
        cells.push(`<button type="button" class="cal-cell today" data-act="day" data-date="${d}" aria-label="${label}, today, ${U.kcal(i.kcal)} kcal so far">
          <span class="cal-day">${day} · Today</span><span class="cal-kcal">${U.kcal(i.kcal)}</span><span class="cal-note">in progress</span>${gym}</button>`);
      } else if (i.status === 'logged') {
        const c = U.pctColour((i.kcal / goal) * 100);
        cells.push(`<button type="button" class="cal-cell logged" data-act="day" data-date="${d}" aria-label="${label}, ${U.kcal(i.kcal)} kcal">
          <span class="cal-top"><span class="cal-day">${day}</span><span class="dot" style="background:${c}; box-shadow:0 0 6px ${c}"></span></span>
          <span class="cal-kcal">${U.kcal(i.kcal)}</span><span class="cal-diff" style="color:${c}">${signed(i.kcal - goal)}</span>${gym}</button>`);
      } else if (i.status === 'estimated') {
        cells.push(`<button type="button" class="cal-cell estimated" data-act="day" data-date="${d}" aria-label="${label}, not logged, estimated ${U.kcal(i.kcal)} kcal">
          <span class="cal-top"><span class="cal-day">${day}</span><span class="cal-est">Est.</span></span>
          <span class="cal-kcal">~${U.kcal(i.kcal)}</span><span class="cal-diff">${signed(i.kcal - goal)}</span>${gym}</button>`);
      } else {
        cells.push(`<button type="button" class="cal-cell empty" data-act="day" data-date="${d}" aria-label="${label}, not logged">
          <span class="cal-day">${day}</span><span class="cal-note">Not logged</span>${gym}</button>`);
      }
    });

    $('#tr-calendar').innerHTML = `
      <div class="section-head">
        <h2 id="cal-h" class="card-title">Calendar</h2>
        <div class="cal-nav">
          <button type="button" class="icon-btn" data-act="prev" aria-label="Previous month">‹</button>
          <div class="cal-month" aria-live="polite">${U.esc(monthName(state.month))}</div>
          <button type="button" class="icon-btn" data-act="next" aria-label="Next month"${state.month >= U.today().slice(0, 7) ? ' disabled' : ''}>›</button>
          ${state.month !== U.today().slice(0, 7) ? '<button type="button" class="btn-ghost cal-now" data-act="this-month">This month</button>' : ''}
        </div>
        <div class="legend">
          <span><span class="swatch" style="background:var(--white)"></span>Under 50%</span>
          <span><span class="swatch" style="background:var(--blue)"></span>50–94%</span>
          <span><span class="swatch" style="background:var(--green)"></span>On target</span>
          <span><span class="swatch" style="background:var(--red)"></span>Over 105%</span>
          <span><span class="swatch" style="background:${GREY}"></span>Estimated</span>
          <span><span class="swatch" style="background:rgba(var(--amber-rgb),0.5); outline:1px solid var(--amber)"></span>Workout logged</span>
        </div>
      </div>
      <div class="table-wrap">
        <div class="cal-grid">
          ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => `<div class="cal-weekday">${w}</div>`).join('')}
          ${cells.join('')}
        </div>
      </div>
      <p class="faint" style="margin:0; font-size:12px">Days with nothing logged use the average of the logged days in the same week (Mon–Sun) and count towards the totals. Today isn’t counted until it’s over. Click a day to open its food diary. Use ‹ › (or swipe on a phone) to look at other months.</p>`;
  }

  // Shared bar chart. bars: [{ date, value, status, colour, over }] ; over = part above goal drawn red
  function chart({ id, title, unit, goal, bars, range, act, legend, avgDecimals, cap, short, headroom = 1.4 }) {
    const shown = bars.filter((b) => b.status === 'logged' || b.status === 'estimated');
    const avg = shown.length ? shown.reduce((s, b) => s + b.value, 0) / shown.length : null;
    // cap: a fixed top for the scale (e.g. 200g protein), unless the goal or a day goes above it.
    const biggest = Math.max(goal, ...bars.map((b) => b.value || 0));
    const top = cap && biggest <= cap ? cap : niceMax(Math.max(goal * headroom, biggest));
    const pct = (v) => (Math.min(v, top) / top) * 100;
    const ticks = [4, 3, 2, 1, 0].map((k) => Math.round((top * k) / 4));
    const fmt = (v) => unit === 'g' ? `${Math.round(v)}g` : U.kcal(v);
    const labelEvery = bars.length > 10 ? 2 : 1;

    const barHtml = bars.map((b, i) => {
      const day = U.parseDate(b.date);
      // 30-day view: day numbers, with the month name on the 1st so it's clear where a new month starts.
      const lbl = range === 'week' ? day.toLocaleDateString('en-GB', { weekday: 'short' })
        : day.getDate() === 1 ? day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
        : (i % labelEvery === 0 && !bars.slice(Math.max(0, i - labelEvery), i + 1 + labelEvery).some((n) => n !== b && U.parseDate(n.date).getDate() === 1) ? day.getDate() : '');   // leave room around a month name
      const tip = `${U.niceDate(b.date)}: ${b.value != null ? fmt(b.value) + (unit === 'g' ? ' protein' : ' kcal') : 'no data'}${b.status === 'estimated' ? ' (estimated)' : b.status === 'today' ? ' (so far)' : ''}`;
      const base = b.value ? pct(b.over ? Math.min(b.value, goal) : b.value) : 0;
      const over = b.value && b.over && b.value > goal ? pct(b.value) - pct(goal) : 0;
      return `<div class="bar-col" title="${U.esc(tip)}">
          <div class="bar-stack">
            ${over ? `<div class="bar-seg top" style="height:${over}%; background:var(--red)"></div>` : ''}
            <div class="bar-seg${over ? '' : ' top'}" style="height:${base}%; background:${b.colour}"></div>
          </div>
          <span class="bar-label">${lbl}</span>
        </div>`;
    }).join('');

    return `
      <div class="section-head">
        <div class="section-head-left">
          <h2 id="${id}" class="card-title">${title}</h2>
          <div class="legend">${legend}
            <span><span class="line-key" style="border-top:1px dashed var(--text-strong)"></span>Goal</span>
            <span><span class="line-key" style="border-top:2px dotted ${AMBER}"></span>Average for period shown</span>
          </div>
        </div>
        <div class="toggle" role="group" aria-label="${title} range">
          ${['week', 'month'].map((r) => `<button type="button" class="toggle-btn${range === r ? ' on' : ''}" aria-pressed="${range === r}" data-act="${act}" data-range="${r}">${r === 'week' ? 'Week' : '30 days'}</button>`).join('')}
        </div>
      </div>
      ${avg != null ? `<div class="avg-row"><div class="avg-box">Avg ${unit === 'g' ? Math.round(avg) + 'g' : U.kcal(avg) + ' kcal'}</div></div>` : ''}
      <div class="table-wrap">
        <div class="chart${short ? ' short' : ''}" role="img" aria-label="${U.esc(title)} for the ${range === 'week' ? 'last 7 days' : 'last 30 days'}${avg != null ? ', average ' + fmt(avg) : ''}">
          <div class="chart-axis">${ticks.map((t) => `<span>${unit === 'g' ? t + 'g' : t}</span>`).join('')}</div>
          <div class="chart-plot">
            <div class="chart-bars">
              <div class="goal-line" style="bottom:${pct(goal)}%"></div>
              ${barHtml}
              ${avg != null ? `<div class="avg-line" style="bottom:${pct(avg)}%"></div>` : ''}
            </div>
          </div>
        </div>
      </div>`;
  }

  function barsFor(range, cache, valueKey, colourFn) {
    return chartDates(range).map((d) => {
      const i = dayInfo(d, cache);
      const value = i.status === 'future' || i.status === 'none' ? null : i[valueKey];
      let colour = 'transparent';
      if (i.status === 'today') colour = TODAY_BAR;
      else if (i.status === 'estimated') colour = GREY;
      else if (i.status === 'logged') colour = colourFn(value);
      return { date: d, value, status: i.status, colour, over: i.status === 'logged' && valueKey === 'kcal' };
    });
  }

  function drawKcalChart(cache) {
    const goal = Store.data.settings.goals.kcal;
    $('#tr-kcal').innerHTML = chart({
      id: 'kc-h', title: 'Daily calories', unit: 'kcal', goal, range: state.kcalRange, act: 'kcal-range', short: true, headroom: 1.15,
      bars: barsFor(state.kcalRange, cache, 'kcal', () => 'var(--blue)'),
      legend: `<span><span class="swatch" style="background:var(--blue)"></span>Up to goal</span>
        <span><span class="swatch" style="background:var(--red)"></span>Over goal</span>
        <span><span class="swatch" style="background:${GREY}"></span>Estimated</span>`
    });
  }

  function drawProteinChart(cache) {
    const goal = Store.data.settings.goals.protein;
    const colour = (v) => {
      const p = (v / goal) * 100;
      if (p > 90) return 'var(--green)';
      if (p >= 50) return 'var(--blue)';
      return 'var(--red)';
    };
    $('#tr-protein').innerHTML = chart({
      id: 'pr-h', title: 'Daily protein', unit: 'g', goal, range: state.proteinRange, act: 'protein-range', cap: 200, short: true,
      bars: barsFor(state.proteinRange, cache, 'protein', colour),
      legend: `<span><span class="swatch" style="background:var(--red)"></span>Under 50%</span>
        <span><span class="swatch" style="background:var(--blue)"></span>50–90%</span>
        <span><span class="swatch" style="background:var(--green)"></span>Over 90%</span>
        <span><span class="swatch" style="background:${GREY}"></span>Not logged (counted as 50%)</span>`
    });
  }

  return { render, refresh: () => root && draw() };
})();
