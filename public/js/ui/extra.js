// Screens for Maze, One Line, Car Park, Ring Tower, Peg Jump and Suns and Moons.
import { h, s, button } from '../lib/dom.js';
import { doors, route, oneline as lineRules, room, drive, freed, parkHint, lift, ringHint, onBoard, jump, jumps, clashes } from '../logic/more.js';
import { INKS } from './paths.js';
const point = (el, w, ht) => (e) => { const r = el.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * ht]; };
// Follows one finger across a board.
const drags = (el, down, move, up) => {
  let on = false;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (down(e) === false) return; on = true; try { el.setPointerCapture(e.pointerId); } catch { /* already lifted */ } });
  el.addEventListener('pointermove', (e) => { if (on) move(e); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => { if (on) { on = false; up?.(e); } });
};
const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

/* ---------- Maze ---------- */
export function maze(root, ctx) {
  const p = ctx.puzzle, { w, h: ht } = p, U = 20, total = route(p, p.from, p.to).length - 1;
  let trail = ctx.saved?.trail || [p.from], done = false;
  const mid = (c) => [(c % w) * U + U / 2, Math.floor(c / w) * U + U / 2];
  let walls = ''; for (let c = 0; c < w * ht; c++) { const x = (c % w) * U, y = Math.floor(c / w) * U; if (!(p.open[c] & 1)) walls += `M${x} ${y}h${U}`; if (!(p.open[c] & 8)) walls += `M${x} ${y}v${U}`; if (c % w === w - 1) walls += `M${x + U} ${y}v${U}`; if (c >= w * (ht - 1)) walls += `M${x} ${y + U}h${U}`; }
  const line = s('path', { class: 'mz-trail' }), ball = s('circle', { r: 6.5, class: 'mz-ball' }), [gx, gy] = mid(p.to);
  const svg = s('svg', { viewBox: `-4 -4 ${w * U + 8} ${ht * U + 8}`, class: 'board mazes', style: `--ar:${w / ht}` }, s('circle', { cx: gx, cy: gy, r: 7, class: 'mz-goal' }), line, s('path', { d: walls, class: 'mz-wall' }), ball), count = h('span.count');
  root.append(svg, h('div.tools', null, button('Back to start', () => { if (!done) { trail = [p.from]; draw(); } }, { icon: 'redo' }), !ctx.race && !ctx.hard && button('Hint', () => { if (!done) { ctx.helped(); walk(route(p, trail[trail.length - 1], p.to).slice(1, 6)); } }, { icon: 'bulb' }), count));
  function walk(cells) { for (const c of cells) { const k = trail.indexOf(c); if (k >= 0) trail.length = k + 1; else trail.push(c); if (c === p.to) break; } draw(); if (trail[trail.length - 1] === p.to && !done) { done = true; svg.classList.add('won'); ctx.win(trail, `${trail.length - 1} steps`); } }
  const where = point(svg, w * U + 8, ht * U + 8);
  const steer = (e) => { if (done) return; const [a, b] = where(e), x = Math.floor((a - 4) / U), y = Math.floor((b - 4) / U); if (x < 0 || y < 0 || x >= w || y >= ht) return; const way = route(p, trail[trail.length - 1], y * w + x); if (way.length > 1 && way.length < 16) walk(way.slice(1)); };
  drags(svg, steer, steer);
  function draw() { const at = trail[trail.length - 1], [x, y] = mid(at); line.setAttribute('d', 'M' + trail.map((c) => mid(c).join(' ')).join('L')); ball.setAttribute('cx', x); ball.setAttribute('cy', y); count.textContent = `${trail.length - 1} steps`; ctx.save({ trail }); ctx.progress(Math.max(0, 1 - (route(p, at, p.to).length - 1) / total) * 100); }
  draw();
  return { key(e) { const d = ARROWS[e.key]; if (!d) return; const at = trail[trail.length - 1], to = at + d[0] + d[1] * w; if (!done && doors(p, at).includes(to)) walk([to]); return true; } };
}

