// Makes the Car Park boards: node tools/car-parks.mjs [how many per level] [level ...] > part.json
import { rng } from '../public/js/logic/rng.js';
import { parking, nexts, spot, drive, freed } from '../public/js/logic/more.js';
const N = 6;
  // Tries random car parks and starts from a position that needs the right number of moves.
  function make(seed, level) {
    const L = parking.levels[level], r = rng('parking' + seed + level); let best = null;
    for (let t = 0; t < 40 && !(best && best.d >= L.lo && best.d <= L.hi && t > 0); t++) {
      let cars = [[r.int(3), 2, 2, 1]]; const taken = new Set([12 + cars[0][0], 13 + cars[0][0]]);
      for (let k = 0; k < 90 && cars.length < L.cars; k++) {
        const s = r() < 0.45 ? 1 : 0, l = r() < 0.68 ? 2 : 3, x = r.int(s ? N - l + 1 : N), y = r.int(s ? N : N - l + 1); if (s && y === 2) continue;
        const c = Array.from({ length: l }, (_, j) => (s ? y * N + x + j : (y + j) * N + x)); if (c.some((q) => taken.has(q))) continue;
        c.forEach((q) => taken.add(q)); cars.push([x, y, l, s]);
      }
      const seen = new Map([[spot(cars), 0]]), all = [cars], links = [];
      for (let i = 0; i < all.length; i++) links[i] = nexts(all[i]).map((m) => { const n = drive(all[i], ...m), k = spot(n); if (!seen.has(k)) { if (all.length >= 5000) return -1; seen.set(k, all.length); all.push(n); } return seen.get(k); }).filter((v) => v >= 0);
      const dist = all.map((s) => (freed(s) ? 0 : -1)), q = all.map((_, i) => i).filter((i) => !dist[i]);
      for (const i of q) for (const j of links[i]) if (dist[j] < 0) { dist[j] = dist[i] + 1; q.push(j); }
      const far = q.length ? dist[q[q.length - 1]] : 0, d = Math.min(far, L.lo + r.int(Math.min(4, L.hi - L.lo + 1)));
      if (!d || (best && best.d >= d)) continue;
      best = { d, cars: all[r.pick(q.filter((i) => dist[i] === d))] };
    }
    return { cars: best.cars, moves: best.d };
  }
const want = Number(process.argv[2] || 60), out = {};
for (const level of process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(parking.levels)) {
  const L = parking.levels[level], set = new Set();
  for (let k = 0; set.size < want && k < 900; k++) { const p = make('bank' + k, level); if (p.moves >= L.lo && p.moves <= L.hi) set.add(p.moves + ' ' + p.cars.map((c) => c.join('')).join(' ')); }
  out[level] = [...set].sort((a, b) => parseInt(a) - parseInt(b));
}
console.log(JSON.stringify(out));
