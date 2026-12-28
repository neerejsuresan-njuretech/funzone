// Real-time games. step() moves the world on by 1/60 s. The phone runs it for local play, the server for online play.
import { rng } from './rng.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = (v) => Math.round(v * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);

/* ---------- Kalari Fight ---------- */
export const RING = { w: 480, h: 270, floor: 226, left: 34, right: 446 };
const HITS = {
  punch: { len: 18, on: 5, off: 8, reach: 46, hurt: 6, stun: 15, push: 1.5, high: 1 },
  kick: { len: 28, on: 10, off: 14, reach: 62, hurt: 10, stun: 21, push: 4.2, high: 1 },
  fly: { len: 40, on: 4, off: 26, reach: 52, hurt: 11, stun: 22, push: 5, high: 0 },
  special: { len: 46, on: 14, off: 24, reach: 98, hurt: 24, stun: 34, push: 10, high: 1 },
};
const ATTACK = (st) => HITS[st];
export const fight = {
  id: 'fight', kind: 'live', min: 2, max: 2, start: 'best3',
  levels: { best3: { name: 'Best of 3 rounds', wins: 2 }, best5: { name: 'Best of 5 rounds', wins: 3 }, best7: { name: 'Best of 7 rounds', wins: 4 } },
  blank: { x: 0, b: 0, j: 0, p: 0, k: 0, s: 0 },
  init(seed, n, level) {
    const s = { n: 2, need: this.levels[level].wins, wins: [0, 0], round: 0, over: false, winners: [], out: [false, false], scores: [0, 0], fx: [], fxid: 0, f: [] };
    this.reset(s);
    return s;
  },
  reset(s) {
    s.round++; s.phase = 'ready'; s.t = 0; s.clock = 50 * 60; s.last = -1;
    s.f = [0, 1].map((i) => ({ x: i ? 330 : 150, y: 0, vx: 0, vy: 0, face: i ? -1 : 1, hp: 100, pow: s.f[i]?.pow || 0, st: 'idle', t: 0, hit: 0, j: s.f[i]?.j ?? 0, p: s.f[i]?.p ?? 0, k: s.f[i]?.k ?? 0, s: s.f[i]?.s ?? 0 }));
  },
  clean(i) { return { x: Math.sign(num(i.x)), b: i.b ? 1 : 0, j: num(i.j), p: num(i.p), k: num(i.k), s: num(i.s) }; },
  step(s, inputs) {
    if (s.over) return;
    s.t++;
    const f = s.f;
    if (s.phase === 'ready') {
      f.forEach((a, i) => { const q = inputs[i]; if (q) { a.j = q.j; a.p = q.p; a.k = q.k; a.s = q.s; } a.t++; });
      if (s.t > 80) { s.phase = 'fight'; s.t = 0; }
      return;
    }
    f.forEach((a, i) => {
      const q = inputs[i] || this.blank, foe = f[1 - i];
      const want = { j: q.j !== a.j, p: q.p !== a.p, k: q.k !== a.k, s: q.s !== a.s };
      a.j = q.j; a.p = q.p; a.k = q.k; a.s = q.s;
      a.t++;
      const air = a.y > 0 || a.vy > 0, live = s.phase === 'fight' && a.hp > 0;
      const act = ATTACK(a.st);
      if (act && a.t >= act.len) { a.st = 'idle'; a.t = 0; }
      if (a.st === 'hurt' && a.t >= a.hit) { a.st = 'idle'; a.t = 0; }
      const free = live && !ATTACK(a.st) && a.st !== 'hurt';
      if (free) {
        if (!air) a.face = foe.x >= a.x ? 1 : -1;
        if (want.s && a.pow >= 100 && !air) { a.st = 'special'; a.t = 0; a.hit = 0; a.pow = 0; a.vx = 0; }
        else if (want.k) { a.st = air ? 'fly' : 'kick'; a.t = 0; a.hit = 0; if (!air) a.vx *= 0.2; }
        else if (want.p) { a.st = air ? 'fly' : 'punch'; a.t = 0; a.hit = 0; if (!air) a.vx = a.face * 0.8; }
        else if (want.j && !air) { a.vy = 7.4; a.y = 0.1; a.vx = q.x * 3.1; a.st = 'jump'; a.t = 0; }
        else if (!air) {
          if (q.b) { if (a.st !== 'block') a.t = 0; a.st = 'block'; a.vx = 0; }
          else { a.vx = q.x * (q.x === a.face ? 2.7 : 2.1); const st = q.x ? 'walk' : 'idle'; if (a.st !== st) { a.st = st; a.t = 0; } }
        } else if (a.st !== 'jump') a.st = 'jump';
      }
      if (a.y > 0 || a.vy > 0) {
        a.y += a.vy; a.vy -= 0.42;
        if (a.y <= 0) { a.y = 0; a.vy = 0; if (a.st === 'jump' || a.st === 'fly') { a.st = 'idle'; a.t = 0; } if (a.st !== 'ko') a.vx = 0; }
      } else if (!free) a.vx *= 0.86;
      a.x = clamp(a.x + a.vx, RING.left, RING.right);
    });
    const gap = f[1].x - f[0].x;
    if (Math.abs(gap) < 34 && Math.abs(f[0].y - f[1].y) < 60) { const d = (34 - Math.abs(gap)) / 2 * (gap >= 0 ? 1 : -1); f[0].x = clamp(f[0].x - d, RING.left, RING.right); f[1].x = clamp(f[1].x + d, RING.left, RING.right); }
    f.forEach((a, i) => {
      const act = ATTACK(a.st), foe = f[1 - i];
      if (!act || a.hit || a.t < act.on || a.t > act.off || foe.hp <= 0) return;
      const d = (foe.x - a.x) * a.face;
      if (d < -8 || d > act.reach || Math.abs(a.y - foe.y) > 62) return;
      a.hit = 1;
      const guard = foe.st === 'block' && foe.face === -a.face;
      const hurt = guard ? Math.ceil(act.hurt * 0.15) : act.hurt;
      foe.hp = Math.max(0, foe.hp - hurt);
      a.pow = Math.min(100, a.pow + (guard ? 4 : act.hurt * 1.6));
      foe.pow = Math.min(100, foe.pow + (guard ? 9 : 7));
      foe.vx = a.face * act.push * (guard ? 0.6 : 1);
      if (!guard) { foe.st = 'hurt'; foe.t = 0; foe.hit = act.stun; if (a.st === 'special') { foe.vy = 4; foe.y = Math.max(foe.y, 0.1); } }
      s.fx.push({ id: ++s.fxid, x: r1((a.x + foe.x) / 2 + a.face * 8), y: r1(foe.y + (a.st === 'punch' ? 74 : 58)), k: guard ? 'guard' : a.st, by: i });
      if (s.fx.length > 4) s.fx.shift();
      if (foe.hp <= 0) { foe.st = 'ko'; foe.t = 0; foe.vy = 4; foe.y = Math.max(foe.y, 0.1); foe.vx = a.face * 4; }
    });
    if (s.phase === 'fight') {
      s.clock--;
      const down = f.map((a) => a.hp <= 0);
      if (down[0] || down[1] || s.clock <= 0) {
        s.last = f[0].hp === f[1].hp ? -1 : f[0].hp > f[1].hp ? 0 : 1;
        if (s.last >= 0) s.wins[s.last]++; else { s.wins[0]++; s.wins[1]++; }
        s.scores = s.wins.slice();
        s.phase = 'end'; s.t = 0;
      }
    } else if (s.phase === 'end' && s.t > 130) {
      const top = Math.max(...s.wins);
      if (top >= s.need) { s.over = true; s.winners = [0, 1].filter((i) => s.wins[i] === top); } else this.reset(s);
    }
  },
  view(s) { return { ...s, f: s.f.map((a) => ({ ...a, x: r1(a.x), y: r1(a.y), vx: r1(a.vx), vy: r1(a.vy) })) }; },
  mix(a, b, t) {
    if (a.round !== b.round) return b;
    return { ...b, f: b.f.map((q, i) => ({ ...q, x: lerp(a.f[i].x, q.x, t), y: lerp(a.f[i].y, q.y, t), t: a.f[i].st === q.st && q.t >= a.f[i].t ? lerp(a.f[i].t, q.t, t) : q.t })) };
  },
  ai(s, p, skill, m) {
    m.i ||= { ...this.blank }; m.wait = (m.wait ?? 0) - 1;
    const me = s.f[p], foe = s.f[1 - p], d = Math.abs(foe.x - me.x), dir = Math.sign(foe.x - me.x) || 1;
    if (m.wait > 0 || s.phase !== 'fight') return m.i;
    const i = m.i, roll = Math.random(), sharp = [0.12, 0.42, 0.74][skill];
    m.wait = [22, 12, 6][skill] + Math.floor(Math.random() * [22, 12, 7][skill]);
    i.x = 0; i.b = 0;
    const danger = ATTACK(foe.st) && foe.t < ATTACK(foe.st).off && d < ATTACK(foe.st).reach + 14;
    if (danger && roll < sharp) { i.b = 1; m.wait = 14; return i; }
    if (me.pow >= 100 && d < 92 && roll < sharp + 0.2) { i.s++; return i; }
    if (d < 48) { if (roll < 0.42) i.p++; else if (roll < 0.62) i.k++; else if (roll < 0.62 + sharp * 0.25) i.b = 1; else i.x = -dir; }
    else if (d < 66) { if (roll < 0.5) i.k++; else if (roll < 0.86) i.x = dir; else i.x = -dir; }
    else if (d < 130 && roll < 0.13) { i.x = dir; i.j++; m.after = 1; }
    else i.x = roll < 0.88 ? dir : 0;
    if (m.after && me.y > 20) { i.k++; m.after = 0; }
    return i;
  },
};

