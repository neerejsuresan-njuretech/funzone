import { rng } from './rng.js';

const LEVELS = {
  easy: { name: 'Small', w: 6, h: 7 },
  medium: { name: 'Medium', w: 8, h: 10 },
  hard: { name: 'Large', w: 10, h: 13 },
  expert: { name: 'Huge', w: 13, h: 17 },
  master: { name: 'Giant', w: 15, h: 20 },
};
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Cells between an arrow's head and the edge of the board.
export function flight(p, arrow) {
  const [dx, dy] = DIRS[arrow.dir], head = arrow.cells[arrow.cells.length - 1], out = [];
  let x = (head % p.w) + dx, y = Math.floor(head / p.w) + dy;
  while (x >= 0 && y >= 0 && x < p.w && y < p.h) { out.push(y * p.w + x); x += dx; y += dy; }
  return out;
}

export function blocker(p, gone, id) {
  const at = new Map();
  p.arrows.forEach((a, k) => { if (!gone.has(k)) a.cells.forEach((c) => at.set(c, k)); });
  for (const c of flight(p, p.arrows[id])) if (at.has(c)) return at.get(c);
  return -1;
}

export default {
  id: 'arrows', kind: 'solve', levels: LEVELS, start: 'easy',
  // Built backwards: each new arrow can fly out past the ones already placed, so the board always clears.
  create(seed, level) {
    const { w, h } = LEVELS[level], r = rng('arrows' + seed + level), n = w * h;
    let best = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      const used = new Uint8Array(n), arrows = [];
      let filled = 0;
      const cx = (w - 1) / 2, cy = (h - 1) / 2;
      for (let miss = 0; miss < 260 && filled < n;) {
        const free = [...Array(n).keys()].filter((i) => !used[i]);
        // Start near the middle more often, so the edges stay open for later arrows.
        const tries = [r.pick(free), r.pick(free), r.pick(free)];
        const far = (i) => Math.abs((i % w) - cx) / w + Math.abs(Math.floor(i / w) - cy) / h;
        const head = miss % 3 === 2 ? tries[0] : tries.sort((a, b) => far(a) - far(b))[0];
        const dir = r.int(4), arrow = { dir, cells: [head] };
        const ray = flight({ w, h }, arrow), rayset = new Set(ray);
        if (ray.some((c) => used[c])) { miss++; continue; }
        const [dx, dy] = DIRS[dir];
        const bx = (head % w) - dx, by = Math.floor(head / w) - dy;
        if (bx < 0 || by < 0 || bx >= w || by >= h || used[by * w + bx]) { miss++; continue; }
        const body = [head, by * w + bx], want = 2 + r.int(level === 'easy' ? 3 : 6);
        while (body.length < want) {
          const tail = body[body.length - 1], tx = tail % w, ty = Math.floor(tail / w);
          const opts = DIRS.map(([a, b]) => [tx + a, ty + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h)
            .map(([a, b]) => b * w + a).filter((c) => !used[c] && !body.includes(c) && !rayset.has(c));
          if (!opts.length) break;
          body.push(r.pick(opts));
        }
        body.forEach((c) => { used[c] = 1; });
        filled += body.length;
        arrows.push({ dir, cells: body.reverse() });
        miss = 0;
      }
      if (!best || filled > best.filled) best = { filled, arrows };
    }
    return { w, h, arrows: r.shuffle(best.arrows) };
  },
  check(p, proof) {
    if (!Array.isArray(proof) || proof.length !== p.arrows.length) return false;
    const gone = new Set();
    for (const id of proof) {
      if (!Number.isInteger(id) || !p.arrows[id] || gone.has(id) || blocker(p, gone, id) >= 0) return false;
      gone.add(id);
    }
    return true;
  },
};
