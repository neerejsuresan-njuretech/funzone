// Pallanguzhi and Sea Battle (turn by turn) and Sumo Push (real time).
import { rng } from './rng.js';
const need = (ok, why) => { if (!ok) throw new Error(why || 'That move is not allowed'); };
const base = (first) => ({ n: 2, turn: first % 2, out: [false, false], over: false, winners: [], scores: [0, 0], moves: 0 });
const settle = (s) => { const [a, b] = s.scores; s.over = true; s.winners = a === b ? [0, 1] : [a > b ? 0 : 1]; return s; };

/* ---------- Pallanguzhi ---------- */
// Pits 0 to 6 belong to player 0, 7 to 13 to player 1, and seeds travel in that order.
function sow(pits, from) {
  const p = pits.slice(), last = []; let at = from, got = 0;
  for (let lap = 0; lap < 60; lap++) {
    let hand = p[at]; p[at] = 0;
    while (hand--) { at = (at + 1) % 14; p[at]++; last.push(at); }
    const next = (at + 1) % 14;
    if (p[next]) { at = next; continue; }
    const win = (at + 2) % 14; got = p[win]; p[win] = 0; return { p, got, win: got ? win : -1, end: at };
  }
  return { p, got, win: -1, end: at };
}
const mine = (p) => (p ? [7, 8, 9, 10, 11, 12, 13] : [0, 1, 2, 3, 4, 5, 6]);
export const pallanguzhi = {
  id: 'pallanguzhi', kind: 'turns', min: 2, max: 2, start: 'classic', levels: { short: { name: '4 seeds a pit', seeds: 4 }, classic: { name: '5 seeds a pit', seeds: 5 }, long: { name: '6 seeds a pit', seeds: 6 } },
  init(seed, n, level, first = 0) { return { ...base(first), pits: Array(14).fill(this.levels[level].seeds), from: -1, end: -1, win: -1, got: 0 }; },
  move(state, p, mv) {
    const s = structuredClone(state); need(!s.over && s.turn === p && mine(p).includes(mv), 'Pick one of your own pits'); need(s.pits[mv] > 0, 'That pit is empty');
    const r = sow(s.pits, mv); Object.assign(s, { pits: r.p, from: mv, end: r.end, win: r.win, got: r.got }); s.scores[p] += r.got; s.moves++; s.turn = 1 - p;
    if (!mine(1 - p).some((i) => s.pits[i]) || s.moves >= 160) { [0, 1].forEach((q) => mine(q).forEach((i) => { s.scores[q] += s.pits[i]; s.pits[i] = 0; })); return settle(s); }
    return s;
  },
  ai(s, p, skill) {
    const opts = mine(p).filter((i) => s.pits[i]); if (skill === 0 && Math.random() < 0.5) return opts[Math.floor(Math.random() * opts.length)];
    const go = (pits, who, d, lead, lo, hi) => {
      const ms = mine(who).filter((i) => pits[i]); if (!d || !ms.length) return lead; let best = who === p ? -1e9 : 1e9;
      for (const m of ms) { const r = sow(pits, m), v = go(r.p, 1 - who, d - 1, lead + (who === p ? r.got : -r.got), lo, hi); if (who === p) { best = Math.max(best, v); lo = Math.max(lo, v); } else { best = Math.min(best, v); hi = Math.min(hi, v); } if (lo >= hi) break; }
      return best;
    };
    return opts.map((m) => { const r = sow(s.pits, m); return [m, go(r.p, 1 - p, [0, 1, 4][skill], r.got, -1e9, 1e9) + Math.random() * 0.5]; }).sort((a, b) => b[1] - a[1])[0][0];
  },
};