/* ---------- Air Hockey ---------- */
export const TABLE = { w: 300, h: 500, puck: 15, mallet: 25, goal: 118 };
export const hockey = {
  id: 'hockey', kind: 'live', min: 2, max: 2, start: 'five',
  levels: { five: { name: 'First to 5', goals: 5 }, nine: { name: 'First to 9', goals: 9 }, fifteen: { name: 'First to 15', goals: 15 } },
  blank: null,
  init(seed, n, level) {
    return { n: 2, need: this.levels[level].goals, t: 0, hold: 70, over: false, winners: [], out: [false, false], scores: [0, 0], hits: 0, last: -1,
      puck: { x: 150, y: 250, vx: 0, vy: 0 }, m: [{ x: 150, y: 420 }, { x: 150, y: 80 }] };
  },
  clean(i) { return { x: num(i.x, 150), y: num(i.y, 250) }; },
  step(s, inputs) {
    if (s.over) return;
    s.t++;
    const T = TABLE, k = s.puck;
    const vel = s.m.map((m, i) => {
      const q = inputs[i];
      if (!q) return [0, 0];
      const tx = clamp(q.x, T.mallet, T.w - T.mallet), ty = i ? clamp(q.y, T.mallet, T.h / 2 - T.mallet) : clamp(q.y, T.h / 2 + T.mallet, T.h - T.mallet);
      let dx = tx - m.x, dy = ty - m.y;
      const d = Math.hypot(dx, dy), max = 13;
      if (d > max) { dx *= max / d; dy *= max / d; }
      m.x += dx; m.y += dy;
      return [dx, dy];
    });
    if (s.hold > 0) { s.hold--; return; }
    for (let sub = 0; sub < 3; sub++) {
      k.x += k.vx / 3; k.y += k.vy / 3;
      s.m.forEach((m, i) => {
        const dx = k.x - m.x, dy = k.y - m.y, d = Math.hypot(dx, dy) || 0.01, min = T.puck + T.mallet;
        if (d >= min) return;
        const nx = dx / d, ny = dy / d;
        k.x = m.x + nx * min; k.y = m.y + ny * min;
        const rel = (k.vx - vel[i][0]) * nx + (k.vy - vel[i][1]) * ny;
        if (rel < 0) { k.vx -= 1.85 * rel * nx; k.vy -= 1.85 * rel * ny; s.hits++; }
      });
      const mouth = Math.abs(k.x - T.w / 2) < T.goal / 2 - 4;
      if (k.x < T.puck) { k.x = T.puck; k.vx = Math.abs(k.vx) * 0.94; s.hits++; }
      if (k.x > T.w - T.puck) { k.x = T.w - T.puck; k.vx = -Math.abs(k.vx) * 0.94; s.hits++; }
      if (!mouth) {
        if (k.y < T.puck) { k.y = T.puck; k.vy = Math.abs(k.vy) * 0.94; s.hits++; }
        if (k.y > T.h - T.puck) { k.y = T.h - T.puck; k.vy = -Math.abs(k.vy) * 0.94; s.hits++; }
      }
    }
    k.vx *= 0.993; k.vy *= 0.993;
    const sp = Math.hypot(k.vx, k.vy);
    if (sp > 15) { k.vx *= 15 / sp; k.vy *= 15 / sp; }
    // A puck that nobody can move goes back to the middle.
    s.still = sp < 0.7 ? (s.still || 0) + 1 : 0;
    if (s.still > 260) { s.still = 0; s.puck = { x: 150, y: 250, vx: 1.5, vy: s.t % 2 ? 2 : -2 }; }
    if (k.y < -T.puck || k.y > T.h + T.puck) {
      const who = k.y < 0 ? 0 : 1;
      s.scores[who]++; s.last = who; s.hold = 55;
      s.puck = { x: 150, y: who ? 320 : 180, vx: 0, vy: 0 };
      if (s.scores[who] >= s.need) { s.over = true; s.winners = [who]; }
    }
  },
  view(s) { return { ...s, puck: { x: r1(s.puck.x), y: r1(s.puck.y), vx: r1(s.puck.vx), vy: r1(s.puck.vy) }, m: s.m.map((m) => ({ x: r1(m.x), y: r1(m.y) })) }; },
  mix(a, b, t) {
    if (a.scores[0] !== b.scores[0] || a.scores[1] !== b.scores[1]) return b;
    return { ...b, puck: { ...b.puck, x: lerp(a.puck.x, b.puck.x, t), y: lerp(a.puck.y, b.puck.y, t) }, m: b.m.map((m, i) => ({ x: lerp(a.m[i].x, m.x, t), y: lerp(a.m[i].y, m.y, t) })) };
  },
  ai(s, p, skill, m) {
    const T = TABLE, k = s.puck, me = s.m[p], mirror = (y) => (p ? y : T.h - y);
    const y = mirror(k.y), vy = p ? k.vy : -k.vy, speed = [2.6, 4.6, 7.4][skill];
    m.n = (m.n || 0) + 1;
    if (m.n % 30 === 1) m.off = (Math.random() - 0.5) * [70, 34, 14][skill];
    let tx, ty;
    if (y < T.h / 2 + 12 && Math.abs(vy) < 7) { tx = k.x + (m.off || 0) * 0.4; ty = y - (Math.abs(k.x - me.x) < 26 ? -14 : 34); }
    else { tx = lerp(T.w / 2, k.x, vy < 0 ? 0.85 : 0.4) + (m.off || 0) * 0.5; ty = 62; }
    if (y < mirror(me.y) - 4) { tx = k.x + (k.x < T.w / 2 ? 60 : -60); ty = 30; }
    const cx = me.x, cy = mirror(me.y), d = Math.hypot(tx - cx, ty - cy) || 1, st = Math.min(speed, d);
    return { x: cx + ((tx - cx) / d) * st, y: mirror(cy + ((ty - cy) / d) * st) };
  },
};

