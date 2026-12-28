// What this phone remembers: name, sound, best results and unfinished games.
const mem = new Map(), hears = [];
// Told about every change made by playing, not about changes that arrive from the account (quiet).
export const onChange = (f) => hears.push(f);
export const keys = () => { const l = new Set(mem.keys()); try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('fz-')) l.add(k.slice(3)); } } catch { /* private mode */ } return [...l]; };
export function get(key, or = null) {
  try { const v = localStorage.getItem('fz-' + key); return v == null ? (mem.has(key) ? mem.get(key) : or) : JSON.parse(v); } catch { return mem.has(key) ? mem.get(key) : or; }
}
export function set(key, value, quiet) {
  mem.set(key, value);
  try { if (value == null) localStorage.removeItem('fz-' + key); else localStorage.setItem('fz-' + key, JSON.stringify(value)); } catch { /* private mode: kept until the page closes */ }
  if (value == null) mem.delete(key);
  if (!quiet) hears.forEach((f) => f(key));
}

// A private key that lets a dropped player back into their own seat.
export function seatKey() {
  let k = get('key');
  if (!k) { k = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''); set('key', k); }
  return k;
}

// Best results. Times are better when low, scores when high.
export function record(game, level, value, low) {
  const all = get('best', {}), id = `${game}:${level}`, old = all[id];
  const better = old == null || (low ? value < old : value > old);
  if (better) { all[id] = value; set('best', all); }
  return { best: better ? value : old, isNew: better, first: old == null };
}
export const best = (game, level) => get('best', {})[`${game}:${level}`];

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