/* ---------- Sea Battle ---------- */
export const sea = {
  id: 'sea', kind: 'turns', min: 2, max: 2, start: 'small', secret: true, levels: { small: { name: '8 by 8, four ships', w: 8, ships: [4, 3, 3, 2] }, large: { name: '10 by 10, five ships', w: 10, ships: [5, 4, 3, 3, 2] } },
  init(seed, n, level, first = 0) {
    const { w, ships } = this.levels[level], r = rng('sea' + seed);
    const fleet = () => { const used = new Set(); return ships.map((l) => { for (;;) { const s = r() < 0.5, x = r.int(s ? w - l + 1 : w), y = r.int(s ? w : w - l + 1), c = Array.from({ length: l }, (_, i) => (s ? y * w + x + i : (y + i) * w + x)); if (c.some((q) => used.has(q))) continue; c.forEach((q) => [q, q % w ? q - 1 : q, q % w < w - 1 ? q + 1 : q, q - w, q + w].forEach((z) => used.add(z))); return c; } }); };
    // shots[i] are the shots fired at player i: 0 none, 1 splash, 2 hit, 3 sunk.
    return { ...base(first), w, ships, fleet: [fleet(), fleet()], shots: [Array(w * w).fill(0), Array(w * w).fill(0)], last: -1, at: -1, sunk: 0 };
  },
  move(state, p, mv) {
    const s = structuredClone(state), foe = 1 - p, sh = s.shots[foe]; need(!s.over && s.turn === p && Number.isInteger(mv) && sh[mv] === 0, 'You have already fired there');
    s.moves++; s.last = mv; s.at = foe; s.sunk = 0; const ship = s.fleet[foe].find((c) => c.includes(mv));
    if (!ship) { sh[mv] = 1; s.turn = foe; return s; }
    sh[mv] = 2; if (ship.every((c) => sh[c] >= 2)) { ship.forEach((c) => { sh[c] = 3; }); s.sunk = ship.length; s.scores[p]++; }
    if (s.scores[p] === s.ships.length) { s.over = true; s.winners = [p]; }
    return s;
  },
  // You see your own ships; the other fleet stays hidden until the end.
  view(s, seat = -1) { return s.over ? s : { ...s, fleet: s.fleet.map((f, i) => (i === seat ? f : null)) }; },
  ai(s, p, skill) {
    const w = s.w, sh = s.shots[1 - p], free = sh.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0), any = (l) => l[Math.floor(Math.random() * l.length)];
    const hot = sh.map((v, i) => (v === 2 ? i : -1)).filter((i) => i >= 0), nb = (c) => [c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w].filter((i) => i >= 0 && i < w * w);
    if (hot.length && !(skill === 0 && Math.random() < 0.5)) {
      if (hot.length > 1) { const d = Math.abs(hot[1] - hot[0]) >= w ? w : 1, ends = [hot[0] - d, hot[hot.length - 1] + d].filter((c) => sh[c] === 0 && (d === w || Math.floor(c / w) === Math.floor(hot[0] / w))); if (ends.length) return any(ends); }
      const o = hot.flatMap(nb).filter((c) => sh[c] === 0); if (o.length) return any(o);
    }
    if (skill < 2) return any(free);
    // Hard: fire where the most ship positions are still possible.
    const heat = Array(w * w).fill(0); for (const l of s.ships) for (let c = 0; c < w * w; c++) for (const d of [1, w]) { if (d === 1 ? (c % w) + l > w : Math.floor(c / w) + l > w) continue; const q = Array.from({ length: l }, (_, i) => c + i * d); if (q.every((i) => !sh[i])) q.forEach((i) => heat[i]++); }
    const top = Math.max(...free.map((i) => heat[i])); return any(free.filter((i) => heat[i] === top));
  },
};