/* ---------- Trails ---------- */
export const FIELD = { w: 34, h: 44 };
const WAY = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const SPAWN = [[8, 36, 0], [25, 7, 2], [25, 36, 0], [8, 7, 2]];
export const trails = {
  id: 'trails', kind: 'live', min: 2, max: 4, start: 'three',
  levels: { three: { name: 'First to 3 rounds', need: 3 }, five: { name: 'First to 5 rounds', need: 5 }, eight: { name: 'First to 8 rounds', need: 8 } },
  blank: null,
  init(seed, n, level) {
    const s = { n, need: this.levels[level].need, scores: Array(n).fill(0), out: Array(n).fill(false), over: false, winners: [], round: 0 };
    this.reset(s);
    return s;
  },
  reset(s) {
    s.round++; s.t = 0; s.phase = 'ready'; s.last = -1; s.tick = 0;
    s.p = Array.from({ length: s.n }, (_, i) => { const [x, y, d] = SPAWN[i]; return { x, y, d, on: !s.out[i], pts: [[x, y]] }; });
    s._g = new Uint8Array(FIELD.w * FIELD.h);
    s.p.forEach((q, i) => { if (q.on) s._g[q.y * FIELD.w + q.x] = i + 1; });
  },
  clean(i) { return { d: clamp(Math.round(num(i.d)), 0, 3) }; },
  step(s, inputs) {
    if (s.over) return;
    s.t++;
    if (s.phase === 'ready') { if (s.t > 75) { s.phase = 'go'; s.t = 0; } return; }
    if (s.phase === 'end') {
      if (s.t > 95) {
        const top = Math.max(...s.scores);
        if (top >= s.need) { s.over = true; s.winners = s.scores.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0); } else this.reset(s);
      }
      return;
    }
    s.p.forEach((q, i) => { if (s.out[i]) q.on = false; });
    const every = s.t < 600 ? 6 : s.t < 1200 ? 5 : 4;
    if (s.t % every === 0) {
      s.tick++;
      const heads = s.p.map((q, i) => {
        if (!q.on) return -1;
        const want = inputs[i]?.d;
        if (want !== undefined && want !== q.d && want !== (q.d + 2) % 4) { q.d = want; q.pts.push([q.x, q.y]); }
        q.x += WAY[q.d][0]; q.y += WAY[q.d][1];
        return q.x < 0 || q.y < 0 || q.x >= FIELD.w || q.y >= FIELD.h ? -2 : q.y * FIELD.w + q.x;
      });
      heads.forEach((c, i) => { if (s.p[i].on && (c === -2 || s._g[c] || heads.some((e, j) => j !== i && e === c))) s.p[i].hit = 1; });
      heads.forEach((c, i) => {
        const q = s.p[i];
        if (!q.on) return;
        if (q.hit) { q.on = false; q.x = clamp(q.x, 0, FIELD.w - 1); q.y = clamp(q.y, 0, FIELD.h - 1); } else s._g[c] = i + 1;
      });
    }
    const alive = s.p.map((q, i) => (q.on ? i : -1)).filter((i) => i >= 0);
    if (alive.length <= 1) { s.last = alive[0] ?? -1; if (alive.length) s.scores[alive[0]]++; s.phase = 'end'; s.t = 0; }
  },
  view(s) { const { _g, ...v } = s; return v; },
  mix(a, b) { return b; },
  ai(s, p, skill, m) {
    const q = s.p[p];
    if (!q?.on || !s._g) return { d: q?.d ?? 0 };
    if (m.tick === s.tick && m.r === s.round) return m.i;
    m.tick = s.tick; m.r = s.round;
    const free = (x, y) => x >= 0 && y >= 0 && x < FIELD.w && y < FIELD.h && !s._g[y * FIELD.w + x];
    const room = (x, y) => {
      if (!free(x, y)) return 0;
      const seen = new Set([y * FIELD.w + x]), st = [[x, y]], cap = [18, 90, 420][skill];
      while (st.length && seen.size < cap) { const [a, b] = st.shift(); for (const [dx, dy] of WAY) { const c = (b + dy) * FIELD.w + a + dx; if (free(a + dx, b + dy) && !seen.has(c)) { seen.add(c); st.push([a + dx, b + dy]); } } }
      return seen.size;
    };
    let best = q.d, top = -1;
    for (const d of [q.d, (q.d + 1) % 4, (q.d + 3) % 4]) {
      const x = q.x + WAY[d][0], y = q.y + WAY[d][1];
      let v = room(x, y);
      if (!v) continue;
      let run = 0;
      while (run < 6 && free(x + WAY[d][0] * run, y + WAY[d][1] * run)) run++;
      v += run * 0.6 + (d === q.d ? 2.2 : 0) + Math.random() * [6, 2, 1][skill];
      if (v > top) { top = v; best = d; }
    }
    return (m.i = { d: best });
  },
};

