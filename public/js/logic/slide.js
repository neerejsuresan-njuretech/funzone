import { rng } from './rng.js';

const LEVELS = {
  easy: { name: '3 by 3', n: 3 },
  medium: { name: '4 by 4', n: 4 },
  hard: { name: '5 by 5', n: 5 },
  expert: { name: '6 by 6', n: 6 },
  nightmare: { name: '8 by 8', n: 8 },
};

// Tapping any tile in line with the gap slides the whole run towards it.
export function slide(cells, w, tap) {
  if (!Number.isInteger(tap) || tap < 0 || tap >= cells.length) return null;
  const gap = cells.indexOf(0), out = cells.slice();
  const same = Math.floor(gap / w) === Math.floor(tap / w) ? Math.sign(tap - gap) : gap % w === tap % w ? Math.sign(tap - gap) * w : 0;
  if (!same || tap === gap) return null;
  for (let i = gap; i !== tap; i += same) out[i] = out[i + same];
  out[tap] = 0;
  return out;
}

export const solved = (cells) => cells.every((v, i) => v === (i + 1) % cells.length);

export default {
  id: 'slide', kind: 'solve', levels: LEVELS, start: 'medium',
  create(seed, level) {
    const { n } = LEVELS[level], r = rng('slide' + seed + level);
    let cells = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
    let prev = -1;
    for (let k = 0; k < n * n * 25 || solved(cells); k++) {
      const gap = cells.indexOf(0), x = gap % n, y = Math.floor(gap / n), opts = [];
      if (x) opts.push(gap - 1);
      if (x < n - 1) opts.push(gap + 1);
      if (y) opts.push(gap - n);
      if (y < n - 1) opts.push(gap + n);
      const to = r.pick(opts.filter((o) => o !== prev));
      prev = gap;
      cells = slide(cells, n, to);
    }
    return { n, cells };
  },
  check(p, proof) {
    if (!Array.isArray(proof) || proof.length > 20000) return false;
    let cells = p.cells;
    for (const tap of proof) { cells = slide(cells, p.n, tap); if (!cells) return false; }
    return solved(cells);
  },
};
