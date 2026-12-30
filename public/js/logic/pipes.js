import { rng } from './rng.js';

const LEVELS = {
  easy: { name: '5 by 5', n: 5 },
  medium: { name: '7 by 7', n: 7 },
  hard: { name: '9 by 9', n: 9 },
  expert: { name: '11 by 11', n: 11 },
  nightmare: { name: '15 by 15', n: 15 },
};
// Openings are bits: 1 up, 2 right, 4 down, 8 left.
const STEP = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
export const turn = (m) => ((m << 1) | (m >> 3)) & 15;

// Cells joined to the tap in the middle.
export function wet(n, tiles) {
  const start = Math.floor(n / 2) * n + Math.floor(n / 2), seen = new Set([start]), stack = [start];
  while (stack.length) {
    const c = stack.pop(), x = c % n, y = Math.floor(c / n);
    for (const [dx, dy, out, back] of STEP) {
      const nx = x + dx, ny = y + dy, d = ny * n + nx;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || seen.has(d)) continue;
      if (tiles[c] & out && tiles[d] & back) { seen.add(d); stack.push(d); }
    }
  }
  return seen;
}

export default {
  id: 'pipes', kind: 'solve', levels: LEVELS, start: 'easy',
  create(seed, level) {
    const { n } = LEVELS[level], r = rng('pipes' + seed + level);
    const tiles = Array(n * n).fill(0), mid = Math.floor(n / 2) * n + Math.floor(n / 2);
    const inside = new Set([mid]), edge = [mid];
    while (edge.length) {
      const k = r() < 0.55 ? edge.length - 1 : r.int(edge.length), c = edge[k], x = c % n, y = Math.floor(c / n);
      const opts = STEP.map(([dx, dy, out, back]) => ({ nx: x + dx, ny: y + dy, out, back }))
        .filter((o) => o.nx >= 0 && o.ny >= 0 && o.nx < n && o.ny < n && !inside.has(o.ny * n + o.nx));
      if (!opts.length || (tiles[c] && [7, 11, 13, 14].includes(tiles[c]))) { edge.splice(k, 1); continue; }
      const o = r.pick(opts), d = o.ny * n + o.nx;
      tiles[c] |= o.out; tiles[d] |= o.back;
      inside.add(d); edge.push(d);
    }
    if (inside.size < n * n) return this.create(seed + '+', level);
    const mixed = tiles.map((t) => { let m = t; for (let k = r.int(4); k > 0; k--) m = turn(m); return m; });
    return wet(n, mixed).size === n * n ? this.create(seed + '+', level) : { n, mid, tiles: mixed };
  },
  check(p, proof) {
    if (!Array.isArray(proof) || proof.length !== p.n * p.n) return false;
    const same = p.tiles.every((t, i) => { let m = t; for (let k = 0; k < 4; k++) { if (m === proof[i]) return true; m = turn(m); } return false; });
    return same && wet(p.n, proof).size === p.n * p.n;
  },
};
