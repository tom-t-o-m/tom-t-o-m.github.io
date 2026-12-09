// ---------- Measurements page ----------
// Tape-measure tracking for muscle gain: chest, biceps, waist, thigh, calf and forearm (all in cm),
// plus a few numbers worked out from them (chest-to-waist ratio, waist-to-height ratio, body-fat estimate).
const MeasurePage = (() => {
  const PARTS = [
    { key: 'chest', name: 'Chest', how: 'Round the fullest part, arms relaxed, after breathing out.', up: true },
    { key: 'biceps', name: 'Biceps', how: 'Flexed, round the peak. Same arm every time.', up: true },
    { key: 'waist', name: 'Waist', how: 'Level with your belly button, relaxed, after breathing out.', up: false },
    { key: 'thigh', name: 'Thigh', how: 'Round the widest part, just below your bum. Same leg every time.', up: true },
    { key: 'calf', name: 'Calf', how: 'Round the widest part, standing with your weight on both feet.', up: true },
    { key: 'forearm', name: 'Forearm', how: 'Round the widest part, just below the elbow, arm straight.', up: true },
  ];
  const BY_KEY = Object.fromEntries(PARTS.map((p) => [p.key, p]));
  const SHORT = { chest: 'Chest', biceps: 'Bicep', waist: 'Waist', thigh: 'Thigh', calf: 'Calf', forearm: 'Fore' };   // table headings on a phone
  const state = { part: 'biceps', range: 'all' };
  let root;
  const $ = (sel) => root.querySelector(sel);

  const list = () => (Store.data.measurements || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const cm = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const signed = (n, dp = 1) => {
    const f = 10 ** dp, r = Math.round(n * f) / f;
    return (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r).toFixed(dp);
  };
  // Growing is good for muscles; for the waist, shrinking is good.
  const goodColour = (diff, up) => {
    const r = Math.round(diff * 10) / 10;
    if (!r) return 'var(--muted)';
    return (r > 0) === up ? 'var(--green)' : 'var(--red)';
  };
  const shortDate = (d) => U.parseDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  // Every reading of one measurement, oldest first.
  const series = (key) => list().filter((m) => typeof m[key] === 'number').map((m) => ({ date: m.date, v: m[key] }));
  function onOrBefore(s, date) { let f = null; s.forEach((p) => { if (p.date <= date) f = p; }); return f; }

  function render(el) {
    root = el;
    root.innerHTML = `
      <div class="page-head"><h1 class="page-title" id="ms-title"></h1></div>
      <section class="summary-grid" aria-label="Worked out from your measurements" id="ms-calc"></section>
      <section class="card" aria-labelledby="ms-parts-h">
        <div class="section-head">
          <h2 id="ms-parts-h" class="card-title">Your measurements</h2>
          <span class="faint" style="font-size:12px">Pick one to see its graph</span>
        </div>
        <div class="ms-tiles" id="ms-tiles"></div>
        <div id="ms-chart"></div>
      </section>
      <section class="card" aria-labelledby="ms-add-h">
        <div class="section-head">
          <h2 id="ms-add-h" class="card-title">Add measurements</h2>
          <span class="faint" style="font-size:12px">Every 2–4 weeks, in the morning before eating, tape snug but not squashing</span>
        </div>
        <form id="ms-form" autocomplete="off" class="ms-form">
          <div class="field ms-date"><label class="label" for="ms-date">Date</label>
            <input class="input mono date-input" id="ms-date" type="date"></div>
          <div class="ms-fields">
            ${PARTS.map((p) => `<div class="field ms-field">
              <label class="label" for="ms-${p.key}">${p.name} (cm)</label>
              <input class="input mono" id="ms-${p.key}" type="text" inputmode="decimal" placeholder="0.0" aria-describedby="ms-how-${p.key}">
              <span class="ms-how" id="ms-how-${p.key}">${p.how}</span>
            </div>`).join('')}
          </div>
          <div class="ms-save">
            <button type="submit" class="btn-primary">Save</button>
            <span class="faint" style="font-size:12px">Leave any you didn't measure blank. Saving on a date you've already used updates that day.</span>
          </div>
        </form>
        <div class="status" id="ms-msg" role="status"></div>
      </section>
      <section class="card" aria-labelledby="ms-hist-h">
        <div class="section-head">
          <h2 id="ms-hist-h" class="card-title">All measurements</h2>
          <div class="muted" style="font-size:13px" id="ms-count"></div>
        </div>
        <div id="ms-table"></div>
      </section>`;

    $('#ms-date').value = U.today();
    $('#ms-date').max = U.today();
    fillForm(U.today());

    $('#ms-date').addEventListener('change', () => fillForm($('#ms-date').value));
    $('#ms-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const date = $('#ms-date').value, msg = $('#ms-msg');
      msg.className = 'status error';
      if (!date) { msg.textContent = 'Pick a date.'; return; }
      if (date > U.today()) { msg.textContent = 'That date is in the future.'; return; }
      const entry = { date };
      for (const p of PARTS) {
        const raw = $('#ms-' + p.key).value.trim();
        if (!raw) continue;
        const v = U.num(raw);
        if (!(v >= 10 && v <= 250)) { msg.textContent = `${p.name} should be a number of centimetres between 10 and 250.`; $('#ms-' + p.key).focus(); return; }
        entry[p.key] = Math.round(v * 10) / 10;
      }
      if (Object.keys(entry).length === 1) { msg.textContent = 'Fill in at least one measurement.'; return; }
      const all = Store.data.measurements || (Store.data.measurements = []);
      const i = all.findIndex((m) => m.date === date);
      const updated = i >= 0;
      if (updated) all[i] = entry; else all.push(entry);
      Store.save();
      msg.className = 'status';
      msg.textContent = `${updated ? 'Updated' : 'Saved'} your measurements for ${U.niceDate(date)}.`;
      draw();
    });

    // Graph dots: hover, click or tap to see the date and size (a click keeps it showing).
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
    root.addEventListener('mouseout', (e) => { if (e.target.closest('.wdot')) { if (pinned && pinned.isConnected) showTip(pinned); else hideTip(); } });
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
      const act = btn.dataset.act;
      if (act === 'part') { state.part = btn.dataset.part; pinned = null; drawTiles(); drawChart(); }
      if (act === 'range') { state.range = btn.dataset.range; pinned = null; drawChart(); }
      if (act === 'sex') { Store.data.settings.sex = btn.dataset.sex; Store.save(); drawCalc(); }
      if (act === 'edit') {
        $('#ms-date').value = btn.dataset.date; fillForm(btn.dataset.date);
        $('#ms-msg').textContent = '';
        $('#ms-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (act === 'remove') {
        Store.data.measurements = (Store.data.measurements || []).filter((m) => m.date !== btn.dataset.date);
        Store.save(); draw();
      }
    });
    draw();
  }

  // Put any measurements already saved for this date into the form, so you can change them.
  function fillForm(date) {
    const m = (Store.data.measurements || []).find((x) => x.date === date);
    PARTS.forEach((p) => { $('#ms-' + p.key).value = m && typeof m[p.key] === 'number' ? cm(m[p.key]) : ''; });
  }

  function draw() {
    $('#ms-title').innerHTML = `Measurements <span class="sub">// ${U.esc(U.niceDate(U.today()))}</span>`;
    drawCalc(); drawTiles(); drawChart(); drawTable();
  }

  // ----- The three worked-out numbers -----
  function drawCalc() {
    const waistS = series('waist'), chestS = series('chest');
    const waist = waistS[waistS.length - 1];
    const height = Store.data.settings.heightCm || 0;
    const sex = Store.data.settings.sex;
    const heightNote = `Height ${height ? height + ' cm' : 'not set'} · <a href="#weight">change on Bodyweight</a>`;
    const empty = (label, text) => `<div class="card stat"><div class="stat-label">${label}</div>
      <div class="stat-value faint">—</div><div class="stat-sub">${text}</div></div>`;

    // Body fat: Relative Fat Mass, which only needs height and waist (Woolcott & Bergman, 2018).
    let fatCard;
    if (!sex) {
      fatCard = `<div class="card stat"><div class="stat-label">Body fat estimate</div>
        <div class="stat-sub" style="margin-bottom:4px">The formula is different for men and women. Which should it use?</div>
        <div class="toggle" role="group" aria-label="Formula to use">
          <button type="button" class="toggle-btn" data-act="sex" data-sex="male">Male</button>
          <button type="button" class="toggle-btn" data-act="sex" data-sex="female">Female</button>
        </div></div>`;
    } else if (!waist || !height) {
      fatCard = empty('Body fat estimate', !height ? heightNote : 'Add a waist measurement to see this.');
    } else {
      const rfm = (sex === 'female' ? 76 : 64) - 20 * (height / waist.v);
      const bands = sex === 'female'
        ? [[14, 'Athletic range', 'var(--blue)'], [21, 'Athletic range', 'var(--blue)'], [25, 'Fitness range', 'var(--green)'], [32, 'Average range', 'var(--amber)'], [99, 'Above average', 'var(--red)']]
        : [[6, 'Athletic range', 'var(--blue)'], [14, 'Athletic range', 'var(--blue)'], [18, 'Fitness range', 'var(--green)'], [25, 'Average range', 'var(--amber)'], [99, 'Above average', 'var(--red)']];
      const band = bands.find((b) => rfm < b[0]) || bands[bands.length - 1];
      const firstW = waistS[0];
      const firstRfm = (sex === 'female' ? 76 : 64) - 20 * (height / firstW.v);
      const change = waistS.length > 1 ? ` · <span style="color:${goodColour(rfm - firstRfm, false)}">${signed(rfm - firstRfm)} since ${shortDate(firstW.date)}</span>` : '';
      fatCard = `<div class="card stat"><div class="stat-label">Body fat estimate</div>
        <div class="stat-value">${(Math.round(rfm * 10) / 10).toFixed(1)}<span class="unit"> %</span></div>
        <div class="stat-sub"><span style="color:${band[2]}">${band[1]}</span>${change}</div>
        <div class="stat-sub faint">A rough guide from your waist and height. ${heightNote} · ${sex === 'female' ? 'Female' : 'Male'} formula <button type="button" class="link-btn" data-act="sex" data-sex="${sex === 'female' ? 'male' : 'female'}">switch</button></div></div>`;
    }

    // Chest-to-waist: the "V-taper". Uses the latest chest and waist taken on the same day.
    let vCard;
    const both = list().filter((m) => typeof m.chest === 'number' && typeof m.waist === 'number');
    if (!both.length) vCard = empty('Chest-to-waist ratio', 'Add chest and waist on the same day to see this.');
    else {
      const last = both[both.length - 1], first = both[0];
      const r = last.chest / last.waist, r0 = first.chest / first.waist;
      vCard = `<div class="card stat"><div class="stat-label">Chest-to-waist ratio</div>
        <div class="stat-value">${r.toFixed(2)}</div>
        <div class="stat-sub">${both.length > 1 ? `<span style="color:${goodColour((r - r0) * 10, true)}">${signed(r - r0, 2)}</span> since ${shortDate(first.date)} · ` : ''}goes up as your chest grows and your waist stays trim</div></div>`;
    }

    // Waist-to-height: under 0.5 is the usual healthy guide.
    let wCard;
    if (!waist || !height) wCard = empty('Waist-to-height ratio', !height ? heightNote : 'Add a waist measurement to see this.');
    else {
      const r = waist.v / height;
      const [txt, col] = r < 0.5 ? ['Healthy range (under 0.5)', 'var(--green)'] : r < 0.6 ? ['Worth keeping an eye on (0.5–0.6)', 'var(--amber)'] : ['High (0.6 or more)', 'var(--red)'];
      wCard = `<div class="card stat"><div class="stat-label">Waist-to-height ratio</div>
        <div class="stat-value">${r.toFixed(2)}</div>
        <div class="stat-sub"><span style="color:${col}">${txt}</span></div></div>`;
    }
    $('#ms-calc').innerHTML = fatCard + vCard + wCard;
  }

  // ----- One tile per measurement: latest size and how it's changed -----
  function drawTiles() {
    const today = U.today(), monthAgo = U.addDays(today, -30);
    $('#ms-tiles').innerHTML = PARTS.map((p) => {
      const s = series(p.key), last = s[s.length - 1];
      let lines = '<span class="ms-tile-sub faint">Not measured yet</span>';
      if (last) {
        const first = s[0];
        const month = onOrBefore(s, monthAgo) || s.find((x) => x.date > monthAgo);
        const ch = (from, label) => (from && from !== last
          ? `<span class="ms-tile-sub"><span style="color:${goodColour(last.v - from.v, p.up)}">${signed(last.v - from.v)}</span> ${label}</span>` : '');
        lines = (ch(first, 'since start') || '<span class="ms-tile-sub faint">First reading</span>') + (month !== first ? ch(month, 'last 30 days') : '');
      }
      const on = state.part === p.key;
      return `<button type="button" class="ms-tile${on ? ' on' : ''}" data-act="part" data-part="${p.key}" aria-pressed="${on}">
        <span class="ms-tile-name">${p.name}</span>
        <span class="ms-tile-value">${last ? cm(last.v) : '—'}<span class="unit"> cm</span></span>
        ${lines}
      </button>`;
    }).join('');
  }

  // ----- Graph of the picked measurement -----
  function drawChart() {
    const p = BY_KEY[state.part];
    const all = series(p.key);
    const RANGES = { '3m': ['3 months', 91], year: ['Year', 365], all: ['All time', 0] };
    const toggle = `<div class="toggle" role="group" aria-label="Time range">${Object.entries(RANGES).map(([k, [t]]) =>
      `<button type="button" class="toggle-btn${state.range === k ? ' on' : ''}" aria-pressed="${state.range === k}" data-act="range" data-range="${k}">${t}</button>`).join('')}</div>`;
    const today = U.today();
    const days = RANGES[state.range][1];
    const from = days ? U.addDays(today, -(days - 1)) : (all[0] ? all[0].date : today);
    const shown = all.filter((x) => x.date >= from);
    const head = `<div class="section-head" style="margin-top:6px">
      <div style="display:flex; flex-direction:column; gap:4px">
        <h3 class="card-title" style="font-size:13px">${p.name}</h3>
        <div class="muted" style="font-size:13px">${shown.length > 1 ? `<span class="mono" style="color:${goodColour(shown[shown.length - 1].v - shown[0].v, p.up)}">${signed(shown[shown.length - 1].v - shown[0].v)} cm</span> over ${RANGES[state.range][0].toLowerCase()}` : RANGES[state.range][0]}</div>
      </div>${toggle}</div>`;
    if (!shown.length) {
      setChart(p, head + `<div class="placeholder" style="padding:46px 20px">${all.length ? 'No readings in this period.' : `No ${p.name.toLowerCase()} readings yet. Add one below.`}</div>`);
      return;
    }
    const dayIndex = (d) => Math.round((U.parseDate(d) - U.parseDate(from)) / 86400000);
    const total = Math.max(1, dayIndex(today));
    let lo = Math.min(...shown.map((x) => x.v)), hi = Math.max(...shown.map((x) => x.v));
    lo = Math.floor(lo - 0.5); hi = Math.ceil(hi + 0.5);
    if (hi - lo < 3) { const mid = (hi + lo) / 2; lo = Math.floor(mid - 1.5); hi = lo + 3; }
    const x = (pt) => (dayIndex(pt.date) / total) * 1000;
    const y = (pt) => 220 - ((pt.v - lo) / (hi - lo)) * 220;
    const pts = shown.map((pt) => `${x(pt).toFixed(1)},${y(pt).toFixed(1)}`).join(' ');
    const area = `${x(shown[0]).toFixed(1)},220 ${pts} ${x(shown[shown.length - 1]).toFixed(1)},220`;
    const ticks = [0, 1, 2, 3, 4].map((k) => (hi - ((hi - lo) * k) / 4).toFixed(1));
    const dots = shown.map((pt) => {
      const tip = `${U.esc(U.niceDate(pt.date))}: ${cm(pt.v)} cm`;
      return `<span class="wdot" role="button" tabindex="0" style="left:${x(pt) / 10}%; bottom:${((pt.v - lo) / (hi - lo)) * 100}%" data-tip="${tip}" aria-label="${tip}"></span>`;
    }).join('');
    const narrow = window.matchMedia && window.matchMedia('(max-width: 700px)').matches;
    const nLabels = narrow ? 3 : 5;
    const labels = [];
    for (let k = 0; k <= nLabels; k++) { const idx = Math.round((total * k) / nLabels); labels.push({ left: (idx / total) * 100, text: shortDate(U.addDays(from, idx)) }); }
    setChart(p, head + `
      <div class="table-wrap">
        <div class="wchart" role="img" aria-label="Line chart of ${p.name.toLowerCase()} size, from ${cm(shown[0].v)} cm to ${cm(shown[shown.length - 1].v)} cm">
          <div class="chart-axis" style="height:220px">${ticks.map((t) => `<span>${t}</span>`).join('')}</div>
          <div class="wchart-main">
            <div class="wchart-plot" style="height:220px">
              <div class="grid-line" style="top:25%"></div><div class="grid-line" style="top:50%"></div><div class="grid-line" style="top:75%"></div>
              <svg viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true">
                ${shown.length > 1 ? `<polygon points="${area}" style="fill:rgba(var(--accent-rgb),0.10)"></polygon>
                <polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></polyline>` : ''}
              </svg>
              ${dots}
            </div>
            <div class="wchart-x">${labels.map((l) => `<span style="left:${l.left}%">${U.esc(l.text)}</span>`).join('')}</div>
          </div>
        </div>
      </div>`);
  }

  // ----- Picture of where the tape goes, drawn from the Workouts body model -----
  // For each measurement: which muscles light up, the part of the model to zoom in on [x, y, size],
  // and where the tape sits [height, left edge, right edge] (all in the model's own 300 x 600 drawing units).
  const FIG = {
    chest: { m: ['chest'], view: [62, 78, 176], tape: [152, 93, 207] },
    biceps: { m: ['biceps'], flex: true, view: [-10, -6, 120], tape: [62.5, 16.5, 75.5], turn: 94 },   // own drawing: arm flexed
    waist: { m: ['obliques', 'abs'], view: [72, 182, 156], tape: [262, 116.5, 183.5] },
    thigh: { m: ['quads'], view: [55, 312, 136], tape: [366, 97.5, 148] },
    calf: { m: ['calves'], view: [56, 424, 128], tape: [486, 100, 139] },
    forearm: { m: ['forearms'], view: [6, 198, 124], tape: [256, 54.5, 82.5] },
  };
  // Ready-made pictures (in assets/measure/) take the place of the drawn ones when there is one.
  const PICTURES = { biceps: 'assets/measure/biceps.jpg' };
  function figure(p) {
    if (PICTURES[p.key]) {
      return `<figure class="ms-fig"><img class="ms-photo" src="${PICTURES[p.key]}" alt="A flexed arm with a measuring tape around the peak of the biceps" width="640" height="640">` +
        `<figcaption><strong>Where to measure</strong>${U.esc(p.how)}</figcaption></figure>`;
    }
    const f = FIG[p.key];
    if (!f || typeof BodyModel === 'undefined') return '';
    const box = document.createElement('div');
    box.innerHTML = f.flex ? flexedArm() : BodyModel.svg('front', 'relaxed');
    const svg = box.querySelector('svg');
    const [vx, vy, vs] = f.view;
    svg.setAttribute('viewBox', `${vx} ${vy} ${vs} ${vs}`);
    svg.setAttribute('class', 'ms-model');
    svg.setAttribute('aria-label', `Where to measure your ${p.name.toLowerCase()}`);
    svg.querySelectorAll('ellipse').forEach((e) => e.remove());   // the floor rings
    svg.querySelectorAll('[data-m]').forEach((el) => {
      const on = f.m.includes(el.dataset.m);
      el.setAttribute('fill', on ? '#1E7393' : '#13263A');
      el.setAttribute('stroke', on ? '#7FE4FF' : '#2E4A63');
      el.setAttribute('stroke-width', on ? 1.1 : 0.7);
      if (on) el.classList.add('ms-lit');
    });
    // The tape: a band that sags slightly as it wraps round, with tick marks and a loose end with a metal tab.
    const [y, x0, x1] = f.tape;
    const t = vs * 0.055, a = x0 - 1.5, b = x1 + 1.5, w = b - a, ry = Math.min(vs * 0.05, w * 0.12), mid = (a + b) / 2;
    const sag = (u) => 4 * ry * u * (1 - u);
    const r = (n) => Math.round(n * 10) / 10;
    let ticks = '';
    const n = Math.max(8, Math.round(w / (vs * 0.03)));
    for (let i = 1; i < n; i++) {
      const u = i / n, x = a + w * u, yt = y - t / 2 + sag(u);
      ticks += `<path d="M${r(x)},${r(yt)} L${r(x)},${r(yt + (i % 5 === 0 ? t * 0.62 : t * 0.36))}"></path>`;
    }
    const band = `M${r(a)},${r(y - t / 2)} Q${r(mid)},${r(y - t / 2 + 2 * ry)} ${r(b)},${r(y - t / 2)} L${r(b)},${r(y + t / 2)} Q${r(mid)},${r(y + t / 2 + 2 * ry)} ${r(a)},${r(y + t / 2)} Z`;
    const tailLen = vs * 0.2, ang = 62 * Math.PI / 180, tx = b + Math.cos(ang) * tailLen, ty = y + Math.sin(ang) * tailLen;
    const nx = -Math.sin(ang) * t / 2, ny = Math.cos(ang) * t / 2;
    const tail = `M${r(b + nx)},${r(y + ny)} L${r(tx + nx)},${r(ty + ny)} L${r(tx - nx)},${r(ty - ny)} L${r(b - nx)},${r(y - ny)} Z`;
    const tab = `<rect x="${r(tx - t * 0.62)}" y="${r(ty - t * 0.2)}" width="${r(t * 1.24)}" height="${r(t * 0.7)}" rx="${r(t * 0.12)}" transform="rotate(${62 - 90} ${r(tx)} ${r(ty)})"></rect>`;
    const turn = f.turn ? ` transform="rotate(${f.turn} ${r((x0 + x1) / 2)} ${r(y)})"` : '';   // tape round an arm that isn't upright
    svg.insertAdjacentHTML('beforeend', `<g class="ms-tape"${turn}>
      <path class="ms-tape-back" d="M${r(a)},${r(y - t / 2 - 0.6)} Q${r(mid)},${r(y - t / 2 - ry * 0.9)} ${r(b)},${r(y - t / 2 - 0.6)}"></path>
      <path class="ms-tape-tail" d="${tail}"></path>
      <path class="ms-tape-band" d="${band}"></path>
      <g class="ms-tape-ticks">${ticks}</g>
      <g class="ms-tape-tab">${tab}</g>
    </g>`);
    return `<figure class="ms-fig">${svg.outerHTML}<figcaption><strong>Where to measure</strong>${U.esc(p.how)}</figcaption></figure>`;
  }
  // A flexed arm (raised to the side, elbow bent, fist up) drawn in the same style as the Workouts model.
  function flexedArm() {
    const OUTLINE = 'M-20,30 C-6,30 0,36 6,42 C12,44 18,48 22,54 C26,44 34,34 46,33 C58,32 66,44 70,58 C73,56 76,52 77,46 ' +
      'C79,38 79,30 78,24 C74,20 72,12 76,6 C80,0 92,-2 98,2 C104,6 105,14 102,22 C104,32 106,44 106,56 C106,72 102,86 94,92 ' +
      'C84,96 70,94 58,92 C42,92 28,96 18,96 C20,110 22,130 22,150 L-20,150 Z';
    const MUSCLES = [   // [key, shape, fibre direction (degrees, 0 = across) ]
      ['chest', 'M-20,50 C-8,48 6,52 14,62 C18,72 18,86 16,96 C6,104 -8,106 -20,104 Z', 160],
      ['delts', 'M6,42 C14,42 20,48 23,58 C25,68 24,80 20,90 C14,88 8,80 6,70 C4,60 3,48 6,42 Z', 62],
      ['triceps', 'M22,74 C34,72 52,72 66,72 C78,72 90,76 96,84 C94,90 88,92 80,92 C66,92 50,90 36,92 C28,93 22,92 19,90 C19,84 20,78 22,74 Z', 4],
      ['biceps', 'M24,58 C28,46 36,36 46,35 C58,34 66,46 68,60 C62,66 52,70 42,70 C34,70 28,66 24,62 Z', 6],
      ['forearms', 'M78,50 C79,42 79,32 79,26 C82,23 90,22 100,24 C102,32 104,44 104,56 C104,70 100,80 94,86 C88,80 82,68 78,58 Z', 92],
    ];
    const lines = (d, deg) => {
      const n = d.match(/-?\d+(?:\.\d+)?/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const reach = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 4, half = reach / 2;
      const t = (deg * Math.PI) / 180, ux = Math.cos(t), uy = Math.sin(t), nx = -uy, ny = ux, out = [];
      for (let o = -half; o <= half; o += 2.2) { const px = cx + nx * o, py = cy + ny * o; out.push(`M${(px - ux * half).toFixed(1)},${(py - uy * half).toFixed(1)} L${(px + ux * half).toFixed(1)},${(py + uy * half).toFixed(1)}`); }
      return out.join(' ');
    };
    let clips = '', parts = '';
    MUSCLES.forEach(([k, d, deg], i) => {
      clips += `<clipPath id="flex-clip-${i}"><path d="${d}"></path></clipPath>`;
      parts += `<path data-m="${k}" d="${d}" fill="#13263A" stroke="#2E4A63" stroke-width="0.7"></path>` +
        `<path class="shade" d="${d}" fill="url(#shade-flex)"></path>` +
        `<path class="fibres" d="${lines(d, deg)}" clip-path="url(#flex-clip-${i})"></path>`;
    });
    return `<svg class="body-svg" role="img" viewBox="-10 -6 120 120">
      <defs>${clips}
        <radialGradient id="shade-flex" cx="0.42" cy="0.3" r="0.78">
          <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.26"></stop><stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0.04"></stop>
          <stop offset="0.75" stop-color="#000000" stop-opacity="0.12"></stop><stop offset="1" stop-color="#000000" stop-opacity="0.42"></stop>
        </radialGradient>
        <radialGradient id="flex-base" cx="0.5" cy="0.4" r="0.75"><stop offset="0" stop-color="#1B3349"></stop><stop offset="1" stop-color="#070F18"></stop></radialGradient>
      </defs>
      <g class="body-base" fill="url(#flex-base)" stroke="#3E6A8A" stroke-width="1.1" stroke-linejoin="round"><path d="${OUTLINE}"></path></g>
      <g stroke-linejoin="round">${parts}</g>
      <g fill="none" stroke="rgba(3,8,14,0.6)" stroke-width="0.8" stroke-linecap="round">
        <path d="M77,9 C85,7 94,8 101,11 M77,15 C85,14 94,15 102,17 M70,60 C74,66 78,72 82,78"></path>
      </g>
    </svg>`;
  }
  function setChart(p, graphHtml) {
    $('#ms-chart').innerHTML = `<div class="ms-view">${figure(p)}<div class="ms-graph">${graphHtml}</div></div>`;
  }

  // ----- Every entry, newest first -----
  function drawTable() {
    const rows = list().reverse();
    $('#ms-count').textContent = `${rows.length} ${rows.length === 1 ? 'entry' : 'entries'} · newest first · all in cm`;
    if (!rows.length) { $('#ms-table').innerHTML = `<p class="faint" style="margin:0">Nothing yet. Add your first measurements above.</p>`; return; }
    $('#ms-table').innerHTML = `
      <div class="scroll-box table-wrap">
        <table class="food-table ms-table">
          <thead><tr><th>Date</th>${PARTS.map((p) => `<th><span class="th-long">${p.name}</span><span class="th-short" aria-hidden="true">${SHORT[p.key]}</span></th>`).join('')}<th><span class="sr-only">Actions</span></th></tr></thead>
          <tbody>${rows.map((m) => `<tr>
            <td class="name"><span class="th-long">${U.esc(U.parseDate(m.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }))}</span><span class="th-short">${U.esc(shortDate(m.date))}</span></td>
            ${PARTS.map((p) => `<td>${typeof m[p.key] === 'number' ? cm(m[p.key]) : '<span class="faint">—</span>'}</td>`).join('')}
            <td class="actions"><button type="button" class="remove-btn" data-act="edit" data-date="${U.esc(m.date)}" aria-label="Change measurements for ${U.esc(U.niceDate(m.date))}">✎</button><button type="button" class="remove-btn" data-act="remove" data-date="${U.esc(m.date)}" aria-label="Remove measurements for ${U.esc(U.niceDate(m.date))}">×</button></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  return { render, refresh: () => root && draw() };
})();
