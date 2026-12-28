// More quick-play games: Bubble Pop, Crab Tap, Kite Flight and Echo.
import { h, canvas, frames } from '../lib/dom.js';
import { rng } from '../logic/rng.js';
import { disc, slab, say, floats, PACE } from './arcade.js';
const K = '#241a3d', W = '#fff', R = '#f0442f', Y = '#ffc21f', T = '#0b9c8a', B = '#2f6fed', V = '#7a4fe0', O = '#ff8a3c';

/* ---------- Bubble Pop ---------- */
export function bubble(root, ctx) {
  const N = 9, D = 34, WD = N * D + D / 2 + 8, HT = 430, RH = 29, cv = canvas(WD, HT), c = cv.ctx, r = rng('bubble' + ctx.seed), fl = floats();
  const INK = [R, B, Y, T, V, O].slice(0, { easy: 4, medium: 5 }[ctx.level] || 6), GX = WD / 2, GY = HT - 26, every = { easy: 7, medium: 6, hard: 5, expert: 4 }[ctx.level];
  root.append(cv.el); let rows, shift, shot, next, now, shots, score = 0, aim = -Math.PI / 2, fall = [], over = false;
  const line = () => Array.from({ length: N }, () => r.int(INK.length)), xy = (y, x) => [4 + D / 2 + x * D + ((y + shift) % 2 ? D / 2 : 0), 4 + D / 2 + y * RH];
  const colour = () => { const s = [...new Set(rows.flat().filter((v) => v >= 0))]; return s.length ? r.pick(s) : r.int(INK.length); };
  const reset = () => { shift = 0; rows = Array.from({ length: 6 }, line); shots = 0; shot = null; now = colour(); next = colour(); };
  reset();
  const near = (y, x) => { const o = (y + shift) % 2 ? 1 : 0; return [[y, x - 1], [y, x + 1], [y - 1, x - 1 + o], [y - 1, x + o], [y + 1, x - 1 + o], [y + 1, x + o]].filter(([a, b]) => a >= 0 && b >= 0 && b < N); };
  const group = (y, x, same) => { const seen = new Set([y * N + x]), q = [[y, x]]; for (const [a, b] of q) for (const [i, j] of near(a, b)) if ((rows[i]?.[j] ?? -1) >= 0 && !seen.has(i * N + j) && (!same || rows[i][j] === rows[y][x])) { seen.add(i * N + j); q.push([i, j]); } return q; };
  const drop = (l) => l.forEach(([y, x]) => { const [px, py] = xy(y, x); fall.push({ x: px, y: py, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, k: rows[y][x] }); rows[y][x] = -1; });
  const land = () => {
    let best = null, bd = 1e9; for (let y = 0; y <= rows.length; y++) for (let x = 0; x < N; x++) { if ((rows[y]?.[x] ?? -1) >= 0 || (y && !near(y, x).some(([a, b]) => (rows[a]?.[b] ?? -1) >= 0))) continue; const [px, py] = xy(y, x), d = Math.hypot(px - shot.x, py - shot.y); if (d < bd) { bd = d; best = [y, x]; } }
    const [y, x] = best; while (rows.length <= y) rows.push(Array(N).fill(-1)); rows[y][x] = shot.k; shot = null; shots++;
    const hit = group(y, x, true);
    if (hit.length > 2) { const [px, py] = xy(y, x); drop(hit); const held = new Set(); rows[0].forEach((v, i) => { if (v >= 0 && !held.has(i)) group(0, i).forEach(([a, b]) => held.add(a * N + b)); }); const loose = rows.flatMap((l, a) => l.map((v, b) => (v >= 0 && !held.has(a * N + b) ? [a, b] : null)).filter(Boolean)); drop(loose); const got = hit.length * 2 + loose.length * 4; score += got; ctx.score(score); fl.add(px, py, `+${got}`); ctx.sfx(loose.length ? 'win' : 'pop'); } else ctx.sfx('tap');
    while (rows.length && rows[rows.length - 1].every((v) => v < 0)) rows.pop();
    if (!rows.length) { score += 60; ctx.score(score); fl.add(GX, 150, 'All clear! +60'); shift = 0; rows = Array.from({ length: 6 }, line); } else if (shots % every === 0) { rows.unshift(line()); shift = (shift + 1) % 2; }
    if (rows.length > 12) { ctx.sfx('lose'); if (ctx.online) { ctx.note('The bubbles reached the bottom, so here is a fresh wall.'); reset(); } else { over = true; ctx.over('The bubbles reached the bottom.'); } }
  };
  const point = (e) => { const q = cv.at(e); aim = Math.max(-Math.PI + 0.16, Math.min(-0.16, Math.atan2(Math.min(-4, q.y - GY), q.x - GX))); };
  let down = false; cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.el.setPointerCapture(e.pointerId); down = true; point(e); }); cv.el.addEventListener('pointermove', (e) => { if (down || e.pointerType === 'mouse') point(e); });
  cv.el.addEventListener('pointerup', () => { if (!down) return; down = false; if (shot || over) return; shot = { x: GX, y: GY, vx: Math.cos(aim) * 11, vy: Math.sin(aim) * 11, k: now }; now = next; next = colour(); ctx.sfx('slide'); }); cv.el.addEventListener('pointercancel', () => { down = false; });
  const ball = (x, y, k, q = D / 2 - 1) => { disc(c, x, y, q, INK[k]); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(x - q * 0.35, y - q * 0.42, q * 0.26, q * 0.15, -0.6, 0, 7); c.fill(); };
  const stop = frames((dt) => {
    if (shot) for (let i = 0; i < 3 && shot; i++) { shot.x += (shot.vx * dt) / 3; shot.y += (shot.vy * dt) / 3; if (shot.x < D / 2) { shot.x = D / 2; shot.vx = Math.abs(shot.vx); } if (shot.x > WD - D / 2) { shot.x = WD - D / 2; shot.vx = -Math.abs(shot.vx); } if (shot.y < D / 2 + 4 || rows.some((l, y) => l.some((v, x) => { if (v < 0) return false; const [a, b] = xy(y, x); return Math.hypot(a - shot.x, b - shot.y) < D * 0.84; }))) land(); }
    c.fillStyle = '#e9f3ff'; c.fillRect(0, 0, WD, HT); c.strokeStyle = '#f0442f'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(0, 12 * RH + 12); c.lineTo(WD, 12 * RH + 12); c.stroke();
    if (!over) { c.strokeStyle = 'rgba(36,26,61,.45)'; c.lineWidth = 3; c.setLineDash([2, 10]); c.lineCap = 'round'; c.beginPath(); let x = GX, y = GY, vx = Math.cos(aim); const vy = Math.sin(aim); c.moveTo(x, y); for (let i = 0; i < 260 && y > 20; i += 4) { x += vx * 4; y += vy * 4; if (x < D / 2 || x > WD - D / 2) { vx = -vx; } c.lineTo(x, y); } c.stroke(); } c.setLineDash([]);
    rows.forEach((l, y) => l.forEach((v, x) => { if (v >= 0) ball(...xy(y, x), v); }));
    fall = fall.filter((q) => q.y < HT + 30); fall.forEach((q) => { q.vy += 0.4 * dt; q.x += q.vx * dt; q.y += q.vy * dt; ball(q.x, q.y, q.k); });
    if (shot) ball(shot.x, shot.y, shot.k); ball(GX, GY, now); ball(GX - 62, GY + 6, next, 10); say(c, 'Next', GX - 94, GY + 7, 14, K); fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score };
}

