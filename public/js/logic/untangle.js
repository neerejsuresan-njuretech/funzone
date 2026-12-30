import { rng } from './rng.js';

const LEVELS = {
  easy: { name: '7 knots', n: 7 },
  medium: { name: '10 knots', n: 10 },
  hard: { name: '14 knots', n: 14 },
  expert: { name: '18 knots', n: 18 },
  master: { name: '24 knots', n: 24 },
  nightmare: { name: '34 knots', n: 34 },
};
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export function cross(a, b, c, d) {
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
export function crossings(edges, pos) {
  const bad = new Set();
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const [a, b] = edges[i], [c, d] = edges[j];
    if (a === c || a === d || b === c || b === d) continue;
    if (cross(pos[a], pos[b], pos[c], pos[d])) { bad.add(i); bad.add(j); }
  }
  return bad;
}

export default {
  id: 'untangle', kind: 'solve', levels: LEVELS, start: 'easy',
  create(seed, level) {
    const { n } = LEVELS[level], r = rng('untangle' + seed + level);
    for (;;) {
      const home = [];
      for (let guard = 0; home.length < n && guard < 4000; guard++) {
        const p = [0.06 + r() * 0.88, 0.06 + r() * 0.88];
        if (home.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.62 / Math.sqrt(n))) home.push(p);
      }
      if (home.length < n) continue;
      const all = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) all.push([a, b, Math.hypot(home[a][0] - home[b][0], home[a][1] - home[b][1])]);
      all.sort((x, y) => x[2] - y[2]);
      const edges = [], deg = Array(n).fill(0);
      for (const [a, b] of all) {
        if (deg[a] >= 4 || deg[b] >= 4 || edges.length >= Math.round(n * 1.6)) continue;
        if (edges.some(([c, d]) => a !== c && a !== d && b !== c && b !== d && cross(home[a], home[b], home[c], home[d]))) continue;
        edges.push([a, b]); deg[a]++; deg[b]++;
      }
      if (deg.some((d) => d < 2)) continue;
      const order = r.shuffle([...Array(n).keys()]);
      const pos = Array(n);
      order.forEach((k, i) => { const t = (i / n) * Math.PI * 2 - Math.PI / 2; pos[k] = [0.5 + 0.42 * Math.cos(t), 0.5 + 0.42 * Math.sin(t)]; });
      if (crossings(edges, pos).size >= Math.min(edges.length - 2, n)) return { n, edges, pos, home };
    }
  },
  check(p, proof) {
    if (!Array.isArray(proof) || proof.length !== p.n) return false;
    if (!proof.every((q) => Array.isArray(q) && q.every((v) => v >= 0 && v <= 1))) return false;
    for (let a = 0; a < p.n; a++) for (let b = a + 1; b < p.n; b++) if (Math.hypot(proof[a][0] - proof[b][0], proof[a][1] - proof[b][1]) < 0.01) return false;
    return crossings(p.edges, proof).size === 0;
  },
};
