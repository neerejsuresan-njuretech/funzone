// Quick-play games. Each one reports its score with ctx.score() and, when playing alone, ends with ctx.over().
import { h, canvas, frames, icon, calm } from '../lib/dom.js';
import { rng } from '../logic/rng.js';

const K = '#241a3d', W = '#fff', R = '#f0442f', Y = '#ffc21f', T = '#0b9c8a', B = '#2f6fed', P = '#ff86ab', V = '#7a4fe0', O = '#ff8a3c', G = '#5fbf4a';
export const PACE = { easy: 0.8, medium: 1, hard: 1.28, expert: 1.55 };
export const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
export const slab = (c, x, y, w, ht, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, ht, r); c.fill(); };
export const say = (c, str, x, y, size, f = K, a = 'center') => { c.font = `800 ${size}px "Baloo Chettan 2", sans-serif`; c.textAlign = a; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(str, x, y); };
// Little "+12" labels that float up and fade.
export const floats = () => { let list = []; return { add: (x, y, str, f = K) => list.push({ x, y, str, f, t: 0 }), draw(c, dt) { list = list.filter((q) => (q.t += dt) < 42); for (const q of list) { c.globalAlpha = 1 - q.t / 42; say(c, q.str, q.x, q.y - q.t * 0.7, 18, q.f); } c.globalAlpha = 1; } }; };

