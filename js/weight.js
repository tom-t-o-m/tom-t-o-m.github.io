// ---------- Weight page ----------
const WeightPage = (() => {
  const state = { range: 'month' };
  let root;
  const $ = (sel) => root.querySelector(sel);

  const sorted = () => Store.data.weights.slice().sort((a, b) => a.date.localeCompare(b.date));
  const bmi = (kg) => {
    const m = (Store.data.settings.heightCm || 0) / 100;
    return m > 0 ? (kg / (m * m)).toFixed(1) : '—';
  };
  const kgText = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const signed = (n) => {
    const r = Math.round(n * 10) / 10;
    return (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r).toFixed(1);
  };
  const changeColour = (n) => {
    const r = Math.round(n * 10) / 10;
    return r > 0 ? 'var(--red)' : r < 0 ? 'var(--green)' : 'var(--muted)';
  };

  // Most recent weigh-in on or before a date.
  function onOrBefore(list, date) {
    let found = null;
    list.forEach((w) => { if (w.date <= date) found = w; });
    return found;
  }

  function render(el) {
    root = el;
    root.innerHTML = `
      <div class="page-head"><h1 class="page-title" id="wt-title"></h1></div>
      <section class="card wt-add" aria-labelledby="wtadd-h">
        <h2 id="wtadd-h" class="card-title">Log a weigh-in</h2>
        <form class="add-row" id="wt-form" autocomplete="off">
          <div class="field"><label class="label" for="wt-date">Date</label>
            <input class="input mono date-input" id="wt-date" type="date"></div>
          <div class="field"><label class="label" for="wt-kg">Weight (kg)</label>
            <input class="input mono" id="wt-kg" type="text" inputmode="decimal" placeholder="0.0"></div>
          <button type="submit" class="btn-primary">Add</button>
        </form>
        <div class="status error" id="wt-msg" role="status"></div>
      </section>
      <section class="summary-grid wt-summary" aria-label="Summary" id="wt-summary"></section>
      <section class="card" aria-labelledby="wchart-h" id="wt-chart"></section>
      <section class="card" aria-labelledby="wtbl-h">
        <div style="display:flex; flex-direction:column; gap:4px">
          <h2 id="wtbl-h" class="card-title">All weigh-ins</h2>
          <div class="muted" style="font-size:13px" id="wt-count"></div>
        </div>
        <div id="wt-table"></div>
      </section>`;

    $('#wt-date').value = U.today();
    $('#wt-date').max = U.today();

    $('#wt-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const date = $('#wt-date').value;
      const kg = U.num($('#wt-kg').value);
      if (!date) { $('#wt-msg').textContent = 'Pick a date.'; return; }
      if (kg < 20 || kg > 400) { $('#wt-msg').textContent = 'Enter your weight in kg, e.g. 82.4'; return; }
      $('#wt-msg').textContent = '';
      // One weigh-in per day: a new one for the same date replaces the old one.
      Store.data.weights = Store.data.weights.filter((w) => w.date !== date);
      Store.data.weights.push({ date, kg: Math.round(kg * 100) / 100 });
      Store.save();
      $('#wt-kg').value = '';
      draw();
    });

    // Weigh-in dots: hover, click or tap one to see its date and weight. A click keeps it showing.
    let pinned = null;
    const showTip = (dot) => {
      const plot = dot.closest('.wchart-plot'); if (!plot) return;
      let tip = plot.querySelector('.wtip');
      if (!tip) { tip = document.createElement('div'); tip.className = 'wtip'; tip.setAttribute('role', 'status'); plot.appendChild(tip); }
      tip.textContent = dot.dataset.tip;
      tip.style.left = dot.style.left; tip.style.bottom = dot.style.bottom;
      tip.classList.toggle('flip-left', parseFloat(dot.style.left) > 70);
      tip.classList.toggle('flip-right', parseFloat(dot.style.left) < 15);
      tip.hidden = false;
      root.querySelectorAll('.wdot.active').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
    };
    const hideTip = () => {
      root.querySelectorAll('.wtip').forEach((t) => { t.hidden = true; });
      root.querySelectorAll('.wdot.active').forEach((d) => d.classList.remove('active'));
    };
    root.addEventListener('mouseover', (e) => { const d = e.target.closest('.wdot'); if (d) showTip(d); });
    root.addEventListener('mouseout', (e) => {
      const d = e.target.closest('.wdot');
      if (!d) return;
      if (pinned && pinned.isConnected) showTip(pinned); else hideTip();
    });
    root.addEventListener('keydown', (e) => {
      const d = e.target.closest('.wdot');
      if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pinned = d; showTip(d); }
      if (e.key === 'Escape') { pinned = null; hideTip(); }
    });

    root.addEventListener('click', (e) => {
      const dot = e.target.closest('.wdot');
      if (dot) { if (pinned === dot) { pinned = null; hideTip(); } else { pinned = dot; showTip(dot); } return; }
      if (e.target.closest('.wchart-plot')) { pinned = null; hideTip(); }
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      if (btn.dataset.act === 'range') { state.range = btn.dataset.range; drawChart(); }
      if (btn.dataset.act === 'proj') { Store.data.settings.showProjection = !projectionOn(); Store.save(); drawChart(); }
      if (btn.dataset.act === 'remove') {
        Store.data.weights = Store.data.weights.filter((w) => w.date !== btn.dataset.date);
        Store.save();
        draw();
      }
    });
    root.addEventListener('change', (e) => {
      if (e.target.id === 'wt-height') {
        const v = U.num(e.target.value);
        if (v >= 100 && v <= 250) { Store.data.settings.heightCm = v; Store.save(); }
        draw();
      }
    });
    draw();
  }

  function draw() {
    $('#wt-title').innerHTML = `Bodyweight <span class="sub">// ${U.esc(U.niceDate(U.today()))}</span>`;
    drawSummary();
    drawChart();
    drawTable();
  }

  function drawSummary() {
    const list = sorted();
    const latest = list[list.length - 1];
    const today = U.today();

    const changeCard = (label, from) => {
      if (!latest || !from || from === latest) {
        return `<div class="card stat"><div class="stat-label">${label}</div>
          <div class="stat-value faint">—</div><div class="stat-sub">Needs two weigh-ins in this period</div></div>`;
      }
      const diff = latest.kg - from.kg;
      return `<div class="card stat"><div class="stat-label">${label}</div>
        <div class="stat-value" style="color:${changeColour(diff)}">${signed(diff)} <span class="unit">kg</span></div>
        <div class="stat-sub">${kgText(from.kg)} → ${kgText(latest.kg)} kg</div></div>`;
    };

    // Last 30 days: from the weigh-in on (or just before) 30 days ago, or the first one inside the 30 days.
    const monthAgo = U.addDays(today, -30);
    const monthFrom = onOrBefore(list, monthAgo) || list.find((w) => w.date > monthAgo);
    // All time: from your very first weigh-in.
    const firstEver = list[0];

    $('#wt-summary').innerHTML = `
      <div class="card stat wt-latest">
        <div class="stat-label">Latest weigh-in${latest ? ' · ' + U.esc(U.niceDate(latest.date)) : ''}</div>
        ${latest
          ? `<div class="stat-value glow">${kgText(latest.kg)} <span class="unit">kg · BMI ${bmi(latest.kg)}</span></div>`
          : `<div class="stat-value faint">—</div>`}
        <div style="display:flex; align-items:center; gap:8px">
          <label class="label" for="wt-height">Height (cm)</label>
          <input class="input mono" id="wt-height" type="text" inputmode="decimal" value="${Store.data.settings.heightCm}" style="width:80px; height:36px; font-size:14px">
        </div>
      </div>
      ${changeCard('Last 30 days', monthFrom)}
      ${changeCard(firstEver ? `All time · since ${U.esc(U.parseDate(firstEver.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}` : 'All time', firstEver)}`;
  }

  // Projection on or off. Until you choose, it's on for big screens and off on phones (where the chart is narrow).
  function projectionOn() {
    const saved = Store.data.settings.showProjection;
    if (typeof saved === 'boolean') return saved;
    return !(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
  }

  function drawChart() {
    const today = U.today();
    if (state.range === 'year') state.range = 'all';
    // All time starts at your first weigh-in, so your data fills the whole chart.
    const firstEver = sorted()[0];
    const allSpan = firstEver ? Math.max(6, Math.round((U.parseDate(today) - U.parseDate(firstEver.date)) / 86400000)) : 6;
    const spans = { week: 6, month: 29, all: allSpan };
    const titles = { week: 'Last 7 days', month: 'Last 30 days', all: 'All time' };
    const span = spans[state.range];
    const from = U.addDays(today, -span);
    const dayIndex = (d) => Math.round((U.parseDate(d) - U.parseDate(from)) / 86400000);
    const shown = sorted().filter((w) => w.date >= from && w.date <= today);

    // Line of best fit (least squares) through the weigh-ins shown.
    let fit = null;
    if (shown.length >= 2 && dayIndex(shown[0].date) !== dayIndex(shown[shown.length - 1].date)) {
      const n = shown.length;
      const xs = shown.map((w) => dayIndex(w.date)), ys = shown.map((w) => w.kg);
      const mx = xs.reduce((a, v) => a + v, 0) / n, my = ys.reduce((a, v) => a + v, 0) / n;
      let num = 0, den = 0;
      xs.forEach((v, i) => { num += (v - mx) * (ys[i] - my); den += (v - mx) ** 2; });
      const slope = num / den;
      fit = { slope, at: (t) => my + slope * (t - mx) };
    }
    // On the month and all-time views, carry the trend on for another 30 days.
    const AHEAD = 30;
    const canProject = !!fit && state.range !== 'week';
    const project = canProject && projectionOn();
    const total = span + (project ? AHEAD : 0);

    const toggle = `<div class="toggle" role="group" aria-label="Time range">
      ${[['week', 'Week'], ['month', 'Month'], ['all', 'All time']].map(([r, label]) => `<button type="button" class="toggle-btn${state.range === r ? ' on' : ''}" aria-pressed="${state.range === r}" data-act="range" data-range="${r}">${label}</button>`).join('')}
    </div>`;

    let sub = titles[state.range];
    let body;
    if (!shown.length) {
      body = `<div class="placeholder" style="padding:60px 20px">No weigh-ins in this period yet. Add one below.</div>`;
    } else {
      const first = shown[0], last = shown[shown.length - 1];
      const diff = last.kg - first.kg;
      if (shown.length > 1) sub += ` · <span class="mono" style="color:${changeColour(diff)}">${signed(diff)} kg</span>`;

      const fitEnds = fit ? [fit.at(dayIndex(first.date)), fit.at(total)] : [];   // total = span when the projection is off
      let lo = Math.min(...shown.map((w) => w.kg), ...fitEnds), hi = Math.max(...shown.map((w) => w.kg), ...fitEnds);
      lo = Math.floor((lo - 0.3) * 2) / 2; hi = Math.ceil((hi + 0.3) * 2) / 2;
      if (hi - lo < 2) { const mid = (hi + lo) / 2; lo = Math.floor((mid - 1) * 2) / 2; hi = lo + 2; }
      const x = (w) => (dayIndex(w.date) / total) * 1000;
      const y = (w) => 260 - ((w.kg - lo) / (hi - lo)) * 260;
      const xt = (t) => ((t / total) * 1000).toFixed(1);
      const yk = (kg) => (260 - ((kg - lo) / (hi - lo)) * 260).toFixed(1);

      // Trend line over the period shown, then the projection into the next 30 days.
      let trendSvg = '', futureHtml = '', projBox = '';
      if (fit) {
        const t0 = dayIndex(first.date);
        trendSvg = `<line x1="${xt(t0)}" y1="${yk(fit.at(t0))}" x2="${xt(span)}" y2="${yk(fit.at(span))}" style="stroke:var(--green)" stroke-width="2" stroke-dasharray="7 5" stroke-linecap="round" vector-effect="non-scaling-stroke"></line>`;
        if (project) {
          trendSvg += `<line x1="${xt(span)}" y1="${yk(fit.at(span))}" x2="${xt(total)}" y2="${yk(fit.at(total))}" style="stroke:var(--green)" stroke-opacity="0.6" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round" vector-effect="non-scaling-stroke"></line>`;
          futureHtml = `<div class="future-zone" style="left:${(span / total) * 100}%"><span>Next 30 days</span></div>
            <span class="wdot proj" role="button" tabindex="0" style="left:${(total / total) * 100}%; bottom:${((fit.at(total) - lo) / (hi - lo)) * 100}%" data-tip="Projected: ${kgText(fit.at(total))} kg" aria-label="Projected: ${kgText(fit.at(total))} kg"></span>`;
          const endDate = U.parseDate(U.addDays(today, AHEAD)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
          const change = fit.at(total) - fit.at(span);
          projBox = `<div class="proj-box">Projected <strong>${kgText(fit.at(total))} kg</strong> by ${U.esc(endDate)} <span style="color:${changeColour(change)}">(${signed(change)} kg)</span></div>`;
        }
      }
      const pts = shown.map((w) => `${x(w).toFixed(1)},${y(w).toFixed(1)}`).join(' ');
      const area = `${x(first).toFixed(1)},260 ${pts} ${x(last).toFixed(1)},260`;
      const ticks = [0, 1, 2, 3, 4].map((k) => (hi - ((hi - lo) * k) / 4).toFixed(1));

      // Dots (with hover text). Smaller when there are lots of weigh-ins.
      const dots = shown.map((w) => {
        const tip = `${U.esc(U.niceDate(w.date))}: ${kgText(w.kg)} kg`;
        return `<span class="wdot${shown.length > 45 ? ' small' : ''}" role="button" tabindex="0" style="left:${x(w) / 10}%; bottom:${((w.kg - lo) / (hi - lo)) * 100}%" data-tip="${tip}" aria-label="${tip}"></span>`;
      }).join('');

      // X labels
      const labels = [];
      const narrow = window.matchMedia && window.matchMedia('(max-width: 700px)').matches;   // phone: fewer, shorter labels so they don't overlap
      const maxLabels = narrow ? 4 : 8;
      if (state.range === 'all' && total > 100) {
        // Long history: label the start of every month (or every few months), adding the year in January.
        const start = U.parseDate(from);
        const months = Math.ceil(total / 30.4) + 1;
        const stepM = Math.max(1, Math.ceil(months / maxLabels));
        for (let m = 1; m <= months; m += stepM) {
          const d = new Date(start.getFullYear(), start.getMonth() + m, 1);
          const idx = dayIndex(U.dateStr(d));
          const opts = d.getMonth() === 0 || total > 400 ? { month: 'short', year: '2-digit' } : { month: 'short' };
          if (idx >= 0 && idx <= total) labels.push({ left: (idx / total) * 100, text: d.toLocaleDateString('en-GB', opts) });
        }
      } else {
        const step = state.range === 'week' ? (narrow ? 2 : 1) : state.range === 'month' ? (narrow ? 10 : 5) : Math.max(1, Math.ceil(total / maxLabels));
        for (let k = 0; k <= total; k += step) {
          const d = U.parseDate(U.addDays(from, k));
          labels.push({
            left: (k / total) * 100,
            text: state.range === 'week' && total <= 6 ? d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
          });
        }
      }

      body = `
        <div class="chart-notes">
          <div class="now-box">Now <strong>${kgText(sorted().slice(-1)[0].kg)} kg</strong></div>
          ${projBox}
        </div>
        <div class="table-wrap">
          <div class="wchart" role="img" aria-label="Line chart of bodyweight, ${titles[state.range].toLowerCase()}, from ${kgText(first.kg)} kg to ${kgText(last.kg)} kg">
            <div class="chart-axis" style="height:260px">${ticks.map((t) => `<span>${t}</span>`).join('')}</div>
            <div class="wchart-main">
              <div class="wchart-plot">
                <div class="grid-line" style="top:25%"></div><div class="grid-line" style="top:50%"></div><div class="grid-line" style="top:75%"></div>
                ${futureHtml}
                <svg viewBox="0 0 1000 260" preserveAspectRatio="none" aria-hidden="true">
                  <polygon points="${area}" style="fill:rgba(var(--accent-rgb),0.10)"></polygon>
                  <polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></polyline>
                  ${trendSvg}
                </svg>
                ${dots}
              </div>
              <div class="wchart-x">${labels.map((l) => `<span style="left:${l.left}%">${U.esc(l.text)}</span>`).join('')}</div>
            </div>
          </div>
        </div>`;
    }

    $('#wt-chart').innerHTML = `
      <div class="section-head">
        <div style="display:flex; flex-direction:column; gap:4px">
          <h2 id="wchart-h" class="card-title">Bodyweight</h2>
          <div class="muted" style="font-size:13px">${sub}</div>
          ${fit ? `<div class="legend">
            <span><span class="line-key" style="border-top:2px dashed var(--green)"></span>Line of best fit</span>
            ${project ? `<span><span class="line-key" style="border-top:2px dotted rgba(var(--green-rgb),0.7)"></span>Projection if you stay on this trend</span>` : ''}
          </div>` : ''}
          ${canProject ? `<button type="button" class="proj-switch${project ? ' on' : ''}" role="switch" aria-checked="${project}" data-act="proj">
            <span class="proj-knob" aria-hidden="true"></span>Show next 30 days</button>` : ''}
        </div>
        ${toggle}
      </div>
      ${body}`;
  }

  function drawTable() {
    const list = sorted().reverse();
    $('#wt-count').textContent = `${list.length} ${list.length === 1 ? 'entry' : 'entries'} · newest first`;
    if (!list.length) {
      $('#wt-table').innerHTML = `<p class="faint" style="margin:0">No weigh-ins yet. Add your first one above.</p>`;
      return;
    }
    $('#wt-table').innerHTML = `
      <div class="scroll-box">
        <table class="food-table weight-table">
          <thead><tr><th>Date</th><th>Weight (kg)</th><th>BMI</th><th><span class="sr-only">Actions</span></th></tr></thead>
          <tbody>${list.map((w) => `<tr>
            <td class="name">${U.esc(U.parseDate(w.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</td>
            <td style="color:var(--text-strong)">${kgText(w.kg)}</td>
            <td>${bmi(w.kg)}</td>
            <td class="actions"><button type="button" class="remove-btn" data-act="remove" data-date="${U.esc(w.date)}" aria-label="Remove weigh-in for ${U.esc(U.niceDate(w.date))}">×</button></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  return { render, refresh: () => root && draw() };
})();
