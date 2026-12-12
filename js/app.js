// Switches between the pages using the address bar (#food, #tracker, #shopping, #workouts, #weight, #measure).
(() => {
  const pages = {
    food: { el: '#view-food', render: (el) => FoodPage.render(el), refresh: () => FoodPage.refresh() },
    tracker: { el: '#view-tracker', render: (el) => TrackerPage.render(el), refresh: () => TrackerPage.refresh() },
    shopping: { el: '#view-shopping', render: (el) => ShoppingPage.render(el), refresh: () => ShoppingPage.refresh() },
    workouts: { el: '#view-workouts', render: (el) => WorkoutsPage.render(el), refresh: () => WorkoutsPage.refresh() },
    weight: { el: '#view-weight', render: (el) => WeightPage.render(el), refresh: () => WeightPage.refresh() },
    measure: { el: '#view-measure', render: (el) => MeasurePage.render(el), refresh: () => MeasurePage.refresh() }
  };
  const rendered = {};
  let current = null;
  const toTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const main = document.querySelector('.main'); if (main) main.scrollTop = 0;
  };

  function comingSoon(el, name) {
    el.innerHTML = `<div class="page-head"><h1 class="page-title">${name}</h1></div>
      <div class="card placeholder">This page arrives in the next stage of the build.</div>`;
  }

  function show() {
    // The app opens on Bodyweight unless the address already names a page.
    let key = (location.hash || '#weight').slice(1);
    if (!pages[key]) key = 'weight';
    Object.entries(pages).forEach(([k, p]) => { document.querySelector(p.el).hidden = k !== key; });
    document.querySelectorAll('.nav-link').forEach((a) => {
      const on = a.dataset.view === key;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const page = pages[key];
    const el = document.querySelector(page.el);
    if (!rendered[key]) {
      if (page.render) page.render(el);
      else comingSoon(el, el.id.replace('view-', '').replace(/^\w/, (c) => c.toUpperCase()));
      rendered[key] = true;
    } else if (page.refresh) {
      page.refresh();
    }
    // Every time you switch page, start at the top of it.
    if (key !== current) { current = key; toTop(); }
    // Live workout: show the rest timer / "workout in progress" bar on every page.
    if (typeof WorkoutsPage !== 'undefined' && WorkoutsPage.pageChanged) WorkoutsPage.pageChanged(key);
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', show);
  // Tapping the page you're already on takes you back to its top.
  document.addEventListener('click', (e) => {
    const link = e.target.closest('.nav-link');
    if (link && link.dataset.view === current) toTop();
  });

  document.getElementById('storageWarning').hidden = Store.storageOk;
  // Display size (how zoomed in the whole app is). Small is about the same as 70% browser zoom.
  function applyScale() {
    const scale = Store.data.settings.uiScale || 0.7;
    document.documentElement.style.setProperty('--ui-scale', scale);
    document.querySelectorAll('[data-scale]').forEach((b) => {
      const on = Number(b.dataset.scale) === scale;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  document.querySelectorAll('[data-scale]').forEach((b) => b.addEventListener('click', () => {
    Store.data.settings.uiScale = Number(b.dataset.scale);
    Store.save();
    applyScale();
  }));
  applyScale();

  // Settings button: opens and closes the Theme and Display size choices.
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsPanel = document.getElementById('settingsPanel');
  settingsBtn.addEventListener('click', () => {
    const open = settingsPanel.hidden;
    settingsPanel.hidden = !open;
    settingsBtn.setAttribute('aria-expanded', String(open));
  });

  // Theme: how the whole app looks. The choice is saved with the rest of your settings.
  function applyTheme() {
    const theme = Store.data.settings.theme || 'futuristic';
    if (theme === 'futuristic') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'samurai' ? '#1C1915' : '#05080D');
    document.querySelectorAll('[data-theme-pick]').forEach((b) => {
      const on = b.dataset.themePick === theme;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  document.querySelectorAll('[data-theme-pick]').forEach((b) => b.addEventListener('click', () => {
    if ((Store.data.settings.theme || 'futuristic') === b.dataset.themePick) return;
    Store.data.settings.theme = b.dataset.themePick;
    Store.save();
    try { sessionStorage.setItem('myTracker.settingsOpen', '1'); } catch (e) { /* fine without it */ }
    location.reload();   // redraw every page in the new style (your data isn't touched)
  }));
  applyTheme();
  try {
    if (sessionStorage.getItem('myTracker.settingsOpen')) {
      sessionStorage.removeItem('myTracker.settingsOpen');
      settingsPanel.hidden = false;
      settingsBtn.setAttribute('aria-expanded', 'true');
    }
  } catch (e) { /* fine without it */ }

  document.getElementById('exportBtn').addEventListener('click', () => Store.exportBackup());
  document.getElementById('importInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!confirm('Restoring a backup replaces everything currently saved in this browser. Continue?')) { e.target.value = ''; return; }
    Store.importBackup(file)
      .then(() => location.reload())
      .catch(() => alert('That file doesn’t look like a Ministry of Gains (or My Tracker) backup.'));
  });

  // Phone: the "More" button opens Save data / Restore backup above the tab bar.
  const sidebar = document.querySelector('.sidebar');
  const moreBtn = document.getElementById('moreBtn');
  const setMore = (open) => { sidebar.classList.toggle('more-open', open); moreBtn.setAttribute('aria-expanded', String(open)); };
  moreBtn.addEventListener('click', () => setMore(!sidebar.classList.contains('more-open')));
  document.querySelectorAll('.nav-link[data-view]').forEach((a) => a.addEventListener('click', () => setMore(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMore(false); });
  document.getElementById('exportBtn').addEventListener('click', () => setMore(false));

  // When the app is online (not opened from a file), keep a copy so it opens without signal.
  let swError = '';
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js')
      .then(() => drawInstallCheck())
      .catch((err) => { swError = String(err && err.message || err); drawInstallCheck(); }));
  }

  // Phone: "Install check" (under More) shows what the browser thinks of the app,
  // and an "Install app" button when the browser offers one.
  let installEvent = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; drawInstallCheck(); });
  window.addEventListener('appinstalled', () => { installEvent = null; drawInstallCheck(); });
  document.getElementById('installBtn').addEventListener('click', () => {
    if (!installEvent) return;
    installEvent.prompt();
    installEvent.userChoice.finally(() => { installEvent = null; drawInstallCheck(); });
  });
  async function drawInstallCheck() {
    const rows = [];
    const ok = (good, text, detail) => rows.push(`<li class="${good ? 'ok' : 'bad'}"><span aria-hidden="true">${good ? '✓' : '✗'}</span> ${text}${detail ? ` <span class="faint">(${U.esc(detail)})</span>` : ''}</li>`);
    ok(location.protocol === 'https:', 'Secure web address (https)');
    let manifest = null;
    try { const r = await fetch('manifest.json', { cache: 'no-store' }); manifest = r.ok ? await r.json() : null; } catch (err) { /* offline or missing */ }
    ok(!!manifest, 'Install settings found', manifest ? `start ${manifest.start_url}, ${manifest.display}` : 'manifest.json not loading');
    let icon = false;
    try { const r = await fetch('icons/icon-512.png', { cache: 'no-store' }); icon = r.ok && (r.headers.get('content-type') || '').includes('png'); } catch (err) { /* ignore */ }
    ok(icon, 'App icon found');
    let sw = 'not supported';
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      sw = swError ? 'failed: ' + swError : !reg ? 'not set up yet' : reg.active ? (navigator.serviceWorker.controller ? 'working' : 'ready (reopen the app)') : 'starting…';
    }
    ok(sw === 'working' || sw.startsWith('ready'), 'Offline copy', sw);
    ok(!!installEvent, 'Browser offering to install', installEvent ? 'tap Install app above' : 'not offered yet');
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    ok(standalone, 'Opened as an app', standalone ? 'full screen' : 'browser tab');
    document.getElementById('installList').innerHTML = rows.join('');
    document.getElementById('installBtn').hidden = !installEvent;
  }
  moreBtn.addEventListener('click', () => drawInstallCheck());
  drawInstallCheck();

  // "Check for updates" (under More). The app always opens the copy saved on the device;
  // only this button downloads a newer version.
  const updateBtn = document.getElementById('updateBtn');
  const updateNote = document.getElementById('updateNote');
  async function showVersion() {
    try {
      const r = await fetch('version.json');
      const v = r.ok ? (await r.json()).version : null;
      if (v) updateNote.textContent = `Using version ${v}, saved on this device. Updates only download when you press below.`;
    } catch (err) { /* opened from a file */ }
  }
  function askWorker(msg) {
    return new Promise((resolve, reject) => {
      const ch = new MessageChannel();
      const timer = setTimeout(() => reject(new Error('no answer')), 60000);
      ch.port1.onmessage = (e) => { clearTimeout(timer); resolve(e.data); };
      navigator.serviceWorker.controller.postMessage(msg, [ch.port2]);
    });
  }
  updateBtn.addEventListener('click', async () => {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) { location.reload(); return; }
    if (!navigator.onLine) { updateNote.textContent = 'You\u2019re offline. Connect to the internet and try again.'; return; }
    updateBtn.disabled = true; updateBtn.textContent = 'Checking…';
    try {
      const res = await askWorker({ type: 'check-update' });
      if (res.status === 'updated') {
        updateNote.textContent = `Updated to version ${res.version}. Reloading…`;
        setTimeout(() => location.reload(), 600);
        return;
      }
      updateNote.textContent = res.status === 'current'
        ? `You\u2019re up to date (version ${res.version}).`
        : 'Couldn\u2019t update just now, so nothing changed. Try again in a few minutes.';
    } catch (err) {
      updateNote.textContent = 'Couldn\u2019t update just now, so nothing changed. Try again in a few minutes.';
    }
    updateBtn.disabled = false; updateBtn.textContent = 'Check for updates';
  });
  moreBtn.addEventListener('click', showVersion);
  document.getElementById('settingsBtn').addEventListener('click', showVersion);
  showVersion();

  // Ask the phone to keep this app's saved data, so Android doesn't clear it to free up space.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  show();
})();