/* ---------- Fruit Slice ---------- */
const FRUIT = [
  { r: 25, skin: O, flesh: '#ffd27a', pit: '#fff3dc' }, { r: 31, skin: '#3f9a3a', flesh: '#ff5a4a', pit: K, seeds: true }, { r: 22, skin: V, flesh: '#f6b3d0', pit: '#8d3b6d' },
  { r: 24, skin: '#a9cf3f', flesh: '#f1f7c6', pit: '#dbe88d' }, { r: 24, skin: R, flesh: '#fff0d6', pit: '#c98a4a' },
];
export function slice(root, ctx) {
  const WD = 320, HT = 420, cv = canvas(WD, HT), c = cv.ctx, r = rng('slice' + ctx.seed), pace = PACE[ctx.level], fl = floats();
  root.append(cv.el);
  let things = [], bits = [], drops = [], trail = [], down = false, score = 0, combo = 0, t = 0, next = 20, wave = 0, shake = 0;
  const spawn = () => {
    wave++;
    const n = 1 + Math.min(4, r.int(2 + Math.floor(wave / 5)));
    for (let i = 0; i < n; i++) {
      const bomb = wave > 3 && r() < 0.13 + Math.min(0.12, wave * 0.003), x = 45 + r() * (WD - 90), f = FRUIT[r.int(FRUIT.length)];
      things.push({ x, y: HT + 30 + i * 26, vx: (WD / 2 - x) * 0.008 + (r() - 0.5) * 1.6, vy: -(10.4 + r() * 2.2), a: r() * 6, va: (r() - 0.5) * 0.12, bomb, f, r: bomb ? 21 : f.r });
    }
    next = (58 + r() * 34 - Math.min(26, wave)) / pace;
  };
  const cutLine = (a, b) => {
    for (const q of things) {
      if (q.cut) continue;
      const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L));
      if (Math.hypot(q.x - a.x - dx * u, q.y - a.y - dy * u) > q.r * 0.86) continue;
      q.cut = true;
      if (q.bomb) { score = Math.max(0, score - 10); combo = 0; shake = 18; ctx.sfx('boom'); ctx.buzz(90); fl.add(q.x, q.y, '-10', R); for (let i = 0; i < 16; i++) bits.push({ x: q.x, y: q.y, vx: Math.cos(i) * 5, vy: Math.sin(i) * 5, t: 0, f: i % 2 ? Y : R }); } else {
        combo++; score += 3; ctx.sfx('cut');
        const ang = Math.atan2(dy, dx);
        for (const side of [-1, 1]) drops.push({ x: q.x, y: q.y, vx: q.vx + Math.cos(ang + (side * Math.PI) / 2) * 1.8, vy: q.vy * 0.5 + Math.sin(ang + (side * Math.PI) / 2) * 1.8, a: ang, side, f: q.f, va: side * 0.05 });
        for (let i = 0; i < 7; i++) bits.push({ x: q.x, y: q.y, vx: (Math.random() - 0.5) * 7, vy: (Math.random() - 0.7) * 6, t: 0, f: q.f.flesh });
        if (combo >= 3) { score += combo; fl.add(q.x, q.y - 20, `${combo} in one! +${combo + 3}`, W); } else fl.add(q.x, q.y - 10, '+3', W);
      }
      ctx.score(score);
    }
  };
  const move = (e) => { if (!down) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const a = cv.at(q), last = trail[trail.length - 1]; if (last) cutLine(last, a); trail.push({ ...a, t: 0 }); } };
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); down = true; combo = 0; cv.el.setPointerCapture(e.pointerId); trail = [{ ...cv.at(e), t: 0 }]; });
  cv.el.addEventListener('pointermove', move);
  const up = () => { down = false; combo = 0; }; cv.el.addEventListener('pointerup', up); cv.el.addEventListener('pointercancel', up);
  const fruit = (q, half) => {
    const { f } = q; c.save(); c.translate(q.x, q.y); c.rotate(q.a);
    if (half) { c.beginPath(); c.arc(0, 0, f.r, half > 0 ? 0 : Math.PI, half > 0 ? Math.PI : Math.PI * 2); c.closePath(); c.fillStyle = f.skin; c.fill(); c.beginPath(); c.arc(0, half * 2, f.r - 4, half > 0 ? 0 : Math.PI, half > 0 ? Math.PI : Math.PI * 2); c.closePath(); c.fillStyle = f.flesh; c.fill(); if (f.seeds) for (const x of [-12, 0, 12]) disc(c, x, half * 11, 2, f.pit); else disc(c, 0, half * 5, 5, f.pit); }
    else { disc(c, 0, 0, f.r, f.skin); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-f.r * 0.35, -f.r * 0.4, f.r * 0.28, f.r * 0.16, -0.6, 0, 7); c.fill(); if (f.seeds) { c.strokeStyle = '#2b7430'; c.lineWidth = 4; for (const x of [-0.5, 0, 0.5]) { c.beginPath(); c.ellipse(0, 0, Math.abs(x) * f.r + 1, f.r - 2, 0, x < 0 ? 1.57 : -1.57, x < 0 ? 4.71 : 1.57); c.stroke(); } } slab(c, -2, -f.r - 5, 4, 8, 2, '#5b3b1f'); }
    c.restore();
  };
  const stop = frames((dt) => {
    t += dt; next -= dt; if (next <= 0) spawn();
    const g = 0.19 * pace, k = Math.sqrt(pace);
    c.fillStyle = '#6a3f8f'; c.fillRect(0, 0, WD, HT);
    c.save(); if (shake > 0) { shake -= dt; if (!calm()) c.translate(Math.sin(t * 2) * 4, 0); }
    c.fillStyle = '#7a4da3'; for (let i = 0; i < 6; i++) c.fillRect(0, i * 72 + 34, WD, 34);
    drops = drops.filter((q) => q.y < HT + 60); for (const q of drops) { q.vy += g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; fruit(q, q.side); }
    things = things.filter((q) => !q.cut && !(q.vy > 0 && q.y > HT + 40));
    for (const q of things) {
      q.vy += g * dt; q.x += q.vx * dt; q.y += q.vy * k * dt; q.a += q.va * dt;
      if (!q.bomb) fruit(q); else { c.save(); c.translate(q.x, q.y); c.rotate(q.a); slab(c, -13, -20, 26, 40, 6, R); slab(c, -13, -8, 26, 7, 0, Y); slab(c, -13, 6, 26, 7, 0, Y); c.strokeStyle = W; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(4, -30, 11, -28); c.stroke(); disc(c, 12, -28, 4 + Math.sin(t) * 1.5, Y); c.restore(); }
    }
    bits = bits.filter((q) => (q.t += dt) < 34); for (const q of bits) { q.vy += 0.25 * dt; q.x += q.vx * dt; q.y += q.vy * dt; disc(c, q.x, q.y, 4 * (1 - q.t / 34), q.f); }
    trail.forEach((q) => { q.t += dt; }); trail = trail.filter((q) => q.t < 9);
    c.lineCap = 'round'; c.strokeStyle = W;
    for (let i = 1; i < trail.length; i++) { c.lineWidth = 9 * (1 - trail[i].t / 9); c.beginPath(); c.moveTo(trail[i - 1].x, trail[i - 1].y); c.lineTo(trail[i].x, trail[i].y); c.stroke(); }
    fl.draw(c, dt); c.restore();
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score };
}

