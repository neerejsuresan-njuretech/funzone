// Screens for Pallanguzhi, Sea Battle and Sumo Push.
import { h, canvas } from '../lib/dom.js';
import { SEAT } from '../games.js';
import { PIT } from '../logic/more-games.js';
import { disc, say } from './arcade.js';

/* ---------- Pallanguzhi ---------- */
export function pallanguzhi(root, ctx) {
  const flip = ctx.me === 1, order = (flip ? [6, 5, 4, 3, 2, 1, 0, 7, 8, 9, 10, 11, 12, 13] : [13, 12, 11, 10, 9, 8, 7, 0, 1, 2, 3, 4, 5, 6]);
  const pits = []; order.forEach((i) => { pits[i] = h('button.pit', { type: 'button', onclick: () => ctx.play(i) }); });
  root.append(h('div.board.pallan', null, order.map((i) => pits[i])), h('p.small', null, 'Seeds travel anticlockwise. Your pits are the row nearest you.'));
  // Seeds sit in a loose spiral, so a full pit looks full.
  const seeds = (n) => Array.from({ length: Math.min(n, 18) }, (_, k) => h('i', { style: { left: `${50 + Math.cos(k * 2.4) * Math.sqrt(k + 0.3) * 8.5}%`, top: `${50 + Math.sin(k * 2.4) * Math.sqrt(k + 0.3) * 8.5}%` } }));
  return { draw(st, can) {
    st.pits.forEach((n, i) => { const own = i > 6 ? 1 : 0, el = pits[i]; el.className = 'pit' + (can && own === st.turn && n ? ' can' : '') + (i === st.from ? ' from' : '') + (i === st.win ? ' win' : ''); el.style.setProperty('--c', SEAT[own]); el.replaceChildren(h('span.seeds', null, seeds(n)), h('b', null, String(n))); el.setAttribute('aria-label', `${ctx.names[own]}, pit ${(i % 7) + 1}, ${n} seeds`); });
    if (st.moves && !st.over) { const who = ctx.names[1 - st.turn]; ctx.note(st.got ? `${who} won ${st.got} seeds.` : `${who} won nothing that time.`); }
  } };
}

/* ---------- Sea Battle ---------- */
export function sea(root, ctx) {
  const boards = [0, 1].map(() => ({ cap: h('b'), cells: [], el: h('div.board.sea') })); let ready = false;
  return { draw(st, can) {
    if (!ready) { ready = true; boards.forEach((b, i) => { b.cells = st.shots[i].map((_, c) => h('button.wave', { type: 'button', onclick: () => { if (ctx.me === i) return; if (ctx.me < 0 && turn === i) return; ctx.play(c); } })); b.el.style.setProperty('--w', st.w); b.el.append(...b.cells); }); }
    turn = st.turn; const aim = ctx.me < 0 ? (st.over ? st.at : 1 - st.turn) : 1 - ctx.me;
    root.replaceChildren(...[aim, 1 - aim].map((i, k) => h('div.fleet' + (k ? '.small' : ''), null, boards[i].cap, boards[i].el)));
    boards.forEach((b, i) => {
      b.cap.textContent = i === ctx.me ? `Your fleet, ${st.ships.length - st.scores[1 - i]} afloat` : `${ctx.names[i]}'s sea, ${st.ships.length - st.scores[1 - i]} ships left`; b.el.classList.toggle('can', can && i === aim); const ship = new Set((st.fleet[i] || []).flat());
      b.cells.forEach((el, c) => { const v = st.shots[i][c]; el.className = 'wave' + (ship.has(c) ? ' ship' : '') + ['', ' miss', ' hit', ' hit sunk'][v] + (st.at === i && st.last === c ? ' last' : ''); el.setAttribute('aria-label', `Row ${Math.floor(c / st.w) + 1}, column ${(c % st.w) + 1}, ${['not fired at', 'splash', 'hit', 'sunk'][v]}`); });
    });
    if (st.sunk) { ctx.sfx('boom'); ctx.note(`A ship of ${st.sunk} went down.`); }
  } };
}
let turn = 0;

