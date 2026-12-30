// Screen and controls for Age Battle.
import { h, canvas } from '../lib/dom.js';
import { SEAT } from '../games.js';
import { LAND, TYPE, AGES, NEXT, STORM, price } from '../logic/ages.js';
import { creature, badge } from './creatures.js';
import { disc, slab, say } from './arcade.js';
const K = '#241a3d', W = '#fff', KIND = [[3, 1, 2], [4, 7, 5], [6, 7, 6], [9, 10, 8], [11, 13, 12]];
const SKY = ['#9fdcf5', '#c9ecff', '#ffd9a8', '#ffe9b0', '#2b2150'], SOIL = ['#e8cf96', '#b7d98a', '#b98a52', '#8fbf5a', '#8d95b5'], KEYS = [['1', '2', '3', '4', '5'], ['6', '7', '8', '9', '0']];
export function ages(root, ctx) {
  const two = ctx.seats.length > 1, CH = 230, cv = canvas(LAND.w, CH, 'stage.wide'), c = cv.ctx, ground = 186, ins = [0, 1].map(() => ({ a: 0, b: 0, c: 0, e: 0, m: 0 })); let seen = 0, marks = [], t = 0, phase = '';
  const act = (seat, k) => { ins[seat][k]++; ctx.send(seat, { ...ins[seat] }); };
  const pads = ctx.seats.map((seat) => {
    const b = 'abc'.split('').map((k, i) => h('button.unit', { type: 'button', onclick: () => act(seat, k) }, h('span.pic'), h('b'), h('small'))), e = h('button.evolve', { type: 'button', onclick: () => act(seat, 'e') }, h('b', null, 'Evolve'), h('i', null, h('i'))), m = h('button.storm', { type: 'button', onclick: () => act(seat, 'm') }, h('b', null, 'Meteors'), h('i', null, h('i')));
    return { seat, b, e, m, age: -1, food: h('p.food'), el: null };
  });
  pads.forEach((p) => { p.el = h('div.agepad', { style: { '--c': SEAT[p.seat] } }, two && h('p.who', null, ctx.names[p.seat]), p.food, h('div.units', null, p.b), h('div.powers', null, p.e, p.m)); });
  root.append(cv.el, h('div.agepads' + (two ? '.pair' : ''), null, pads.map((p) => p.el)));
  const show = (p, q, busy) => {
    if (p.age !== q.age) { p.age = q.age; p.b.forEach((el, k) => { const px = [38, 38, 46][k]; el.querySelector('.pic').replaceChildren(badge(KIND[q.age][k], px, p.seat === 1)); el.querySelector('b').textContent = TYPE[k].name; el.setAttribute('aria-label', `${TYPE[k].name}, ${price(k, q.age)} food`); el.querySelector('small').textContent = price(k, q.age); }); }
    p.food.textContent = `${Math.floor(q.food)} food`; p.b.forEach((el, k) => el.classList.toggle('no', busy || q.food < price(k, q.age)));
    const top = q.age >= NEXT.length, f = top ? 1 : Math.min(1, q.xp / NEXT[q.age]); p.e.classList.toggle('no', top || f < 1); p.e.classList.toggle('ready', !top && f >= 1); p.e.querySelector('b').textContent = top ? 'Last age' : f >= 1 ? `Evolve: ${AGES[q.age + 1]}` : 'Evolve'; p.e.querySelector('i i').style.width = f * 100 + '%';
    const z = q.storm / STORM; p.m.classList.toggle('no', z < 1); p.m.classList.toggle('ready', z >= 1); p.m.querySelector('i i').style.width = z * 100 + '%';
  };
  const nest = (x, q, i, hp) => {
    const f = SEAT[i], d = i ? -1 : 1; slab(c, x - 24, ground - 62, 48, 62, 8, f); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x, ground, 14, Math.PI, 0); c.fill(); c.fillStyle = f; for (const o of [-18, 0, 18]) c.fillRect(x + o - 6, ground - 70, 12, 12);
    creature(c, KIND[q.age][2], x, ground - 86, 18, { flip: d < 0, t }); slab(c, x - 28, ground + 10, 56, 9, 4.5, 'rgba(36,26,61,.25)'); slab(c, x - 28, ground + 10, Math.max(9, 56 * Math.max(0, q.hp / hp)), 9, 4.5, q.hp / hp > 0.35 ? '#3f9a3a' : '#f0442f'); say(c, String(Math.max(0, Math.ceil(q.hp))), x, ground + 30, 14, K);
  };
  return {
    keys(e, down) { let used = false; ctx.seats.forEach((seat, n) => { const i = KEYS[two ? n : 0].indexOf(e.key); if (i < 0) return; used = true; if (down && !e.repeat) act(seat, 'abcem'[i]); }); return used; },
    draw(st, dt = 1) {
      t += dt; const ahead = Math.max(st.s[0].age, st.s[1].age); if (st.phase !== phase) { if (st.phase === 'go') ctx.sfx('go'); phase = st.phase; }
      for (const f of st.fx) { if (f.id <= seen) continue; marks.push({ ...f, t: 0 }); if (f.k === 'storm') { ctx.sfx('boom'); ctx.buzz(90); } else if (f.k === 'age') ctx.sfx('win'); else if (f.k === 'out') ctx.sfx('pop'); else if (f.k === 'base') ctx.sfx('hit'); else if (f.k === 'new' && ctx.seats.includes(f.by)) ctx.sfx('slide'); } seen = Math.max(seen, st.fxid);
      const half = (i) => { const a = st.s[i].age; c.save(); c.beginPath(); c.rect(i ? 200 : 0, 0, 200, CH); c.clip(); c.fillStyle = SKY[a]; c.fillRect(0, 0, 400, CH); if (a === 4) { c.fillStyle = W; for (let k = 0; k < 24; k++) c.fillRect((k * 53) % 400, (k * 37) % 120, 2, 2); } else { c.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 5; k++) { const x = ((k * 97 + t * 0.12) % 460) - 30; c.beginPath(); c.arc(x, 34 + (k % 3) * 22, 11, 0, 7); c.arc(x + 14, 30 + (k % 3) * 22, 14, 0, 7); c.arc(x + 30, 34 + (k % 3) * 22, 10, 0, 7); c.fill(); } } c.fillStyle = SOIL[a]; c.fillRect(0, ground, 400, CH); c.restore(); }; half(0); half(1);
      nest(LAND.a - 6, st.s[0], 0, st.hp); nest(LAND.b + 6, st.s[1], 1, st.hp);
      for (const u of [...st.u].sort((a, b) => b.k - a.k)) { const q = [15, 15, 24][u.k] * (u.a === 2 && u.k === 0 ? 0.9 : 1), fly = u.k === 1 && (u.a === 1 || u.a === 2 || u.a === 4) ? 16 : 0, y = ground - q * 0.86 - fly - (u.st ? 0 : Math.abs(Math.sin(t * 0.14 + u.id)) * 3), lunge = u.st && u.cd > TYPE[u.k].every - 9 && u.k !== 1 ? 5 : 0; c.fillStyle = 'rgba(36,26,61,.18)'; c.beginPath(); c.ellipse(u.x, ground + 1, q * 0.8, 3.5, 0, 0, 7); c.fill(); creature(c, KIND[u.a][u.k], u.x + (u.o ? -lunge : lunge), y, q, { flip: !!u.o, t: u.st ? t * 2 : t * 1.6 + u.id * 7 }); slab(c, u.x - 11, y - q - 7, 22, 4.5, 2, 'rgba(36,26,61,.3)'); slab(c, u.x - 11, y - q - 7, Math.max(3, (22 * u.hp) / u.max), 4.5, 2, SEAT[u.o]); }
      marks = marks.filter((m) => (m.t += dt) < (m.k === 'storm' ? 40 : m.k === 'age' ? 90 : 16)); for (const m of marks) { const z = m.t; if (m.k === 'spit' || m.k === 'shot') { const y0 = m.k === 'shot' ? ground - 66 : ground - 20, p = Math.min(1, z / 10); if (p < 1) disc(c, m.v + (m.x - m.v) * p, y0 + (ground - 14 - y0) * p - Math.sin(p * 3.14) * 14, 3.8, SEAT[m.by]); } else if (m.k === 'out' || m.k === 'base') { c.strokeStyle = m.k === 'out' ? W : '#f0442f'; c.lineWidth = 3; c.globalAlpha = 1 - z / 16; c.beginPath(); c.arc(m.x, ground - 16, 5 + z * 1.3, 0, 7); c.stroke(); c.globalAlpha = 1; } else if (m.k === 'storm') { for (let k = 0; k < 9; k++) { const x = (m.by ? 20 : 190) + k * 21, y = ((z - (k % 4) * 4) / 22) * ground; if (y > 0 && y < ground) { c.strokeStyle = '#ffb020'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 10, y - 24); c.lineTo(x, y); c.stroke(); disc(c, x, y, 6, '#8a3a1a'); } } } else if (m.k === 'age') say(c, `${AGES[m.v]} age`, m.by ? 300 : 100, 60 - z * 0.15, 24, st.s[m.by].age === 4 ? W : K); }
      if (st.phase === 'ready') say(c, st.t < 60 ? 'Get ready' : 'Go!', 200, 84, 40, ahead === 4 ? W : K); pads.forEach((p) => show(p, st.s[p.seat], st.phase !== 'go'));
    }, destroy: () => cv.stop(),
  };
}
