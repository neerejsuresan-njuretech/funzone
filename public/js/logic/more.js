// More puzzles: Maze, One Line, Car Park, Ring Tower, Peg Jump, Suns and Moons.
import { rng } from './rng.js';
import { PARKS } from './car-parks.js';
const ints = (a, max) => Array.isArray(a) && a.length <= 6000 && a.every((v) => Number.isInteger(v) && v >= 0 && v < max);
const pairs = (a) => Array.isArray(a) && a.length <= 4000 && a.every((m) => Array.isArray(m) && m.length === 2 && m.every(Number.isInteger));
const STEP = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];

/* ---------- Maze ---------- */
// Cells joined to c. Open sides are bits: 1 up, 2 right, 4 down, 8 left.
export const doors = (p, c) => STEP.filter((s) => p.open[c] & s[2]).map(([dx, dy]) => c + dx + dy * p.w);
export function route(p, from, to) {
  const back = new Map([[from, -1]]), q = [from];
  for (const c of q) { if (c === to) break; for (const d of doors(p, c)) if (!back.has(d)) { back.set(d, c); q.push(d); } }
  const out = []; for (let c = to; c !== -1 && c !== undefined; c = back.get(c)) out.unshift(c);
  return out;
}
export const maze = {
  id: 'maze', kind: 'solve', start: 'easy',
  levels: { easy: { name: 'Small', w: 9, h: 11 }, medium: { name: 'Medium', w: 13, h: 16 }, hard: { name: 'Large', w: 17, h: 21 }, expert: { name: 'Huge', w: 22, h: 28 }, nightmare: { name: 'Nightmare', w: 29, h: 38 } },
  create(seed, level) {
    const { w, h } = this.levels[level], r = rng('maze' + seed + level), open = Array(w * h).fill(0), stack = [0], seen = new Set([0]);
    while (stack.length) {
      const k = r() < 0.9 ? stack.length - 1 : r.int(stack.length), c = stack[k], x = c % w, y = Math.floor(c / w);
      const to = STEP.filter(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < w && y + dy < h && !seen.has(c + dx + dy * w));
      if (!to.length) { stack.splice(k, 1); continue; }
      const [dx, dy, a, b] = r.pick(to), d = c + dx + dy * w;
      open[c] |= a; open[d] |= b; seen.add(d); stack.push(d);
    }
    const p = { w, h, open, from: 0, to: w * h - 1 };
    return { ...p, solution: route(p, p.from, p.to) };
  },
  check(p, a) { return ints(a, p.w * p.h) && a[0] === p.from && a[a.length - 1] === p.to && a.every((c, i) => !i || doors(p, a[i - 1]).includes(c)); },
};

/* ---------- One Line ---------- */
const beside = (w, a, b) => Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) === 1;
export const oneline = {
  id: 'oneline', kind: 'solve', start: 'easy', beside,
  levels: { easy: { name: 'Small', w: 5, h: 5, len: 17 }, medium: { name: 'Medium', w: 6, h: 6, len: 28 }, hard: { name: 'Large', w: 7, h: 8, len: 44 }, expert: { name: 'Huge', w: 8, h: 10, len: 64 }, nightmare: { name: 'Nightmare', w: 10, h: 13, len: 112 } },
  create(seed, level) {
    const { w, h, len } = this.levels[level], r = rng('oneline' + seed + level);
    let path = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) path.push(y * w + (y % 2 ? w - 1 - x : x));
    for (let k = 0; k < w * h * 14; k++) {
      if (r() < 0.5) path.reverse();
      const opts = path.filter((c, i) => i > 1 && beside(w, path[0], c)); if (!opts.length) continue;
      const j = path.indexOf(r.pick(opts)); path = path.slice(0, j).reverse().concat(path.slice(j));
    }
    const at = r.int(w * h - len + 1), solution = path.slice(at, at + len);
    return { w, h, start: solution[0], cells: solution.slice().sort((a, b) => a - b), solution };
  },
  check(p, a) { return ints(a, p.w * p.h) && a.length === p.cells.length && a[0] === p.start && new Set(a).size === a.length && a.every((c, i) => p.cells.includes(c) && (!i || beside(p.w, a[i - 1], c))); },
};

