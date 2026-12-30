import { rng } from './rng.js';

const LEVELS = {
  easy: { name: '3 by 3', n: 3, presses: 4 },
  medium: { name: '4 by 4', n: 4, presses: 6 },
  hard: { name: '5 by 5', n: 5, presses: 10 },
  expert: { name: '6 by 6', n: 6, presses: 15 },
  master: { name: '7 by 7', n: 7, presses: 20 },
  nightmare: { name: '8 by 8', n: 8, presses: 32 },
};

export function press(lit, n, i) {
  const out = lit.slice(), x = i % n, y = Math.floor(i / n);
  const flip = (a, b) => { if (a >= 0 && b >= 0 && a < n && b < n) out[b * n + a] ^= 1; };
  flip(x, y); flip(x - 1, y); flip(x + 1, y); flip(x, y - 1); flip(x, y + 1);
  return out;
}

export default {
  id: 'lights', kind: 'solve', levels: LEVELS, start: 'easy',
  create(seed, level) {
    const { n, presses } = LEVELS[level], r = rng('lights' + seed + level);
    for (;;) {
      let lit = Array(n * n).fill(0);
      const key = r.shuffle([...Array(n * n).keys()]).slice(0, presses);
      for (const i of key) lit = press(lit, n, i);
      if (lit.filter(Boolean).length >= n) return { n, lit, key };
    }
  },
  check(p, proof) {
    if (!Array.isArray(proof) || proof.length > 5000) return false;
    let lit = p.lit;
    for (const i of proof) { if (!Number.isInteger(i) || i < 0 || i >= p.n * p.n) return false; lit = press(lit, p.n, i); }
    return lit.every((v) => !v);
  },
};
