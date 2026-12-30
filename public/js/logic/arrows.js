import { rng } from './rng.js';

const LEVELS = {
  easy: { name: 'Small', w: 6, h: 7 },
  medium: { name: 'Medium', w: 8, h: 10 },
  hard: { name: 'Large', w: 10, h: 13 },
  expert: { name: 'Huge', w: 13, h: 17 },
  master: { name: 'Giant', w: 15, h: 20 },
  nightmare: { name: 'Nightmare', w: 18, h: 25 },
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

// Nightmare boards: every arrow after the first is placed with something already in its way, so almost nothing can leave.
// Before one is added we check that no arrows end up waiting for each other in a circle, so a way out always exists.
function nightmare(seed) {
  const { w, h } = LEVELS.nightmare, r = rng('arrows' + seed + 'nightmare'), n = w * h, used = new Int16Array(n).fill(-1), arrows = [], over = Array.from({ length: n }, () => []), first = [], after = []; let depth = [];
  // first[i]: arrows that must leave before i. after[i]: arrows that wait for i. depth[i]: the longest wait before i can go.
  const measure = () => { depth = arrows.map(() => 0); const need = first.map((f) => f.size), q = need.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); for (const a of q) for (const b of after[a]) { depth[b] = Math.max(depth[b], depth[a] + 1); if (--need[b] === 0) q.push(b); } };
  const tail = (i, memo) => { if (memo.has(i)) return memo.get(i); let v = 0; for (const b of after[i]) v = Math.max(v, 1 + tail(b, memo)); memo.set(i, v); return v; };
  for (let miss = 0; miss < 26;) {
    const free = []; for (let i = 0; i < n; i++) if (used[i] < 0) free.push(i); if (free.length < 2) break;
    const memo = new Map(); let best = null;
    for (let k = 0; k < 90; k++) {
      const head = r.pick(free), dir = r.int(4), [dx, dy] = DIRS[dir], bx = (head % w) - dx, by = Math.floor(head / w) - dy;
      if (bx < 0 || by < 0 || bx >= w || by >= h || used[by * w + bx] >= 0) continue;
      const ray = flight({ w, h }, { dir, cells: [head] }), rayset = new Set(ray), wait = new Set(ray.map((c) => used[c]).filter((v) => v >= 0)); if (arrows.length && !wait.size) continue;
      const body = [head, by * w + bx], want = 2 + r.int(6);
      while (body.length < want) { const t = body[body.length - 1], tx = t % w, ty = Math.floor(t / w), opts = DIRS.map(([a, b]) => [tx + a, ty + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h).map(([a, b]) => b * w + a).filter((c) => used[c] < 0 && !body.includes(c) && !rayset.has(c)); if (!opts.length) break; body.push(r.pick(opts)); }
      const holds = new Set(body.flatMap((c) => over[c])), seen = new Set(wait), q = [...wait]; let loop = false;
      for (const a of q) { if (holds.has(a)) { loop = true; break; } for (const b of first[a]) if (!seen.has(b)) { seen.add(b); q.push(b); } } if (loop) continue;
      const v = Math.max(-1, ...[...wait].map((a) => depth[a])) + Math.max(-1, ...[...holds].map((a) => tail(a, memo))) + body.length * 0.35 + r() * 2; if (!best || v > best.v) best = { v, body, dir, ray, wait, holds };
    }
    if (!best) { miss++; continue; }
    miss = 0; const id = arrows.length; best.body.forEach((c) => { used[c] = id; }); best.ray.forEach((c) => over[c].push(id)); arrows.push({ dir: best.dir, cells: best.body.reverse() }); first.push(best.wait); after.push(best.holds); best.wait.forEach((a) => after[a].add(id)); best.holds.forEach((a) => first[a].add(id)); measure();
  }
  const mix = r.shuffle(arrows.map((_, i) => i)); return { w, h, arrows: mix.map((i) => arrows[i]) };
}

export default {
  id: 'arrows', kind: 'solve', levels: LEVELS, start: 'easy', path: ['easy', 'medium', 'hard', 'expert', 'master'],
  // Levels 91 to 110 are the nightmare. Every try gets a new board, so it cannot be learned by heart.
  // 101 to 110 are for players who finished the first hundred before the nightmare arrived.
  nightmare: 91, extra: 10,
  // Built backwards: each new arrow can fly out past the ones already placed, so the board always clears.
  create(seed, level) {
    if (level === 'nightmare') { const p = nightmare(seed), at = Math.max(91, Math.min(100, +(/^L(\d+)/.exec(seed)?.[1] || 91))); return { ...p, strict: true, seconds: Math.round(p.arrows.length * (1.5 - (at - 91) * 0.06)) }; }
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