/* ---------- Car Park ---------- */
// cars: [x, y, length, 1 if it drives sideways]. Car 0 has to reach the right edge.
const N = 6;
export function room(cars, i) {
  const taken = new Set(); cars.forEach(([x, y, l, s], k) => { if (k !== i) for (let j = 0; j < l; j++) taken.add(s ? y * N + x + j : (y + j) * N + x); });
  const [x, y, l, s] = cars[i], at = s ? x : y, cell = (v) => (s ? y * N + v : v * N + x);
  let lo = 0, hi = 0;
  while (at + lo - 1 >= 0 && !taken.has(cell(at + lo - 1))) lo--;
  while (at + l + hi < N && !taken.has(cell(at + l + hi))) hi++;
  return [lo, hi];
}
export const drive = (cars, i, d) => cars.map((c, k) => (k !== i ? c : c[3] ? [c[0] + d, c[1], c[2], 1] : [c[0], c[1] + d, c[2], 0]));
export const freed = (cars) => cars[0][0] === N - 2;
export const nexts = (cars) => cars.flatMap((_, i) => { const [lo, hi] = room(cars, i), out = []; for (let d = lo; d <= hi; d++) if (d) out.push([i, d]); return out; });
export const spot = (cars) => cars.map((c) => (c[3] ? c[0] : c[1])).join('');
export function parkHint(cars) {
  const seen = new Set([spot(cars)]), q = [[cars, null]];
  for (const [s, first] of q) { if (freed(s)) return first; for (const m of nexts(s)) { const t = drive(s, ...m), k = spot(t); if (!seen.has(k)) { seen.add(k); q.push([t, first || m]); } } }
  return null;
}
export const parking = {
  id: 'parking', kind: 'solve', start: 'easy',
  levels: { easy: { name: 'Easy', cars: 7, lo: 3, hi: 7 }, medium: { name: 'Medium', cars: 9, lo: 8, hi: 12 }, hard: { name: 'Hard', cars: 11, lo: 13, hi: 18 }, expert: { name: 'Expert', cars: 12, lo: 17, hi: 40 }, nightmare: { name: 'Nightmare', cars: 13, lo: 26, hi: 60 } },
  // Boards come from a bank made by tools/car-parks.mjs, because finding good ones takes seconds.
  create(seed, level) {
    const list = PARKS[level], n = /^L(\d+)$/.exec(seed), [moves, ...cars] = list[n ? (level === 'nightmare' ? n[1] - 91 : +n[1]) % list.length : rng('parking' + seed + level).int(list.length)].split(' ');
    return { moves: +moves, cars: cars.map((c) => [...c].map(Number)) };
  },
  check(p, a) {
    if (!pairs(a)) return false; let cars = p.cars;
    for (const [i, d] of a) { if (!cars[i]) return false; const [lo, hi] = room(cars, i); if (d < lo || d > hi) return false; cars = drive(cars, i, d); }
    return freed(cars);
  },
};

/* ---------- Ring Tower ---------- */
export const lift = (pegs, a, b) => { const f = pegs[a], t = pegs[b]; if (!f?.length || !t || a === b || t[t.length - 1] < f[f.length - 1]) return null; const o = pegs.map((q) => q.slice()); o[b].push(o[a].pop()); return o; };
// The next best move towards every ring on the last peg.
export function ringHint(pegs, n) {
  const where = (d) => pegs.findIndex((q) => q.includes(d)); let goal = 2, move = null;
  for (let d = n; d >= 1; d--) { const at = where(d); if (at !== goal) { move = [at, goal]; goal = 3 - at - goal; } }
  return move;
}
export const rings = {
  id: 'rings', kind: 'solve', start: 'easy',
  levels: { easy: { name: '4 rings', n: 4 }, medium: { name: '5 rings', n: 5 }, hard: { name: '6 rings', n: 6 }, expert: { name: '7 rings', n: 7 }, nightmare: { name: '9 rings', n: 9 } },
  create(seed, level) { const { n } = this.levels[level], r = rng('rings' + seed + level), pegs = [[], [], []]; pegs[r.int(2)].push(n); for (let d = n - 1; d > 0; d--) pegs[r.int(3)].push(d); return { n, pegs }; },
  check(p, a) { if (!pairs(a)) return false; let q = p.pegs; for (const m of a) { q = lift(q, ...m); if (!q) return false; } return q[2].length === p.n; },
};

/* ---------- Peg Jump ---------- */
export const onBoard = (x, y) => x >= 0 && y >= 0 && x < 7 && y < 7 && ((x > 1 && x < 5) || (y > 1 && y < 5));
export function jumps(pegs) {
  const on = new Set(pegs), out = [];
  for (const c of pegs) for (const [dx, dy] of STEP) { const x = (c % 7) + dx * 2, y = Math.floor(c / 7) + dy * 2, m = c + dx + dy * 7; if (onBoard(x, y) && on.has(m) && !on.has(y * 7 + x)) out.push([c, y * 7 + x]); }
  return out;
}
export const jump = (pegs, [a, b]) => (jumps(pegs).some((m) => m[0] === a && m[1] === b) ? pegs.filter((c) => c !== a && c !== (a + b) / 2).concat(b) : null);
export const pegs = {
  id: 'pegs', kind: 'solve', start: 'easy',
  levels: { easy: { name: '6 pegs', n: 6 }, medium: { name: '10 pegs', n: 10 }, hard: { name: '15 pegs', n: 15 }, expert: { name: '21 pegs', n: 21 }, nightmare: { name: '27 pegs', n: 27 } },
  // Played backwards from one peg, so there is always a way to finish.
  create(seed, level) {
    const { n } = this.levels[level], r = rng('pegs' + seed + level);
    for (;;) {
      const on = new Set([r.pick([24, 17, 31, 23, 25])]), solution = [];
      while (on.size < n) {
        const opts = []; for (const c of on) for (const [dx, dy] of STEP) { const x = (c % 7) + dx * 2, y = Math.floor(c / 7) + dy * 2; if (onBoard(x, y) && !on.has(c + dx + dy * 7) && !on.has(y * 7 + x)) opts.push([y * 7 + x, c]); }
        if (!opts.length) break; const [a, b] = r.pick(opts); on.delete(b); on.add(a); on.add((a + b) / 2); solution.unshift([a, b]);
      }
      if (on.size === n) return { pegs: [...on].sort((a, b) => a - b), solution };
    }
  },
  check(p, a) { if (!pairs(a)) return false; let q = p.pegs; for (const m of a) { q = jump(q, m); if (!q) return false; } return q.length === 1; },
};