/* ---------- One Line ---------- */
export function oneline(root, ctx) {
  const p = ctx.puzzle, { w, h: ht } = p, U = 40, all = new Set(p.cells); let path = ctx.saved?.path || [p.start], done = false;
  const mid = (c) => [(c % w) * U + U / 2, Math.floor(c / w) * U + U / 2], tiles = new Map(p.cells.map((c) => [c, s('rect', { x: (c % w) * U + 2, y: Math.floor(c / w) * U + 2, width: U - 4, height: U - 4, rx: 8 })]));
  const line = s('path', { class: 'ol-line' }), [sx, sy] = mid(p.start), count = h('span.count');
  const svg = s('svg', { viewBox: `0 0 ${w * U} ${ht * U}`, class: 'board oneline', style: `--ar:${w / ht}` }, [...tiles.values()], line, s('circle', { cx: sx, cy: sy, r: 9, class: 'ol-start' }));
  root.append(svg, h('div.tools', null, button('Undo', () => { if (!done && path.length > 1) { path.pop(); draw(); } }, { icon: 'undo' }), button('Start over', () => { if (!done) { path = [p.start]; draw(); } }, { icon: 'redo' }), !ctx.race && !ctx.hard && button('Hint', () => { if (done) return; let k = 0; while (k < path.length && path[k] === p.solution[k]) k++; path = p.solution.slice(0, Math.min(p.solution.length, k + 3)); ctx.helped(); draw(); }, { icon: 'bulb' }), count));
  const go = (c) => { if (done || !all.has(c)) return; const k = path.indexOf(c); if (k >= 0) { if (k < path.length - 1) { path.length = k + 1; draw(); } return; } if (lineRules.beside(w, path[path.length - 1], c)) { path.push(c); ctx.sfx('tap'); draw(); } };
  const where = point(svg, w, ht), move = (e) => { const [x, y] = where(e); if (x >= 0 && y >= 0 && x < w && y < ht) go(Math.floor(y) * w + Math.floor(x)); };
  drags(svg, move, move);
  function draw() { const on = new Set(path); tiles.forEach((el, c) => el.classList.toggle('on', on.has(c))); line.setAttribute('d', 'M' + path.map((c) => mid(c).join(' ')).join('L')); count.textContent = `${p.cells.length - path.length} left`; ctx.save({ path }); ctx.progress((path.length / p.cells.length) * 100); if (path.length === p.cells.length && !done) { done = true; svg.classList.add('won'); ctx.win(path); } }
  draw();
  return { key(e) { const d = ARROWS[e.key]; if (!d) return; const at = path[path.length - 1]; go(at + d[0] + d[1] * w); return true; } };
}

/* ---------- Car Park ---------- */
export function parking(root, ctx) {
  const p = ctx.puzzle, U = 50; let moves = ctx.saved?.moves || [], cars = moves.reduce((c, m) => drive(c, ...m), p.cars), hold = null, done = false;
  const els = p.cars.map(([, , l, sd], i) => s('g', { class: 'car' }, s('rect', { x: 4, y: 4, width: (sd ? l : 1) * U - 8, height: (sd ? 1 : l) * U - 8, rx: 12, fill: i ? INKS[[1, 2, 3, 4, 5, 6, 7, 8][i % 8]] : INKS[0] }), s('rect', { x: sd ? l * U - 24 : 11, y: sd ? 11 : 12, width: sd ? 9 : 28, height: sd ? 28 : 9, rx: 3, fill: 'rgba(255,255,255,.75)' })));
  const svg = s('svg', { viewBox: '-6 -6 318 312', class: 'board parking', style: '--ar:1' }, s('path', { d: 'M303 100V-3H-3V303H303V150', class: 'kerb' }), s('path', { d: 'M296 125h12M303 119l6 6-6 6', class: 'exit' }), els), count = h('span.count');
  root.append(svg, h('div.tools', null, button('Undo', () => { if (moves.length && !done) { moves.pop(); replay(); } }, { icon: 'undo' }), button('Start over', () => { if (!done) { moves = []; replay(); } }, { icon: 'redo' }), !ctx.race && !ctx.hard && button('Hint', () => { const m = !done && parkHint(cars); if (m) { ctx.helped(); apply(m); } }, { icon: 'bulb' }), count));
  const where = point(svg, 318, 312), at = (e) => { const [x, y] = where(e); return [(x - 6) / U, (y - 6) / U]; };
  drags(svg, (e) => { const [x, y] = at(e), i = cars.findIndex(([a, b, l, sd]) => x >= a && y >= b && x < a + (sd ? l : 1) && y < b + (sd ? 1 : l)); if (i < 0 || done) return false; hold = { i, x, y, d: 0, lim: room(cars, i) }; },
    (e) => { const [x, y] = at(e), c = cars[hold.i]; hold.d = Math.max(hold.lim[0], Math.min(hold.lim[1], c[3] ? x - hold.x : y - hold.y)); draw(); },
    () => { const { i, d } = hold; hold = null; if (Math.round(d)) apply([i, Math.round(d)]); else draw(); });
  function apply(m) { cars = drive(cars, ...m); moves.push(m); ctx.sfx('slide'); draw(); if (freed(cars) && !done) { done = true; svg.classList.add('won'); ctx.win(moves, `${moves.length} moves, ${p.moves} is the fewest`); } }
  function replay() { cars = moves.reduce((c, m) => drive(c, ...m), p.cars); draw(); }
  function draw() { cars.forEach((c, i) => { const d = hold?.i === i ? hold.d : 0; els[i].style.transform = `translate(${(c[0] + (c[3] ? d : 0)) * U}px, ${(c[1] + (c[3] ? 0 : d)) * U}px)`; }); count.textContent = `${moves.length} moves`; if (!hold) { ctx.save({ moves }); ctx.progress((cars[0][0] / 4) * 90); } }
  draw(); return {};
}