/* ---------- Sumo Push ---------- */
export const PIT = { w: 320, r: 20 };
const r1 = (v) => Math.round(v * 10) / 10, num = (v) => (Number.isFinite(v) ? v : 0), lerp = (a, b, t) => a + (b - a) * t;
export const sumo = {
  id: 'sumo', kind: 'live', min: 2, max: 4, start: 'three', levels: { three: { name: 'First to 3 rounds', need: 3 }, five: { name: 'First to 5 rounds', need: 5 }, eight: { name: 'First to 8 rounds', need: 8 } }, blank: { x: 0, y: 0 },
  init(seed, n, level) { const s = { n, need: this.levels[level].need, scores: Array(n).fill(0), out: Array(n).fill(false), over: false, winners: [], round: 0, hits: 0 }; this.reset(s); return s; },
  reset(s) { s.round++; s.t = 0; s.phase = 'ready'; s.last = -1; s.R = 145; s.p = Array.from({ length: s.n }, (_, i) => { const a = Math.PI / 2 + (i / s.n) * Math.PI * 2; return { x: 160 + Math.cos(a) * 88, y: 160 + Math.sin(a) * 88, vx: 0, vy: 0, on: !s.out[i] }; }); },
  clean(i) { const x = num(i.x), y = num(i.y), d = Math.max(1, Math.hypot(x, y)); return { x: x / d, y: y / d }; },
  step(s, inputs) {
    if (s.over) return; s.t++;
    if (s.phase === 'ready') { if (s.t > 75) { s.phase = 'go'; s.t = 0; } return; }
    if (s.phase === 'end') { if (s.t > 90) { const top = Math.max(...s.scores); if (top >= s.need) { s.over = true; s.winners = s.scores.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0); } else this.reset(s); } return; }
    if (s.t > 420) s.R = Math.max(12, s.R - 0.09);
    s.p.forEach((q, i) => { if (s.out[i]) q.on = false; if (!q.on) return; const a = inputs[i] || this.blank; q.vx = (q.vx + a.x * 0.17) * 0.965; q.vy = (q.vy + a.y * 0.17) * 0.965; q.x += q.vx; q.y += q.vy; });
    for (let i = 0; i < s.n; i++) for (let j = i + 1; j < s.n; j++) { const a = s.p[i], b = s.p[j]; if (!a.on || !b.on) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.1; if (d >= PIT.r * 2) continue; const nx = dx / d, ny = dy / d, m = (PIT.r * 2 - d) / 2, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; a.x -= nx * m; a.y -= ny * m; b.x += nx * m; b.y += ny * m; if (rel > 0) { const k = rel * 0.98 + 0.5; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; s.hits++; } }
    s.p.forEach((q) => { if (q.on && Math.hypot(q.x - 160, q.y - 160) > s.R) q.on = false; });
    const alive = s.p.map((q, i) => (q.on ? i : -1)).filter((i) => i >= 0);
    if (alive.length <= 1) { s.last = alive[0] ?? -1; if (alive.length) s.scores[alive[0]]++; s.phase = 'end'; s.t = 0; }
  },
  view(s) { return { ...s, R: r1(s.R), p: s.p.map((q) => ({ x: r1(q.x), y: r1(q.y), vx: r1(q.vx), vy: r1(q.vy), on: q.on })) }; },
  mix(a, b, t) { return a.round !== b.round ? b : { ...b, R: lerp(a.R, b.R, t), p: b.p.map((q, i) => ({ ...q, x: lerp(a.p[i].x, q.x, t), y: lerp(a.p[i].y, q.y, t) })) }; },
  ai(s, p, skill, m) {
    m.n = (m.n || 0) + 1; if (m.n % [22, 12, 5][skill] !== 1 && m.i) return m.i;
    const me = s.p[p], foes = s.p.filter((q, i) => i !== p && q.on), cx = 160 - me.x, cy = 160 - me.y, d = Math.hypot(cx, cy);
    const f = foes.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0], e = [0.9, 0.4, 0.1][skill];
    let x = cx, y = cy; if (f && d < s.R * 0.68) { x = f.x + f.vx * 4 - me.x; y = f.y + f.vy * 4 - me.y; }
    const k = Math.hypot(x, y) || 1; return (m.i = { x: x / k + (Math.random() - 0.5) * e, y: y / k + (Math.random() - 0.5) * e });
  },
};
