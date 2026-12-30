import { rng } from './rng.js';

export const DEPTH = 4;
const LEVELS = {
  easy: { name: '4 colours', colours: 4 },
  medium: { name: '6 colours', colours: 6 },
  hard: { name: '8 colours', colours: 8 },
  expert: { name: '10 colours', colours: 10 },
  nightmare: { name: '12 colours', colours: 12 },
};

// How many units move from tube a to tube b, or 0 when the pour is not allowed.
export function pourable(tubes, a, b) {
  const from = tubes[a], to = tubes[b];
  if (a === b || !from || !to || !from.length || to.length >= DEPTH) return 0;
  const top = from[from.length - 1];
  if (to.length && to[to.length - 1] !== top) return 0;
  let run = 0;
  while (run < from.length && from[from.length - 1 - run] === top) run++;
  return Math.min(run, DEPTH - to.length);
}

export function pour(tubes, a, b) {
  const k = pourable(tubes, a, b);
  if (!k) return null;
  const out = tubes.map((t) => t.slice());
  out[b].push(...out[a].splice(out[a].length - k, k));
  return out;
}

export const sorted = (tubes) => tubes.every((t) => !t.length || (t.length === DEPTH && t.every((c) => c === t[0])));
const uniform = (t) => t.every((c) => c === t[0]);

export function solvePath(tubes, cap = 12000) {
  const seen = new Set();
  let nodes = 0;
  const path = [];
  const walk = (s) => {
    if (sorted(s)) return true;
    const key = s.map((t) => t.join('')).sort().join('|');
    if (seen.has(key) || ++nodes > cap) return false;
    seen.add(key);
    const moves = [];
    for (let a = 0; a < s.length; a++) {
      if (!s[a].length || (s[a].length === DEPTH && uniform(s[a]))) continue;
      let usedEmpty = false;
      for (let b = 0; b < s.length; b++) {
        const k = pourable(s, a, b);
        if (!k) continue;
        if (!s[b].length) { if (usedEmpty || uniform(s[a])) continue; usedEmpty = true; }
        moves.push([a, b, (s[b].length ? 10 : 0) + (k === s[a].length ? 5 : 0) + k]);
      }
    }
    moves.sort((x, y) => y[2] - x[2]);
    for (const [a, b] of moves) { path.push([a, b]); if (walk(pour(s, a, b))) return true; path.pop(); }
    return false;
  };
  return walk(tubes) ? path : null;
}

export default {
  id: 'sort', kind: 'solve', levels: LEVELS, start: 'easy',
  create(seed, level) {
    const { colours } = LEVELS[level], r = rng('sort' + seed + level);
    for (;;) {
      const units = r.shuffle(Array.from({ length: colours * DEPTH }, (_, i) => i % colours));
      const tubes = Array.from({ length: colours }, (_, i) => units.slice(i * DEPTH, i * DEPTH + DEPTH));
      if (tubes.some(uniform)) continue;
      tubes.push([], []);
      if (solvePath(tubes)) return { colours, tubes };
    }
  },
  check(p, proof) {
    if (!Array.isArray(proof) || proof.length > 5000) return false;
    let t = p.tubes;
    for (const mv of proof) { if (!Array.isArray(mv)) return false; t = pour(t, mv[0], mv[1]); if (!t) return false; }
    return sorted(t);
  },
};