/* ---------- Sumo Push ---------- */
export function sumo(root, ctx) {
  const cv = canvas(PIT.w, PIT.w), c = cv.ctx, held = {}; let hits = 0, phase = '', alive = 0;
  const send = (seat, x, y) => ctx.send(seat, { x, y });
  // Drag anywhere on the pad: further from where you started means a harder push.
  const stick = (seat, far) => {
    const knob = h('i'), el = h('div.stick' + (far ? '.far' : ''), { style: { '--c': SEAT[seat] } }, knob, h('span', null, 'Drag to push')); let from = null;
    const move = (e) => { if (!from) return; const x = Math.max(-1, Math.min(1, (e.clientX - from[0]) / 42)), y = Math.max(-1, Math.min(1, (e.clientY - from[1]) / 42)); knob.style.transform = `translate(${x * (far ? -30 : 30)}px, ${y * (far ? -30 : 30)}px)`; send(seat, x, y); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* already lifted */ } from = [e.clientX, e.clientY]; el.classList.add('on'); }); el.addEventListener('pointermove', move);
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { from = null; el.classList.remove('on'); knob.style.transform = ''; send(seat, 0, 0); }); return el;
  };
  if (ctx.seats.length > 1) { root.classList.add('facing'); root.append(stick(1, true), cv.el, stick(0)); } else root.append(cv.el, stick(ctx.seats[0]));
  const MAPS = [{ ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }, { w: 'u', s: 'd', a: 'l', d: 'r' }];
  return {
    keys(e, down) { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; let used = false; ctx.seats.forEach((seat, n) => { const m = ctx.seats.length > 1 ? MAPS[n] : { ...MAPS[0], ...MAPS[1] }; if (!(k in m)) return; used = true; const o = (held[seat] ||= {}); o[m[k]] = down ? 1 : 0; send(seat, (o.r || 0) - (o.l || 0), (o.d || 0) - (o.u || 0)); }); return used; },
    draw(st) {
      if (st.hits > hits) ctx.sfx('hit'); hits = st.hits; if (st.phase !== phase) { if (st.phase === 'go') ctx.sfx('go'); phase = st.phase; } const on = st.p.filter((q) => q.on).length; if (on < alive) { ctx.sfx('boom'); ctx.buzz(60); } alive = on;
      c.clearRect(0, 0, 320, 320); disc(c, 160, 160, 157, '#c97b45'); disc(c, 160, 160, st.R + 4, '#fff3dc'); disc(c, 160, 160, st.R, '#f2c48d'); c.strokeStyle = '#fff3dc'; c.lineWidth = 5; for (const d of [-14, 14]) if (st.R > 40) { c.beginPath(); c.moveTo(160 + d, 142); c.lineTo(160 + d, 178); c.stroke(); }
      st.p.forEach((q, i) => { if (!q.on) return; const a = Math.atan2(q.vy, q.vx); disc(c, q.x, q.y + 4, PIT.r, 'rgba(36,26,61,.22)'); disc(c, q.x, q.y, PIT.r, SEAT[i]); disc(c, q.x, q.y, PIT.r - 6, '#ffd9b0'); disc(c, q.x - Math.cos(a) * 3, q.y - Math.sin(a) * 3, 7, '#241a3d'); if (ctx.seats.includes(i) && ctx.seats.length < st.n) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, PIT.r + 3, 0, 7); c.stroke(); } });
      st.scores.forEach((v, i) => { const x = i % 2 ? 300 : 20, y = i < 2 ? 22 : 300; disc(c, x, y, 15, SEAT[i]); say(c, String(v), x, y + 1, 18, '#fff'); });
      if (st.phase === 'ready') say(c, `Round ${st.round}`, 160, 160, 40); if (st.phase === 'end') say(c, st.last < 0 ? 'Everyone is out' : `${ctx.names[st.last]} stays in`, 160, 160, 28);
    }, destroy: () => cv.stop(),
  };
}
