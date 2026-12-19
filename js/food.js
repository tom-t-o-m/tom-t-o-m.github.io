// ---------- Food diary page ----------
const FoodPage = (() => {
  const MEALS = ['Breakfast', 'Lunch', 'Tea', 'Snacks'];
  const MACROS = [['protein', 'Protein'], ['carbs', 'Carbs'], ['fat', 'Fat']];

  const state = {
    date: U.today(),
    query: '',
    selected: null,      // the food picked from the results
    online: { status: 'idle', results: [], message: '' },
    form: null,          // null, or { mode: 'new' | 'edit', food }
    showGoals: false
  };

  let root;
  const $ = (sel) => root.querySelector(sel);

  // ---------- Food list helpers ----------
  function allLocalFoods() {
    const mine = Store.data.foods;
    const replaced = new Set(mine.map((f) => f.replaces).filter(Boolean));
    return mine.concat(STARTER_FOODS.filter((f) => !replaced.has(f.id)));
  }

  function searchLocal(query) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const uses = Store.data.foodUses;
    return allLocalFoods()
      .filter((f) => words.every((w) => f.name.toLowerCase().includes(w)))
      .sort((a, b) => {
        const ua = uses[a.id] || 0, ub = uses[b.id] || 0;
        if (ua !== ub) return ub - ua;
        const sa = a.name.toLowerCase().startsWith(words[0]) ? 0 : 1;
        const sb = b.name.toLowerCase().startsWith(words[0]) ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 8);
  }

  function forGrams(per100, grams) {
    const k = grams / 100;
    return { kcal: per100.kcal * k, protein: per100.protein * k, carbs: per100.carbs * k, fat: per100.fat * k };
  }

  // Portions: a food can have one, e.g. { name: 'bar', grams: 30 }, so you can log "1 bar" instead of grams.
  const plural = (name, n) => (n === 1 || /s$/i.test(name) ? name : name + 's');
  const portionText = (pt) => `1 ${pt.name} = ${U.round1(pt.grams)}g`;
  // How a logged food's amount is shown: "2 bars · 60g", or just "60g".
  function amountText(e) {
    const g = U.round1(e.grams) + 'g';
    return e.portion && e.portion.n ? `${U.round1(e.portion.n)} ${plural(e.portion.name, e.portion.n)} · ${g}` : g;
  }
  // The amount typed in the Add form, turned into grams (and the portion count, if a portion was picked).
  function amountNow() {
    const n = U.num($('#fd-grams').value);
    const unit = $('#fd-unit') ? $('#fd-unit').value : 'g';
    const f = state.selected;
    if (unit === 'portion' && f && f.portion) return { grams: n * f.portion.grams, portion: { n, name: f.portion.name } };
    return { grams: n, portion: null };
  }

  function defaultMeal() {
    const h = new Date().getHours();
    if (h < 11) return 'Breakfast';
    if (h < 15) return 'Lunch';
    if (h >= 17 && h < 21) return 'Tea';
    return 'Snacks';
  }

  // "mars bar, 20g" or "mars bar 20 g" -> name + grams
  function splitQuery(text) {
    const m = text.match(/^(.*?)[,\s]+(\d+(?:[.,]\d+)?)\s*g(?:rams?)?\s*$/i);
    if (m && m[1].trim()) return { name: m[1].trim(), grams: m[2].replace(',', '.') };
    return { name: text.trim(), grams: null };
  }

  // ---------- Open Food Facts ----------
  async function searchOnline() {
    const q = splitQuery(state.query).name;
    if (!q) return;
    state.online = { status: 'loading', results: [], message: '' };
    renderResults();

    const fields = 'code,product_name,product_name_en,brands,quantity,nutriments';
    const url = (host) => `https://${host}/cgi/search.pl?search_terms=${encodeURIComponent(q)}` +
      `&search_simple=1&action=process&json=1&page_size=15&fields=${fields}`;

    const fetchHost = async (host) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch(url(host), { signal: ctrl.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        return (json.products || []).map(toFood).filter(Boolean);
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      let results = await fetchHost('uk.openfoodfacts.org');      // UK products first
      if (!results.length) results = await fetchHost('world.openfoodfacts.org');
      state.online = {
        status: 'done',
        results: results.slice(0, 10),
        message: results.length ? '' : 'No matches online. Try fewer words, or add it yourself from the packet.'
      };
    } catch (e) {
      state.online = {
        status: 'error', results: [],
        message: 'Couldn’t reach Open Food Facts. Check your internet connection, or add the food yourself from the packet.'
      };
    }
    renderResults();
  }

  function toFood(p) {
    const n = p.nutriments || {};
    let kcal = n['energy-kcal_100g'];
    if (kcal == null && n['energy_100g'] != null) kcal = n['energy_100g'] / 4.184; // kJ -> kcal
    const name = (p.product_name_en || p.product_name || '').trim();
    if (!name || kcal == null || !Number.isFinite(Number(kcal))) return null;
    const brand = (p.brands || '').split(',')[0].trim();
    return {
      id: 'off-' + p.code,
      code: p.code,
      name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name} · ${brand}` : name,
      source: 'online',
      per100: {
        kcal: U.round1(Number(kcal)),
        protein: U.round1(Number(n['proteins_100g']) || 0),
        carbs: U.round1(Number(n['carbohydrates_100g']) || 0),
        fat: U.round1(Number(n['fat_100g']) || 0)
      }
    };
  }

  // ---------- Actions ----------
  function addEntry() {
    const food = state.selected;
    const amt = amountNow();
    const grams = amt.grams;
    if (!food || !(grams > 0)) return;

    // Keep online foods so they're instant (and offline) next time.
    if (food.source === 'online' && !Store.data.foods.some((f) => f.id === food.id)) {
      Store.data.foods.push({ ...food, per100: { ...food.per100 } });
    }
    Store.data.foodUses[food.id] = (Store.data.foodUses[food.id] || 0) + 1;

    const log = Store.data.foodLog[state.date] || (Store.data.foodLog[state.date] = []);
    const newId = U.uid();
    state.justAdded = newId;
    log.push({
      id: newId,
      meal: $('#fd-meal').value,
      name: food.name,
      foodId: food.id,
      grams: grams,
      ...(amt.portion ? { portion: amt.portion } : {}),
      per100: { ...food.per100 }
    });
    Store.save();

    state.query = '';
    state.selected = null;
    state.online = { status: 'idle', results: [], message: '' };
    $('#fd-food').value = '';
    $('#fd-grams').value = '';
    renderResults();
    renderMyFoods();
    renderTotals();
    renderLog();
    $('#fd-food').focus();
  }

  // Change the weight or meal of something already logged.
  function saveEntryEdit(id) {
    const entry = (Store.data.foodLog[state.date] || []).find((x) => x.id === id);
    const grams = U.num($('#rb-ed-grams') && $('#rb-ed-grams').value);
    if (!entry) { state.editId = null; renderLog(); return; }
    if (!(grams > 0)) { $('#rb-ed-grams').focus(); return; }
    if (entry.portion && Math.abs(grams - entry.grams) > 0.01) delete entry.portion;   // weight changed by hand
    entry.grams = grams;
    entry.meal = $('#rb-ed-meal').value;
    Store.save();
    state.editId = null;
    state.justAdded = id;          // stamp it again so you can see it took
    renderTotals();
    renderLog();
  }

  function removeEntry(id) {
    const log = Store.data.foodLog[state.date] || [];
    Store.data.foodLog[state.date] = log.filter((e) => e.id !== id);
    if (!Store.data.foodLog[state.date].length) delete Store.data.foodLog[state.date];
    Store.save();
    renderTotals();
    renderLog();
  }

  function saveForm() {
    const f = state.form;
    const get = (id) => $(id).value;
    const name = get('#cf-name').trim();
    const per100 = {
      kcal: U.num(get('#cf-kcal')), protein: U.num(get('#cf-protein')),
      carbs: U.num(get('#cf-carbs')), fat: U.num(get('#cf-fat'))
    };
    if (!name) { $('#cf-msg').textContent = 'Give the food a name.'; return; }
    if (per100.kcal <= 0) { $('#cf-msg').textContent = 'Enter the calories per 100 g.'; return; }
    const pName = get('#cf-pname').trim().replace(/^(1|one|a|an)\s+/i, ''), pGrams = U.num(get('#cf-pgrams'));
    if (pName && !(pGrams > 0)) { $('#cf-msg').textContent = 'Enter how many grams one ' + pName + ' weighs.'; $('#cf-pgrams').focus(); return; }
    if (!pName && pGrams > 0) { $('#cf-msg').textContent = 'Give the portion a name, e.g. bar, slice or scoop.'; $('#cf-pname').focus(); return; }
    const portion = pName ? { name: pName.toLowerCase(), grams: pGrams } : null;

    let saved;
    if (f.mode === 'edit' && f.food.source !== 'starter' && Store.data.foods.some((x) => x.id === f.food.id)) {
      saved = Store.data.foods.find((x) => x.id === f.food.id);
      saved.name = name;
      saved.per100 = per100;
      if (portion) saved.portion = portion; else delete saved.portion;
    } else {
      saved = { id: 'mine-' + U.uid(), name, source: 'mine', per100 };
      if (portion) saved.portion = portion;
      if (f.mode === 'edit' && f.food.source === 'starter') saved.replaces = f.food.id;
      Store.data.foods.push(saved);
    }
    Store.save();
    state.form = null;
    state.selected = saved;
    state.query = saved.name;
    $('#fd-food').value = saved.name;
    renderForm();
    renderResults();
    renderMyFoods();
    if (saved.portion) { $('#fd-unit').value = 'portion'; $('#fd-grams').focus(); renderPreview(); }
  }

  function deleteSavedFood(id) {
    const f = state.form;
    const gone = id || (f && f.food.id);
    Store.data.foods = Store.data.foods.filter((x) => x.id !== gone);
    delete Store.data.foodUses[gone];
    Store.save();
    if (f && f.food.id === gone) state.form = null;
    if (state.selected && state.selected.id === gone) state.selected = null;
    renderForm();
    renderResults();
    renderMyFoods();
  }

  // ---------- Rendering ----------
  function render(el) {
    root = el;
    root.innerHTML = `
      <div class="page-head">
        <button type="button" class="icon-btn" id="fd-prev" aria-label="Previous day">‹</button>
        <h1 class="page-title" id="fd-title"></h1>
        <button type="button" class="icon-btn" id="fd-next" aria-label="Next day">›</button>
        <button type="button" class="btn-ghost" id="fd-today" hidden>Back to today</button>
      </div>

      <section class="card totals" aria-labelledby="sum-h" id="fd-totals"></section>

      <div class="food-layout">
        <div class="food-col">
          <section class="card" aria-labelledby="add-h">
            <h2 id="add-h" class="card-title">Add food</h2>
            <form class="add-row" id="fd-form" autocomplete="off">
              <div class="field grow">
                <label for="fd-food" class="label">Food</label>
                <input id="fd-food" class="input" type="text" placeholder="e.g. chicken thigh, 200g">
              </div>
              <div class="field grams">
                <label for="fd-grams" class="label">Amount</label>
                <div class="amount-box">
                  <input id="fd-grams" class="input mono" type="text" inputmode="decimal" placeholder="0">
                  <label class="sr-only" for="fd-unit">Unit</label>
                  <select id="fd-unit" class="select unit-select"><option value="g">g</option></select>
                </div>
              </div>
              <div class="field meal">
                <label for="fd-meal" class="label">Meal</label>
                <select id="fd-meal" class="select">${MEALS.map((m) => `<option>${m}</option>`).join('')}</select>
              </div>
              <button type="submit" class="btn-primary" id="fd-add" disabled>Add</button>
            </form>
            <div id="fd-results"></div>
            <div id="fd-custom"></div>
          </section>

          <div id="fd-log"></div>

          <details class="card fold" id="fd-myfoods-fold">
            <summary class="fold-sum"><span class="card-title">My foods</span><span class="fold-hint faint" id="fd-myfoods-count"></span></summary>
            <div class="fold-body" id="fd-myfoods"></div>
          </details>
        </div>
      </div>`;

    $('#fd-meal').value = defaultMeal();

    // Events
    $('#fd-prev').addEventListener('click', () => changeDay(-1));
    $('#fd-next').addEventListener('click', () => changeDay(1));
    $('#fd-today').addEventListener('click', () => {
      const forward = state.date < U.today();
      state.date = U.today(); state.editId = null; renderDay();
      RationBook.turnPage($('#fd-log'), forward ? 'next' : 'prev');
    });

    $('#fd-food').addEventListener('input', (e) => {
      state.query = e.target.value;
      const split = splitQuery(state.query);
      if (split.grams) { $('#fd-grams').value = split.grams; $('#fd-unit').value = 'g'; }
      state.selected = null;
      state.online = { status: 'idle', results: [], message: '' };
      renderResults();
    });
    $('#fd-food').addEventListener('keydown', (e) => {
      // Enter picks the first match if nothing is selected yet.
      if (e.key === 'Enter' && !state.selected) {
        e.preventDefault();
        const first = searchLocal(splitQuery(state.query).name)[0];
        if (first) { state.selected = first; renderResults(); $('#fd-grams').focus(); }
        else searchOnline();
      }
    });
    $('#fd-grams').addEventListener('input', () => { renderPreview(); });
    $('#fd-unit').addEventListener('change', () => { renderPreview(); });
    $('#fd-form').addEventListener('submit', (e) => { e.preventDefault(); addEntry(); });
    // Enter saves / Escape cancels while correcting a coupon
    root.addEventListener('keydown', (e) => {
      if (!state.editId || !e.target.closest('.rb-editor')) return;
      if (e.key === 'Enter') { e.preventDefault(); saveEntryEdit(state.editId); }
      if (e.key === 'Escape') { state.editId = null; renderLog(); }
    });

    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'pick') {
        const id = btn.dataset.id;
        state.selected = allLocalFoods().concat(state.online.results).find((f) => f.id === id) || null;
        renderResults();
        if (!U.num($('#fd-grams').value)) $('#fd-grams').focus();
      } else if (act === 'online') {
        searchOnline();
      } else if (act === 'new-food') {
        state.form = { mode: 'new', food: { name: splitQuery(state.query).name, per100: {} } };
        renderForm();
        $('#cf-name').focus();
      } else if (act === 'edit-food') {
        state.form = { mode: 'edit', food: state.selected };
        renderForm();
        $('#cf-name').focus();
      } else if (act === 'cancel-form') {
        state.form = null; renderForm();
      } else if (act === 'save-form') {
        saveForm();
      } else if (act === 'delete-food') {
        deleteSavedFood();
      } else if (act === 'myfood-edit') {
        const food = Store.data.foods.find((x) => x.id === btn.dataset.id);
        if (food) {
          state.form = { mode: 'edit', food };
          renderForm();
          $('#fd-custom').scrollIntoView({ behavior: 'smooth', block: 'center' });
          $('#cf-name').focus();
        }
      } else if (act === 'myfood-delete') {
        // Ask once on the button itself, then delete on the second press.
        if (btn.dataset.sure) deleteSavedFood(btn.dataset.id);
        else {
          btn.dataset.sure = '1'; btn.textContent = 'Sure? Delete'; btn.classList.add('danger');
          setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = 'Delete'; btn.classList.remove('danger'); } }, 4000);
        }
      } else if (act === 'remove') {
        e.stopPropagation();
        removeEntry(btn.dataset.id);
      } else if (act === 'edit-entry') {
        state.editId = btn.dataset.id; renderLog();
        const g = $('#rb-ed-grams'); if (g) { g.focus(); g.select(); }
      } else if (act === 'cancel-entry') {
        state.editId = null; renderLog();
      } else if (act === 'save-entry') {
        saveEntryEdit(btn.dataset.id);
      } else if (act === 'toggle-goals') {
        state.showGoals = !state.showGoals; renderTotals();
      } else if (act === 'save-goals') {
        const g = Store.data.settings.goals;
        ['kcal', 'protein', 'carbs', 'fat'].forEach((k) => {
          const v = U.num($('#goal-' + k).value);
          if (v > 0) g[k] = v;
        });
        Store.save();
        state.showGoals = false;
        renderTotals();
        renderLog();   // the ration book's allowance and totals box use the targets
      }
    });

    renderDay();
  }

  function changeDay(n) {
    state.date = U.addDays(state.date, n);
    state.editId = null;
    renderDay();
    RationBook.turnPage($('#fd-log'), n > 0 ? 'next' : 'prev');
  }

  function renderDay() {
    const today = U.today();
    const diff = Math.round((U.parseDate(state.date) - U.parseDate(today)) / 86400000);
    const word = diff === 0 ? 'Today' : diff === -1 ? 'Yesterday' : diff === 1 ? 'Tomorrow' : 'Food';
    $('#fd-title').innerHTML = `${word} <span class="sub">// ${U.esc(U.niceDate(state.date))}</span>`;
    $('#fd-today').hidden = diff === 0;
    renderTotals();
    renderResults();
    renderForm();
    renderMyFoods();
    renderLog();
  }

  function dayTotals() {
    const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    (Store.data.foodLog[state.date] || []).forEach((e) => {
      const v = forGrams(e.per100, e.grams);
      Object.keys(t).forEach((k) => { t[k] += v[k]; });
    });
    return t;
  }

  // Samurai theme: the day's calories drawn as a brush circle (ensō) that fills as you eat.
  function enso(kcal, goal) {
    // A painted brush circle (pictures in assets/samurai/headings/). The ink version is uncovered
    // clockwise from the top as you eat; past your target the whole circle turns red.
    const pct = goal ? Math.min(kcal / goal, 1) : 0;
    const deg = 335 * pct;
    const over = kcal > goal;
    return `<div class="enso" role="img" aria-label="${U.kcal(kcal)} of ${U.kcal(goal)} kcal eaten">
      <img class="enso-track" src="assets/samurai/headings/enso-track.png" alt="">
      ${kcal > 0 ? `<div class="enso-fill" style="--deg:${deg.toFixed(1)}deg"><img src="assets/samurai/headings/enso-${over ? 'red' : 'ink'}.png" alt=""></div>
      ${over ? '' : `<span class="enso-tip" style="transform:rotate(${deg.toFixed(1)}deg)"></span>`}` : ''}
      <div class="enso-text"><strong>${U.kcal(kcal)}</strong><span>of ${U.kcal(goal)} kcal</span></div>
    </div>`;
  }

  function renderTotals() {
    const g = Store.data.settings.goals;
    const t = dayTotals();
    const left = g.kcal - t.kcal;
    const kcalPct = g.kcal ? (t.kcal / g.kcal) * 100 : 0;

    const macroRows = MACROS.map(([k, label], i) => {
      const pct = g[k] ? Math.round((t[k] / g[k]) * 100) : 0;
      const colour = U.pctColour(pct);
      return `
        <div class="macro-row">
          <div class="macro-head">
            <span class="macro-name">${label}</span>
            <span class="mono muted">${U.grams(t[k])}g / ${U.grams(g[k])}g · <span style="color:${colour}">${pct}%</span></span>
          </div>
          <div class="bar" role="img" aria-label="${label} ${pct}% of goal"><div class="brush-${i + 1}" style="width:${Math.min(pct, 100)}%; background:${colour}; box-shadow:0 0 8px ${colour}"></div></div>
        </div>`;
    }).join('');

    const goalsForm = state.showGoals ? `
      <div class="goals-form">
        ${[['kcal', 'Calories'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)']].map(([k, l]) => `
          <div class="field"><label class="label" for="goal-${k}">${l}</label>
          <input class="input mono" id="goal-${k}" type="text" inputmode="decimal" value="${g[k]}"></div>`).join('')}
        <button type="button" class="btn-ghost" data-act="save-goals">Save targets</button>
      </div>` : '';

    $('#fd-totals').innerHTML = `
      <div class="totals-left">
        <h2 id="sum-h" class="card-title">${state.date === U.today() ? 'Today’s totals' : 'Day totals'}</h2>
        ${useRationBook() ? `<div class="big-number">${U.kcal(t.kcal)} <span class="unit">kcal eaten</span></div>` : enso(t.kcal, g.kcal)}
        <div class="muted" style="font-size:13px">Target: ${U.kcal(g.kcal)} kcal · ${left >= 0 ? U.kcal(left) + ' remaining' : U.kcal(-left) + ' over'}</div>
        <div class="bar" style="height:6px; margin-top:6px" role="img" aria-label="${Math.round(kcalPct)}% of calorie target">
          <div style="width:${Math.min(kcalPct, 100)}%; background:var(--accent); box-shadow:0 0 10px var(--accent)"></div>
        </div>
        <div style="margin-top:6px"><button type="button" class="link-btn" data-act="toggle-goals">${state.showGoals ? 'Close targets' : 'Edit my targets ▸'}</button></div>
        ${goalsForm}
      </div>
      <div class="totals-right">
        ${macroRows}
        <div class="legend">
          <span><span class="swatch" style="background:var(--white)"></span>0–49%</span>
          <span><span class="swatch" style="background:var(--blue)"></span>50–94%</span>
          <span><span class="swatch" style="background:var(--green)"></span>95–105% on target</span>
          <span><span class="swatch" style="background:var(--red)"></span>Over 105%</span>
        </div>
      </div>`;
  }

  function resultButton(f, fromOnline) {
    const sel = state.selected && state.selected.id === f.id;
    const tag = fromOnline ? '' : f.source === 'mine' ? 'yours' : f.source === 'online' ? 'saved' : '';
    return `<button type="button" class="result${sel ? ' selected' : ''}" data-act="pick" data-id="${U.esc(f.id)}" aria-pressed="${sel}">
      <span>${U.esc(f.name)}${tag ? `<span class="tag">${tag}</span>` : ''}</span>
      <span class="kcal">${f.portion ? `<span class="portion-tag">${U.esc(portionText(f.portion))}</span>` : ''}${U.kcal(f.per100.kcal)} kcal / 100g</span></button>`;
  }

  function renderResults() {
    const q = splitQuery(state.query).name;
    const box = $('#fd-results');
    if (!q && !state.selected) { box.innerHTML = ''; updateAddButton(); return; }

    const local = searchLocal(q);
    const on = state.online;
    let onlineHtml;
    if (on.status === 'loading') onlineHtml = `<div class="results-empty">Searching…</div>`;
    else if (on.status === 'done' || on.status === 'error') {
      onlineHtml = on.results.map((f) => resultButton(f, true)).join('') +
        (on.message ? `<div class="results-empty${on.status === 'error' ? ' status error' : ''}">${U.esc(on.message)}</div>` : '');
    } else {
      onlineHtml = `<div class="results-empty">Can’t find it above? <button type="button" class="link-btn" data-act="online">Search online</button></div>`;
    }

    box.innerHTML = `
      <div class="results">
        <div class="results-head"><span>Your foods</span>
          <button type="button" class="link-btn" data-act="new-food" style="font-size:11px">+ Add your own</button></div>
        ${local.length ? local.map((f) => resultButton(f, false)).join('') : `<div class="results-empty">No matches in your foods</div>`}
        <div class="results-head"><span>Online search · Open Food Facts</span></div>
        ${onlineHtml}
        <div id="fd-preview"></div>
      </div>`;
    renderPreview();
  }

  // The unit menu next to Amount: grams, plus the food's portion if it has one (picked by default).
  let unitFor = null;
  function syncUnit() {
    const sel = $('#fd-unit'); if (!sel) return;
    const f = state.selected, key = f ? f.id + '|' + (f.portion ? f.portion.name + f.portion.grams : '') : '';
    if (key === unitFor) return;
    unitFor = key;
    sel.innerHTML = (f && f.portion ? `<option value="portion">${U.esc(plural(f.portion.name, 2))} (${U.round1(f.portion.grams)}g each)</option>` : '') + '<option value="g">g</option>';
    sel.value = f && f.portion ? 'portion' : 'g';
    sel.closest('.amount-box').classList.toggle('has-portion', !!(f && f.portion));
  }

  function renderPreview() {
    syncUnit();
    const el = $('#fd-preview');
    if (el) {
      const f = state.selected;
      const amt = amountNow(), grams = amt.grams;
      if (!f) el.innerHTML = '';
      else {
        const v = forGrams(f.per100, grams);
        const label = !(grams > 0) ? 'ENTER AN AMOUNT ▸' : amt.portion
          ? `FOR ${U.esc(U.round1(amt.portion.n))} ${U.esc(plural(amt.portion.name, amt.portion.n)).toUpperCase()} (${U.esc(U.round1(grams))}g) ▸` : 'FOR ' + U.esc(U.round1(grams)) + 'g ▸';
        el.innerHTML = `<div class="preview">
          <strong>${label}</strong>
          <span>${U.kcal(v.kcal)} kcal</span><span>P ${U.grams(v.protein)}g</span><span>C ${U.grams(v.carbs)}g</span><span>F ${U.grams(v.fat)}g</span>
          <button type="button" class="link-btn" data-act="edit-food" style="margin-left:auto; font-size:11px">${f.portion ? 'Edit food or portion' : 'Edit food · add a portion'}</button>
        </div>`;
      }
    }
    updateAddButton();
  }

  function updateAddButton() {
    const btn = $('#fd-add');
    if (!btn) return;
    const ready = !!(state.selected && amountNow().grams > 0);
    btn.disabled = !ready;
    // Say why it's switched off, so it doesn't just look broken.
    btn.textContent = ready ? 'Add' : (state.selected ? 'Enter an amount' : 'Pick a food first');
  }

  function renderForm() {
    const box = $('#fd-custom');
    const f = state.form;
    if (!f) { box.innerHTML = ''; return; }
    const p = f.food.per100 || {};
    const isSaved = f.mode === 'edit' && f.food.source !== 'starter';
    const val = (v) => (v === undefined || v === null ? '' : U.esc(v));
    box.innerHTML = `
      <div class="custom-form">
        <div class="wide label" style="color:var(--accent)">${f.mode === 'new' ? 'Add your own food (values per 100 g, from the packet)' : 'Edit food values (per 100 g)'}</div>
        <div class="field wide"><label class="label" for="cf-name">Name</label><input class="input" id="cf-name" type="text" value="${val(f.food.name)}"></div>
        <div class="field"><label class="label" for="cf-kcal">kcal</label><input class="input mono" id="cf-kcal" type="text" inputmode="decimal" value="${val(p.kcal)}"></div>
        <div class="field"><label class="label" for="cf-protein">Protein g</label><input class="input mono" id="cf-protein" type="text" inputmode="decimal" value="${val(p.protein)}"></div>
        <div class="field"><label class="label" for="cf-carbs">Carbs g</label><input class="input mono" id="cf-carbs" type="text" inputmode="decimal" value="${val(p.carbs)}"></div>
        <div class="field"><label class="label" for="cf-fat">Fat g</label><input class="input mono" id="cf-fat" type="text" inputmode="decimal" value="${val(p.fat)}"></div>
        <div class="wide portion-row">
          <span class="label" style="color:var(--accent)">Portion (optional)</span>
          <span class="faint" style="font-size:12px">So you can log “1 bar” instead of weighing it.</span>
          <div class="portion-fields">
            <span class="portion-one">1</span>
            <div class="field"><label class="label" for="cf-pname">Name</label><input class="input" id="cf-pname" type="text" placeholder="e.g. bar" value="${val(f.food.portion && f.food.portion.name)}"></div>
            <span class="portion-one">=</span>
            <div class="field"><label class="label" for="cf-pgrams">Weighs (g)</label><input class="input mono" id="cf-pgrams" type="text" inputmode="decimal" placeholder="e.g. 30" value="${val(f.food.portion && f.food.portion.grams)}"></div>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-ghost" data-act="save-form" style="border-color:var(--accent); color:var(--text-hi)">Save food</button>
          <button type="button" class="btn-ghost" data-act="cancel-form">Cancel</button>
          ${isSaved ? `<button type="button" class="btn-ghost" data-act="delete-food" style="margin-left:auto">Delete food</button>` : ''}
          <span class="status error" id="cf-msg" role="status"></span>
        </div>
        <div class="wide faint" style="font-size:12px">${f.mode === 'edit' && f.food.source === 'starter' ? 'This saves your own copy, which replaces the built-in one in search. ' : ''}${f.mode === 'edit' ? 'Food you’ve already logged keeps its old values. To fix one of those, use ✎ on it in Food eaten.' : ''}</div>
      </div>`;
  }

  // "My foods": everything you've saved (your own, online finds you've used, and edited built-ins), to edit or delete.
  function renderMyFoods() {
    const box = $('#fd-myfoods'); if (!box) return;
    const mine = Store.data.foods.slice().sort((a, b) => a.name.localeCompare(b.name));
    $('#fd-myfoods-count').textContent = mine.length ? `${mine.length} saved · edit, delete or add a portion` : 'Nothing saved yet';
    const kind = (f) => (f.replaces ? 'edited built-in' : f.source === 'online' ? 'from online' : 'yours');
    box.innerHTML = mine.length ? `<ul class="myfoods">${mine.map((f) => `<li>
        <div class="myfoods-main">
          <span class="myfoods-name">${U.esc(f.name)}<span class="tag">${kind(f)}</span></span>
          <span class="myfoods-sub mono">${U.kcal(f.per100.kcal)} kcal · P ${U.grams(f.per100.protein)} · C ${U.grams(f.per100.carbs)} · F ${U.grams(f.per100.fat)} per 100g${f.portion ? ` · <span class="portion-tag">${U.esc(portionText(f.portion))}</span>` : ''}</span>
        </div>
        <div class="myfoods-acts">
          <button type="button" class="btn-ghost" data-act="myfood-edit" data-id="${U.esc(f.id)}" aria-label="Edit ${U.esc(f.name)}">Edit</button>
          <button type="button" class="btn-ghost" data-act="myfood-delete" data-id="${U.esc(f.id)}" aria-label="Delete ${U.esc(f.name)}">Delete</button>
        </div>
      </li>`).join('')}</ul>
      <p class="faint" style="font-size:12px; margin:10px 0 0">Deleting a food only removes it from search. Anything you’ve already logged stays in your diary.</p>`
      : `<p class="faint" style="margin:0">Foods you add yourself, or find online and log, appear here so you can fix or delete them.</p>`;
  }

  // The "Food eaten" box, drawn as a ration book page (see rationbook.js).
  // Each food is a coupon; coupons run in meal order, then in the order they were logged.
  const MEAL_INK = { Breakfast: '#5B3A8C', Lunch: '#1E4E8C', Tea: '#A3282B', Snacks: '#2F6B3A' };
  const MEAL_TILT = { Breakfast: '-3deg', Lunch: '2deg', Tea: '-2.5deg', Snacks: '1.5deg' };
  // The ration book belongs to the Futuristic theme for now; other themes get a plain table.
  const useRationBook = () => !document.documentElement.getAttribute('data-theme');

  // Samurai theme: "Food eaten" as four vertical columns, one per meal (left to right).
  // The meal headings are hand-painted brush lettering saved as pictures in assets/samurai/headings/.
  function renderColumns() {
    const log = Store.data.foodLog[state.date] || [];
    const top = { protein: 0, carbs: 0, fat: 0 };
    log.forEach((e) => {
      const v = forGrams(e.per100, e.grams);
      Object.keys(top).forEach((k) => { top[k] = Math.max(top[k], Math.round(v[k] * 10) / 10); });
    });
    const mark = (k, letter, value, cls) => {
      const txt = `${letter} ${U.grams(value)}g`;
      return top[k] > 0 && Math.round(value * 10) / 10 === top[k] ? `<span class="${cls}" title="Most ${k} today">${txt}</span>` : `<span>${txt}</span>`;
    };
    const cols = MEALS.map((meal) => {
      const items = log.filter((e) => e.meal === meal);
      const kcal = items.reduce((sum, e) => sum + forGrams(e.per100, e.grams).kcal, 0);
      const entries = items.map((e) => {
        const v = forGrams(e.per100, e.grams);
        const id = U.esc(e.id), name = U.esc(e.name);
        if (e.id === state.editId) {
          return `<li class="scroll-item rb-editor editing">
            <span class="scroll-name">${name}</span>
            <span class="food-edit">
              <label class="sr-only" for="rb-ed-grams">Weight in grams</label>
              <input class="input" id="rb-ed-grams" type="text" inputmode="decimal" value="${U.esc(U.round1(e.grams))}"> g
              <label class="sr-only" for="rb-ed-meal">Meal</label>
              <select class="select" id="rb-ed-meal">${MEALS.map((mm) => `<option${mm === e.meal ? ' selected' : ''}>${mm}</option>`).join('')}</select>
            </span>
            <span class="scroll-acts"><button type="button" class="btn-ghost" data-act="save-entry" data-id="${id}">Save</button>
              <button type="button" class="btn-ghost" data-act="cancel-entry">Cancel</button></span></li>`;
        }
        return `<li class="scroll-item${e.id === state.justAdded ? ' just-added' : ''}">
          <span class="scroll-name">${name}</span>
          <span class="scroll-main">${U.esc(amountText(e))} · <strong>${U.kcal(v.kcal)} kcal</strong></span>
          <span class="scroll-macros">${mark('protein', 'P', v.protein, 'top-good')}${mark('carbs', 'C', v.carbs, 'top-bad')}${mark('fat', 'F', v.fat, 'top-bad')}</span>
          <span class="scroll-acts"><button type="button" class="icon-btn small" data-act="edit-entry" data-id="${id}" aria-label="Change ${name}" title="Change the weight or meal">✎</button>
            <button type="button" class="icon-btn small" data-act="remove" data-id="${id}" aria-label="Remove ${name}" title="Remove">×</button></span>
        </li>`;
      }).join('');
      return `<section class="scroll-col" aria-label="${meal}">
        <h3 class="scroll-head"><img src="assets/samurai/headings/ink-${meal.toLowerCase()}.png" alt="${meal}"></h3>
        ${items.length ? `<ol class="scroll-list">${entries}</ol>` : '<p class="scroll-empty">nothing yet</p>'}
        <p class="scroll-total">${items.length ? U.kcal(kcal) + ' kcal' : ''}</p>
      </section>`;
    }).join('');
    $('#fd-log').innerHTML = `
      <div class="card scroll-card" role="region" aria-labelledby="log-h">
        <h2 id="log-h" class="card-title">Food eaten</h2>
        <div class="scroll-cols">${cols}</div>
        ${log.length ? `<div class="legend"><span><span class="top-good">Green</span> most protein today</span><span><span class="top-bad">Red</span> most carbs / fat today</span><span>P protein · C carbs · F fat</span></div>` : ''}
      </div>`;
    state.justAdded = null;
  }

  function renderTable() {
    const log = Store.data.foodLog[state.date] || [];
    const top = { protein: 0, carbs: 0, fat: 0 };
    log.forEach((e) => {
      const v = forGrams(e.per100, e.grams);
      Object.keys(top).forEach((k) => { top[k] = Math.max(top[k], Math.round(v[k] * 10) / 10); });
    });
    const mark = (k, value, cls) => {
      const txt = U.grams(value) + 'g';
      return top[k] > 0 && Math.round(value * 10) / 10 === top[k] ? `<span class="${cls}" title="Most ${k} today">${txt}</span>` : txt;
    };
    const rows = MEALS.map((meal) => {
      const items = log.filter((e) => e.meal === meal);
      const kcal = items.reduce((sum, e) => sum + forGrams(e.per100, e.grams).kcal, 0);
      const head = `<tr class="meal-row"><td colspan="7">${meal} <span class="meal-kcal">· ${items.length ? U.kcal(kcal) + ' kcal' : 'nothing logged'}</span></td></tr>`;
      return head + items.map((e) => {
        const v = forGrams(e.per100, e.grams);
        const id = U.esc(e.id), name = U.esc(e.name);
        if (e.id === state.editId) {
          return `<tr class="rb-editor food-edit-row">
            <td class="name">${name}</td>
            <td colspan="5"><span class="food-edit">
              <label class="sr-only" for="rb-ed-grams">Weight in grams</label>
              <input class="input mono" id="rb-ed-grams" type="text" inputmode="decimal" value="${U.esc(U.round1(e.grams))}"> g
              <label class="sr-only" for="rb-ed-meal">Meal</label>
              <select class="select" id="rb-ed-meal">${MEALS.map((mm) => `<option${mm === e.meal ? ' selected' : ''}>${mm}</option>`).join('')}</select>
            </span></td>
            <td class="actions"><button type="button" class="btn-ghost" data-act="save-entry" data-id="${id}">Save</button>
              <button type="button" class="btn-ghost" data-act="cancel-entry">Cancel</button></td></tr>`;
        }
        return `<tr class="food-row${e.id === state.justAdded ? ' just-added' : ''}">
          <td class="name">${name}</td>
          <td>${U.esc(amountText(e))}</td>
          <td><strong>${U.kcal(v.kcal)}</strong></td>
          <td>${mark('protein', v.protein, 'top-good')}</td>
          <td>${mark('carbs', v.carbs, 'top-bad')}</td>
          <td>${mark('fat', v.fat, 'top-bad')}</td>
          <td class="actions"><button type="button" class="icon-btn small" data-act="edit-entry" data-id="${id}" aria-label="Change ${name}" title="Change the weight or meal">✎</button>
            <button type="button" class="icon-btn small" data-act="remove" data-id="${id}" aria-label="Remove ${name}" title="Remove">×</button></td>
        </tr>`;
      }).join('');
    }).join('');
    $('#fd-log').innerHTML = `
      <div class="card" role="region" aria-labelledby="log-h">
        <h2 id="log-h" class="card-title">Food eaten</h2>
        <div class="table-wrap"><table class="food-table">
          <thead><tr><th>Food</th><th>Weight</th><th>Kcal</th><th>Protein</th><th>Carbs</th><th>Fat</th><th><span class="sr-only">Actions</span></th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
        ${log.length ? `<div class="legend"><span><span class="top-good">Green</span> most protein today</span><span><span class="top-bad">Red</span> most carbs / fat today</span></div>` : ''}
      </div>`;
    state.justAdded = null;
  }

  function renderLog() {
    if (document.documentElement.getAttribute('data-theme') === 'samurai') { renderColumns(); return; }
    if (!useRationBook()) { renderTable(); return; }
    const log = Store.data.foodLog[state.date] || [];
    const goals = Store.data.settings.goals;
    // The single biggest protein, carbs and fat item of the day gets a ring round it.
    const top = { protein: 0, carbs: 0, fat: 0 };
    log.forEach((e) => {
      const v = forGrams(e.per100, e.grams);
      Object.keys(top).forEach((k) => { top[k] = Math.max(top[k], Math.round(v[k] * 10) / 10); });
    });
    const isTop = (k, value) => top[k] > 0 && Math.round(value * 10) / 10 === top[k];
    const ring = (on, colour) => (on ? '2px solid ' + colour : '0px solid transparent');

    let n = 0;
    const coupons = [];
    const meals = MEALS.map((meal) => {
      const items = log.filter((e) => e.meal === meal);
      const kcal = items.reduce((s, e) => s + forGrams(e.per100, e.grams).kcal, 0);
      items.forEach((e) => {
        n += 1;
        const v = forGrams(e.per100, e.grams);
        coupons.push({
          id: U.esc(e.id), name: U.esc(e.name),
          no: String(n).padStart(3, '0'),
          meal: meal === 'Snacks' ? 'SNACK' : meal.toUpperCase(), mealColour: MEAL_INK[meal],
          tilt: (((n * 37) % 7) - 3) * 0.18 + 'deg',
          kcal: U.kcal(v.kcal), grams: U.esc(amountText(e)),
          p: U.grams(v.protein) + 'g', c: U.grams(v.carbs) + 'g', f: U.grams(v.fat) + 'g',
          isNew: e.id === state.justAdded,
          editing: e.id === state.editId,
          rawGrams: U.esc(U.round1(e.grams)),
          mealOptions: MEALS.map((mm) => `<option${mm === e.meal ? ' selected' : ''}>${mm}</option>`).join(''),
          pMark: ring(isTop('protein', v.protein), '#2F6B3A'),
          cMark: ring(isTop('carbs', v.carbs), '#A3282B'),
          fMark: ring(isTop('fat', v.fat), '#A3282B')
        });
      });
      return { name: meal.toUpperCase(), stampColour: MEAL_INK[meal], tilt: MEAL_TILT[meal], total: items.length ? U.kcal(kcal) + ' kcal' : 'nothing' };
    });

    const t = dayTotals();
    // Re-stamp the big "used today" stamp when today's total changes (not when switching days).
    const stampKey = state.date + ':' + Math.round(t.kcal);
    const stampChanged = !!state.lastStamp && state.lastStamp !== stampKey && state.lastStamp.split(':')[0] === state.date;
    state.lastStamp = stampKey;
    const date = U.parseDate(state.date);
    const yearStart = new Date(date.getFullYear(), 0, 1);
    const dayOfYear = Math.round((date - yearStart) / 86400000) + 1;
    const y = date.getFullYear();
    const comma = (x) => Math.round(x).toLocaleString('en-GB');
    $('#fd-log').innerHTML = RationBook.html({
      dateText: date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
      serial: 'RB1 · ' + String(dayOfYear).padStart(4, '0'),
      allowance: comma(goals.kcal),
      year: `${y}-${String((y + 1) % 100).padStart(2, '0')}`,
      total: comma(t.kcal),
      over: t.kcal > goals.kcal,
      stampNew: stampChanged,
      meals, coupons,
      l: {
        kcal: `${comma(t.kcal)} / ${comma(goals.kcal)}`,
        protein: `${Math.round(t.protein)}g / ${comma(goals.protein)}g`,
        carbs: `${Math.round(t.carbs)}g / ${comma(goals.carbs)}g`,
        fat: `${Math.round(t.fat)}g / ${comma(goals.fat)}g`
      }
    });
    state.justAdded = null;
  }

  function setDate(date) {
    state.date = date;
    if (root) renderDay();
  }

  return { render, refresh: () => root && renderDay(), setDate, forGrams };
})();
