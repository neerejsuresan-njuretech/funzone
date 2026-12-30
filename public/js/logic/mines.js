import { rng } from './rng.js';

const LEVELS = {
  easy: { name: 'Easy', w: 8, h: 10, mines: 11 },
  medium: { name: 'Medium', w: 10, h: 14, mines: 24 },
  hard: { name: 'Hard', w: 11, h: 17, mines: 36 },
  expert: { name: 'Expert', w: 12, h: 19, mines: 45 },
  nightmare: { name: 'Nightmare', w: 13, h: 21, mines: 62 },
};

export function around(w, h, i) {
  const x = i % w, y = Math.floor(i / w), out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx);
  }
  return out;
}

// Plays the board using logic alone. Returns the cells it could not work out.
function solve(w, h, mine, nb, start, total) {
  const n = w * h, open = new Uint8Array(n), flag = new Uint8Array(n);
  const num = nb.map((list) => list.reduce((s, j) => s + mine[j], 0));
  const reveal = (i) => {
    const stack = [i];
    while (stack.length) {
      const c = stack.pop();
      if (open[c] || flag[c]) continue;
      open[c] = 1;
      if (!num[c]) for (const j of nb[c]) if (!open[j]) stack.push(j);
    }
  };
  reveal(start);
  for (let again = true; again;) {
    again = false;
    const info = [];
    for (let i = 0; i < n; i++) {
      if (!open[i] || !num[i]) continue;
      const u = nb[i].filter((j) => !open[j] && !flag[j]);
      if (!u.length) continue;
      const left = num[i] - nb[i].reduce((s, j) => s + flag[j], 0);
      if (left === 0) { u.forEach(reveal); again = true; }
      else if (left === u.length) { u.forEach((j) => { flag[j] = 1; }); again = true; }
      else info.push({ i, u, left, set: new Set(u) });
    }
    if (again) continue;
    for (const a of info) {
      for (const b of info) {
        if (a === b || a.u.length >= b.u.length) continue;
        if (Math.abs((a.i % w) - (b.i % w)) > 2 || Math.abs(Math.floor(a.i / w) - Math.floor(b.i / w)) > 2) continue;
        if (!a.u.every((j) => b.set.has(j))) continue;
        const rest = b.u.filter((j) => !a.set.has(j)), need = b.left - a.left;
        if (need === 0) { rest.forEach(reveal); again = true; }
        else if (need === rest.length) { rest.forEach((j) => { flag[j] = 1; }); again = true; }
        if (again) break;
      }
      if (again) break;
    }
    if (again) continue;
    let flags = 0; const unknown = [];
    for (let i = 0; i < n; i++) { flags += flag[i]; if (!open[i] && !flag[i]) unknown.push(i); }
    if (unknown.length && flags === total) { unknown.forEach(reveal); again = true; }
  }
  const stuck = [];
  for (let i = 0; i < n; i++) if (!open[i] && !flag[i]) stuck.push(i);
  return { stuck, open };
}

export default {
  id: 'mines', kind: 'solve', levels: LEVELS, start: 'easy',
  // Every board can be finished by logic from the opened start area, with no guessing.
  create(seed, level) {
    const { w, h, mines } = LEVELS[level], n = w * h, r = rng('mines' + seed + level);
    const nb = Array.from({ length: n }, (_, i) => around(w, h, i));
    for (let round = 0; ; round++) {
      const start = (2 + r.int(h - 4)) * w + 2 + r.int(w - 4);
      const clear = new Set([start, ...nb[start]]);
      const mine = new Uint8Array(n);
      r.shuffle([...Array(n).keys()].filter((i) => !clear.has(i))).slice(0, mines).forEach((i) => { mine[i] = 1; });
      for (let tries = 0; tries < 60; tries++) {
        const { stuck, open } = solve(w, h, mine, nb, start, mines);
        if (!stuck.length || round > (level === 'nightmare' ? 60 : 12)) {
          return { w, h, mines, start, mine: [...mine], num: nb.map((l) => l.reduce((s, j) => s + mine[j], 0)) };
        }
        // Move one mine out of the spot that forced a guess, then try again.
        const edge = stuck.filter((i) => mine[i] && nb[i].some((j) => open[j]));
        const from = r.pick(edge.length ? edge : stuck.filter((i) => mine[i]));
        const free = [...Array(n).keys()].filter((i) => !mine[i] && !clear.has(i) && !stuck.includes(i));
        const to = free.length ? r.pick(free) : from;
        mine[from] = 0; mine[to] = 1;
      }
    }
  },
  check(p, proof) {
    if (!Array.isArray(proof)) return false;
    const open = new Set(proof);
    return p.mine.every((m, i) => (m ? !open.has(i) : open.has(i)));
  },
  flood(p, open, i) {
    const stack = [i], added = [];
    while (stack.length) {
      const c = stack.pop();
      if (open.has(c) || p.mine[c]) continue;
      open.add(c); added.push(c);
      if (!p.num[c]) around(p.w, p.h, c).forEach((j) => { if (!open.has(j)) stack.push(j); });
    }
    return added;
  },
  solve(p) {
    const nb = p.mine.map((_, i) => around(p.w, p.h, i));
    return solve(p.w, p.h, p.mine, nb, p.start, p.mines).stuck.length === 0;
  },
};
