import { rng } from './rng.js';

const LEVELS = {
  easy: { name: '5 by 5', n: 5, fill: 0.58 },
  medium: { name: '8 by 8', n: 8, fill: 0.56 },
  hard: { name: '10 by 10', n: 10, fill: 0.55 },
  expert: { name: '12 by 12', n: 12, fill: 0.56 },
  nightmare: { name: '15 by 15', n: 15, fill: 0.53 },
};

export function clue(line) {
  const out = [];
  let run = 0;
  for (const v of line) { if (v) run++; else if (run) { out.push(run); run = 0; } }
  if (run) out.push(run);
  return out;
}

// Every way to lay a clue in a line of n cells, as bit masks.
function layouts(clues, n, cache) {
  const key = n + ':' + clues;
  if (cache.has(key)) return cache.get(key);
  const out = [];
  const place = (k, from, mask) => {
    if (k === clues.length) { out.push(mask); return; }
    const rest = clues.slice(k + 1).reduce((s, c) => s + c + 1, 0);
    for (let at = from; at + clues[k] + rest <= n; at++) place(k + 1, at + clues[k] + 1, mask | (((1 << clues[k]) - 1) << at));
  };
  place(0, 0, 0);
  cache.set(key, out);
  return out;
}

// Solves line by line only, the way a person does. True when that finishes the picture.
function lineSolves(rows, cols, n) {
  const cache = new Map(), full = (1 << n) - 1;
  const R = rows.map((c) => layouts(c, n, cache)), C = cols.map((c) => layouts(c, n, cache));
  const on = [Array(n).fill(0), Array(n).fill(0)], off = [Array(n).fill(0), Array(n).fill(0)];
  for (let changed = true; changed;) {
    changed = false;
    [R, C].forEach((set, d) => {
      for (let i = 0; i < n; i++) {
        let all = full, any = 0;
        for (const m of set[i]) if ((m & on[d][i]) === on[d][i] && !(m & off[d][i])) { all &= m; any |= m; }
        const nowOn = all & ~on[d][i], nowOff = full & ~any & ~off[d][i];
        if (!nowOn && !nowOff) continue;
        changed = true;
        on[d][i] |= all; off[d][i] |= full & ~any;
        for (let j = 0; j < n; j++) {
          if (nowOn & (1 << j)) on[1 - d][j] |= 1 << i;
          if (nowOff & (1 << j)) off[1 - d][j] |= 1 << i;
        }
      }
    });
  }
  return on[0].every((m, i) => (m | off[0][i]) === full);
}

export default {
  id: 'nonogram', kind: 'solve', levels: LEVELS, start: 'medium',
  // Pictures start mirrored, like little creatures, then get a few odd cells.
  create(seed, level) {
    const { n, fill } = LEVELS[level], r = rng('nonogram' + seed + level);
    for (;;) {
      const g = Array(n * n).fill(0), half = Math.ceil(n / 2);
      for (let y = 0; y < n; y++) for (let x = 0; x < half; x++) {
        const edge = (x === 0 ? 0.16 : 0) + (y === 0 || y === n - 1 ? 0.1 : 0);
        const v = r() < fill + 0.06 - edge ? 1 : 0;
        g[y * n + x] = v; g[y * n + n - 1 - x] = v;
      }
      for (let k = 0; k < n * n; k++) if (r() < 0.07) g[k] ^= 1;
      const rows = [], cols = [];
      for (let i = 0; i < n; i++) {
        rows.push(clue(g.slice(i * n, i * n + n)));
        cols.push(clue(Array.from({ length: n }, (_, y) => g[y * n + i])));
      }
      if (rows.some((c) => !c.length) || cols.some((c) => !c.length)) continue;
      if (lineSolves(rows, cols, n)) return { n, rows, cols, solution: g };
    }
  },
  check(p, proof) {
    return Array.isArray(proof) && proof.length === p.n * p.n && p.solution.every((v, i) => !!proof[i] === !!v);
  },
};
