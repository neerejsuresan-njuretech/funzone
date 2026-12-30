import { rng } from './rng.js';

const ROW = [], COL = [], BOX = [];
for (let i = 0; i < 81; i++) {
  ROW[i] = Math.floor(i / 9);
  COL[i] = i % 9;
  BOX[i] = Math.floor(ROW[i] / 3) * 3 + Math.floor(COL[i] / 3);
}
export const PEERS = Array.from({ length: 81 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => j).filter((j) => j !== i && (ROW[i] === ROW[j] || COL[i] === COL[j] || BOX[i] === BOX[j])));
const UNITS = [];
for (let u = 0; u < 9; u++) {
  UNITS.push([...Array(81).keys()].filter((i) => ROW[i] === u));
  UNITS.push([...Array(81).keys()].filter((i) => COL[i] === u));
  UNITS.push([...Array(81).keys()].filter((i) => BOX[i] === u));
}
const bits = (n) => { let c = 0; while (n) { n &= n - 1; c++; } return c; };

// Counts solutions, stopping at `limit`.
function countSolutions(grid, limit) {
  const g = grid.slice();
  const r = Array(9).fill(0), c = Array(9).fill(0), b = Array(9).fill(0);
  for (let i = 0; i < 81; i++) if (g[i]) { const m = 1 << g[i]; r[ROW[i]] |= m; c[COL[i]] |= m; b[BOX[i]] |= m; }
  let found = 0;
  const step = () => {
    let best = -1, bestMask = 0, bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const mask = 0x3fe & ~(r[ROW[i]] | c[COL[i]] | b[BOX[i]]);
      const n = bits(mask);
      if (n < bestCount) { best = i; bestMask = mask; bestCount = n; if (n <= 1) break; }
    }
    if (best < 0) { found++; return; }
    for (let v = 1; v <= 9 && found < limit; v++) {
      const m = 1 << v;
      if (!(bestMask & m)) continue;
      g[best] = v; r[ROW[best]] |= m; c[COL[best]] |= m; b[BOX[best]] |= m;
      step();
      g[best] = 0; r[ROW[best]] ^= m; c[COL[best]] ^= m; b[BOX[best]] ^= m;
    }
  };
  step();
  return found;
}

// True when the grid falls to "only one digit fits here / only one place for this digit".
function solvesBySingles(grid) {
  const g = grid.slice();
  let left = g.filter((v) => !v).length;
  const cand = (i) => { let m = 0x3fe; for (const p of PEERS[i]) m &= ~(1 << g[p]); return m; };
  while (left) {
    let moved = false;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = cand(i);
      if (bits(m) === 1) { g[i] = Math.log2(m); left--; moved = true; }
    }
    if (moved) continue;
    for (const unit of UNITS) {
      const seen = Array(10).fill(0), where = Array(10).fill(-1);
      for (const i of unit) if (!g[i]) { const m = cand(i); for (let v = 1; v <= 9; v++) if (m & (1 << v)) { seen[v]++; where[v] = i; } }
      for (let v = 1; v <= 9; v++) if (seen[v] === 1 && !g[where[v]]) { g[where[v]] = v; left--; moved = true; break; }
      if (moved) break;
    }
    if (!moved) return false;
  }
  return true;
}

function solvedGrid(r) {
  const base = (row, col) => (3 * (row % 3) + Math.floor(row / 3) + col) % 9;
  const lines = () => r.shuffle([0, 1, 2]).flatMap((g) => r.shuffle([0, 1, 2]).map((x) => g * 3 + x));
  const rows = lines(), cols = lines(), digits = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  return rows.flatMap((row) => cols.map((col) => digits[base(row, col)]));
}

const LEVELS = {
  gentle: { name: 'Gentle', givens: 50, singles: true },
  easy: { name: 'Easy', givens: 42, singles: true },
  medium: { name: 'Medium', givens: 34, singles: true },
  hard: { name: 'Hard', givens: 29, singles: false },
  expert: { name: 'Expert', givens: 24, singles: false },
  nightmare: { name: 'Nightmare', givens: 17, singles: false },
};

export default {
  id: 'sudoku', kind: 'solve', levels: LEVELS, start: 'easy',
  create(seed, level) {
    // Nightmare: of several boards with every spare digit removed, the emptiest one that simple steps cannot finish.
    if (level === 'nightmare') { let best = null; for (let k = 0; k < 5; k++) { const p = this.dig(seed + '/' + k, level); if (!solvesBySingles(p.givens) && (!best || p.givens.filter(Boolean).length < best.givens.filter(Boolean).length)) best = p; } if (best) return best; }
    return this.dig(seed, level);
  },
  dig(seed, level) {
    const r = rng('sudoku' + seed + level), L = LEVELS[level];
    const solution = solvedGrid(r), givens = solution.slice();
    let count = 81;
    for (const i of r.shuffle([...Array(81).keys()])) {
      if (count <= L.givens) break;
      const keep = givens[i];
      givens[i] = 0;
      const ok = L.singles ? solvesBySingles(givens) : countSolutions(givens, 2) === 1;
      if (ok) count--; else givens[i] = keep;
    }
    return { givens, solution };
  },
  check(p, proof) {
    return Array.isArray(proof) && proof.length === 81 && p.solution.every((v, i) => proof[i] === v);
  },
  countSolutions,
};