/* ---------- Boat Race ---------- */
export const boats = {
  id: 'boats', kind: 'live', min: 2, max: 8, start: 'sprint',
  levels: { sprint: { name: 'Sprint', len: 1500 }, long: { name: 'Long race', len: 3000 }, marathon: { name: 'Marathon', len: 5000 } },
  blank: { n: 0 },
  init(seed, n, level) {
    return { n, len: this.levels[level].len, t: 0, phase: 'ready', over: false, winners: [], out: Array(n).fill(false), scores: Array(n).fill(0), x: Array(n).fill(0), v: Array(n).fill(0), k: Array(n).fill(0), tired: Array(n).fill(0), done: [] };
  },
  clean(i) { return { n: Math.max(0, Math.floor(num(i.n))) }; },
  step(s, inputs) {
    if (s.over) return;
    s.t++;
    if (s.phase === 'ready') { for (let i = 0; i < s.n; i++) s.k[i] = inputs[i]?.n ?? 0; if (s.t > 150) { s.phase = 'go'; s.t = 0; } return; }
    for (let i = 0; i < s.n; i++) {
      const n = inputs[i]?.n ?? s.k[i], add = clamp(n - s.k[i], 0, 3);
      s.k[i] = n;
      // Steady rowing pays; frantic tapping tires the crew.
      s.tired[i] = clamp(s.tired[i] + add * 1.05 - 0.145, 0, 9);
      s.v[i] = Math.min(4.2, (s.v[i] + add * 0.34 * (s.tired[i] > 6 ? 0.45 : 1)) * 0.972);
      if (s.done.includes(i)) { s.v[i] *= 0.97; s.x[i] += s.v[i]; continue; }
      s.x[i] += s.v[i];
      if (s.x[i] >= s.len) { s.done.push(i); s.scores[i] = r1(s.t / 60); if (s.done.length === 1) s.first = s.t; }
    }
    const racing = s.x.map((_, i) => i).filter((i) => !s.done.includes(i) && !s.out[i]);
    if (s.done.length && (!racing.length || s.t - s.first > 12 * 60)) { s.over = true; s.winners = [s.done[0]]; }
    else if (s.t > 180 * 60) { s.over = true; const top = Math.max(...s.x); s.winners = [s.x.indexOf(top)]; }
  },
  view(s) { return { ...s, x: s.x.map(r1), v: s.v.map(r1), tired: s.tired.map(r1) }; },
  mix(a, b, t) { return { ...b, x: b.x.map((v, i) => lerp(a.x[i], v, t)) }; },
  ai(s, p, skill, m) {
    m.i ||= { n: 0 };
    if (s.phase !== 'go') return m.i;
    m.rate ||= [4.4, 6.2, 7.6][skill] * (0.93 + Math.random() * 0.14);
    m.c = (m.c || 0) + (m.rate / 60) * (0.7 + Math.random() * 0.6);
    if (m.c >= 1) { m.c -= 1; m.i = { n: m.i.n + 1 }; }
    return m.i;
  },
};