/* ---------- Suns and Moons ---------- */
const linesOf = (n) => Array.from({ length: n }, (_, i) => [Array.from({ length: n }, (_, j) => i * n + j), Array.from({ length: n }, (_, j) => j * n + i)]).flat();
// Squares that break a rule: three alike in a row, or too many of one kind in a line.
export function clashes(g, n) {
  const bad = new Set();
  for (const l of linesOf(n)) for (const v of [1, 2]) { const has = l.filter((c) => g[c] === v); if (has.length > n / 2) has.forEach((c) => bad.add(c)); for (let i = 2; i < n; i++) if (g[l[i]] === v && g[l[i - 1]] === v && g[l[i - 2]] === v) [i, i - 1, i - 2].forEach((j) => bad.add(l[j])); }
  return bad;
}
function logic(start, n) {
  const g = start.slice(), ls = linesOf(n);
  for (let go = true; go;) {
    go = false; const put = (c, v) => { if (!g[c]) { g[c] = v; go = true; } };
    for (const l of ls) {
      for (let i = 0; i + 2 < n; i++) { const [a, b, c] = [l[i], l[i + 1], l[i + 2]]; if (g[a] && g[a] === g[b]) put(c, 3 - g[a]); if (g[b] && g[b] === g[c]) put(a, 3 - g[b]); if (g[a] && g[a] === g[c]) put(b, 3 - g[a]); }
      for (const v of [1, 2]) if (l.filter((c) => g[c] === v).length === n / 2) l.forEach((c) => put(c, 3 - v));
    }
  }
  return g.every(Boolean);
}
export const suns = {
  id: 'suns', kind: 'solve', start: 'easy',
  levels: { easy: { name: '6 by 6', n: 6, keep: 0.42 }, medium: { name: '8 by 8', n: 8, keep: 0.36 }, hard: { name: '10 by 10', n: 10, keep: 0.3 }, expert: { name: '12 by 12', n: 12, keep: 0 }, nightmare: { name: '14 by 14', n: 14, keep: 0 } },
  create(seed, level) {
    const { n, keep } = this.levels[level], r = rng('suns' + seed + level); let g;
    const ok = (c, v) => { const x = c % n, y = Math.floor(c / n); let a = 0, b = 0; for (let i = 0; i < x; i++) a += g[y * n + i] === v; for (let i = 0; i < y; i++) b += g[i * n + x] === v; return a < n / 2 && b < n / 2 && !(x > 1 && g[c - 1] === v && g[c - 2] === v) && !(y > 1 && g[c - n] === v && g[c - 2 * n] === v); };
    if (level === 'nightmare') { // built a whole row at a time, because going square by square takes too long at this size
      const lines = []; for (let m = 0; m < 1 << n; m++) { let c = 0; for (let i = 0; i < n; i++) c += (m >> i) & 1; if (c === n / 2 && !(m & (m >> 1) & (m >> 2)) && !(~m & (~m >> 1) & (~m >> 2) & ((1 << (n - 2)) - 1))) lines.push(m); }
      for (g = null; !g;) { const got = [], count = Array(n).fill(0); for (let y = 0; y < n; y++) { let ok = -1; for (let t = 0; t < 400 && ok < 0; t++) { const m = r.pick(lines); let fine = true; for (let x = 0; x < n && fine; x++) { const v = (m >> x) & 1; if ((v ? count[x] : y - count[x]) >= n / 2 || (y > 1 && ((got[y - 1] >> x) & 1) === v && ((got[y - 2] >> x) & 1) === v)) fine = false; } if (fine) ok = m; } if (ok < 0) break; got.push(ok); for (let x = 0; x < n; x++) count[x] += (ok >> x) & 1; } if (got.length === n) g = got.flatMap((m) => Array.from({ length: n }, (_, x) => ((m >> x) & 1) + 1)); }
    } else for (let made = false; !made;) { g = Array(n * n).fill(0); let steps = 0; const go = (c) => { if (c === n * n) return true; if (++steps > 20000) return false; for (const v of r() < 0.5 ? [1, 2] : [2, 1]) if (ok(c, v)) { g[c] = v; if (go(c + 1)) return true; g[c] = 0; } return false; }; made = go(0); }
    const givens = g.slice(); let left = n * n;
    for (const c of r.shuffle([...Array(n * n).keys()])) { if (left <= n * n * keep) break; givens[c] = 0; if (logic(givens, n)) left--; else givens[c] = g[c]; }
    return { n, givens, solution: g };
  },
  check(p, a) { return Array.isArray(a) && a.length === p.n * p.n && p.solution.every((v, i) => a[i] === v); },
};