/* ---------- Ring Tower ---------- */
export function rings(root, ctx) {
  const { n } = ctx.puzzle; let moves = ctx.saved?.moves || [], q = moves.reduce((a, m) => lift(a, ...m), ctx.puzzle.pegs), sel = -1, done = false;
  const posts = [0, 1, 2].map((i) => h('button.post' + (i === 2 ? '.goal' : ''), { type: 'button', onclick: () => tap(i) })), board = h('div.board.tower', { style: { '--n': n } }, posts), count = h('span.count');
  root.append(board, h('div.tools', null, button('Undo', () => { if (moves.length && !done) { moves.pop(); replay(); } }, { icon: 'undo' }), button('Start over', () => { if (!done) { moves = []; replay(); } }, { icon: 'redo' }), !ctx.race && !ctx.hard && button('Hint', () => { const m = !done && ringHint(q, n); if (m) { ctx.helped(); sel = -1; go(m); } }, { icon: 'bulb' }), count));
  function replay() { q = moves.reduce((a, m) => lift(a, ...m), ctx.puzzle.pegs); sel = -1; draw(); }
  function tap(i) { if (done) return; if (sel < 0) { if (q[i].length) { sel = i; ctx.sfx('tap'); } draw(); return; } const a = sel; sel = -1; if (a === i) draw(); else if (lift(q, a, i)) go([a, i]); else { ctx.sfx('bad'); ctx.note('A bigger ring cannot sit on a smaller one.'); draw(); } }
  function go(m) { q = lift(q, ...m); moves.push(m); ctx.sfx('slide'); draw(); if (q[2].length === n) { done = true; board.classList.add('won'); ctx.win(moves, `${moves.length} moves`); } }
  function draw() { q.forEach((peg, i) => { posts[i].classList.toggle('sel', sel === i); posts[i].setAttribute('aria-label', `Post ${i + 1}, ${peg.length} rings`); posts[i].replaceChildren(...peg.map((d, k) => h('i' + (sel === i && k === peg.length - 1 ? '.lift' : ''), { style: { '--k': k, '--d': d, '--c': INKS[d % 9] } }))); }); count.textContent = `${moves.length} moves`; let ok = 0; for (let d = n; d && q[2].includes(d); d--) ok++; ctx.save({ moves }); ctx.progress((ok / n) * 100); }
  draw(); return {};
}

