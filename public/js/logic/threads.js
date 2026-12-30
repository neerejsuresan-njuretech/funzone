import { rng } from './rng.js';

const LEVELS = {
  easy: { name: '5 by 5', n: 5, pairs: 4 },
  medium: { name: '6 by 6', n: 6, pairs: 5 },
  hard: { name: '7 by 7', n: 7, pairs: 7 },
  expert: { name: '8 by 8', n: 8, pairs: 8 },
  master: { name: '9 by 9', n: 9, pairs: 10 },
  nightmare: { name: '11 by 11', n: 11, pairs: 12 },
};
export const touching = (n, a, b) => Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;

export default {
  id: 'threads', kind: 'solve', levels: LEVELS, start: 'easy',
  // One path through every cell, shaken up, then cut into threads. That cut is always a solution.
  create(seed, level) {
    const { n, pairs } = LEVELS[level], r = rng('threads' + seed + level);
    for (;;) {
      let path = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) path.push(y * n + (y % 2 ? n - 1 - x : x));
      for (let k = 0; k < n * n * 14; k++) {
        if (r() < 0.5) path.reverse();
        const end = path[0], opts = path.filter((c, i) => i > 1 && touching(n, end, c));
        if (!opts.length) continue;
        const j = path.indexOf(r.pick(opts));
        path = path.slice(0, j).reverse().concat(path.slice(j));
      }
      const min = 3, cuts = [];
      let spare = n * n - pairs * min;
      const extra = Array(pairs).fill(0);
      while (spare-- > 0) extra[r.int(pairs)]++;
      let at = 0;
      for (const e of extra) { cuts.push(path.slice(at, at + min + e)); at += min + e; }
      if (cuts.some((c) => touching(n, c[0], c[c.length - 1]))) continue;
      if (cuts.some((c) => c.length > n * n * 0.42)) continue;
      return { n, pins: cuts.map((c) => [c[0], c[c.length - 1]]), solution: cuts };
    }
  },
  check(p, proof) {
    if (!Array.isArray(proof) || proof.length !== p.pins.length) return false;
    const seen = new Set();
    for (let k = 0; k < proof.length; k++) {
      const t = proof[k], [a, b] = p.pins[k];
      if (!Array.isArray(t) || t.length < 2) return false;
      const ends = [t[0], t[t.length - 1]];
      if (!(ends[0] === a && ends[1] === b) && !(ends[0] === b && ends[1] === a)) return false;
      for (let i = 0; i < t.length; i++) {
        if (!Number.isInteger(t[i]) || t[i] < 0 || t[i] >= p.n * p.n || seen.has(t[i])) return false;
        if (i && !touching(p.n, t[i], t[i - 1])) return false;
        seen.add(t[i]);
      }
    }
    return seen.size === p.n * p.n;
  },
};
