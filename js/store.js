// Everything you enter is kept in the browser's local storage under one key.
// Use "Download backup" in the sidebar to keep a copy as a file.
const Store = (() => {
  const KEY = 'myTracker.data.v1';

  const defaults = () => ({
    version: 1,
    settings: {
      goals: { kcal: 2200, protein: 150, carbs: 250, fat: 70 },
      heightCm: 180,
      uiScale: 0.7,
      theme: 'futuristic',  // how the app looks: 'futuristic' or 'samurai'
      sex: null             // 'male' or 'female', only used for the body-fat estimate on Measurements
    },
    foods: [],      // your saved foods (from online search, your own, or edited built-ins)
    foodLog: {},    // { 'YYYY-MM-DD': [ { id, meal, name, grams, per100: {kcal, protein, carbs, fat} } ] }
    foodUses: {},   // { foodId: number of times added } so your usual foods come first in search
    weights: [],    // [ { date, kg } ]
    measurements: [],  // [ { date, chest, biceps, waist, thigh, calf, forearm } ] in cm (any can be missing)
    workouts: [],   // [ { id, name, date, items: [ { kind: 'strength', name, sets: [{kg, reps}] } | { kind: 'cardio', name, mins, km } ] } ]
    workoutDraft: null,  // the workout you're part-way through logging
    routines: [],        // [ { id, name, items: [ { name, sets } ] } ]  saved routines, e.g. Push
    liveWorkout: null,   // the workout happening right now (live mode), saved after every change
    shopping: { days: 7, round: true, ticked: {}, extras: [], added: [] }  // shopping list choices and ticks
  });

  let data = defaults();
  let storageOk = true;

  function merge(saved) {
    const base = defaults();
    if (!saved || typeof saved !== 'object') return base;
    return {
      ...base,
      ...saved,
      settings: {
        ...base.settings,
        ...(saved.settings || {}),
        goals: { ...base.settings.goals, ...((saved.settings || {}).goals || {}) }
      }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      data = merge(raw ? JSON.parse(raw) : null);
      // Check we can actually write.
      localStorage.setItem(KEY + '.test', '1');
      localStorage.removeItem(KEY + '.test');
    } catch (e) {
      storageOk = false;
      data = defaults();
    }
  }

  function save() {
    if (!storageOk) return;
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { storageOk = false; }
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ministry-of-gains-backup-${U.today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function importBackup(file) {
    return file.text().then((text) => {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !parsed.settings) throw new Error('not a backup');
      data = merge(parsed);
      save();
    });
  }

  load();

  return {
    get data() { return data; },
    get storageOk() { return storageOk; },
    save, exportBackup, importBackup
  };
})();