/* ---------- Bead String ---------- */
export function beads(root, ctx) {
  const N = 6, M = 7, U = 50, WD = N * U + 20, HT = M * U + 20, cv = canvas(WD, HT), c = cv.ctx, r = rng('beads' + ctx.seed), fl = floats();
  const INK = [R, B, Y, T, P].slice(0, ctx.level === 'easy' ? 4 : 5);
  root.append(cv.el);
  let grid = Array.from({ length: N * M }, () => ({ k: r.int(INK.length), dy: 0 })), chain = [], loop = false, score = 0, tip = null;
  const near = (a, b) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;
  const at = (e, wide) => { const q = cv.at(e), x = Math.floor((q.x - 10) / U), y = Math.floor((q.y - 10) / U); tip = q; if (x < 0 || y < 0 || x >= N || y >= M) return -1; return wide || Math.hypot(q.x - 10 - (x + 0.5) * U, q.y - 10 - (y + 0.5) * U) < 21 ? y * N + x : -1; };
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.el.setPointerCapture(e.pointerId); const i = at(e, true); if (i >= 0) { chain = [i]; loop = false; ctx.sfx('tap'); } });
  cv.el.addEventListener('pointermove', (e) => {
    if (!chain.length) return;
    const i = at(e); if (i < 0) return;
    const last = chain[chain.length - 1];
    if (i === last || !near(i, last) || grid[i].k !== grid[last].k) return;
    if (chain.length > 1 && i === chain[chain.length - 2]) { if (loop) loop = false; else chain.pop(); return; }
    if (loop) return;
    if (chain.includes(i)) { loop = true; ctx.sfx('good'); return; }
    chain.push(i); ctx.sfx('tap');
  });
  const up = () => {
    if (chain.length > 1) {
      const k = grid[chain[0]].k, hit = loop ? grid.map((q, i) => (q.k === k ? i : -1)).filter((i) => i >= 0) : chain, n = hit.length, got = loop ? n * (n + 1) : n * (n - 1);
      score += got; ctx.score(score); ctx.sfx(loop ? 'win' : 'pop');
      const l = chain[chain.length - 1]; fl.add(10 + ((l % N) + 0.5) * U, 10 + (Math.floor(l / N) + 0.3) * U, `+${got}`);
      const gone = new Set(hit);
      for (let x = 0; x < N; x++) {
        const col = []; for (let y = M - 1; y >= 0; y--) if (!gone.has(y * N + x)) col.push({ q: grid[y * N + x], y });
        for (let y = M - 1, j = 0; y >= 0; y--, j++) { const o = col[j]; grid[y * N + x] = o ? { k: o.q.k, dy: (o.y - y) * U + o.q.dy } : { k: r.int(INK.length), dy: -(y + 1 + j - col.length) * U - 20 }; }
      }
      if (!grid.some((q, i) => (i % N < N - 1 && grid[i + 1].k === q.k) || (i + N < N * M && grid[i + N].k === q.k))) grid = grid.map(() => ({ k: r.int(INK.length), dy: -120 }));
    }
    chain = []; loop = false;
  };
  cv.el.addEventListener('pointerup', up); cv.el.addEventListener('pointercancel', () => { chain = []; });
  const stop = frames((dt) => {
    c.clearRect(0, 0, WD, HT); slab(c, 0, 0, WD, HT, 14, '#fff7ea');
    const xy = (i) => [10 + ((i % N) + 0.5) * U, 10 + (Math.floor(i / N) + 0.5) * U];
    if (chain.length) { const f = INK[grid[chain[0]].k]; c.strokeStyle = f; c.lineWidth = 9; c.lineJoin = c.lineCap = 'round'; c.beginPath(); chain.forEach((i, k) => c[k ? 'lineTo' : 'moveTo'](...xy(i))); if (tip && !loop) c.lineTo(tip.x, tip.y); c.stroke(); if (loop) { c.globalAlpha = 0.14; c.fillStyle = f; c.fillRect(0, 0, WD, HT); c.globalAlpha = 1; } }
    grid.forEach((q, i) => { if (q.dy) { q.dy += Math.max(3, -q.dy * 0.2) * dt; if (q.dy > 0) q.dy = 0; } const [x, y] = xy(i), on = chain.includes(i) || (loop && q.k === grid[chain[0]].k); disc(c, x, y + q.dy, on ? 20 : 17, INK[q.k]); disc(c, x, y + q.dy, 5.5, '#fff7ea'); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(x - 6, y + q.dy - 9, 4.5, 2.6, -0.6, 0, 7); c.fill(); });
    fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score };
}

