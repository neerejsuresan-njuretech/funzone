// Age Battle: raise creatures, push to the other nest, and evolve through five ages. Both players act at once.
const num = (v, d = 0) => (Number.isFinite(v) ? v : d), r1 = (v) => Math.round(v * 10) / 10;
export const AGES = ['Sea', 'Shore', 'Dinosaurs', 'Wild', 'Space'];
export const LAND = { w: 400, a: 34, b: 366 };
// Runner, shooter, giant.
export const TYPE = [
  { name: 'Runner', cost: 30, hp: 42, hurt: 8, reach: 17, go: 0.62, every: 30, q: 13 },
  { name: 'Shooter', cost: 45, hp: 26, hurt: 8, reach: 84, go: 0.46, every: 44, q: 13 },
  { name: 'Giant', cost: 95, hp: 170, hurt: 17, reach: 20, go: 0.32, every: 56, q: 19 },
];
export const NEXT = [90, 220, 420, 700]; // evolution points for each new age
export const STORM = 40 * 60, MOST = 9;
const up = (a) => 1.42 ** a;
export const price = (k, a) => Math.round((TYPE[k].cost * (1 + a * 0.3)) / 5) * 5;
export const ages = {
  id: 'ages', kind: 'live', min: 2, max: 2, start: 'normal',
  levels: { quick: { name: 'Quick', hp: 260 }, normal: { name: 'Normal', hp: 480 }, epic: { name: 'Epic', hp: 900 } },
  blank: { a: 0, b: 0, c: 0, e: 0, m: 0 },
  init(seed, n, level) {
    const hp = this.levels[level].hp;
    return { n: 2, hp, t: 0, phase: 'ready', over: false, winners: [], out: [false, false], scores: [100, 100], uid: 0, u: [], fx: [], fxid: 0, s: [0, 1].map(() => ({ food: 70, xp: 0, age: 0, hp, storm: 0, cd: 0, gun: 0, in: { ...this.blank } })) };
  },
  clean(i) { const o = {}; for (const k of ['a', 'b', 'c', 'e', 'm']) o[k] = Math.max(0, Math.floor(num(i[k]))); return o; },
  step(s, inputs) {
    if (s.over) return; s.t++;
    if (s.phase === 'ready') { s.s.forEach((q, i) => { q.in = { ...(inputs[i] || this.blank) }; }); if (s.t > 100) { s.phase = 'go'; s.t = 0; } return; }
    const fx = (k, x, by, v) => { s.fx.push({ id: ++s.fxid, k, x: r1(x), by, v }); if (s.fx.length > 6) s.fx.shift(); };
    s.s.forEach((q, i) => {
      const want = inputs[i] || q.in, did = (k) => { const on = want[k] > q.in[k]; q.in[k] = want[k]; return on; };
      q.food = Math.min(999, q.food + (1 + q.age * 0.32) / 6.5); q.xp += 1 / 26; q.storm = Math.min(STORM, q.storm + 1); q.cd--; q.gun--;
      [did('a'), did('b'), did('c')].forEach((on, k) => {
        if (!on || q.cd > 0 || s.u.filter((u) => u.o === i).length >= MOST) return; const cost = price(k, q.age); if (q.food < cost) return;
        const hp = Math.round(TYPE[k].hp * up(q.age)); q.food -= cost; q.cd = 24; s.u.push({ id: ++s.uid, o: i, k, a: q.age, x: i ? LAND.b : LAND.a, hp, max: hp, cd: 0, st: 0 }); fx('new', i ? LAND.b : LAND.a, i);
      });
      if (did('e') && q.age < NEXT.length && q.xp >= NEXT[q.age]) { q.xp -= NEXT[q.age]; q.age++; q.hp = Math.min(s.hp, q.hp + s.hp * 0.12); fx('age', i ? LAND.b : LAND.a, i, q.age); }
      if (did('m') && q.storm >= STORM) { q.storm = 0; fx('storm', 200, i); for (const u of s.u) if (u.o !== i) u.hp -= 46 * up(q.age); }
      // The nest defends itself, so an early rush does not end the game.
      if (q.gun <= 0) { const home = i ? LAND.b : LAND.a, near = s.u.filter((u) => u.o !== i && Math.abs(u.x - home) < 84).sort((a, b) => Math.abs(a.x - home) - Math.abs(b.x - home))[0]; if (near) { near.hp -= 6 * up(q.age); q.gun = 34; fx('shot', near.x, i, home); } }
    });
    for (const u of s.u) {
      if (u.hp <= 0) continue; const T = TYPE[u.k], dir = u.o ? -1 : 1, base = u.o ? LAND.a : LAND.b; u.cd--; let foe = null, fd = 1e9;
      for (const v of s.u) if (v.o !== u.o && v.hp > 0) { const d = (v.x - u.x) * dir; if (d > -14 && d < fd) { fd = d; foe = v; } }
      const bd = (base - u.x) * dir, hit = foe && fd <= T.reach + TYPE[foe.k].q * 0.5, wall = bd <= T.reach + 8;
      if (hit || wall) { u.st = 1; if (u.cd <= 0) { u.cd = T.every; const d = T.hurt * up(u.a); if (hit) { foe.hp -= d; if (u.k === 1) fx('spit', foe.x, u.o, r1(u.x)); } else { const q = s.s[1 - u.o]; q.hp -= d; fx('base', base, u.o); } } continue; }
      const ahead = s.u.some((v) => v !== u && v.o === u.o && v.hp > 0 && (v.x - u.x) * dir > 0 && (v.x - u.x) * dir < (T.q + TYPE[v.k].q) * 0.62 && (v.st || v.id < u.id)); u.st = 0; if (!ahead) u.x += T.go * dir * (1 + u.a * 0.04);
    }
    for (const u of s.u) if (u.hp <= 0) { const q = s.s[1 - u.o], c = price(u.k, u.a); q.xp += c * 0.34; q.food = Math.min(999, q.food + c * 0.22); fx('out', u.x, u.o); }
    s.u = s.u.filter((u) => u.hp > 0); s.scores = s.s.map((q) => Math.max(0, Math.ceil((q.hp / s.hp) * 100)));
    const dead = s.s.map((q) => q.hp <= 0), late = s.t > 7 * 3600;
    if (dead[0] || dead[1] || late) { s.over = true; const [a, b] = s.s.map((q) => q.hp); s.winners = a === b || (dead[0] && dead[1]) ? [0, 1] : [a > b ? 0 : 1]; }
  },
  view(s) { return { ...s, s: s.s.map(({ in: _, ...q }) => ({ ...q, food: Math.floor(q.food), xp: Math.floor(q.xp), hp: r1(q.hp) })), u: s.u.map((u) => ({ ...u, x: r1(u.x), hp: Math.round(u.hp) })) }; },
  mix(a, b, t) { const was = new Map(a.u.map((u) => [u.id, u.x])); return { ...b, u: b.u.map((u) => (was.has(u.id) ? { ...u, x: was.get(u.id) + (u.x - was.get(u.id)) * t } : u)) }; },
  ai(s, p, skill, m) {
    m.i ||= { ...this.blank }; m.n = (m.n || 0) + 1; if (s.phase !== 'go' || m.n % [95, 46, 20][skill]) return m.i;
    const q = s.s[p], home = p ? LAND.b : LAND.a, foes = s.u.filter((u) => u.o !== p), mine = s.u.filter((u) => u.o === p), close = foes.filter((u) => Math.abs(u.x - home) < 150).length, i = { ...m.i };
    if (q.age < NEXT.length && q.xp >= NEXT[q.age] && (skill || Math.random() < 0.25)) { i.e++; return (m.i = i); }
    if (q.storm >= STORM && (skill === 2 ? foes.length >= 4 || close >= 3 : foes.length >= 3 && Math.random() < 0.4)) { i.m++; return (m.i = i); }
    if (mine.length >= MOST) return m.i;
    const guns = mine.filter((u) => u.k === 1).length, big = mine.filter((u) => u.k === 2).length, buy = (k) => { if (q.food >= price(k, q.age)) { i['abc'[k]]++; m.i = i; return true; } return false; };
    if (skill === 0) { buy(Math.floor(Math.random() * 3)); return m.i; }
    m.want ??= 0; if (close >= 2 && buy(q.food >= price(1, q.age) && mine.length ? 1 : 0)) return m.i;
    if (buy(m.want)) m.want = skill === 2 ? (big === 0 ? 2 : guns < 3 ? 1 : big < 2 ? 2 : 0) : Math.floor(Math.random() * 3);
    return m.i;
  },
};
