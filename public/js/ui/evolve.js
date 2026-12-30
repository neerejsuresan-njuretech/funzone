// Evolution games for one player, or a race online: Evo Drop, Eat and Grow, Gene Run, Creature Nest, Evo Chain and Germ Swarm.
import { h, canvas, frames } from '../lib/dom.js';
import { rng } from '../logic/rng.js';
import { disc, slab, say, floats, PACE } from './arcade.js';
import { creature, badge, KIN, TINT, LAST } from './creatures.js';
const K = '#241a3d', W = '#fff', R = '#f0442f', Y = '#ffc21f', T = '#0b9c8a', B = '#2f6fed', G = '#3f9a3a', TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const heart = (c, x, y, on) => { c.fillStyle = on ? R : 'rgba(36,26,61,.18)'; c.beginPath(); c.moveTo(x, y + 7); c.bezierCurveTo(x - 13, y - 3, x - 7, y - 11, x, y - 4); c.bezierCurveTo(x + 7, y - 11, x + 13, y - 3, x, y + 7); c.fill(); };
// Follows a finger or mouse, and the arrow keys or W A S D.
function steering(cv, onDown) {
  const st = { x: 0, y: 0, down: false, k: {}, moved: false }, KEYS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r' };
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.el.setPointerCapture(e.pointerId); } catch { /* already lifted */ } st.down = st.moved = true; Object.assign(st, cv.at(e)); onDown?.(st); });
  cv.el.addEventListener('pointermove', (e) => { if (st.down || e.pointerType === 'mouse') { st.moved = true; Object.assign(st, cv.at(e)); } });
  for (const t of ['pointerup', 'pointercancel']) cv.el.addEventListener(t, () => { st.down = false; });
  st.key = (e, down) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k) return false; st.k[k] = down ? 1 : 0; return true; };
  st.dx = () => (st.k.r || 0) - (st.k.l || 0); st.dy = () => (st.k.d || 0) - (st.k.u || 0);
  return st;
}