/* ---------- Snake ---------- */
export function snake(root, ctx) {
  const N = 15, M = 18, U = 20, cv = canvas(N * U, M * U), c = cv.ctx, fl = floats(), pace = PACE[ctx.level];
  let run = 0, body, dir, queue, food, score, best = 0, acc, dead = 0, grow, r, alive = true;
  const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  const reset = () => { r = rng('snake' + ctx.seed + run++); body = [[7, 12], [7, 13], [7, 14]]; dir = [0, -1]; queue = []; score = 0; acc = 0; dead = 0; grow = 0; place(); };
  const place = () => { do food = [r.int(N), r.int(M)]; while (body.some((b) => b[0] === food[0] && b[1] === food[1])); };
  const steer = (d) => { const last = queue[queue.length - 1] || dir; if (d[0] === -last[0] && d[1] === -last[1]) return; if (d[0] === last[0] && d[1] === last[1]) return; if (queue.length < 3) queue.push(d); };
  let from = null;
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); from = [e.clientX, e.clientY]; cv.el.setPointerCapture(e.pointerId); });
  cv.el.addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; steer(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]); from = [e.clientX, e.clientY]; });
  cv.el.addEventListener('pointerup', () => { from = null; });
  const pad = h('div.dpad', null, [['up', 'ArrowUp'], ['left', 'ArrowLeft'], ['right', 'ArrowRight'], ['down', 'ArrowDown']].map(([n, k]) => h('button.' + n, { type: 'button', 'aria-label': n, onpointerdown: (e) => { e.preventDefault(); steer(DIR[k]); } }, icon(n))));
  root.append(cv.el, pad);
  reset();
  const stop = frames((dt) => {
    acc += dt;
    const every = Math.max(4.5, (9.5 - body.length * 0.07) / pace);
    if (dead > 0) { dead -= dt; if (dead <= 0) { if (ctx.online) reset(); else { alive = false; ctx.over(`Your snake grew to ${body.length}.`); } } } else if (alive) while (acc >= every) {
      acc -= every;
      if (queue.length) dir = queue.shift();
      const hd = [body[0][0] + dir[0], body[0][1] + dir[1]];
      if (hd[0] < 0 || hd[1] < 0 || hd[0] >= N || hd[1] >= M || body.slice(0, -1).some((b) => b[0] === hd[0] && b[1] === hd[1])) { dead = 45; ctx.sfx('lose'); ctx.buzz(80); break; }
      body.unshift(hd);
      if (hd[0] === food[0] && hd[1] === food[1]) { const got = 5 + Math.floor(body.length / 4); score += got; best = Math.max(best, score); ctx.score(best); fl.add(hd[0] * U + 10, hd[1] * U, `+${got}`); ctx.sfx('pop'); grow = 1; place(); } else if (grow) grow--; else body.pop();
    }
    c.fillStyle = '#d8f0b8'; c.fillRect(0, 0, N * U, M * U); c.fillStyle = '#cbe8a4'; for (let i = 0; i < N * M; i++) if ((i % N + Math.floor(i / N)) % 2) c.fillRect((i % N) * U, Math.floor(i / N) * U, U, U);
    const m = (q) => [q[0] * U + U / 2, q[1] * U + U / 2];
    const [fx, fy] = m(food); disc(c, fx, fy + 1, 8, O); c.fillStyle = '#3f7d1f'; c.beginPath(); c.ellipse(fx + 4, fy - 8, 5, 2.4, -0.5, 0, 7); c.fill();
    c.strokeStyle = dead ? '#8a9a7c' : '#2c7a3f'; c.lineWidth = 15; c.lineCap = c.lineJoin = 'round'; c.beginPath(); body.forEach((b, i) => c[i ? 'lineTo' : 'moveTo'](...m(b))); c.stroke();
    c.strokeStyle = dead ? '#a8b59c' : '#58a94e'; c.lineWidth = 4; c.setLineDash([2, 9]); c.stroke(); c.setLineDash([]);
    const [hx, hy] = m(body[0]); disc(c, hx, hy, 9, dead || !alive ? '#8a9a7c' : '#2c7a3f'); for (const e of [-1, 1]) { disc(c, hx + dir[0] * 3 + dir[1] * e * 4, hy + dir[1] * 3 + dir[0] * e * 4, 2.6, W); disc(c, hx + dir[0] * 4 + dir[1] * e * 4, hy + dir[1] * 4 + dir[0] * e * 4, 1.3, K); }
    fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => best, key(e) { const d = DIR[e.key]; if (d) { steer(d); return true; } } };
}

