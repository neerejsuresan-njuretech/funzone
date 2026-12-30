// How two copies of a player's progress are joined. The site and the server use the same rules, so nothing gets worse:
// the fastest time, the highest score and every finished level are kept, whichever device they came from.
import { RULES } from './index.js';
import { stage, stageCount } from './stages.js';
import { isBadge } from './badges.js';

const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const lowWins = (id) => RULES[id].kind === 'solve';
const pick = (id, a, b) => (a == null ? b : b == null ? a : lowWins(id) ? Math.min(a, b) : Math.max(a, b));
const number = (id, v) => Number.isInteger(v) && v >= (lowWins(id) ? 1 : 0) && v <= (lowWins(id) ? 1e9 : 1e6);
export const isGame = (id) => typeof id === 'string' && Object.hasOwn(RULES, id);

// Drops anything that could not have come from a real game.
export function clean(p) {
  const out = { best: {}, stages: {}, daily: {}, badges: {} };
  for (const [k, v] of Object.entries(plain(p?.badges))) if (isBadge(k) && Number.isInteger(v) && v > 0 && v < 10000) out.badges[k] = v;
  for (const [k, v] of Object.entries(plain(p?.best))) { const [id, level] = k.split(':'); if (isGame(id) && Object.hasOwn(RULES[id].levels, level) && number(id, v)) out.best[k] = v; }
  for (const [id, l] of Object.entries(plain(p?.stages))) {
    if (!isGame(id)) continue; const total = stageCount(id), ok = {};
    for (const [n, v] of Object.entries(plain(l))) if (/^[1-9]\d{0,2}$/.test(n) && +n <= total && number(id, v) && (lowWins(id) || v >= stage(id, +n).goal)) ok[n] = v;
    if (Object.keys(ok).length) out.stages[id] = ok;
  }
  const d = plain(p?.daily);
  if (/^20\d\d-\d\d-\d\d$/.test(d.day)) out.daily = { day: d.day, done: Object.fromEntries(Object.entries(plain(d.done)).filter(([id, v]) => isGame(id) && number(id, v))) };
  return out;
}
export function join(a, b) {
  const best = { ...a.best }, stages = { ...a.stages };
  for (const [k, v] of Object.entries(b.best)) best[k] = pick(k.split(':')[0], best[k], v);
  for (const [id, l] of Object.entries(b.stages)) { stages[id] = { ...stages[id] }; for (const [n, v] of Object.entries(l)) stages[id][n] = pick(id, stages[id][n], v); }
  let daily = a.daily;
  if (b.daily.day && (!daily.day || b.daily.day > daily.day)) daily = b.daily;
  else if (b.daily.day && b.daily.day === daily.day) { const done = { ...daily.done }; for (const [id, v] of Object.entries(b.daily.done)) done[id] = pick(id, done[id], v); daily = { day: daily.day, done }; }
  const badges = { ...a.badges }; for (const [k, v] of Object.entries(b.badges || {})) badges[k] = Math.max(badges[k] || 0, v);
  return { best, stages, daily, badges };
}