/* ---------- Evo Drop ---------- */
export function evodrop(root, ctx) {
  const WD = 320, HT = 440, TOP = 104, FLOOR = HT - 12, L = 10, RT = WD - 10, cv = canvas(WD, HT), c = cv.ctx, r = rng('evodrop' + ctx.seed), fl = floats(); root.append(cv.el);
  const SIZE = [13, 17, 22, 27, 33, 39, 46, 53, 61, 69, 78, 88], kinds = { easy: 4, medium: 5 }[ctx.level] || 6, small = { easy: 1, medium: 1, hard: 1.06, expert: 1.12 }[ctx.level], rad = (k) => SIZE[k] * small;
  let list = [], score = 0, now = 0, next = r.int(3), wait = 0, x = WD / 2, over = false, risk = 0, t = 0, high = 0, rings = []; const pick = () => Math.min(r.int(kinds), r.int(kinds));
  const st = steering(cv, (s) => { x = s.x; }), lim = () => { x = clamp(x, L + rad(now), RT - rad(now)); };
  const drop = () => { if (wait > 0 || over) return; lim(); list.push({ k: now, x, y: 58, px: x, py: 55, a: 0, age: 0 }); now = next; next = pick(); wait = 30; ctx.sfx('slide'); };
  cv.el.addEventListener('pointerup', drop);
  const sub = () => {
    for (const b of list) { const vx = (b.x - b.px) * 0.992, vy = (b.y - b.py) * 0.996 + 0.075; b.px = b.x; b.py = b.y; b.x += clamp(vx, -6, 6); b.y += clamp(vy, -9, 9); b.a += vx * 0.03; b.age++; }
    for (let n = 0; n < 5; n++) {
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j]; if (a.gone || b.gone) continue; const dx = b.x - a.x, dy = b.y - a.y, ra = rad(a.k), rb = rad(b.k), min = ra + rb, d2 = dx * dx + dy * dy; if (d2 >= min * min) continue;
        if (a.k === b.k) { a.gone = b.gone = true; merge(a, b); continue; }
        const d = Math.sqrt(d2) || 0.01, ma = ra * ra, mb = rb * rb, push = (min - d) / d / (ma + mb); a.x -= dx * push * mb; a.y -= dy * push * mb; b.x += dx * push * ma; b.y += dy * push * ma;
      }
      for (const b of list) { const q = rad(b.k); if (b.x < L + q) b.x = L + q; if (b.x > RT - q) b.x = RT - q; if (b.y > FLOOR - q) { b.y = FLOOR - q; b.px += (b.x - b.px) * 0.06; } }
    }
    list = list.filter((b) => !b.gone);
  };
  const merge = (a, b) => {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, k = a.k + 1, got = ((k + 1) * (k + 2)) / 2 + (k > LAST ? 100 : 0); score += got; ctx.score(score); fl.add(mx, my, `+${got}`); ctx.sfx('pop'); rings.push({ x: mx, y: my, q: rad(Math.min(k, LAST)), t: 0 });
    if (k <= LAST) { list.push({ k, x: mx, y: my, px: mx, py: my, a: 0, age: 99, pop: 1 }); if (k > high) { high = k; if (k > 4) { ctx.note(`You made a ${KIN[k].toLowerCase()}.`); ctx.sfx('good'); } } }
  };
  const stop = frames((dt) => {
    t += dt; if (!over) { wait -= dt; if (st.dx()) x += st.dx() * 4 * dt; else if (st.moved) x = st.x; lim(); for (let n = Math.round(dt * 2); n > 0; n--) sub();
      const up = list.some((b) => b.age > 150 && b.y - rad(b.k) < TOP && Math.abs(b.y - b.py) < 0.8); risk = up ? risk + dt : Math.max(0, risk - dt * 2);
      if (risk > 130) { ctx.sfx('lose'); if (ctx.online) { list = []; risk = 0; ctx.note('The tank was full, so here is an empty one.'); } else { over = true; ctx.over('The tank is full.'); } } }
    c.fillStyle = '#e4f7f4'; c.fillRect(0, 0, WD, HT); c.fillStyle = '#c8ece6'; c.fillRect(L, TOP, RT - L, FLOOR - TOP); c.fillStyle = '#0d6f63'; slab(c, 2, TOP - 14, 8, HT - TOP + 12, 4, '#0d6f63'); slab(c, WD - 10, TOP - 14, 8, HT - TOP + 12, 4, '#0d6f63'); slab(c, 2, FLOOR, WD - 4, 10, 4, '#0d6f63');
    c.strokeStyle = risk > 20 && Math.floor(t / 8) % 2 ? R : 'rgba(36,26,61,.35)'; c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(L, TOP); c.lineTo(RT, TOP); c.stroke(); c.setLineDash([]);
    if (!over) { c.fillStyle = 'rgba(36,26,61,.1)'; c.fillRect(x - 1.5, 58, 3, FLOOR - 58); creature(c, now, x, 58, rad(now), { bubble: true, t }); }
    for (const b of list) { if (b.pop > 0) b.pop -= dt * 0.08; creature(c, b.k, b.x, b.y, rad(b.k) * (b.pop > 0 ? 1 + Math.sin(b.pop * 3) * 0.12 : 1), { bubble: true, turn: b.a, t }); }
    rings = rings.filter((q) => (q.t += dt) < 18); for (const q of rings) { c.strokeStyle = `rgba(255,255,255,${1 - q.t / 18})`; c.lineWidth = 5; c.beginPath(); c.arc(q.x, q.y, q.q + q.t * 1.4, 0, 7); c.stroke(); }
    say(c, 'Next', WD - 58, 20, 14, K); creature(c, next, WD - 24, 21, 15, { bubble: true }); if (high < LAST) { say(c, 'Aim for', 34, 20, 14, K); creature(c, high + 1, 78, 21, 15, { bubble: true }); } fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score, _peek: () => ({ list, now, x, rad }), key(e, down) { if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') { if (down && !e.repeat) drop(); return true; } if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) { st.moved = false; return st.key(e, down); } } };
}

/* ---------- Eat and Grow ---------- */
export function evoeat(root, ctx) {
  const WD = 320, HT = 420, cv = canvas(WD, HT), c = cv.ctx, r = rng('evoeat' + ctx.seed), fl = floats(), pace = PACE[ctx.level], st = steering(cv); root.append(cv.el);
  const START = 10, UP = 1.32, tier = (q) => clamp(Math.floor(Math.log(q / START) / Math.log(UP)), 0, LAST); // how big a body has to be for each kind
  let me, foes, score = 0, lives = 3, safe = 90, t = 0, zoom = 1, over = false, wait = 0, top = 0; const reset = () => { me = { x: 0, y: 0, vx: 0, vy: 0, q: START, k: 0, face: 1 }; foes = []; zoom = 1.7; for (let i = 0; i < 12; i++) add(true); };
  const add = (near) => { const z = r(), late = Math.min(1, t / 9000), rel = z < 0.62 - late * 0.3 ? 0.42 + r() * 0.42 : z < 0.8 - late * 0.34 ? 0.88 + r() * 0.2 : 1.22 + r() * (0.5 + Math.min(0.7, t / 6000)), q = Math.max(4, me.q * rel), a = r() * TAU, far = near ? 90 + r() * 200 : 300 + r() * 40, b = r() * TAU; foes.push({ x: me.x + (Math.cos(a) * far) / zoom, y: me.y + (Math.sin(a) * far) / zoom, q, a: b, v: (0.5 + r() * 0.75) * pace * (1 + late * 0.9), turn: 40 + r() * 100, ph: r() * 40 }); };
  reset();
  const stop = frames((dt) => {
    if (!over) {
      t += dt; safe -= dt; const goal = 17 / me.q; zoom += (goal - zoom) * Math.min(1, 0.05 * dt);
      let ax = st.dx(), ay = st.dy(); if (!ax && !ay && st.moved) { ax = st.x - WD / 2; ay = st.y - HT / 2; const d = Math.hypot(ax, ay), f = d < 12 ? 0 : Math.min(1, d / 60); ax *= f / (d || 1); ay *= f / (d || 1); } else { const d = Math.hypot(ax, ay) || 1; ax /= d; ay /= d; }
      const go = 2.25 / zoom; me.vx += (ax * go - me.vx) * 0.13 * dt; me.vy += (ay * go - me.vy) * 0.13 * dt; me.x += me.vx * dt; me.y += me.vy * dt; if (Math.abs(me.vx) * zoom > 0.25) me.face = Math.sign(me.vx);
      wait -= dt; if (wait <= 0 && foes.length < 24) { add(); wait = 9; }
      for (const f of foes) {
        const dx = me.x - f.x, dy = me.y - f.y, d = Math.hypot(dx, dy); f.turn -= dt; if (f.turn <= 0) { f.turn = 50 + r() * 110; f.a = r() * TAU; if (f.q > me.q * 1.12 && d * zoom < 150 && r() < 0.4 + pace * 0.25) f.a = Math.atan2(dy, dx); else if (f.q < me.q * 0.9 && d * zoom < 80 && r() < 0.5) f.a = Math.atan2(-dy, -dx); }
        f.x += (Math.cos(f.a) * f.v * dt) / zoom; f.y += (Math.sin(f.a) * f.v * dt) / zoom; if (d * zoom > 420) f.gone = true; if (d > (me.q + f.q) * 0.82) continue;
        if (f.q <= me.q) { f.gone = true; const got = f.q > me.q * 0.8 ? 3 : 2; score += got; me.q = Math.sqrt(me.q * me.q + f.q * f.q * 0.085); fl.add(WD / 2, HT / 2 - 34, `+${got}`); ctx.sfx('pop'); const k = tier(me.q); if (k > me.k) { me.k = k; score += 10; ctx.sfx('win'); fl.add(WD / 2, HT / 2 - 58, KIN[k]); if (k > top) top = k; if (k === LAST) ctx.note('You reached the top. Keep eating.'); } ctx.score(score); }
        else if (f.q > me.q * 1.08 && safe <= 0) { lives--; safe = 110; ctx.sfx('hit'); ctx.buzz(80); f.a = Math.atan2(-dy, -dx); if (lives <= 0) { if (ctx.online) { lives = 3; reset(); ctx.note('You were eaten. Back to one cell, and your points are safe.'); break; } over = true; ctx.over(`You grew into a ${KIN[me.k].toLowerCase()}.`); } }
      }
      foes = foes.filter((f) => !f.gone);
      if (me.q > START * UP ** 13) { const z = START / me.q * UP ** 11; me.q *= z; me.x *= z; me.y *= z; foes.forEach((f) => { f.q *= z; f.x *= z; f.y *= z; }); zoom /= z; }
    }
    const X = (x) => WD / 2 + (x - me.x) * zoom, Yy = (y) => HT / 2 + (y - me.y) * zoom; c.fillStyle = '#bfe9f7'; c.fillRect(0, 0, WD, HT); c.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 26; i++) { const x = ((((i * 97 - me.x * zoom * 0.6) % 360) + 360) % 360) - 20, y = ((((i * 61 - me.y * zoom * 0.6 - t * 0.2) % 460) + 460) % 460) - 20; c.beginPath(); c.arc(x, y, 2 + (i % 4) * 1.6, 0, 7); c.fill(); }
    for (const f of foes) { const q = f.q * zoom, bad = f.q > me.q * 1.08, x = X(f.x), y = Yy(f.y); if (bad) { c.strokeStyle = R; c.lineWidth = 3; c.setLineDash([5, 5]); c.beginPath(); c.arc(x, y, q + 4, 0, 7); c.stroke(); c.setLineDash([]); } creature(c, Math.min(LAST, tier(f.q)), x, y, q, { bubble: true, t: t + f.ph, flip: Math.cos(f.a) < 0 }); }
    if (safe <= 0 || Math.floor(t / 5) % 2) { disc(c, WD / 2, HT / 2, me.q * zoom + 4, W); creature(c, me.k, WD / 2, HT / 2, me.q * zoom, { bubble: true, t: t * 2, flip: me.face < 0 }); }
    for (let i = 0; i < 3; i++) heart(c, 20 + i * 24, 20, i < lives); const lo = START * UP ** me.k, hi = lo * UP; slab(c, 104, 14, 150, 12, 6, 'rgba(36,26,61,.18)'); slab(c, 104, 14, Math.max(12, 150 * clamp((me.q - lo) / (hi - lo), 0, 1)), 12, 6, G); if (me.k < LAST) creature(c, me.k + 1, 278, 22, 17, { bubble: true });
    if (!st.moved && t < 260) say(c, 'Drag to swim', WD / 2, HT - 40, 24, K); fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score, _peek: () => ({ me, foes, zoom, lives }), key: st.key };
}

/* ---------- Gene Run ---------- */
export function evorun(root, ctx) {
  const WD = 320, HT = 440, cv = canvas(WD, HT), c = cv.ctx, r = rng('evorun' + ctx.seed), fl = floats(), pace = PACE[ctx.level], st = steering(cv); root.append(cv.el);
  // Genes needed to become each creature.
  const NEED = [0, 20, 50, 100, 180, 300, 480, 740, 1100, 1600, 2300, 3300], kind = (g) => { let k = 0; while (k < LAST && g >= NEED[k + 1]) k++; return k; };
  let genes = 8, k = 0, x = 0, lives = 3, safe = 0, score = 0, t = 0, dist = 0, rows = [], at = 0, over = false, laps = 0; const SEEN = 620;
  const row = (z) => {
    at++; const step = Math.max(6, Math.round((NEED[Math.min(LAST, k + 1)] - NEED[k]) * 0.42)), n = (v) => Math.max(3, Math.round(v * (0.7 + r() * 0.6)));
    if (at % 3 === 0) { const good = [['+', n(step)], ['+', n(step * 1.3)], ['x', 1.5]], bad = [['-', n(step * 0.6)], ['-', n(step)], ['+', Math.max(2, Math.round(step * 0.2))]], g = r.pick(good), b = r.pick(bad); const s = r() < 0.5; return { z, gate: s ? [g, b] : [b, g] }; }
    const things = [], safeLane = r.int(4); for (let i = 0; i < 4; i++) { if (i === safeLane) { if (r() < 0.8) things.push({ x: i, gene: true }); } else if (r() < Math.min(0.72, 0.34 + at * 0.006)) things.push({ x: i, rock: true }); else if (r() < 0.35) things.push({ x: i, gene: true }); } return { z, things };
  };
  for (let z = 330; z < 900; z += 120) rows.push(row(z));
  const lane = (i) => -0.75 + i * 0.5, view = (z) => { const p = 90 / (90 + Math.max(-40, z)); return { y: 96 + (HT - 176) * p, s: p }; };
  const change = (d, label, good) => { genes = Math.max(0, Math.round(genes + d)); const nk = kind(genes); fl.add(WD / 2 + x * 118, HT - 128, label, good ? G : R); if (nk > k) { score += 10 * (nk - k); ctx.sfx('win'); fl.add(WD / 2, 200, KIN[nk] + '!'); if (nk === LAST) { laps++; score += 50; ctx.note('Astronaut! You land on a new planet and start again as a cell.'); k = 0; genes = 8; ctx.score(score); return; } } k = nk; };
  const stop = frames((dt) => {
    if (!over) {
      t += dt; safe -= dt; const v = (3.1 + Math.min(3.4, t / 2400)) * pace; dist += v * dt; const go = st.dx(); if (go) { x += go * 0.05 * dt; st.moved = false; } else if (st.moved) x += (clamp((st.x - WD / 2) / 118, -1, 1) - x) * Math.min(1, 0.28 * dt); x = clamp(x, -0.95, 0.95);
      for (const q of rows) {
        const z0 = q.z; q.z -= v * dt; if (!(z0 > 0 && q.z <= 0)) continue;
        if (q.gate) { const [op, n] = q.gate[x < 0 ? 0 : 1], good = op !== '-', other = q.gate[x < 0 ? 1 : 0], val = ([o, m]) => (o === 'x' ? genes * (m - 1) : o === '+' ? m : -m); if (val(q.gate[x < 0 ? 0 : 1]) >= val(other)) score += 4; ctx.sfx(good ? 'good' : 'bad'); change(val([op, n]), op === 'x' ? '×1.5' : `${op === '-' ? '−' : '+'}${n}`, good); q.taken = x < 0 ? 0 : 1; ctx.score(score); }
        else for (const o of q.things) { if (Math.abs(lane(o.x) - x) > (o.rock ? 0.27 : 0.32)) continue; if (o.gene) { o.got = true; score++; ctx.sfx('pop'); change(2 + k * 2, `+${2 + k * 2}`, true); ctx.score(score); } else if (safe <= 0) { lives--; safe = 70; ctx.sfx('hit'); ctx.buzz(80); if (lives <= 0) { if (ctx.online) { lives = 3; genes = Math.round(genes / 2); k = kind(genes); ctx.note('Too many bumps, so half your genes are gone.'); } else { over = true; ctx.over(`You ran as far as the ${KIN[k].toLowerCase()}.`); } } } }
      }
      rows = rows.filter((q) => q.z > -36); while (rows[rows.length - 1].z < 800) rows.push(row(rows[rows.length - 1].z + 120));
    }
    const sky = ['#bfe9f7', '#ffe1b8', '#d9ccff'][laps % 3], land = ['#8fd08a', '#e8b478', '#a795d6'][laps % 3]; c.fillStyle = sky; c.fillRect(0, 0, WD, 140); disc(c, 252, 52, 24, '#ffe07a'); const hz = view(SEEN).y - 8; c.fillStyle = land; c.fillRect(0, hz, WD, HT - hz);
    c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 10; i++) { const a = view(((i * 80 - dist) % 800 + 800) % 800), b = view((((i * 80 - dist) % 800) + 800) % 800 + 40); if (a.y > b.y) c.fillRect(0, b.y, WD, a.y - b.y); }
    const n = view(-30), f = view(SEEN); c.fillStyle = '#fff3dc'; c.beginPath(); c.moveTo(WD / 2 - 150 * n.s, n.y + 60); c.lineTo(WD / 2 - 150 * f.s, f.y - 6); c.lineTo(WD / 2 + 150 * f.s, f.y - 6); c.lineTo(WD / 2 + 150 * n.s, n.y + 60); c.fill();
    const me = () => { const y = view(0).y; c.fillStyle = 'rgba(36,26,61,.18)'; c.beginPath(); c.ellipse(WD / 2 + x * 118, y + 28, 26, 7, 0, 0, 7); c.fill(); if (safe <= 0 || Math.floor(t / 4) % 2) creature(c, k, WD / 2 + x * 118, y + 2 - Math.abs(Math.sin(t * 0.2)) * 7, 27, { t: t * 2.4 }); }; let drawn = false;
    for (const q of [...rows].reverse()) {
      if (q.z < 0 && !drawn) { me(); drawn = true; } if (q.z > SEEN) continue; const { y, s } = view(q.z), X = (v) => WD / 2 + v * 118 * s;
      if (q.gate) { q.gate.forEach(([op, m], i) => { if (q.taken === i) return; const good = op !== '-', x0 = X(i ? 0.03 : -1.2), w = X(i ? 1.2 : -0.03) - x0; c.globalAlpha = 0.86; slab(c, x0, y - 70 * s, w, 84 * s, 8 * s, good ? '#3d8bfd' : '#e0523f'); c.globalAlpha = 1; say(c, op === 'x' ? '×1.5' : `${op === '-' ? '−' : '+'}${m}`, x0 + w / 2, y - 27 * s, 36 * s, W); }); continue; }
      for (const o of q.things) { const px = X(lane(o.x)); if (o.rock) { c.fillStyle = '#5b5470'; c.beginPath(); c.moveTo(px - 25 * s, y + 18 * s); c.lineTo(px - 18 * s, y - 14 * s); c.lineTo(px + 2 * s, y - 25 * s); c.lineTo(px + 20 * s, y - 9 * s); c.lineTo(px + 25 * s, y + 18 * s); c.fill(); c.fillStyle = '#857d9e'; c.beginPath(); c.moveTo(px - 18 * s, y - 14 * s); c.lineTo(px + 2 * s, y - 25 * s); c.lineTo(px - 2 * s, y - 4 * s); c.fill(); } else if (!o.got) { c.lineWidth = 4 * s; c.lineCap = 'round'; for (const [col, g] of [[T, 1], ['#c2338f', -1]]) { c.strokeStyle = col; c.beginPath(); for (let a = 0; a <= 8; a++) { const yy = y + (a - 4) * 5 * s, xx = px + Math.sin(a * 0.8 + t * 0.1) * 8 * s * g; a ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } } }
    }
    if (!drawn) me(); for (let i = 0; i < 3; i++) heart(c, 20 + i * 24, 20, i < lives); const lo = NEED[k], hi = NEED[Math.min(LAST, k + 1)] || lo + 1; slab(c, 104, 14, 150, 12, 6, 'rgba(36,26,61,.18)'); slab(c, 104, 14, Math.max(12, 150 * clamp((genes - lo) / (hi - lo || 1), 0, 1)), 12, 6, G); creature(c, Math.min(LAST, k + 1), 278, 22, 17, { bubble: true }); say(c, `${genes} genes`, 179, 38, 14, K); fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score, _peek: () => ({ rows, x, genes, k, lives }), key: st.key };
}

/* ---------- Creature Nest ---------- */
export function evonest(root, ctx) {
  const N = 4, M = 5, S = 74, WD = N * S + 16, HT = M * S + 58, cv = canvas(WD, HT), c = cv.ctx, r = rng('evonest' + ctx.seed), fl = floats(), pace = PACE[ctx.level]; root.append(cv.el);
  let cells = Array(N * M).fill(null), hold = null, score = 0, wait = 20, n = 0, full = 0, over = false, t = 0, high = 0; const xy = (i) => [8 + (i % N) * S + S / 2, 50 + Math.floor(i / N) * S + S / 2], at = (q) => { const x = Math.floor((q.x - 8) / S), y = Math.floor((q.y - 50) / S); return x >= 0 && y >= 0 && x < N && y < M ? y * N + x : -1; };
  const every = () => Math.max(20, 92 - n * 0.55) / pace, free = () => cells.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0 && hold?.from !== i);
  const lay = () => { const f = free(); if (!f.length) return false; n++; cells[r.pick(f)] = { k: r() < Math.min(0.45, n / 220) ? (r() < 0.25 ? 2 : 1) : 0, born: 1 }; return true; }; for (let i = 0; i < 6; i++) lay();
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (over) return; try { cv.el.setPointerCapture(e.pointerId); } catch { /* already lifted */ } const q = cv.at(e), i = at(q); if (i < 0 || !cells[i]) return; hold = { from: i, it: cells[i], ...q }; cells[i] = null; ctx.sfx('tap'); });
  cv.el.addEventListener('pointermove', (e) => { if (hold) Object.assign(hold, cv.at(e)); });
  const put = () => {
    if (!hold) return; const { from, it, x, y } = hold, i = at({ x, y }); hold = null; const on = i >= 0 ? cells[i] : null;
    if (i < 0 || i === from) { cells[from] = it; return; } if (!on) { cells[i] = it; return; }
    if (on.k !== it.k) { cells[from] = on; cells[i] = it; ctx.sfx('slide'); return; }
    const [cx, cy] = xy(i), k = it.k + 1, got = 2 * k + (k > LAST ? 100 : 0); score += got; ctx.score(score); fl.add(cx, cy - 24, `+${got}`); if (k > LAST) { cells[i] = null; ctx.sfx('win'); ctx.note('Two astronauts flew home. +100'); return; } cells[i] = { k, born: 0.6 }; ctx.sfx('good'); if (k > high) { high = k; if (k > 2) ctx.note(`New: ${KIN[k].toLowerCase()}.`); }
  };
  cv.el.addEventListener('pointerup', put); cv.el.addEventListener('pointercancel', put);
  const stop = frames((dt) => {
    t += dt; if (!over) { wait -= dt; if (wait <= 0) { if (lay()) { wait = every(); full = Math.max(0, full - 20); } else { full += dt; if (full > 300 / pace) { ctx.sfx('lose'); if (ctx.online) { cells = cells.map((v) => (v && v.k < 3 ? null : v)); full = 0; ctx.note('The nest overflowed, so the smallest ones left.'); } else { over = true; if (hold) { cells[hold.from] = hold.it; hold = null; } ctx.over(`The nest is full. Your best was a ${KIN[high].toLowerCase()}.`); } } } } }
    c.fillStyle = '#fff3dc'; c.fillRect(0, 0, WD, HT); const danger = !free().length; slab(c, 8, 12, WD - 16, 22, 11, danger ? '#ffd0c7' : '#ecdcc0'); slab(c, 8, 12, Math.max(22, (WD - 16) * clamp(danger ? 1 - (full * pace) / 300 : 1 - wait / every(), 0, 1)), 22, 11, danger ? R : '#e8a441'); say(c, danger ? 'Full! Join two that match' : 'Next egg', WD / 2, 24, 14, K);
    cells.forEach((v, i) => { const [x, y] = xy(i); c.fillStyle = '#d9b382'; c.beginPath(); c.ellipse(x, y + 10, 33, 21, 0, 0, 7); c.fill(); c.fillStyle = '#b98a52'; c.beginPath(); c.ellipse(x, y + 8, 27, 14, 0, 0, 7); c.fill(); if (hold && !v && at(hold) === i) { c.strokeStyle = B; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y + 10, 34, 22, 0, 0, 7); c.stroke(); } });
    cells.forEach((v, i) => { if (!v) return; const [x, y] = xy(i); if (v.born > 0) v.born -= 0.05 * dt; const same = hold && hold.it.k === v.k; if (same) { c.strokeStyle = B; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 33, 0, 7); c.stroke(); } if (v.born > 0.35 && v.k < 3) { c.fillStyle = W; c.beginPath(); c.ellipse(x, y, 17, 22, Math.sin(t) * 0.12, 0, 7); c.fill(); c.strokeStyle = '#e0c9a2'; c.lineWidth = 2; c.stroke(); } else creature(c, v.k, x, y, 29 * (v.born > 0 ? 1.18 - v.born * 0.5 : 1), { bubble: true, t: t + i * 9 }); });
    if (hold) creature(c, hold.it.k, hold.x, hold.y - 14, 35, { bubble: true, t: t * 2 }); fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score, _peek: () => ({ cells, S }) };
}