/* ---------- Peg Jump ---------- */
export function pegs(root, ctx) {
  const start = ctx.puzzle.pegs; let moves = ctx.saved?.moves || [], on = moves.reduce((a, m) => jump(a, m), start), sel = -1, done = false;
  const holes = Array.from({ length: 49 }, (_, i) => (onBoard(i % 7, Math.floor(i / 7)) ? h('button.hole', { type: 'button', onclick: () => tap(i) }) : h('span'))), board = h('div.board.pegs', null, holes), count = h('span.count');
  root.append(board, h('div.tools', null, button('Undo', () => { if (moves.length && !done) { moves.pop(); replay(); } }, { icon: 'undo' }), button('Start over', () => { if (!done) { moves = []; replay(); } }, { icon: 'redo' }), !ctx.race && !ctx.hard && button('Hint', () => { if (done) return; let k = 0; const sol = ctx.puzzle.solution; while (k < moves.length && moves[k][0] === sol[k][0] && moves[k][1] === sol[k][1]) k++; ctx.helped(); if (k < moves.length) { moves = moves.slice(0, k); ctx.note('Back to the last good spot.'); } moves.push(sol[k]); replay(); check(); }, { icon: 'bulb' }), count));
  function replay() { on = moves.reduce((a, m) => jump(a, m), start); sel = -1; draw(); }
  function tap(i) { if (done) return; if (sel >= 0 && jumps(on).some((m) => m[0] === sel && m[1] === i)) { const m = [sel, i]; on = jump(on, m); moves.push(m); sel = -1; ctx.sfx('pop'); draw(); check(); return; } sel = on.includes(i) && sel !== i ? i : -1; if (sel >= 0) ctx.sfx('tap'); draw(); }
  function check() { if (on.length === 1) { done = true; board.classList.add('won'); ctx.win(moves); } else if (!jumps(on).length) ctx.note('No jumps left. Undo a few, or start over.'); }
  function draw() { const js = jumps(on), set = new Set(on); holes.forEach((el, i) => { if (el.tagName !== 'BUTTON') return; el.className = 'hole' + (set.has(i) ? ' peg' : '') + (i === sel ? ' sel' : '') + (js.some((m) => m[0] === sel && m[1] === i) ? ' hint' : ''); el.setAttribute('aria-label', `Row ${Math.floor(i / 7) + 1}, column ${(i % 7) + 1}, ${set.has(i) ? 'peg' : 'empty'}`); }); count.textContent = `${on.length} pegs left`; ctx.save({ moves }); ctx.progress(((start.length - on.length) / (start.length - 1)) * 100); }
  draw(); return {};
}

/* ---------- Suns and Moons ---------- */
export function suns(root, ctx) {
  const { n, givens, solution } = ctx.puzzle; let g = ctx.saved?.g || givens.slice(), done = false; const past = [], need = givens.filter((v) => !v).length;
  const face = (v) => (v === 1 ? s('svg', { viewBox: '0 0 40 40' }, s('circle', { cx: 20, cy: 20, r: 9, fill: '#ffb400' }), s('path', { d: 'M20 3v6M20 31v6M3 20h6M31 20h6M8 8l4 4M28 28l4 4M32 8l-4 4M12 28l-4 4', stroke: '#ffb400', 'stroke-width': 3.5, 'stroke-linecap': 'round' })) : s('svg', { viewBox: '0 0 40 40' }, s('path', { d: 'M26 6A15 15 0 1 0 34 26 13 13 0 0 1 26 6z', fill: '#5b7cf0' })));
  const cells = g.map((_, i) => h('button.sun', { type: 'button', onclick: () => put(i, (g[i] + 1) % 3) })), board = h('div.board.suns', { style: { '--n': n } }, cells), count = h('span.count');
  root.append(board, h('div.tools', null, button('Undo', () => { const q = past.pop(); if (q && !done) { g = q; draw(); } }, { icon: 'undo' }), !ctx.race && !ctx.hard && button('Hint', () => { const o = g.map((v, i) => (v === solution[i] ? -1 : i)).filter((i) => i >= 0); if (!done && o.length) { ctx.helped(); put(o[Math.floor(Math.random() * o.length)], -1); } }, { icon: 'bulb' }), count));
  function put(i, v) { if (done || givens[i]) return; past.push(g.slice()); g[i] = v < 0 ? solution[i] : v; ctx.sfx('tap'); draw(); if (g.every((x, k) => x === solution[k])) { done = true; board.classList.add('won'); ctx.win(g); } }
  function draw() { const bad = clashes(g, n); cells.forEach((el, i) => { el.className = 'sun' + (givens[i] ? ' given' : '') + (bad.has(i) ? ' bad' : ''); if (el.dataset.v !== String(g[i])) { el.dataset.v = g[i]; el.replaceChildren(...(g[i] ? [face(g[i])] : [])); } el.setAttribute('aria-label', `Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}, ${['empty', 'sun', 'moon'][g[i]]}`); }); count.textContent = `${g.filter((v) => !v).length} to fill`; ctx.save({ g }); ctx.progress((g.filter((v, i) => !givens[i] && v === solution[i]).length / need) * 100); }
  draw(); return {};
}