/* ---------- Brick Breaker ---------- */
export function bricks(root, ctx) {
  const WD = 320, HT = 400, cv = canvas(WD, HT), c = cv.ctx, fl = floats(), pace = PACE[ctx.level], r = rng('bricks' + ctx.seed);
  root.append(cv.el);
  let bat = { x: 160, w: 66, to: 160, wide: 0 }, balls = [], wall = [], stars = [], stage = 0, lives = 3, score = 0, run = 0, over = false, keys = 0;
  const COL = [R, O, Y, G, T, B, V];
  const serve = () => balls.push({ x: bat.x, y: 360, vx: 0, vy: 0, held: 45 });
  const build = () => { stage++; wall = []; const rows = Math.min(7, 4 + stage); for (let y = 0; y < rows; y++) for (let x = 0; x < 8; x++) { const gone = stage > 1 && r() < 0.16; if (!gone) wall.push({ x: 8 + x * 38, y: 34 + y * 17, f: COL[y], hard: stage > 1 && y === 0 ? 2 : 1, gift: r() < 0.09 }); } };
  build(); serve();
  const aim = (e) => { bat.to = cv.at(e).x; };
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.el.setPointerCapture(e.pointerId); aim(e); balls.forEach((b) => { if (b.held) b.held = Math.min(b.held, 6); }); });
  cv.el.addEventListener('pointermove', aim);
  const stop = frames((dt) => {
    if (!over) {
      if (keys) bat.to = bat.x + keys * 9 * dt;
      bat.wide = Math.max(0, bat.wide - dt); const w = bat.w + (bat.wide ? 34 : 0);
      bat.x += (Math.max(w / 2, Math.min(WD - w / 2, bat.to)) - bat.x) * Math.min(1, 0.5 * dt);
      const speed = (4 + stage * 0.35) * pace;
      for (const b of balls) {
        if (b.held > 0) { b.held -= dt; b.x = bat.x; if (b.held <= 0) { const a = -Math.PI / 2 + (r() - 0.5) * 0.8; b.vx = Math.cos(a) * speed; b.vy = Math.sin(a) * speed; b.held = 0; } continue; }
        for (let s = 0; s < 3; s++) {
          b.x += (b.vx * dt) / 3; b.y += (b.vy * dt) / 3;
          if (b.x < 7) { b.x = 7; b.vx = Math.abs(b.vx); } if (b.x > WD - 7) { b.x = WD - 7; b.vx = -Math.abs(b.vx); } if (b.y < 7) { b.y = 7; b.vy = Math.abs(b.vy); }
          if (b.vy > 0 && b.y > 361 && b.y < 376 && Math.abs(b.x - bat.x) < w / 2 + 6) { const a = -Math.PI / 2 + ((b.x - bat.x) / (w / 2 + 6)) * 1.05; b.vx = Math.cos(a) * speed; b.vy = Math.sin(a) * speed; b.y = 361; run = 0; ctx.sfx('tap'); }
          const q = wall.find((k) => b.x > k.x - 6 && b.x < k.x + 42 && b.y > k.y - 6 && b.y < k.y + 20);
          if (q) {
            const dx = Math.min(Math.abs(b.x - q.x + 6), Math.abs(q.x + 42 - b.x)), dy = Math.min(Math.abs(b.y - q.y + 6), Math.abs(q.y + 20 - b.y));
            if (dx < dy) b.vx = b.x < q.x + 18 ? -Math.abs(b.vx) : Math.abs(b.vx); else b.vy = b.y < q.y + 7 ? -Math.abs(b.vy) : Math.abs(b.vy);
            if (--q.hard <= 0) { wall.splice(wall.indexOf(q), 1); run++; const got = 4 + Math.min(run, 12); score += got; ctx.score(score); fl.add(q.x + 18, q.y, `+${got}`, W); ctx.sfx('pop'); if (q.gift) stars.push({ x: q.x + 18, y: q.y, k: r() < 0.5 }); } else ctx.sfx('guard');
          }
        }
      }
      stars = stars.filter((s) => { s.y += 1.9 * dt; if (s.y > 358 && s.y < 380 && Math.abs(s.x - bat.x) < w / 2 + 10) { ctx.sfx('good'); if (s.k) bat.wide = 700; else balls.push({ x: bat.x, y: 350, vx: 1.6 * pace, vy: -speed, held: 0 }); return false; } return s.y < HT + 20; });
      balls = balls.filter((b) => b.y < HT + 10);
      if (!balls.length) { ctx.sfx('lose'); run = 0; if (!ctx.online) lives--; if (lives > 0) { serve(); if (ctx.online) balls[0].held = 110; } else { over = true; ctx.over(`You reached wall ${stage}.`); } }
      if (!wall.length && !over) { score += 50; ctx.score(score); ctx.sfx('win'); balls = []; stars = []; build(); serve(); }
    }
    c.fillStyle = '#33265e'; c.fillRect(0, 0, WD, HT);
    wall.forEach((q) => { slab(c, q.x, q.y, 36, 14, 4, q.f); if (q.hard > 1) { c.strokeStyle = W; c.lineWidth = 2; c.strokeRect(q.x + 4, q.y + 4, 28, 6); } });
    stars.forEach((s) => { disc(c, s.x, s.y, 9, s.k ? Y : P); say(c, s.k ? '↔' : '+', s.x, s.y + 1, 13); });
    const w = bat.w + (bat.wide ? 34 : 0); slab(c, bat.x - w / 2, 368, w, 11, 5.5, W); balls.forEach((b) => disc(c, b.x, b.y, 7, Y));
    if (!ctx.online) for (let i = 0; i < lives; i++) disc(c, 14 + i * 16, 15, 5, Y); say(c, `Wall ${stage}`, WD - 10, 16, 14, '#cfc2f5', 'right');
    fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score, key(e, down) { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { keys = down ? d : keys === d ? 0 : keys; return true; } } };
}

