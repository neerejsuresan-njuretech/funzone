// Screens and controls for the real-time games. seats: which players this phone controls.
import { h, s, canvas, icon, calm } from '../lib/dom.js';
import { SEAT } from '../games.js';
import { RING, TABLE, FIELD } from '../logic/live.js';

const K = '#241a3d', W = '#fff', Y = '#ffc21f';
const say = (c, str, x, y, size, f = K, a = 'center') => { c.font = `800 ${size}px "Baloo Chettan 2", sans-serif`; c.textAlign = a; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(str, x, y); };
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const slab = (c, x, y, w, ht, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, ht, r); c.fill(); };
// A button that reports press and release, and works with several fingers at once.
const pad = (cls, label, down, up) => {
  const el = h('button.' + cls, { type: 'button', 'aria-label': typeof label === 'string' ? label : cls }, typeof label === 'string' ? label : icon(label.icon));
  const off = (e) => { e.preventDefault(); if (el.classList.contains('hold')) { el.classList.remove('hold'); up?.(); } };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* the finger already lifted */ } el.classList.add('hold'); down(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, off);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return el;
};

/* ---------- Kalari Fight ---------- */
const KEYS = [{ a: 'l', d: 'r', w: 'j', s: 'b', f: 'p', g: 'k', h: 's' }, { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'j', ArrowDown: 'b', k: 'p', l: 'k', ';': 's' }];
const LOOK = [{ skin: '#8a5234', cloth: '#f0442f', band: '#ffc21f' }, { skin: '#a5683f', cloth: '#2f6fed', band: '#ffffff' }];
export function fight(root, ctx) {
  const tall = innerHeight > innerWidth, CW = tall ? 360 : RING.w, CH = tall ? 310 : RING.h, cv = canvas(CW, CH, 'stage.wide'), c = cv.ctx, seen = { id: 0 }, cam = { x: 240, z: CW / 330 };
  let sparks = [], shake = 0, lastPhase = '', t = 0;
  const ins = [0, 1].map(() => ({ x: 0, b: 0, j: 0, p: 0, k: 0, s: 0, l: 0, r: 0 }));
  const act = (seat, k, on) => {
    const i = ins[seat];
    if (k === 'l' || k === 'r') { i[k] = on ? 1 : 0; i.x = i.r - i.l; } else if (k === 'b') i.b = on ? 1 : 0; else if (on) i[k]++; else return;
    ctx.send(seat, { x: i.x, b: i.b, j: i.j, p: i.p, k: i.k, s: i.s });
  };
  const power = [];
  const panel = (seat) => {
    const b = (cls, label, k) => pad(cls, label, () => act(seat, k, true), () => act(seat, k, false));
    power[seat] = b('hit.pow', 'Power', 's');
    return h('div.fightpad.s' + seat, { style: { '--c': SEAT[seat] } }, h('div.steer', null, b('dir', { icon: 'left' }, 'l'), b('dir', { icon: 'right' }, 'r'), b('dir', { icon: 'up' }, 'j'), b('dir.guard', 'Guard', 'b')), h('div.hits', null, b('hit', 'Punch', 'p'), b('hit', 'Kick', 'k'), power[seat]));
  };
  root.classList.add('fight', ctx.seats.length > 1 ? 'two' : 'one');
  root.append(cv.el, h('div.pads', null, ctx.seats.map(panel)));

  const man = (a, i) => {
    const L = LOOK[i], { st } = a, q = a.t, f = a.face, air = a.y > 0;
    // Joint positions relative to the feet, y up. Each pose is [hip, chest, head, hand1, hand2, foot1, foot2].
    const bob = Math.sin(t * 0.12 + i * 2) * 1.4;
    let P = { hip: [0, 40], ch: [2, 66 + bob], hd: [4, 84 + bob], h1: [20, 66 + bob], h2: [14, 56 + bob], f1: [14, 0], f2: [-13, 0] };
    if (st === 'walk') { const w = Math.sin(q * 0.3); P = { ...P, f1: [14 * w, Math.max(0, w * 5)], f2: [-14 * w, Math.max(0, -w * 5)], hip: [0, 41] }; }
    if (st === 'jump') P = { ...P, f1: [10, 14], f2: [-8, 8], h1: [16, 80], h2: [-14, 78] };
    if (st === 'block') P = { ...P, hip: [-3, 34], ch: [-4, 58], hd: [-3, 74], h1: [12, 78], h2: [12, 62] };
    const go = (on, off, len) => (q < on ? q / on : q <= off ? 1 : Math.max(0, 1 - (q - off) / (len - off)));
    if (st === 'punch') { const e = go(5, 8, 18); P = { ...P, ch: [2 + 7 * e, 65], hd: [4 + 7 * e, 82], h1: [18 + 30 * e, 70], h2: [4, 60] }; }
    if (st === 'kick') { const e = go(10, 14, 28); P = { ...P, hip: [0, 42], ch: [-9 * e, 65], hd: [-13 * e, 81], f1: [14 + 46 * e, 58 * e], h1: [8 - 14 * e, 66], h2: [-14, 60] }; }
    if (st === 'fly') P = { ...P, hip: [0, 40], ch: [-9, 60], hd: [-10, 77], f1: [42, 22], f2: [-6, 18], h1: [6, 72], h2: [-24, 66] };
    if (st === 'special') { const e = go(14, 24, 46), w = q < 14 ? q / 14 : 1; P = { ...P, hip: [6 * e, 36], ch: [14 * e - 6 * w, 60], hd: [18 * e - 5 * w, 77], h1: [44 * e - 18 * w * (1 - e), 66 + 20 * w * (1 - e)], h2: [40 * e - 14 * (1 - e), 58], f1: [28 * e + 14 * (1 - e), 0], f2: [-22, 0] }; }
    if (st === 'hurt') P = { ...P, hip: [-3, 38], ch: [-13, 62], hd: [-20, 78], h1: [8, 56], h2: [-8, 48] };
    if (st === 'ko' && !air) P = { hip: [0, 8], ch: [-26, 8], hd: [-44, 9], h1: [-30, 3], h2: [-54, 4], f1: [26, 4], f2: [30, 10] }; else if (st === 'ko') P = { hip: [0, 34], ch: [-20, 46], hd: [-34, 52], h1: [-8, 62], h2: [-30, 66], f1: [22, 46], f2: [18, 32] };
    const X = (p) => a.x + p[0] * f, Yy = (p) => RING.floor - a.y - p[1];
    const limb = (list, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); list.forEach((p, k) => c[k ? 'lineTo' : 'moveTo'](X(p), Yy(p))); c.stroke(); };
    const bend = (p, q2, d, up = 0) => [(p[0] + q2[0]) / 2 + d, (p[1] + q2[1]) / 2 + up];
    c.fillStyle = 'rgba(36,26,61,.2)'; c.beginPath(); c.ellipse(a.x, RING.floor + 5, 28 - a.y * 0.08, 6, 0, 0, 7); c.fill();
    const down = st === 'ko' && !air;
    limb([P.ch, bend(P.ch, P.h2, -4, -5), P.h2], 8.5, '#5d3520'); limb([P.hip, bend(P.hip, P.f2, down ? 0 : 5), P.f2], 11, '#5d3520');
    limb([P.hip, P.ch], 20, L.skin);
    limb([P.hip, bend(P.hip, P.f1, down ? 0 : 6), P.f1], 11, L.skin);
    // Mundu tied for a fight, and a waist cloth.
    limb([P.hip, bend(P.hip, P.f1, down ? 0 : 6)], 15, L.cloth); limb([P.hip, bend(P.hip, P.f2, down ? 0 : 5)], 15, L.cloth); limb([[P.hip[0], P.hip[1] - 1], [P.hip[0] + 1, P.hip[1] + 5]], 21, L.cloth); limb([[P.hip[0] - 7, P.hip[1] + 7], [P.hip[0] + 9, P.hip[1] + 7]], 5, L.band);
    disc(c, X(P.hd), Yy(P.hd), 11, L.skin); c.fillStyle = K; c.beginPath(); c.arc(X(P.hd) - f * 1.5, Yy(P.hd) - 2, 11, f > 0 ? Math.PI * 0.75 : -Math.PI * 0.55, f > 0 ? Math.PI * 1.75 + 0.25 : Math.PI * 0.25); c.fill();
    limb([[P.hd[0] - 10, P.hd[1] + 4], [P.hd[0] + 10, P.hd[1] + 5]], 3.5, L.band); disc(c, X([P.hd[0] + 6, 0]), Yy(P.hd) - 0.5, 1.6, K);
    limb([P.ch, bend(P.ch, P.h1, -2, -6), P.h1], 8.5, L.skin); disc(c, X(P.h1), Yy(P.h1), 5.5, L.band);
    if (st === 'special' && q > 8 && q < 34) { c.strokeStyle = i ? '#bcd3ff' : '#ffe08a'; c.lineWidth = 7 * (1 - Math.abs(q - 20) / 18); c.beginPath(); c.arc(a.x + 26 * f, RING.floor - 58, 58, f > 0 ? -1.7 : Math.PI - 1.2, f > 0 ? 1.2 : Math.PI + 1.7); c.stroke(); }
  };
  return {
    keys: (e, down) => { let used = false; ctx.seats.forEach((seat, n) => { const map = ctx.seats.length > 1 ? KEYS[n] : { ...KEYS[1], ...KEYS[0], ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'j', ArrowDown: 'b', k: 'p', l: 'k' }, k = map[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) { used = true; if (!e.repeat) act(seat, k, down); } }); return used; },
    draw(st, dt) {
      t += dt;
      for (const x of st.fx) if (x.id > seen.id) { seen.id = x.id; sparks.push({ ...x, t: 0 }); ctx.sfx(x.k === 'guard' ? 'guard' : 'hit'); if (x.k !== 'guard') { shake = x.k === 'special' ? 14 : 5; if (ctx.seats.length === 1 && x.by !== ctx.seats[0]) ctx.buzz(30); } }
      if (st.phase !== lastPhase) { if (st.phase === 'fight') ctx.sfx('go'); lastPhase = st.phase; }
      // The camera closes in when the fighters are near each other.
      const gap = Math.abs(st.f[0].x - st.f[1].x), z = Math.max(CW / RING.w, Math.min(tall ? CW / 250 : 1.5, CW / (gap + 170))), half = CW / 2 / cam.z;
      cam.z += (z - cam.z) * Math.min(1, 0.08 * dt); cam.x += (Math.max(half, Math.min(RING.w - half, (st.f[0].x + st.f[1].x) / 2)) - cam.x) * Math.min(1, 0.14 * dt);
      c.save(); if (shake > 0) { shake -= dt; if (!calm()) c.translate(Math.sin(t * 3) * 3, Math.cos(t * 4) * 2); }
      c.translate(CW / 2, CH - 40); c.scale(cam.z, cam.z); c.translate(-Math.max(half, Math.min(RING.w - half, cam.x)), -RING.floor);
      // The kalari: laterite walls, a lamp and a red-earth floor.
      c.fillStyle = '#ffb48f'; c.fillRect(-20, -260, 520, 560); c.fillStyle = '#f79c74'; for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) c.fillRect(x * 60 - (y % 2) * 30 + 2, 48 + y * 32, 56, 28);
      c.fillStyle = '#7d2f1d'; c.fillRect(-20, -260, 520, 302); c.beginPath(); for (let i = 0; i < 12; i++) { c.moveTo(i * 44 - 10, 42); c.lineTo(i * 44 + 12, 56); c.lineTo(i * 44 + 34, 42); } c.fill();
      c.fillStyle = '#c65336'; c.fillRect(-20, 206, 520, 120); c.fillStyle = '#b4452b'; c.fillRect(-20, 206, 520, 6);
      slab(c, 236, 120, 8, 88, 2, '#8a5a12'); slab(c, 222, 202, 36, 7, 3, '#8a5a12'); slab(c, 224, 116, 32, 7, 3, '#8a5a12'); for (const x of [228, 240, 252]) { c.fillStyle = Y; c.beginPath(); c.ellipse(x, 109 + Math.sin(t * 0.2 + x) * 1, 3, 7, 0, 0, 7); c.fill(); }
      const back = st.f[0].st === 'hurt' || st.f[0].st === 'ko' ? 0 : 1; man(st.f[back], back); man(st.f[1 - back], 1 - back);
      sparks = sparks.filter((q) => (q.t += dt) < 14); for (const q of sparks) { const e = q.t / 14, n = q.k === 'special' ? 10 : 7; c.strokeStyle = q.k === 'guard' ? W : Y; c.lineWidth = 4 * (1 - e); c.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + q.id, r1 = 6 + e * 16, r2 = 12 + e * (q.k === 'special' ? 44 : 28); c.moveTo(q.x + Math.cos(a) * r1, RING.floor - q.y + Math.sin(a) * r1); c.lineTo(q.x + Math.cos(a) * r2, RING.floor - q.y + Math.sin(a) * r2); } c.stroke(); }
      c.restore();
      const mid = CW / 2, w = mid - 40;
      st.f.forEach((a, i) => {
        const x = i ? CW - 12 - w : 12, hp = (a.hp / 100) * w, pw = (a.pow / 100) * w * 0.62;
        slab(c, x - 3, 9, w + 6, 20, 6, K); c.fillStyle = a.hp > 30 ? '#5fd068' : '#ff5a4a'; c.fillRect(i ? x : x + w - hp, 12, hp, 14);
        slab(c, i ? x + w * 0.38 - 3 : x - 3, 31, w * 0.62 + 6, 10, 5, K); c.fillStyle = a.pow >= 100 && Math.floor(t / 8) % 2 ? W : Y; c.fillRect(i ? x + w - pw : x, 34, pw, 4);
        say(c, ctx.names[i], i ? CW - 13 : 13, 53, 15, W, i ? 'right' : 'left');
        for (let k = 0; k < st.need; k++) { const px = mid + (i ? 1 : -1) * (32 + k * 15); disc(c, px, 37, 6, W); disc(c, px, 37, 4.2, st.wins[i] > k ? '#f0442f' : K); }
        power[i]?.classList.toggle('ready', a.pow >= 100);
      });
      disc(c, mid, 22, 20, K); say(c, String(Math.ceil(st.clock / 60)), mid, 24, 21, W);
      const big = (str, size) => { c.lineWidth = 8; c.lineJoin = 'round'; c.strokeStyle = K; c.font = `800 ${size}px "Baloo Chettan 2", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(str, mid, 100); say(c, str, mid, 100, size, Y); };
      if (st.phase === 'ready') big(st.t > 52 ? 'Fight!' : `Round ${st.round}`, 46);
      if (st.phase === 'end') big(st.last < 0 ? 'Even round' : `${ctx.names[st.last]} won it`, 34);
    },
    destroy: () => cv.stop(),
  };
}

/* ---------- Air Hockey ---------- */
export function hockey(root, ctx) {
  const cv = canvas(TABLE.w, TABLE.h + 60, 'stage.tall'), c = cv.ctx, flip = ctx.seats.length === 1 && ctx.seats[0] === 1, held = new Map();
  let hits = 0, goals = 0, trail = [];
  root.append(cv.el);
  const map = (e) => { const q = cv.at(e); let x = q.x, y = q.y - 30; if (flip) { x = TABLE.w - x; y = TABLE.h - y; } return { x: Math.round(x), y: Math.round(y) }; };
  const own = {};
  const send = (seat, q) => { own[seat] = q; ctx.send(seat, q); };
  cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.el.setPointerCapture(e.pointerId); const q = map(e), seat = ctx.seats.length > 1 ? (q.y < TABLE.h / 2 ? 1 : 0) : ctx.seats[0]; held.set(e.pointerId, seat); send(seat, lift(seat, q)); });
  cv.el.addEventListener('pointermove', (e) => { const seat = held.get(e.pointerId); if (seat !== undefined) send(seat, lift(seat, map(e))); });
  for (const t of ['pointerup', 'pointercancel']) cv.el.addEventListener(t, (e) => held.delete(e.pointerId));
  // Keep the mallet just ahead of the finger so you can see it.
  const lift = (seat, q) => ({ x: q.x, y: q.y + (seat ? 14 : -14) });
  return {
    draw(st, dt) {
      if (st.hits > hits) ctx.sfx('tap'); hits = st.hits;
      const g = st.scores[0] + st.scores[1]; if (g > goals) { ctx.sfx('good'); ctx.buzz(60); } goals = g;
      c.clearRect(0, 0, TABLE.w, TABLE.h + 60); c.save(); if (flip) { c.translate(TABLE.w, TABLE.h + 60); c.rotate(Math.PI); } c.translate(0, 30);
      slab(c, 0, -14, TABLE.w, TABLE.h + 28, 26, K); slab(c, 5, 0, TABLE.w - 10, TABLE.h, 18, '#f7fbff');
      const gx = (TABLE.w - TABLE.goal) / 2; c.fillStyle = SEAT[1]; c.fillRect(gx, -14, TABLE.goal, 15); c.fillStyle = SEAT[0]; c.fillRect(gx, TABLE.h - 1, TABLE.goal, 15);
      c.strokeStyle = '#ff9d8a'; c.lineWidth = 4; c.beginPath(); c.moveTo(5, TABLE.h / 2); c.lineTo(TABLE.w - 5, TABLE.h / 2); c.stroke(); c.beginPath(); c.arc(TABLE.w / 2, TABLE.h / 2, 44, 0, 7); c.stroke(); c.strokeStyle = '#bcd6f5'; c.beginPath(); c.arc(TABLE.w / 2, 0, 74, 0, Math.PI); c.stroke(); c.beginPath(); c.arc(TABLE.w / 2, TABLE.h, 74, Math.PI, 0); c.stroke();
      trail.push([st.puck.x, st.puck.y]); if (trail.length > 7) trail.shift(); trail.forEach(([x, y], i) => { c.globalAlpha = i * 0.04; disc(c, x, y, TABLE.puck - 2, K); }); c.globalAlpha = 1;
      if (st.hold > 0 && Math.floor(st.hold / 8) % 2) c.globalAlpha = 0.35; disc(c, st.puck.x, st.puck.y, TABLE.puck, K); disc(c, st.puck.x, st.puck.y, TABLE.puck - 5, '#4b3d70'); c.globalAlpha = 1;
      st.m.forEach((m, i) => { let { x, y } = m; if (ctx.remote && own[i]) { x = Math.max(TABLE.mallet, Math.min(TABLE.w - TABLE.mallet, own[i].x)); y = i ? Math.max(TABLE.mallet, Math.min(TABLE.h / 2 - TABLE.mallet, own[i].y)) : Math.max(TABLE.h / 2 + TABLE.mallet, Math.min(TABLE.h - TABLE.mallet, own[i].y)); } disc(c, x, y, TABLE.mallet, SEAT[i]); disc(c, x, y, TABLE.mallet - 6, 'rgba(255,255,255,.35)'); disc(c, x, y, 10, SEAT[i]); disc(c, x, y, 7, W); });
      [0, 1].forEach((i) => { c.save(); c.translate(TABLE.w - 34, i ? TABLE.h / 2 - 32 : TABLE.h / 2 + 32); if (flip || (ctx.seats.length > 1 && i)) c.rotate(Math.PI); c.globalAlpha = 0.8; say(c, String(st.scores[i]), 0, 2, 40, SEAT[i]); c.restore(); });
      c.restore();
    },
    destroy: () => cv.stop(),
  };
}

/* ---------- Trails ---------- */
const TK = [{ ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }, { w: 0, d: 1, s: 2, a: 3 }];
export function trails(root, ctx) {
  const U = 10, WD = FIELD.w * U, HT = FIELD.h * U, cv = canvas(WD, HT), c = cv.ctx; let boom = [], alive = [], phase = '', round = 0;
  const turn = (seat, d) => ctx.send(seat, { d });
  const dp = (seat) => h('div.dpad.mini.s' + seat, { style: { '--c': SEAT[seat] } }, [['up', 0], ['left', 3], ['right', 1], ['down', 2]].map(([n, d]) => { const el = pad(n, { icon: n }, () => turn(seat, ctx.seats.length > 1 && seat === 1 ? (d + 2) % 4 : d)); el.setAttribute('aria-label', n); return el; }));
  if (ctx.seats.length > 1) { root.classList.add('facing'); const top = dp(1); top.classList.add('far'); root.append(top, cv.el, dp(0)); } else root.append(cv.el, dp(ctx.seats[0]));
  if (ctx.seats.length === 1) { let from = null; cv.el.addEventListener('pointerdown', (e) => { e.preventDefault(); from = [e.clientX, e.clientY]; cv.el.setPointerCapture(e.pointerId); }); cv.el.addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return; turn(ctx.seats[0], Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0); from = [e.clientX, e.clientY]; }); cv.el.addEventListener('pointerup', () => { from = null; }); }
  return {
    keys(e, down) { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; let used = false; ctx.seats.forEach((seat, n) => { const map = ctx.seats.length > 1 ? TK[n] : { ...TK[0], ...TK[1] }; if (k in map) { used = true; if (down && !e.repeat) turn(seat, map[k]); } }); return used; },
    draw(st, dt) {
      if (st.round !== round) { round = st.round; alive = st.p.map((q) => q.on); boom = []; }
      if (st.phase !== phase) { if (st.phase === 'go') ctx.sfx('go'); phase = st.phase; }
      st.p.forEach((q, i) => { if (alive[i] && !q.on) { alive[i] = false; ctx.sfx('boom'); if (ctx.seats.includes(i)) ctx.buzz(90); for (let k = 0; k < 14; k++) boom.push({ x: q.x * U + 5, y: q.y * U + 5, vx: Math.cos(k) * (1 + (k % 3)), vy: Math.sin(k) * (1 + (k % 3)), t: 0, f: SEAT[i] }); } });
      c.fillStyle = '#191230'; c.fillRect(0, 0, WD, HT); c.fillStyle = '#2f2357'; for (let y = 1; y < FIELD.h; y += 2) for (let x = 1; x < FIELD.w; x += 2) c.fillRect(x * U + 4, y * U + 4, 2, 2);
      c.strokeStyle = '#6a55b0'; c.lineWidth = 4; c.strokeRect(1, 1, WD - 2, HT - 2);
      st.p.forEach((q, i) => { c.globalAlpha = q.on ? 1 : 0.35; c.strokeStyle = ['#ff6a55', '#5b96ff', '#28d3bb', '#b48bff'][i]; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); q.pts.forEach(([x, y], k) => c[k ? 'lineTo' : 'moveTo'](x * U + 5, y * U + 5)); c.lineTo(q.x * U + 5, q.y * U + 5); c.stroke(); disc(c, q.x * U + 5, q.y * U + 5, 5.5, W); c.globalAlpha = 1; });
      boom = boom.filter((q) => (q.t += dt) < 36); for (const q of boom) { q.x += q.vx * dt; q.y += q.vy * dt; c.globalAlpha = 1 - q.t / 36; disc(c, q.x, q.y, 4, q.f); } c.globalAlpha = 1;
      if (st.phase === 'ready') { say(c, `Round ${st.round}`, WD / 2, HT / 2, 40, W); st.p.forEach((q, i) => { if (ctx.seats.includes(i)) say(c, 'You', q.x * U + 5, q.y * U + (q.y > 20 ? 26 : -14), 16, W); }); }
      if (st.phase === 'end') say(c, st.last < 0 ? 'Nobody made it' : `${ctx.names[st.last]} wins the round`, WD / 2, HT / 2, 26, W);
    },
    destroy: () => cv.stop(),
  };
}

/* ---------- Boat Race ---------- */
export function boats(root, ctx) {
  const n = ctx.names.length, WD = 340, LH = n > 5 ? 40 : n > 3 ? 56 : 66, HT = 66 + n * LH, cv = canvas(WD, HT), c = cv.ctx, count = {}, side = {}, beat = {}; let t = 0, was = '', done = 0;
  const paddles = {};
  const row = (seat, k) => { const p = paddles[seat]; if (side[seat] === k) { p[k].classList.add('no'); setTimeout(() => p[k].classList.remove('no'), 120); return; } side[seat] = k; count[seat] = (count[seat] || 0) + 1; beat[seat] = 7; ctx.send(seat, { n: count[seat] }); ctx.sfx('tap'); p[k].classList.remove('next'); p[1 - k].classList.add('next'); };
  const set = (seat) => { const a = [0, 1].map((k) => pad('oar', k ? 'Right' : 'Left', () => row(seat, k))); paddles[seat] = a; a[0].classList.add('next'); return h('div.oars.s' + seat, { style: { '--c': SEAT[seat] } }, a); };
  if (ctx.seats.length > 1) { const far = set(ctx.seats[1]); far.classList.add('far'); root.classList.add('facing'); root.append(far, cv.el, set(ctx.seats[0])); } else root.append(cv.el, set(ctx.seats[0]));
  return {
    keys(e, down) { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; let used = false; ctx.seats.forEach((seat, i) => { const m = ctx.seats.length > 1 ? [{ ArrowLeft: 0, ArrowRight: 1 }, { a: 0, d: 1 }][i] : { ArrowLeft: 0, ArrowRight: 1, a: 0, d: 1 }; if (k in m) { used = true; if (down && !e.repeat) row(seat, m[k]); } }); return used; },
    draw(st, dt) {
      t += dt; if (st.phase !== was) { if (st.phase === 'go') ctx.sfx('go'); was = st.phase; } if (st.done.length > done) { ctx.sfx('good'); done = st.done.length; }
      const lead = Math.max(...st.x), mine = ctx.seats.length === 1 ? st.x[ctx.seats[0]] : lead, cam = Math.max(0, Math.min(st.len - 150, Math.max(mine - 70, lead - 190)));
      c.fillStyle = '#ffd98a'; c.fillRect(0, 0, WD, 40); c.fillStyle = '#3f9a5a'; for (let i = 0; i < 9; i++) { const x = ((i * 52 - cam * 0.35) % 468 + 468) % 468 - 40; c.fillStyle = '#7a5230'; c.fillRect(x + 10, 14, 3, 26); c.strokeStyle = '#2f8a4c'; c.lineWidth = 4; c.lineCap = 'round'; for (const a of [-2.6, -2.1, -1.1, -0.5, 0.1, 3.1]) { c.beginPath(); c.moveTo(x + 11, 14); c.quadraticCurveTo(x + 11 + Math.cos(a) * 9, 14 + Math.sin(a) * 9 - 3, x + 11 + Math.cos(a) * 17, 16 + Math.sin(a) * 10 + 4); c.stroke(); } } c.fillStyle = '#5cae5f'; c.fillRect(0, 34, WD, 8);
      c.fillStyle = '#25a08c'; c.fillRect(0, 42, WD, HT - 42);
      for (let i = 0; i < n; i++) { const y = 50 + i * LH; c.fillStyle = i % 2 ? '#25a08c' : '#2bab96'; c.fillRect(0, y - 6, WD, LH); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 6; k++) { const x = ((k * 71 + i * 23 - cam) % 400 + 400) % 400 - 30; c.moveTo(x, y + LH - 11); c.quadraticCurveTo(x + 8, y + LH - 15, x + 16, y + LH - 11); } c.stroke(); }
      const fx = st.len - cam + 108; if (fx < WD + 20) for (let k = 0; k < (HT - 44) / 8; k++) { c.fillStyle = k % 2 ? K : W; c.fillRect(fx, 44 + k * 8, 5, 8); c.fillStyle = k % 2 ? W : K; c.fillRect(fx + 5, 44 + k * 8, 5, 8); }
      for (let i = 0; i < n; i++) {
        const x = st.x[i] - cam + 108, y = 50 + i * LH + LH * 0.46, f = SEAT[i]; beat[i] = Math.max(0, (beat[i] || 0) - dt); const sw = ctx.seats.includes(i) ? (beat[i] ? 5 : -3) : Math.sin(t * 0.25 * Math.max(0.6, st.v[i])) * 5;
        c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - 92 - st.v[i] * 6, y + 5, st.v[i] * 6, 2);
        c.fillStyle = K; c.beginPath(); c.moveTo(x - 90, y + 1); c.quadraticCurveTo(x - 40, y + 12, x - 4, y + 3); c.lineTo(x, y - 1); c.quadraticCurveTo(x - 40, y + 3, x - 84, y); c.quadraticCurveTo(x - 96, y - 6, x - 97, y - 19); c.quadraticCurveTo(x - 101, y - 6, x - 90, y + 1); c.fill(); disc(c, x - 97, y - 18, 2.5, Y);
        for (let k = 0; k < 6; k++) { const px = x - 76 + k * 12; c.strokeStyle = Y; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 2, y); c.lineTo(px - sw, y + 12); c.stroke(); disc(c, px + sw * 0.3, y - 6, 3.6, f); slab(c, px - 3 + sw * 0.15, y - 3, 6, 6, 2, W); }
        const place = st.done.indexOf(i); say(c, `${ctx.names[i]}${place >= 0 ? `, ${['1st', '2nd', '3rd'][place] || place + 1 + 'th'}` : ''}`, Math.max(6, Math.min(WD - 70, x + 8)), y - 1, 13, W, 'left');
      }
      slab(c, 10, 6, WD - 20, 7, 3.5, 'rgba(36,26,61,.25)'); for (let i = n - 1; i >= 0; i--) disc(c, 12 + Math.min(1, st.x[i] / st.len) * (WD - 24), 9.5, ctx.seats.includes(i) ? 7 : 5, SEAT[i]);
      if (st.phase === 'ready') { slab(c, WD / 2 - 46, HT / 2 - 26, 92, 52, 14, K); say(c, String(Math.max(1, Math.ceil((150 - st.t) / 50))), WD / 2, HT / 2 + 3, 40, W); }
      const me = ctx.seats[0], tired = ctx.seats.length === 1 && st.phase === 'go' && st.tired[me] > 5.6 && !st.done.includes(me); if (tired) { slab(c, WD / 2 - 82, HT - 26, 164, 22, 8, '#f0442f'); say(c, 'Too fast! Ease the beat', WD / 2, HT - 14, 14, W); }
    },
    destroy: () => cv.stop(),
  };
}
export { s };