/* ---------- Crab Tap ---------- */
export function crabs(root, ctx) {
  const WD = 320, HT = 400, cv = canvas(WD, HT), c = cv.ctx, r = rng('crabs' + ctx.seed), fl = floats(), pace = PACE[ctx.level]; root.append(cv.el);
  const holes = Array.from({ length: 12 }, (_, i) => ({ x: 60 + (i % 3) * 100, y: 88 + Math.floor(i / 3) * 92, up: 0, t: 0, kind: 0, hit: 0 })); let score = 0, run = 0, wait = 20, n = 0;
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); const q = cv.at(e), o = holes.find((k) => k.t > 0 && !k.hit && Math.hypot(k.x - q.x, k.y - 18 - q.y) < 42); if (!o) { run = 0; return; } o.hit = 1; o.t = Math.min(o.t, 14); if (o.kind === 2) { score = Math.max(0, score - 5); run = 0; ctx.sfx('bad'); ctx.buzz(50); fl.add(o.x, o.y - 40, '-5', R); } else { run++; const got = (o.kind === 1 ? 5 : 2) + (run >= 5 ? 1 : 0); score += got; ctx.sfx('pop'); fl.add(o.x, o.y - 40, `+${got}`); } ctx.score(score); });
  const stop = frames((dt) => {
    wait -= dt; if (wait <= 0) { n++; const free = holes.filter((o) => o.t <= 0), o = free.length && r.pick(free), z = r(); if (o) Object.assign(o, { t: (74 - Math.min(24, n * 0.4)) / pace, hit: 0, kind: z < 0.12 ? 1 : z < 0.3 ? 2 : 0 }); wait = (34 - Math.min(14, n * 0.25)) / pace; }
    c.fillStyle = '#ffe2a6'; c.fillRect(0, 0, WD, HT); c.fillStyle = '#4cc7d6'; c.fillRect(0, 0, WD, 26); c.fillStyle = W; for (let i = 0; i < 9; i++) disc(c, i * 42, 27, 9, W);
    for (const o of holes) {
      if (o.t > 0) o.t -= dt; o.up += ((o.t > 0 && !o.hit ? 1 : 0) - o.up) * Math.min(1, 0.32 * dt); c.fillStyle = '#c98f45'; c.beginPath(); c.ellipse(o.x, o.y, 40, 14, 0, 0, 7); c.fill(); c.fillStyle = '#8a5a26'; c.beginPath(); c.ellipse(o.x, o.y + 1, 33, 10, 0, 0, 7); c.fill();
      if (o.up > 0.04) { c.save(); c.beginPath(); c.rect(o.x - 46, o.y - 90, 92, 92); c.clip(); const y = o.y + 32 - o.up * 46, f = o.kind === 1 ? Y : o.kind === 2 ? '#7d8a99' : R;
        if (o.kind === 2) { c.fillStyle = f; c.beginPath(); c.arc(o.x, y + 8, 27, Math.PI, 0); c.fill(); c.strokeStyle = '#5b6673'; c.lineWidth = 3; for (const a of [-14, 0, 14]) { c.beginPath(); c.moveTo(o.x + a * 0.4, y - 18); c.lineTo(o.x + a, y + 8); c.stroke(); } } else { for (const s of [-1, 1]) { c.strokeStyle = f; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(o.x + s * 20, y); c.lineTo(o.x + s * 32, y - 14); c.stroke(); disc(c, o.x + s * 33, y - 20, 9, f); c.fillStyle = '#ffe2a6'; c.beginPath(); c.moveTo(o.x + s * 33, y - 20); c.lineTo(o.x + s * 28, y - 32); c.lineTo(o.x + s * 38, y - 32); c.fill(); } c.fillStyle = f; c.beginPath(); c.ellipse(o.x, y + 4, 26, 18, 0, 0, 7); c.fill(); for (const s of [-1, 1]) { disc(c, o.x + s * 9, y - 12, 6, W); disc(c, o.x + s * 9, y - 12, 3, K); } } c.restore(); }
    }
    say(c, run >= 5 ? `${run} in a row` : 'Red 2, gold 5, leave the shells', WD / 2, HT - 14, 15, K); fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score };
}