/* ---------- Stack Up ---------- */
export function stack(root, ctx) {
  const WD = 300, HT = 400, BH = 24, cv = canvas(WD, HT), c = cv.ctx, fl = floats(), pace = PACE[ctx.level];
  root.append(cv.el);
  const INK = [V, B, T, G, Y, O, R, P];
  let tower, cur, cam = 0, falls = [], best = 0, perfect = 0, over = false, wait = 0, t = 0, run = 0;
  const reset = () => { tower = [{ x: 90, w: 120 }]; perfect = 0; falls = []; run++; next(); };
  const next = () => { const top = tower[tower.length - 1], left = tower.length % 2; cur = { x: left ? -top.w * 0.4 : WD - top.w * 0.6, w: top.w, d: left ? 1 : -1 }; };
  reset();
  const drop = () => {
    if (over || wait > 0) return;
    const top = tower[tower.length - 1], off = cur.x - top.x, y = tower.length * BH;
    if (Math.abs(off) >= top.w) { falls.push({ x: cur.x, w: cur.w, y, vy: 0, f: INK[tower.length % 8] }); ctx.sfx('lose'); ctx.buzz(60); wait = 50; cur = null; return; }
    if (Math.abs(off) < 5) { perfect++; ctx.sfx('good'); fl.add(top.x + top.w / 2, HT - 110, perfect > 1 ? `Perfect ${perfect} in a row` : 'Perfect'); const w = perfect >= 3 ? Math.min(120, top.w + 8) : top.w; tower.push({ x: top.x - (w - top.w) / 2, w }); } else {
      perfect = 0; ctx.sfx('slide'); const x = Math.max(cur.x, top.x), w = top.w - Math.abs(off); tower.push({ x, w }); falls.push({ x: off > 0 ? top.x + top.w : cur.x, w: Math.abs(off), y, vy: 0, f: INK[(tower.length - 1) % 8] });
    }
    best = Math.max(best, tower.length - 1); ctx.score(best); next();
  };
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
  const stop = frames((dt) => {
    t += dt;
    if (cur) { cur.x += cur.d * (2.1 + Math.min(3.4, tower.length * 0.07)) * pace * dt; if (cur.x < -cur.w * 0.55) cur.d = 1; if (cur.x > WD - cur.w * 0.45) cur.d = -1; }
    if (wait > 0) { wait -= dt; if (wait <= 0) { if (ctx.online) reset(); else { over = true; ctx.over(`Your tower had ${tower.length - 1} blocks.`); } } }
    const goal = Math.max(0, tower.length * BH - 190); cam += (goal - cam) * Math.min(1, 0.12 * dt);
    const Yo = (y) => HT - 40 - y + cam;
    c.fillStyle = '#d5f3ef'; c.fillRect(0, 0, WD, HT); for (let i = 0; i < 4; i++) { c.fillStyle = ['#c2ece6', '#b4e5de', '#c2ece6', '#b4e5de'][i]; const y = Yo(i * 110 + Math.floor(cam / 440) * 440); c.fillRect(0, y - 110, WD, 55); }
    c.fillStyle = '#4e8f88'; c.fillRect(0, Yo(0) + BH - 24, WD, 100);
    tower.forEach((b, i) => { const y = Yo(i * BH) - BH; if (y < HT + 30) { slab(c, b.x, y, b.w, BH, 3, INK[i % 8]); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(b.x + 3, y + 3, b.w - 6, 4); } });
    if (cur) { const y = Yo(tower.length * BH) - BH; slab(c, cur.x, y, cur.w, BH, 3, INK[tower.length % 8]); }
    falls = falls.filter((q) => q.y > cam - 80); for (const q of falls) { q.vy += 0.5 * dt; q.y -= q.vy * dt; slab(c, q.x, Yo(q.y) - BH, q.w, BH, 3, q.f); }
    fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => best, key(e, down) { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { if (down && !e.repeat) drop(); return true; } } };
}

/* ---------- Block Fit ---------- */
const SHAPES = ['1', '11', '1/1', '111', '1/1/1', '1111', '1/1/1/1', '11/11', '11/10', '11/01', '10/11', '01/11', '111/100', '111/001', '100/111', '001/111', '111/111/111', '010/111', '111/010', '110/011', '011/110', '11111'].map((q) => q.split('/').flatMap((row, y) => [...row].map((v, x) => (v === '1' ? [x, y] : null)).filter(Boolean)));
export function blocks(root, ctx) {
  const N = 8, U = 36, PAD = 6, WD = N * U + PAD * 2, HT = WD + 108, cv = canvas(WD, HT), c = cv.ctx, r = rng('blocks' + ctx.seed), fl = floats(), INK = [R, B, T, Y, V, O, P];
  root.append(cv.el);
  let grid = Array(64).fill(-1), tray = [], drag = null, score = 0, chain = 0, over = false, flash = [];
  const deal = () => { tray = [0, 1, 2].map(() => ({ s: SHAPES[r.int(SHAPES.length)], k: r.int(7) })); };
  const fits = (s, gx, gy, g = grid) => s.every(([x, y]) => gx + x >= 0 && gy + y >= 0 && gx + x < N && gy + y < N && g[(gy + y) * N + gx + x] < 0);
  const any = () => tray.some((p) => p && grid.some((_, i) => fits(p.s, i % N, Math.floor(i / N))));
  deal();
  const size = (s) => [Math.max(...s.map((q) => q[0])) + 1, Math.max(...s.map((q) => q[1])) + 1];
  const spot = () => { if (!drag) return null; const [w, ht] = size(drag.p.s), gx = Math.round((drag.x - (w * U) / 2 - PAD) / U), gy = Math.round((drag.y - ht * U - 26 - PAD) / U); return fits(drag.p.s, gx, gy) ? [gx, gy] : null; };
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); const q = cv.at(e); if (over || q.y < WD) return; const i = Math.min(2, Math.floor(q.x / (WD / 3))); if (!tray[i]) return; cv.el.setPointerCapture(e.pointerId); drag = { i, p: tray[i], ...q }; ctx.sfx('tap'); });
  cv.el.addEventListener('pointermove', (e) => { if (drag) Object.assign(drag, cv.at(e)); });
  const up = () => {
    if (!drag) return;
    const s = spot(), d = drag; drag = null;
    if (!s) return;
    d.p.s.forEach(([x, y]) => { grid[(s[1] + y) * N + s[0] + x] = d.p.k; }); tray[d.i] = null; score += d.p.s.length;
    const rows = [...Array(N).keys()].filter((y) => grid.slice(y * N, y * N + N).every((v) => v >= 0)), cols = [...Array(N).keys()].filter((x) => Array.from({ length: N }, (_, y) => grid[y * N + x]).every((v) => v >= 0)), n = rows.length + cols.length;
    if (n) { chain++; const got = 10 * n * n + (chain > 1 ? 5 * chain : 0); score += got; const hit = new Set(); rows.forEach((y) => { for (let x = 0; x < N; x++) hit.add(y * N + x); }); cols.forEach((x) => { for (let y = 0; y < N; y++) hit.add(y * N + x); }); hit.forEach((i) => { flash.push({ i, k: grid[i], t: 0 }); grid[i] = -1; }); fl.add(d.x, Math.max(40, d.y - 90), `+${got}`); ctx.sfx(n > 1 ? 'win' : 'good'); } else { chain = 0; ctx.sfx('slide'); }
    if (tray.every((p) => !p)) deal();
    ctx.score(score);
    if (!any()) { if (ctx.online) { ctx.note('No room left, so here is a clean board.'); setTimeout(() => { grid = Array(64).fill(-1); deal(); }, 700); } else { over = true; ctx.over('None of the pieces fit any more.'); } }
  };
  cv.el.addEventListener('pointerup', up); cv.el.addEventListener('pointercancel', () => { drag = null; });
  const block = (x, y, u, f) => { slab(c, x + 1, y + 1, u - 2, u - 2, u * 0.18, f); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + u * 0.2, y + u * 0.14, u * 0.6, u * 0.1); };
  const stop = frames((dt) => {
    c.clearRect(0, 0, WD, HT); slab(c, 0, 0, WD, WD, 10, '#fff1dc');
    for (let i = 0; i < 64; i++) { const x = PAD + (i % N) * U, y = PAD + Math.floor(i / N) * U; if (grid[i] >= 0) block(x, y, U, INK[grid[i]]); else slab(c, x + 1, y + 1, U - 2, U - 2, 6, '#f9dfba'); }
    const s = spot(); if (s) drag.p.s.forEach(([x, y]) => { c.globalAlpha = 0.45; slab(c, PAD + (s[0] + x) * U + 1, PAD + (s[1] + y) * U + 1, U - 2, U - 2, 6, INK[drag.p.k]); c.globalAlpha = 1; });
    flash = flash.filter((q) => (q.t += dt) < 16); for (const q of flash) { c.globalAlpha = 1 - q.t / 16; block(PAD + (q.i % N) * U, PAD + Math.floor(q.i / N) * U, U, INK[q.k]); c.globalAlpha = 1; }
    tray.forEach((p, i) => { const x0 = (WD / 3) * i + 4; slab(c, x0, WD + 8, WD / 3 - 8, 96, 10, 'rgba(255,255,255,.42)'); if (!p || drag?.i === i) return; const [w, ht] = size(p.s), u = Math.min(20, 84 / Math.max(w, ht)); p.s.forEach(([x, y]) => block(x0 + (WD / 3 - 8 - w * u) / 2 + x * u, WD + 8 + (96 - ht * u) / 2 + y * u, u, INK[p.k])); });
    if (drag) { const [w, ht] = size(drag.p.s); drag.p.s.forEach(([x, y]) => block(drag.x - (w * U) / 2 + x * U, drag.y - ht * U - 26 + y * U, U, INK[drag.p.k])); }
    fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score };
}

