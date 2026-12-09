// Small helpers shared by every page.
const U = {
  // Make text safe to put inside HTML (food names from the internet could contain anything).
  esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },

  // Dates are stored as 'YYYY-MM-DD' strings in your local time.
  dateStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },
  today() { return U.dateStr(new Date()); },
  parseDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  },
  addDays(str, n) {
    const d = U.parseDate(str);
    d.setDate(d.getDate() + n);
    return U.dateStr(d);
  },
  niceDate(str) {
    return U.parseDate(str).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  },

  // Numbers
  num(value) {
    const n = parseFloat(String(value).replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  },
  round1(n) { return Math.round(n * 10) / 10; },
  // Macros: one decimal under 10 g, whole numbers above.
  grams(n) { return n < 10 ? U.round1(n).toString() : Math.round(n).toString(); },
  kcal(n) { return Math.round(n).toLocaleString('en-GB'); },

  // Colour for a % of goal (used by the macro bars and later the calendar).
  pctColour(pct) {
    if (pct > 105) return 'var(--red)';
    if (pct >= 95) return 'var(--green)';
    if (pct >= 50) return 'var(--blue)';
    return 'var(--white)';
  },

  uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
};
