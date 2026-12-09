// Shopping list: works out what to buy from the last 7 days of the food diary.
// Foods eaten twice or more go on the list, grouped by aisle, with enough to cover the days you pick.
// A small built-in guide knows the aisle and usual pack sizes of common UK foods; anything it
// doesn't know just shows the amount you'd need.
const ShoppingPage = (() => {
  let root = null;
  const $ = (sel) => root.querySelector(sel);

  // ----- The guide: first match wins, so more specific words come first -----
  // each: grams per item (shown as a count) · packs: [grams, label] · ml: sold by volume
  const GUIDE = [
    // snacks first, so "cheese thins" doesn't count as cheese
    [/thins|crisps?|chocolate|aero|mars|snickers|kitkat|twix|biscuit|cookie|flapjack|cereal bar|protein bar|popcorn|sweets/, 'Snacks', null],
    [/banana/, 'Fruit & veg', { each: 120, one: 'banana', many: 'bananas' }],
    [/apple/, 'Fruit & veg', { each: 150, one: 'apple', many: 'apples' }],
    [/orange|satsuma|clementine/, 'Fruit & veg', { each: 130, one: 'orange', many: 'oranges' }],
    [/avocado/, 'Fruit & veg', { each: 150, one: 'avocado', many: 'avocados' }],
    [/sweet potato/, 'Fruit & veg', { each: 250, one: 'sweet potato', many: 'sweet potatoes' }],
    [/potato/, 'Fruit & veg', { packs: [[1000, '1kg bag'], [2500, '2.5kg bag']] }],
    [/carrot/, 'Fruit & veg', { packs: [[500, '500g bag'], [1000, '1kg bag']] }],
    [/broccoli/, 'Fruit & veg', { each: 350, one: 'head', many: 'heads' }],
    [/onion/, 'Fruit & veg', { each: 150, one: 'onion', many: 'onions' }],
    [/pepper/, 'Fruit & veg', { each: 160, one: 'pepper', many: 'peppers' }],
    [/cucumber/, 'Fruit & veg', { each: 300, one: 'cucumber', many: 'cucumbers' }],
    [/tomato(?!.*(tin|chopped))/, 'Fruit & veg', { packs: [[250, '250g pack']] }],
    [/mushroom/, 'Fruit & veg', { packs: [[250, '250g punnet']] }],
    [/spinach|salad|lettuce|rocket/, 'Fruit & veg', { packs: [[120, 'bag']] }],
    [/berr|grape/, 'Fruit & veg', { packs: [[150, 'punnet'], [400, 'large punnet']] }],
    [/peas|sweetcorn|green beans/, 'Fruit & veg', { packs: [[900, 'frozen bag']] }],
    [/chicken breast/, 'Meat & fish', { packs: [[300, '300g pack'], [650, '650g pack']] }],
    [/chicken thigh/, 'Meat & fish', { packs: [[500, '500g pack'], [1000, '1kg pack']] }],
    [/chicken wing/, 'Meat & fish', { packs: [[400, '400g pack'], [1000, '1kg pack']] }],
    [/chicken|turkey/, 'Meat & fish', { packs: [[500, '500g pack']] }],
    [/mince|beef|pork|lamb/, 'Meat & fish', { packs: [[500, '500g pack']] }],
    [/steak/, 'Meat & fish', { packs: [[225, 'steak pack']] }],
    [/bacon/, 'Meat & fish', { packs: [[300, 'pack']] }],
    [/sausage/, 'Meat & fish', { packs: [[400, 'pack of 8']] }],
    [/ham\b/, 'Meat & fish', { packs: [[125, 'pack']] }],
    [/salmon/, 'Meat & fish', { packs: [[240, 'pack of 2 fillets']] }],
    [/tuna/, 'Meat & fish', { each: 112, one: 'tin', many: 'tins' }],
    [/cod|haddock|fish/, 'Meat & fish', { packs: [[280, 'pack']] }],
    [/milk/, 'Dairy & eggs', { ml: true, packs: [[568, '1-pint bottle'], [1136, '2-pint bottle'], [2272, '4-pint bottle']] }],
    [/egg/, 'Dairy & eggs', { packs: [[348, 'box of 6'], [696, 'box of 12']] }],
    [/yogh?urt|skyr/, 'Dairy & eggs', { packs: [[500, '500g pot'], [1000, '1kg pot']] }],
    [/cottage cheese/, 'Dairy & eggs', { packs: [[300, 'tub']] }],
    [/cheese|cheddar|mozzarella/, 'Dairy & eggs', { packs: [[400, 'block']] }],
    [/butter|spread/, 'Dairy & eggs', { packs: [[250, 'pack']] }],
    [/cream/, 'Dairy & eggs', { packs: [[300, 'pot']] }],
    [/bread|loaf|toast/, 'Bakery', { packs: [[800, 'loaf']] }],
    [/wrap|tortilla/, 'Bakery', { packs: [[500, 'pack of 8']] }],
    [/bagel/, 'Bakery', { packs: [[425, 'pack of 5']] }],
    [/crumpet/, 'Bakery', { packs: [[330, 'pack of 6']] }],
    [/oat|porridge/, 'Cupboard', { packs: [[500, '500g bag'], [1000, '1kg bag']] }],
    [/rice/, 'Cupboard', { packs: [[500, '500g bag'], [1000, '1kg bag']] }],
    [/pasta|spaghetti|penne/, 'Cupboard', { packs: [[500, '500g bag']] }],
    [/cereal|granola|weetabix|cornflakes|muesli/, 'Cupboard', { packs: [[500, 'box']] }],
    [/baked beans|beans/, 'Cupboard', { each: 415, one: 'tin', many: 'tins' }],
    [/chopped tomato|tinned tomato/, 'Cupboard', { each: 400, one: 'tin', many: 'tins' }],
    [/peanut butter/, 'Cupboard', { packs: [[340, 'jar']] }],
    [/honey|jam/, 'Cupboard', { packs: [[340, 'jar']] }],
    [/whey|protein powder/, 'Cupboard', { packs: [[1000, '1kg bag']] }],
    [/nuts|almond|cashew/, 'Cupboard', { packs: [[200, 'bag']] }],
    [/oil/, 'Cupboard', { packs: [[1000, 'bottle']] }],
    [/juice/, 'Drinks', { ml: true, packs: [[1000, '1-litre carton']] }]
  ];
  const AISLES = [
    ['Fruit & veg', '#4CD98A'], ['Meat & fish', '#FF6B6B'], ['Dairy & eggs', '#7FD6EE'], ['Bakery', '#E8C07A'],
    ['Cupboard', '#F2B544'], ['Drinks', '#8FB8D8'], ['Snacks', '#B98CF0'], ['Other', '#A9BBCB'], ['Your additions', 'var(--text-hi)']
  ];
  const look = (name) => {
    const n = name.toLowerCase();
    const hit = GUIDE.find(([re]) => re.test(n));
    return hit ? { aisle: hit[1], kind: hit[2] } : { aisle: 'Other', kind: null };
  };
  const keyOf = (name) => name.trim().toLowerCase().replace(/\s+/g, ' ');

  function settings() {
    const s = Store.data.shopping || (Store.data.shopping = {});
    if (![3, 7, 14].includes(s.days)) s.days = 7;
    if (typeof s.round !== 'boolean') s.round = true;
    s.ticked = s.ticked || {}; s.extras = s.extras || []; s.added = s.added || []; s.removed = s.removed || [];
    return s;
  }

  // The 7 days before today.
  function range() {
    const end = U.addDays(U.today(), -1);
    const start = U.addDays(end, -6);
    const days = [];
    for (let i = 0; i < 7; i++) days.push(U.addDays(start, i));
    return { start, end, days };
  }

  const amount = (g, ml) => {
    const unit = ml ? 'ml' : 'g';
    if (g >= 1000) return `${Math.round(g / 100) / 10}${ml ? ' litres' : 'kg'}`;
    return `${Math.round(g)}${unit}`;
  };

  // What to buy for an item, given how much was eaten last week.
  function buyFor(item, s) {
    const need = (item.grams * s.days) / 7;
    const k = item.kind;
    if (k && k.each) {
      const n = Math.max(1, Math.ceil(need / k.each - 0.15));
      return { text: `${n} ${n === 1 ? k.one : k.many}` };
    }
    if (k && k.packs && s.round) {
      let best = null;
      k.packs.forEach(([size, label]) => {
        const n = Math.max(1, Math.ceil(need / size - 0.05));
        const total = n * size;
        if (!best || total < best.total || (total === best.total && n < best.n)) best = { n, size, label, total };
      });
      // a single pack that lasts weeks is probably still in the cupboard
      const weeks = item.grams > 0 ? best.size / item.grams : 0;
      const note = weeks >= 2.5 ? `one ${best.label.replace(/^\d+(\.\d+)?k?g |^\d+-pint /, '')} lasts about ${Math.round(weeks)} weeks, check the cupboard` : '';
      return { text: `${best.n} × ${best.label}`, note };
    }
    const step = need > 500 ? 100 : 50;
    return { text: `~${amount(Math.ceil(need / step) * step, k && k.ml)}` };
  }

  // Everything eaten in the last 7 days, grouped by food.
  function lastWeek() {
    const r = range();
    const foods = {};
    let daysLogged = 0;
    r.days.forEach((d) => {
      const log = Store.data.foodLog[d] || [];
      if (log.length) daysLogged++;
      log.forEach((e) => {
        const key = keyOf(e.name);
        const f = foods[key] || (foods[key] = { key, name: e.name, times: 0, grams: 0, last: null });
        f.times++; f.grams += Number(e.grams) || 0;
        f.name = e.name.replace(/,\s*(raw|uncooked|cooked|boiled|fresh)\s*$/i, ''); f.last = { date: d, meal: e.meal };
      });
    });
    Object.values(foods).forEach((f) => Object.assign(f, look(f.name)));
    return { r, foods: Object.values(foods), daysLogged };
  }

  function render(el) {
    root = el;
    root.innerHTML = `
      <div class="page-head"><h1 class="page-title">Shopping list <span class="sub">// from last week’s eating</span></h1></div>
      <section class="card shop-plan no-print" aria-labelledby="plan-h" id="sh-plan"></section>
      <div class="shop-layout">
        <section class="card shop-list" aria-labelledby="list-h" id="sh-list"></section>
        <div class="shop-side no-print">
          <section class="card" aria-labelledby="top-h" id="sh-top"></section>
          <section class="card" aria-labelledby="once-h" id="sh-once"></section>
          <section class="card" aria-labelledby="own-h">
            <h2 id="own-h" class="card-title">Add something else</h2>
            <form id="sh-own" class="shop-own" autocomplete="off">
              <label for="sh-own-input" class="sr-only">Item to add</label>
              <input id="sh-own-input" class="input" type="text" placeholder="e.g. washing-up liquid">
              <button type="submit" class="btn-primary">Add</button>
            </form>
            <span class="faint" style="font-size:12px">Things you add yourself stay on the list until you remove them.</span>
          </section>
        </div>
      </div>`;
    root.addEventListener('click', onClick);
    root.addEventListener('change', (e) => {
      const s = settings();
      if (e.target.id === 'sh-round') {
        s.round = e.target.checked; Store.save(); draw();
      }
    });
    $('#sh-own').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('#sh-own-input').value.trim();
      if (!v) return;
      settings().extras.push({ id: U.uid(), name: v.slice(0, 80) });
      Store.save();
      $('#sh-own-input').value = '';
      draw();
    });
    draw();
  }

  let current = null;   // the list as last drawn, for copying

  function draw() {
    const s = settings();
    const { r, foods, daysLogged } = lastWeek();
    // forget ticks and one-off additions from earlier weeks
    Object.keys(s.ticked).forEach((k) => { if (!k.startsWith(r.start + '|') && !k.startsWith('extra|')) delete s.ticked[k]; });
    s.added = s.added.filter((k) => k.startsWith(r.start + '|'));
    s.removed = s.removed.filter((k) => k.startsWith(r.start + '|'));
    const removed = foods.filter((f) => s.removed.includes(r.start + '|' + f.key));

    const onList = foods.filter((f) => (f.times >= 2 || s.added.includes(r.start + '|' + f.key)) && !s.removed.includes(r.start + '|' + f.key));
    const once = foods.filter((f) => f.times === 1 && !s.added.includes(r.start + '|' + f.key) && !s.removed.includes(r.start + '|' + f.key))
      .sort((a, b) => a.name.localeCompare(b.name));

    // ----- plan box
    const dayName = (d) => U.parseDate(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    $('#sh-plan').innerHTML = `
      <div class="shop-plan-text">
        <h2 id="plan-h" class="card-title">Based on ${U.esc(dayName(r.start))} – ${U.esc(dayName(r.end))}</h2>
        <p>You logged food on <strong>${daysLogged} of 7 days</strong>. The list has everything you ate <strong>twice or more</strong>, with enough to cover the days you pick.</p>
      </div>
      <div class="shop-controls">
        <div class="field"><span class="label">Shop for</span>
          <div class="toggle" role="group" aria-label="Days to shop for">
            ${[3, 7, 14].map((d) => `<button type="button" class="toggle-btn${s.days === d ? ' on' : ''}" aria-pressed="${s.days === d}" data-act="days" data-days="${d}">${d} days</button>`).join('')}
          </div></div>
        <label class="shop-round"><input type="checkbox" id="sh-round"${s.round ? ' checked' : ''}> Round up to shop pack sizes</label>
        <div class="shop-buttons">
          <button type="button" class="btn-ghost tall" data-act="copy">Copy list</button>
          ${canShare() ? '<button type="button" class="btn-primary" data-act="share">Share</button>' : '<button type="button" class="btn-primary" data-act="print">Print</button>'}
        </div>
        <span class="status" id="sh-msg" role="status"></span>
      </div>`;

    // ----- the list, by aisle
    const groups = {};
    onList.forEach((f) => {
      const b = buyFor(f, s);
      const tick = r.start + '|' + f.key;
      (groups[f.aisle] = groups[f.aisle] || []).push({
        tick, name: f.name, buy: b.text, note: b.note,
        why: f.times >= 2 ? `Eaten ${f.times} times, total of ${amount(f.grams, f.kind && f.kind.ml)} last week` : 'Added from “only eaten once”',
        key: f.key
      });
    });
    s.extras.forEach((x) => (groups['Your additions'] = groups['Your additions'] || []).push({ tick: 'extra|' + x.id, name: x.name, buy: '', why: 'Added by you', extraId: x.id }));
    Object.values(groups).forEach((g) => g.sort((a, b) => a.name.localeCompare(b.name)));
    current = AISLES.filter(([a]) => groups[a]).map(([a, colour]) => ({ aisle: a, colour, items: groups[a] }));
    const total = current.reduce((n, g) => n + g.items.length, 0);

    $('#sh-list').innerHTML = `
      <div class="section-head">
        <h2 id="list-h" class="card-title">Your list · <span id="sh-count"></span></h2>
        <span class="faint no-print" style="font-size:12px">Press × to take something off this week’s list</span>
      </div>
      ${total ? current.map((g) => `
        <div class="shop-aisle">
          <h3 class="shop-aisle-head"><span class="shop-dot" style="background:${g.colour}; box-shadow:0 0 8px ${g.colour}" aria-hidden="true"></span>${U.esc(g.aisle)}</h3>
          ${g.items.map((it) => `<div class="shop-item">
              <div class="shop-main">
                <span class="shop-name">${U.esc(it.name)}</span>
                <span class="shop-why">${U.esc(it.why)}${it.note ? ` · <span class="shop-note">${U.esc(it.note)}</span>` : ''}</span>
              </div>
              <span class="shop-buy mono">${U.esc(it.buy)}</span>
              ${it.extraId ? `<button type="button" class="remove-btn no-print" data-act="remove-extra" data-id="${U.esc(it.extraId)}" aria-label="Remove ${U.esc(it.name)}" title="Remove">×</button>`
                : `<button type="button" class="remove-btn no-print" data-act="remove-item" data-key="${U.esc(it.key)}" aria-label="Take ${U.esc(it.name)} off this week’s list" title="Take off this week’s list">×</button>`}
            </div>`).join('')}
        </div>`).join('')
      : `<p class="faint" style="margin:0">${foods.length ? 'Nothing was eaten twice or more last week, so the list is empty. You can add things from “Only eaten once”.' : 'There’s no food logged in the last 7 days yet. Log your meals in the Food diary and your list will build itself from them.'}</p>`}`;
    drawCount();

    // ----- most eaten
    const top = foods.slice().sort((a, b) => b.times - a.times || a.name.localeCompare(b.name)).slice(0, 5);
    const max = top.length ? top[0].times : 1;
    $('#sh-top').innerHTML = `<h2 id="top-h" class="card-title">Most eaten last week</h2>
      ${top.length ? top.map((f) => `<div class="shop-bar">
        <div class="shop-bar-head"><span>${U.esc(f.name)}</span><span class="mono muted">${f.times}×</span></div>
        <div class="bar" aria-hidden="true"><div class="fill" style="width:${Math.round(f.times / max * 100)}%; background:var(--accent); box-shadow:0 0 8px rgba(var(--accent-rgb),0.5)"></div></div>
      </div>`).join('') : '<p class="faint" style="margin:0">Nothing logged last week.</p>'}`;

    // ----- only eaten once
    const day = (d) => U.parseDate(d).toLocaleDateString('en-GB', { weekday: 'long' });
    $('#sh-once').innerHTML = `<h2 id="once-h" class="card-title">Only eaten once</h2>
      <span class="faint" style="font-size:12px">Not on the list. Add any you want again.</span>
      ${once.length ? once.map((f) => `<div class="shop-once">
        <span><span class="shop-name">${U.esc(f.name)}</span><span class="shop-why">${U.esc(f.last.meal)} on ${U.esc(day(f.last.date))}</span></span>
        <button type="button" class="btn-ghost small-add" data-act="add-once" data-key="${U.esc(f.key)}" aria-label="Add ${U.esc(f.name)} to the list">+ Add</button>
      </div>`).join('') : '<p class="faint" style="margin:0">Nothing here this week.</p>'}
      ${removed.length ? `<h3 class="shop-sub">Taken off this week</h3>
        ${removed.map((f) => `<div class="shop-once">
          <span><span class="shop-name">${U.esc(f.name)}</span><span class="shop-why">Eaten ${f.times} times last week</span></span>
          <button type="button" class="btn-ghost small-add" data-act="put-back" data-key="${U.esc(f.key)}" aria-label="Put ${U.esc(f.name)} back on the list">Put back</button>
        </div>`).join('')}` : ''}`;
  }

  // Phones can send the list straight to Messages, WhatsApp, Notes and so on.
  const canShare = () => !!navigator.share && window.matchMedia('(max-width: 700px)').matches;

  function drawCount() {
    const all = root.querySelectorAll('.shop-item').length;
    const el = $('#sh-count');
    if (el) el.textContent = `${all} item${all === 1 ? '' : 's'}`;
  }

  function listText() {
    const s = settings();
    return (current || []).map((g) => {
      const items = g.items;
      if (!items.length) return '';
      return g.aisle.toUpperCase() + '\n' + items.map((it) => `- ${it.name}${it.buy ? ` (${it.buy})` : ''}`).join('\n');
    }).filter(Boolean).join('\n\n');
  }

  function onClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const s = settings();
    const { r } = lastWeek();
    const act = btn.dataset.act;
    if (act === 'days') { s.days = Number(btn.dataset.days); Store.save(); draw(); }
    else if (act === 'add-once') { s.added.push(r.start + '|' + btn.dataset.key); Store.save(); draw(); }
    else if (act === 'remove-item') {
      const k = r.start + '|' + btn.dataset.key;
      if (s.added.includes(k)) s.added = s.added.filter((x) => x !== k);   // a one-off you added: just goes back
      else s.removed.push(k);
      Store.save(); draw();
    } else if (act === 'put-back') { s.removed = s.removed.filter((k) => k !== r.start + '|' + btn.dataset.key); Store.save(); draw(); }
    else if (act === 'remove-extra') {
      s.extras = s.extras.filter((x) => x.id !== btn.dataset.id);
      delete s.ticked['extra|' + btn.dataset.id];
      Store.save(); draw();
    } else if (act === 'print') { window.print(); }
    else if (act === 'share') { navigator.share({ title: 'Shopping list', text: listText() || 'Nothing to buy' }).catch(() => {}); }
    else if (act === 'copy') {
      const text = listText() || '(Nothing left to buy)';
      const done = () => { const m = $('#sh-msg'); m.textContent = 'List copied. Paste it into a note or message.'; m.className = 'status ok'; };
      const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { /* ignore */ }
        ta.remove();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    }
  }

  return { render, refresh: () => root && draw() };
})();