/* ---------- Quick Maths ---------- */
export function maths(root, ctx) {
  const r = rng('maths' + ctx.seed);
  let score = 0, run = 0, n = 0, q, held = false;
  const ask = h('div.sum', { role: 'status' }), streak = h('p.streak'), opts = Array.from({ length: 4 }, (_, i) => h('button.answer', { type: 'button', onclick: () => pick(i) }));
  root.append(h('div.mathbox', null, ask, h('div.answers', null, opts), streak));
  const make = () => {
    n++; const hard = { easy: 0, medium: 1, hard: 2, expert: 4 }[ctx.level], up = Math.floor(n / 8), kind = r.int(hard ? 4 : 3); let a, b, v, str;
    if (kind === 0) { a = 5 + r.int(20 + up * 12 + hard * 25); b = 3 + r.int(18 + up * 10 + hard * 20); v = a + b; str = `${a} + ${b}`; } else if (kind === 1) { b = 2 + r.int(15 + up * 8 + hard * 15); v = 2 + r.int(18 + up * 8 + hard * 12); a = v + b; str = `${a} − ${b}`; } else if (kind === 2) { a = 2 + r.int(7 + hard * 3); b = 2 + r.int(8 + hard * 2); v = a * b; str = `${a} × ${b}`; } else { b = 2 + r.int(8 + hard); v = 2 + r.int(10); a = v * b; str = `${a} ÷ ${b}`; }
    const list = new Set([v]); const near = [1, -1, 2, -2, 10, -10, b, -b, 3];
    while (list.size < 4) { const w = v + near[r.int(near.length)] * (r() < 0.8 ? 1 : 2); if (w > 0) list.add(w); }
    q = { str, v, opts: r.shuffle([...list]) };
  };
  const show = () => { ask.textContent = q.str; opts.forEach((el, i) => { el.textContent = q.opts[i]; el.className = 'answer'; }); streak.textContent = run > 1 ? `${run} in a row` : 'Pick the right answer'; };
  function pick(i) {
    if (held) return;
    if (q.opts[i] === q.v) { run++; score += 2 + Math.min(3, Math.floor(run / 4)); ctx.score(score); ctx.sfx('pop'); make(); show(); return; }
    run = 0; held = true; ctx.sfx('bad'); ctx.buzz(60); opts[i].classList.add('wrong'); opts[q.opts.indexOf(q.v)].classList.add('right'); streak.textContent = `${q.str} = ${q.v}`;
    setTimeout(() => { held = false; make(); show(); }, 1000);
  }
  make(); show();
  return { final: () => score, key(e, down) { if (/^[1-4]$/.test(e.key)) { if (down) pick(+e.key - 1); return true; } } };
}