/* ---------- Evo Chain ---------- */
export function evochain(root, ctx) {
  const N = 6, M = 7, S = 52, WD = N * S + 8, HT = M * S + 46, cv = canvas(WD, HT), c = cv.ctx, r = rng('evochain' + ctx.seed), fl = floats(), kinds = { easy: 4, medium: 5, hard: 5, expert: 6 }[ctx.level], MOVES = { easy: 30, medium: 30, hard: 26, expert: 26 }[ctx.level]; root.append(cv.el);
  let g, path = [], score = 0, left = MOVES, over = false, t = 0, off = Array(N * M).fill(0), pop = Array(N * M).fill(0); const fresh = () => Math.min(r.int(kinds), r.int(kinds + 1)), xy = (i) => [4 + (i % N) * S + S / 2, 42 + Math.floor(i / N) * S + S / 2];
  const touch = (a, b) => a !== b && Math.abs((a % N) - (b % N)) < 2 && Math.abs(Math.floor(a / N) - Math.floor(b / N)) < 2, around = (i) => g.map((_, j) => j).filter((j) => touch(i, j)), can = () => g.some((v, i) => around(i).filter((j) => g[j] === v).length > 1);
  const fill = () => { do g = Array.from({ length: N * M }, fresh); while (!can()); }; fill();
  const hit = (q) => { const i = Math.floor((q.x - 4) / S) + Math.floor((q.y - 42) / S) * N, ok = q.x > 4 && q.y > 42 && q.x < 4 + N * S && i < N * M; if (!ok) return -1; const [x, y] = xy(i); return Math.hypot(x - q.x, y - q.y) < S * 0.46 ? i : -1; };
  const go = (i) => { if (i < 0) return; if (path.length > 1 && path[path.length - 2] === i) { path.pop(); ctx.sfx('tap'); return; } if (path.includes(i)) return; if (!path.length || (g[i] === g[path[0]] && touch(i, path[path.length - 1]))) { path.push(i); ctx.sfx('tap'); } };
  let down = false; cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (over) return; try { cv.el.setPointerCapture(e.pointerId); } catch { /* already lifted */ } down = true; path = []; go(hit(cv.at(e))); }); cv.el.addEventListener('pointermove', (e) => { if (down) go(hit(cv.at(e))); });
  const end = () => {
    if (!down) return; down = false; const p = path; path = []; if (p.length < 3 || over) return;
    const k = g[p[0]], up = p.length >= 6 ? 2 : 1, last = p[p.length - 1], got = p.length * (k + 1) + (p.length >= 6 ? 10 : 0), to = k + up; score += got; left--; const [x, y] = xy(last); fl.add(x, y - 10, `+${got}`); ctx.sfx(up > 1 ? 'win' : 'good');
    if (to > LAST) { score += 100; ctx.note('Off to space! +100'); } p.forEach((i) => { g[i] = -1; }); g[last] = to > LAST ? -1 : to; pop[last] = 1;
    for (let a = 0; a < N; a++) { const col = []; for (let b = M - 1; b >= 0; b--) if (g[b * N + a] >= 0) col.push([g[b * N + a], b, pop[b * N + a]]); for (let b = M - 1, n = 0; b >= 0; b--, n++) { const i = b * N + a, v = col[n]; g[i] = v ? v[0] : fresh(); off[i] = v ? b - v[1] : b + 2; pop[i] = v ? v[2] : 0; } }
    if (!can()) { ctx.note('No chains left, so everyone moved.'); do { const s = r.shuffle(g.slice()); s.forEach((v, i) => { g[i] = r() < 0.4 ? fresh() : v; }); } while (!can()); off.fill(3); }
    ctx.score(score); if (!ctx.online && left <= 0 && !over) { over = true; ctx.over('No moves left.'); }
  };
  cv.el.addEventListener('pointerup', end); cv.el.addEventListener('pointercancel', () => { down = false; path = []; });
  const stop = frames((dt) => {
    t += dt; c.fillStyle = '#efe6ff'; c.fillRect(0, 0, WD, HT); say(c, ctx.online ? 'Join 3 or more' : `${left} ${left === 1 ? 'move' : 'moves'} left`, 12, 22, 19, K, 'left');
    if (path.length) { const k = g[path[0]], to = Math.min(LAST, k + (path.length >= 6 ? 2 : 1)); if (path.length > 2) { say(c, `${path.length} make a`, WD - 48, 22, 16, K, 'right'); creature(c, to, WD - 24, 21, 18, { bubble: true }); } else say(c, KIN[k], WD - 12, 22, 17, K, 'right'); }
    c.save(); c.beginPath(); c.rect(0, 40, WD, HT); c.clip(); if (path.length > 1) { c.strokeStyle = K; c.lineWidth = 12; c.lineCap = c.lineJoin = 'round'; c.beginPath(); path.forEach((i, n) => { const [x, y] = xy(i); n ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
    g.forEach((k, i) => { off[i] = Math.max(0, off[i] - 0.22 * dt); pop[i] = Math.max(0, pop[i] - 0.05 * dt); const [x, y] = xy(i), on = path.includes(i); if (on) disc(c, x, y - off[i] * S, 26, K); c.globalAlpha = path.length && !on && k !== g[path[0]] ? 0.45 : 1; creature(c, k, x, y - off[i] * S, 22 + pop[i] * 5, { bubble: true, t: on ? t * 3 + i : 0 }); c.globalAlpha = 1; }); c.restore(); fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); }, final: () => score, _peek: () => ({ g, S, touch, left }) };
}

/* ---------- Germ Swarm ---------- */
const GENES = [
  ['fast', 'Quick spit', 'Spit more often', 6], ['multi', 'Double spit', 'One more shot each time', 4], ['dmg', 'Venom', 'Each hit hurts more', 6], ['spike', 'Spikes', 'A spike circles around you', 5],
  ['legs', 'Strong legs', 'Move faster', 4], ['nose', 'Long nose', 'Pull genes in from further', 4], ['shell', 'Hard shell', 'One more heart, and heal one', 4], ['stink', 'Bad smell', 'Hurts germs that come close', 5],
];
export function evoswarm(root, ctx) {
  const WD = 320, HT = 420, cv = canvas(WD, HT), c = cv.ctx, r = rng('evoswarm' + ctx.seed), fl = floats(), pace = PACE[ctx.level], st = steering(cv), box = h('div.evobox', null, cv.el); root.append(box);
  let me, germs, shots, orbs, has, xp, lvl, t = 0, clockT = 0, score = 0, wait = 0, fire = 0, over = false, menu = null, safe = 60, k = 0, from = null;
  const lv = (id) => has[id] || 0, need = () => 4 + lvl * 3, reset = () => { me = { x: WD / 2, y: HT / 2, hp: 4, max: 4, face: 1 }; germs = []; shots = []; orbs = []; has = {}; xp = 0; lvl = 0; k = 0; safe = 90; clockT = 0; }; reset();
  cv.el.addEventListener('pointerdown', () => { from = { x: st.x, y: st.y }; }); cv.el.addEventListener('pointerup', () => { from = null; });
  const spawn = () => { const side = r.int(4), a = r(), hard = clockT / 3600, z = r(), type = z < 0.12 + hard * 0.05 && clockT > 1500 ? 2 : z < 0.36 && clockT > 600 ? 1 : 0; germs.push({ x: side < 2 ? a * WD : side === 2 ? -16 : WD + 16, y: side > 1 ? a * HT : side ? HT + 16 : -16, type, hp: [1, 1, 6][type] * (1 + hard * 1.2 + hard * hard * 0.6), v: [0.4, 0.72, 0.3][type] * pace * (1 + hard * 0.14), q: [11, 8, 19][type], ph: r() * 9, hit: 0 }); };
  const kill = (g) => { g.gone = true; const got = [1, 2, 5][g.type]; score += got; ctx.score(score); orbs.push({ x: g.x, y: g.y, n: got }); ctx.sfx('pop'); }, hurt = (g, d) => { if (g.gone) return; g.hp -= d; g.hit = 5; if (g.hp <= 0) kill(g); };
  const grow = () => { xp -= need(); lvl++; k = Math.min(LAST, Math.floor(lvl / 2)); const opts = r.shuffle(GENES.filter((q) => lv(q[0]) < q[3])).slice(0, 3); if (!opts.length) { me.hp = me.max; return; } ctx.sfx('win'); menu = h('div.evopick', { role: 'dialog', 'aria-label': 'Choose a mutation' }, h('b', null, lvl % 2 === 0 && k <= LAST ? `You are a ${KIN[k].toLowerCase()} now. Pick a mutation` : 'Pick a mutation'), opts.map((q, i) => h('button', { type: 'button', onclick: () => take(q[0]) }, h('strong', null, q[1]), h('span', null, q[2])))); menu.opts = opts; box.append(menu); };
  const take = (id) => { has[id] = lv(id) + 1; if (id === 'shell') { me.max++; me.hp = Math.min(me.max, me.hp + 2); } menu.remove(); menu = null; safe = Math.max(safe, 45); st.k = {}; ctx.sfx('go'); };
  const stop = frames((dt) => {
    if (!over && !menu) {
      t += dt; clockT += dt; safe -= dt; let ax = st.dx(), ay = st.dy(); if (!ax && !ay && st.down && from) { ax = (st.x - from.x) / 34; ay = (st.y - from.y) / 34; } const d = Math.hypot(ax, ay); if (d > 1) { ax /= d; ay /= d; if (d > 1.6 && from && st.down) { from.x += (st.x - from.x) * 0.1; from.y += (st.y - from.y) * 0.1; } } const sp = (1.75 + lv('legs') * 0.28) * dt; me.x = clamp(me.x + ax * sp, 16, WD - 16); me.y = clamp(me.y + ay * sp, 16, HT - 16); if (Math.abs(ax) > 0.1) me.face = Math.sign(ax);
      wait -= dt; if (wait <= 0 && germs.length < 70) { spawn(); wait = Math.max(6, 74 - clockT / 85) / pace; }
      fire -= dt; if (fire <= 0 && germs.length) { let best = null, bd = 210; for (const g of germs) { const q = Math.hypot(g.x - me.x, g.y - me.y); if (q < bd) { bd = q; best = g; } } if (best) { const a = Math.atan2(best.y - me.y, best.x - me.x), n = 1 + lv('multi'); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.2; shots.push({ x: me.x, y: me.y, vx: Math.cos(b) * 5, vy: Math.sin(b) * 5, t: 0 }); } fire = 27 * 0.84 ** lv('fast'); } }
      for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.t += dt; if (s.t > 60) s.gone = true; else for (const g of germs) if (!g.gone && Math.hypot(g.x - s.x, g.y - s.y) < g.q + 5) { s.gone = true; hurt(g, 1 + lv('dmg') * 0.6); break; } }
      const sn = lv('spike'), sr = 40, stink = lv('stink') ? 34 + lv('stink') * 9 : 0;
      for (const g of germs) { if (g.gone) continue; const dx = me.x - g.x, dy = me.y - g.y, q = Math.hypot(dx, dy) || 1, w = Math.sin(t * 0.05 + g.ph) * 0.3; g.hit -= dt; const slow = g.hit > 0 ? 0.3 : 1; g.x += (dx / q + (w * dy) / q) * g.v * slow * dt; g.y += (dy / q - (w * dx) / q) * g.v * slow * dt; for (let i = 0; i < sn; i++) { const a = t * 0.06 + (i / sn) * TAU; if (Math.hypot(me.x + Math.cos(a) * sr - g.x, me.y + Math.sin(a) * sr - g.y) < g.q + 7) { hurt(g, 0.14 * dt * (1 + lv('dmg') * 0.3)); } } if (stink && q < stink + g.q) hurt(g, 0.02 * dt * (1 + lv('stink') * 0.4)); if (!g.gone && q < g.q + 12 && safe <= 0) { me.hp--; safe = 70; ctx.sfx('hit'); ctx.buzz(80); germs.forEach((o) => { const a = Math.atan2(o.y - me.y, o.x - me.x); if (Math.hypot(o.x - me.x, o.y - me.y) < 90) { o.x += Math.cos(a) * 34; o.y += Math.sin(a) * 34; } }); if (me.hp <= 0) { if (ctx.online) { reset(); ctx.note('The swarm got you. Start again, and your points are safe.'); return; } over = true; ctx.over(`You lasted ${Math.round(clockT / 60)} seconds as a ${KIN[k].toLowerCase()}.`); return; } } }
      for (let i = 0; i < germs.length; i++) for (let j = i + 1; j < germs.length; j++) { const a = germs[i], b = germs[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.q + b.q) * 0.8, q = Math.hypot(dx, dy) || 1; if (q < m) { const p = ((m - q) / q) * 0.25; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; } }
      const pull = 34 + lv('nose') * 24; for (const o of orbs) { const q = Math.hypot(me.x - o.x, me.y - o.y) || 1; if (q < pull) { o.x += ((me.x - o.x) / q) * 4 * dt; o.y += ((me.y - o.y) / q) * 4 * dt; } if (q < 18) { o.gone = true; xp += o.n; ctx.sfx('tap'); } } germs = germs.filter((g) => !g.gone); shots = shots.filter((s) => !s.gone); orbs = orbs.filter((o) => !o.gone).slice(-60); if (xp >= need()) grow();
    }
    c.fillStyle = '#ffe4ea'; c.fillRect(0, 0, WD, HT); c.fillStyle = '#ffd3dd'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse((i * 83) % WD, (i * 131) % HT, 16 + (i % 3) * 8, 11 + (i % 4) * 4, i, 0, 7); c.fill(); }
    if (lv('stink')) { c.fillStyle = 'rgba(95,158,47,.2)'; c.beginPath(); c.arc(me.x, me.y, 34 + lv('stink') * 9 + Math.sin(t * 0.1) * 3, 0, 7); c.fill(); }
    for (const o of orbs) { c.save(); c.translate(o.x, o.y); c.rotate(t * 0.05); slab(c, -4, -4, 8, 8, 2, o.n > 2 ? Y : T); c.restore(); }
    for (const g of germs) { const f = g.hit > 0 ? W : ['#8d5bd6', '#e0663a', '#3a6b8f'][g.type]; c.fillStyle = f; c.beginPath(); const n = g.type === 1 ? 5 : 9; for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * TAU + t * 0.02 + g.ph, q = g.q * (i % 2 ? 0.8 : 1.16); c.lineTo(g.x + Math.cos(a) * q, g.y + Math.sin(a) * q); } c.fill(); const e = g.q * 0.34; for (const s of [-1, 1]) { disc(c, g.x + s * e, g.y - 1, g.q * 0.27, W); disc(c, g.x + s * e + Math.sign(me.x - g.x), g.y, g.q * 0.13, K); } c.strokeStyle = K; c.lineWidth = 1.8; c.beginPath(); c.moveTo(g.x - e * 1.7, g.y - g.q * 0.55); c.lineTo(g.x - e * 0.5, g.y - g.q * 0.32); c.moveTo(g.x + e * 1.7, g.y - g.q * 0.55); c.lineTo(g.x + e * 0.5, g.y - g.q * 0.32); c.stroke(); }
    for (const s of shots) { disc(c, s.x, s.y, 5, '#2f8a4c'); disc(c, s.x - 1, s.y - 1, 2, '#c3f0a0'); } for (let i = 0; i < lv('spike'); i++) { const a = t * 0.06 + (i / lv('spike')) * TAU, x = me.x + Math.cos(a) * 40, y = me.y + Math.sin(a) * 40; c.save(); c.translate(x, y); c.rotate(a + 1.57); c.fillStyle = K; c.beginPath(); c.moveTo(12, 0); c.lineTo(-7, -6); c.lineTo(-7, 6); c.fill(); c.restore(); }
    if (safe <= 0 || Math.floor(t / 4) % 2 || over) { disc(c, me.x, me.y, 21, W); creature(c, k, me.x, me.y, 19, { bubble: true, t: t * 2, flip: me.face < 0 }); } for (let i = 0; i < me.max; i++) heart(c, 18 + i * 22, 18, i < me.hp); slab(c, 10, HT - 18, WD - 20, 9, 4.5, 'rgba(36,26,61,.16)'); slab(c, 10, HT - 18, Math.max(9, (WD - 20) * clamp(xp / need(), 0, 1)), 9, 4.5, T);
    if (clockT < 200 && !st.down) say(c, 'Drag to move. You spit by yourself', WD / 2, HT - 44, 18, K); fl.draw(c, dt);
  });
  return { destroy() { stop(); cv.stop(); menu?.remove(); }, final: () => score, _peek: () => ({ me, germs, orbs, menu, lvl }), key(e, down) { if (menu) { const i = +e.key - 1; if (down && menu.opts[i]) { take(menu.opts[i][0]); return true; } } return st.key(e, down); } };
}