/* ---------- Kite Flight ---------- */
export function kite(root, ctx) {
  const WD = 320, HT = 420, cv = canvas(WD, HT), c = cv.ctx, pace = PACE[ctx.level]; root.append(cv.el);
  let r, y, vy, trees, score, best = 0, run = 0, state = 'wait', t = 0, dead = 0; const speed = 2 * pace;
  const reset = () => { r = rng('kite' + ctx.seed + run++); y = 190; vy = 0; score = 0; trees = [0, 1, 2].map((i) => tree(420 + i * 185)); state = 'wait'; }, tree = (x) => ({ x, gap: 100 + r() * 210, size: Math.max(104, 146 - score * 1.4), done: false });
  reset(); const flap = () => { if (dead || state === 'over') return; state = 'fly'; vy = -5.4; ctx.sfx('tap'); };
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); flap(); });
  const palm = (x, top, h2, up) => { slab(c, x - 9, top, 18, h2, 4, '#8a5a30'); c.fillStyle = '#6f4522'; for (let k = 8; k < h2; k += 16) c.fillRect(x - 9, top + k, 18, 3); const e = up ? top + h2 : top; c.strokeStyle = '#2f8a4c'; c.lineWidth = 9; c.lineCap = 'round'; for (const a of [-1, -0.45, 0.45, 1]) { c.beginPath(); c.moveTo(x, e); c.quadraticCurveTo(x + a * 20, e + (up ? 10 : -14), x + a * 33, e + (up ? 2 : 6) * Math.abs(a)); c.stroke(); } };
  const stop = frames((dt) => {
    t += dt; if (state === 'fly') { vy += 0.3 * dt; y += vy * dt; for (const q of trees) { q.x -= speed * dt; if (!q.done && q.x < 72) { q.done = true; score++; best = Math.max(best, score); ctx.score(best); ctx.sfx('good'); } if (Math.abs(q.x - 90) < 24 && Math.abs(y - q.gap) > q.size / 2 - 13) dead = 40; } if (trees[0].x < -40) { trees.shift(); trees.push(tree(trees[1].x + 185)); } if (y > HT - 36 || y < 6) dead = 40; if (dead) { state = 'fall'; ctx.sfx('lose'); ctx.buzz(70); } } else if (state === 'wait') y = 190 + Math.sin(t * 0.08) * 8; else if (dead > 0) { dead -= dt; y = Math.min(HT - 36, y + 5 * dt); if (dead <= 0) { dead = 0; if (ctx.online) reset(); else { state = 'over'; ctx.over(`Your kite passed ${score} ${score === 1 ? 'gap' : 'gaps'}.`); } } }
    c.fillStyle = '#a9defa'; c.fillRect(0, 0, WD, HT); disc(c, 262, 66, 24, '#ffe07a'); c.fillStyle = W; for (const [a, b] of [[30, 90], [210, 140], [120, 50]]) { const x = ((a - t * 0.3) % 380 + 380) % 380 - 30; c.beginPath(); c.arc(x, b, 14, 0, 7); c.arc(x + 17, b - 6, 18, 0, 7); c.arc(x + 37, b, 13, 0, 7); c.fill(); }
    for (const q of trees) { palm(q.x, -10, q.gap - q.size / 2 + 10, true); palm(q.x, q.gap + q.size / 2, HT, false); } c.fillStyle = '#5cae5f'; c.fillRect(0, HT - 22, WD, 22);
    c.save(); c.translate(90, y); c.rotate(Math.max(-0.5, Math.min(0.9, vy * 0.08))); c.strokeStyle = K; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, 8); c.quadraticCurveTo(-34, 14 + Math.sin(t * 0.3) * 8, -52, 8 + Math.sin(t * 0.3 + 1) * 9); c.stroke(); for (const [f, a] of [[R, [0, -20, 18, 0, 0, 0]], [Y, [18, 0, 0, 20, 0, 0]], [B, [0, 20, -18, 0, 0, 0]], [T, [-18, 0, 0, -20, 0, 0]]]) { c.fillStyle = f; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[2], a[3]); c.lineTo(a[4], a[5]); c.fill(); } c.restore();
    if (state === 'wait') say(c, 'Tap to fly', WD / 2, 290, 28, K); else if (ctx.online) say(c, String(score), WD / 2, 34, 34, K);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => best, key(e, down) { if (e.key === ' ' || e.key === 'ArrowUp') { if (down && !e.repeat) flap(); return true; } } };
}

/* ---------- Echo ---------- */
export function echo(root, ctx) {
  const INK = [R, B, Y, T, V, O], count = { easy: 4, medium: 4, hard: 5, expert: 6 }[ctx.level], gap = 520 / PACE[ctx.level]; let r, seq = [], at = 0, score = 0, run = 0, best = 0, mine = false, timers = [], over = false;
  const note = h('p.streak'), pads = Array.from({ length: count }, (_, i) => h('button.drum', { type: 'button', style: { '--c': INK[i] }, 'aria-label': ['Red', 'Blue', 'Yellow', 'Teal', 'Violet', 'Orange'][i], onpointerdown: (e) => { e.preventDefault(); tap(i); } })); root.append(h('div.drums.d' + count, null, pads), note);
  const later = (f, ms) => timers.push(setTimeout(f, ms)), light = (i, ms) => { pads[i].classList.add('lit'); ctx.sfx(['tap', 'pop', 'slide', 'go', 'good', 'guard'][i]); later(() => pads[i].classList.remove('lit'), ms); };
  const begin = () => { r = rng('echo' + ctx.seed + run++); seq = []; score = 0; more(); }, more = () => { mine = false; at = 0; const last = seq[seq.length - 1]; let k = r.int(count); if (k === last && r() < 0.6) k = r.int(count); seq.push(k); note.textContent = `Watch: ${seq.length} ${seq.length === 1 ? 'beat' : 'beats'}`; seq.forEach((v, i) => later(() => light(v, gap * 0.6), 600 + i * gap)); later(() => { mine = true; note.textContent = 'Your turn'; }, 600 + seq.length * gap); };
  function tap(i) { if (!mine || over) return; light(i, 160); if (i !== seq[at]) { mine = false; ctx.sfx('lose'); pads[seq[at]].classList.add('lit'); const m = `You repeated ${seq.length - 1} ${seq.length === 2 ? 'beat' : 'beats'}.`; note.textContent = 'It was the bright one.'; later(() => { pads.forEach((p) => p.classList.remove('lit')); if (ctx.online) begin(); else { over = true; ctx.over(m); } }, 1100); return; } if (++at === seq.length) { score += seq.length; best = Math.max(best, score); ctx.score(best); note.textContent = 'Right!'; mine = false; later(more, 500); } }
  begin();
  return { destroy() { over = true; timers.forEach(clearTimeout); }, final: () => best, key(e, down) { const i = +e.key - 1; if (i >= 0 && i < count) { if (down && !e.repeat) tap(i); return true; } } };
}
