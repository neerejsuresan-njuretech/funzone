// Screens for Arrow Escape, Threads, Untangle, Bead Sort and Word Search.
import { h, s, icon, button, calm, clock } from '../lib/dom.js';
import { DIRS, blocker, flight } from '../logic/arrows.js';
import { touching } from '../logic/threads.js';
import { crossings } from '../logic/untangle.js';
import { pour, pourable, sorted, solvePath, DEPTH } from '../logic/sort.js';
import wordRules from '../logic/wordsearch.js';

export const INKS = ['#f0442f', '#2f6fed', '#0b9c8a', '#ffb400', '#9a4fe0', '#ff7ab0', '#6b4b2a', '#58b947', '#35c1e8', '#241a3d'];
const point = (el, w, ht) => (e) => { const r = el.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * ht]; };

/* ---------- Arrow Escape ---------- */
export function arrows(root, ctx) {
  const p = ctx.puzzle, U = 20, W = p.w * U, H = p.h * U;
  const order = ctx.saved?.order || [], gone = new Set(order);
  let bumps = ctx.saved?.bumps || 0, lock = 0, done = false;
  // Nightmare: one wrong tap or the clock ends it. In a race the usual short wait applies instead.
  const strict = p.strict && !ctx.race, kept = { order, bumps, left: ctx.saved?.left ?? p.seconds }; let tick;
  const xy = (c) => [(c % p.w) * U + U / 2, Math.floor(c / p.w) * U + U / 2];
  const dots = s('g', { class: 'dots' }, Array.from({ length: p.w * p.h }, (_, i) => { const [x, y] = xy(i); return s('circle', { cx: x, cy: y, r: 1.3 }); }));
  const owner = new Map();
  const items = p.arrows.map((a, k) => {
    a.cells.forEach((c) => owner.set(c, k));
    const pts = a.cells.map(xy), [dx, dy] = DIRS[a.dir], [hx, hy] = pts[pts.length - 1];
    const body = s('path', { d: 'M' + pts.map((q) => q.join(' ')).join('L'), class: 'shaft' });
    const head = s('path', { d: 'M0 -6.500L7.500 0L0 6.500z', class: 'head', transform: `translate(${hx - dx * 0.5} ${hy - dy * 0.5}) rotate(${[270, 0, 90, 180][a.dir]})` });
    return { g: s('g', { class: 'arrow', style: `--c:${p.strict ? INKS[0] : INKS[k % 5 === 3 ? 9 : k % 5]}` }, body, head), body, head, pts, dx, dy };
  });
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'board arrows', style: `--ar:${p.w / p.h}` }, dots, items.map((x, k) => (gone.has(k) ? null : x.g)));
  const count = h('span.count');
  root.append(svg, h('div.tools', null, !ctx.race && !p.strict && button('Hint', () => { const k = p.arrows.findIndex((_, i) => !gone.has(i) && blocker(p, gone, i) < 0); if (k >= 0) { ctx.helped(); items[k].g.classList.add('hint'); setTimeout(() => items[k].g.classList.remove('hint'), 1200); } }, { icon: 'bulb' }), count));
  const where = point(svg, p.w, p.h);
  svg.addEventListener('pointerdown', (e) => {
    const [x, y] = where(e);
    let best = -1, near = 0.85;
    owner.forEach((k, c) => { if (gone.has(k)) return; const d = Math.hypot(x - (c % p.w) - 0.5, y - Math.floor(c / p.w) - 0.5); if (d < near) { near = d; best = k; } });
    if (best >= 0) tap(best);
  });
  function tap(k) {
    if (done || gone.has(k) || performance.now() < lock) return;
    const it = items[k], hit = blocker(p, gone, k);
    if (hit >= 0) {
      bumps++; ctx.sfx('bad'); ctx.buzz(30); show();
      const gap = Math.max(0, flight(p, p.arrows[k]).findIndex((c) => owner.get(c) === hit && !gone.has(hit)));
      const by = Math.min(gap, 3) * U + 5;
      if (!calm()) it.g.animate([{ transform: 'none' }, { transform: `translate(${it.dx * by}px, ${it.dy * by}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      items[hit].g.classList.add('blocked'); setTimeout(() => items[hit].g.classList.remove('blocked'), 420);
      if (ctx.race) lock = performance.now() + 1200;
      if (strict) lose(`That arrow was blocked, with ${p.arrows.length - order.length} left. One wrong tap ends a nightmare.`);
      return;
    }
    gone.add(k); order.push(k); ctx.sfx('slide'); show(); ctx.save(strict ? kept : { order, bumps });
    fly(it);
    if (order.length === p.arrows.length) { done = true; clearInterval(tick); setTimeout(() => ctx.win(order, bumps ? `${bumps} ${bumps === 1 ? 'bump' : 'bumps'}` : 'No bumps'), calm() ? 0 : 380); }
  }
  // The arrow follows its own bends out of the board.
  function fly(it) {
    if (calm()) { it.g.remove(); return; }
    const len = (it.pts.length - 1) * U, out = Math.max(W, H) + 40, [hx, hy] = it.pts[it.pts.length - 1];
    it.body.setAttribute('d', it.body.getAttribute('d') + `L${hx + it.dx * out} ${hy + it.dy * out}`);
    it.body.style.strokeDasharray = `${len} ${out * 3}`;
    it.g.classList.add('out');
    const t = { duration: 520, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' };
    it.body.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -out }], t);
    it.head.animate([{ translate: '0 0' }, { translate: `${it.dx * out}px ${it.dy * out}px` }], t).onfinish = () => it.g.remove();
  }
  function lose(why) { done = true; clearInterval(tick); setTimeout(() => ctx.fail(why), 650); }
  function show() { count.textContent = strict ? `${p.arrows.length - order.length} left, ${clock(kept.left * 1000)} to go` : `${p.arrows.length - order.length} left${bumps ? `, ${bumps} bumps` : ''}`; ctx.progress((order.length / p.arrows.length) * 100); }
  show();
  if (strict) { ctx.note('Nightmare: one wrong tap ends it.'); tick = setInterval(() => { if (done || document.hidden) return; kept.left--; show(); if (kept.left <= 10) ctx.sfx('tap'); if (kept.left <= 0) lose(`Time ran out with ${p.arrows.length - order.length} arrows left.`); }, 1000); }
  return { destroy() { clearInterval(tick); } };
}

/* ---------- Threads ---------- */
export function threads(root, ctx) {
  const { n, pins } = ctx.puzzle, U = 40, W = n * U;
  let paths = ctx.saved?.paths || pins.map(() => []), drag = -1, done = false;
  const past = [], mid = (c) => [(c % n) * U + U / 2, Math.floor(c / n) * U + U / 2];
  const pinOf = new Map(); pins.forEach(([a, b], k) => { pinOf.set(a, k); pinOf.set(b, k); });
  const layer = s('g'), fills = s('g');
  const svg = s('svg', { viewBox: `0 0 ${W} ${W}`, class: 'board threads', style: '--ar:1' }, fills,
    s('path', { class: 'lines', d: Array.from({ length: n - 1 }, (_, i) => `M${(i + 1) * U} 4V${W - 4}M4 ${(i + 1) * U}H${W - 4}`).join('') }), layer,
    pins.map((ab, k) => ab.map((c) => { const [x, y] = mid(c); return s('g', null, s('circle', { cx: x, cy: y, r: 13, fill: INKS[k] }), s('circle', { cx: x, cy: y, r: 4.5, fill: '#fff' })); })));
  const count = h('span.count');
  root.append(svg, h('div.tools', null, button('Undo', () => { const q = past.pop(); if (q && !done) { paths = q; draw(); } }, { icon: 'undo' }), button('Clear', () => { if (!done) { past.push(structuredClone(paths)); paths = pins.map(() => []); draw(); } }, { icon: 'erase' }), count));
  const where = point(svg, n, n);
  const cell = (e) => { const [x, y] = where(e); return x < 0 || y < 0 || x >= n || y >= n ? -1 : Math.floor(y) * n + Math.floor(x); };
  svg.addEventListener('pointerdown', (e) => {
    const c = cell(e); if (c < 0 || done) return;
    e.preventDefault();
    let k = pinOf.get(c);
    if (k === undefined) { k = paths.findIndex((t) => t.includes(c)); if (k < 0) return; past.push(structuredClone(paths)); paths[k] = paths[k].slice(0, paths[k].indexOf(c) + 1); } else { past.push(structuredClone(paths)); paths[k] = [c]; }
    svg.setPointerCapture(e.pointerId); drag = k; draw();
  });
  svg.addEventListener('pointermove', (e) => {
    if (drag < 0) return;
    const target = cell(e); if (target < 0) return;
    // Walk square by square, so a quick swipe does not skip any.
    for (let guard = 0; guard < n * 2; guard++) {
      const t = paths[drag], last = t[t.length - 1];
      if (last === target) break;
      const dx = (target % n) - (last % n), dy = Math.floor(target / n) - Math.floor(last / n);
      const opts = Math.abs(dx) >= Math.abs(dy) ? [last + Math.sign(dx), dy ? last + Math.sign(dy) * n : -1] : [last + Math.sign(dy) * n, dx ? last + Math.sign(dx) : -1];
      if (!opts.some((o) => step(o))) break;
    }
    draw();
  });
  function step(c) {
    const t = paths[drag], last = t[t.length - 1];
    if (c < 0 || c >= n * n || !touching(n, last, c)) return false;
    if (t.length > 1 && t[t.length - 2] === c) { t.pop(); return true; }
    const own = t.indexOf(c);
    if (own >= 0) { paths[drag] = t.slice(0, own + 1); return true; }
    if (t.length > 1 && pinOf.get(last) === drag) return false; // already joined up
    if (pinOf.has(c) && pinOf.get(c) !== drag) return false;
    paths.forEach((o, k) => { if (k !== drag && o.includes(c)) paths[k] = o.slice(0, o.indexOf(c)); });
    t.push(c);
    if (pinOf.get(c) === drag) ctx.sfx('good'); else ctx.sfx('tap');
    return true;
  }
  const up = () => { if (drag < 0) return; drag = -1; draw(); check(); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  const joined = (k) => { const t = paths[k]; return t.length > 1 && pinOf.get(t[0]) === k && pinOf.get(t[t.length - 1]) === k && t[0] !== t[t.length - 1]; };
  function check() {
    const used = paths.reduce((a, t) => a + t.length, 0), all = pins.every((_, k) => joined(k));
    if (all && used === n * n) { done = true; svg.classList.add('won'); ctx.win(paths); } else if (all) ctx.note('All joined. Now stretch the threads to fill the empty squares.');
  }
  function draw() {
    layer.replaceChildren(...paths.map((t, k) => (t.length > 1 ? s('path', { d: 'M' + t.map((c) => mid(c).join(' ')).join('L'), stroke: INKS[k], class: 'thread' }) : s('g'))));
    fills.replaceChildren(...paths.flatMap((t, k) => t.map((c) => s('rect', { x: (c % n) * U + 1, y: Math.floor(c / n) * U + 1, width: U - 2, height: U - 2, fill: INKS[k], opacity: 0.16 }))));
    const used = paths.reduce((a, t) => a + (t.length > 1 ? t.length : 0), 0), ok = pins.filter((_, k) => joined(k)).length;
    count.textContent = `${ok} of ${pins.length} joined, ${Math.round((used / (n * n)) * 100)}% filled`;
    if (drag < 0) { ctx.save({ paths }); ctx.progress((used / (n * n)) * 60 + (ok / pins.length) * 39); }
  }
  draw();
  return {};
}

/* ---------- Untangle ---------- */
export function untangle(root, ctx) {
  const { n, edges } = ctx.puzzle, W = 400;
  let pos = ctx.saved?.pos || ctx.puzzle.pos.map((q) => q.slice()), drag = -1, done = false, moves = ctx.saved?.moves || 0;
  const strings = edges.map(() => s('line', { class: 'string' }));
  const knots = pos.map(() => s('g', { class: 'knot' }, s('circle', { r: n > 14 ? 11 : 13 }), s('circle', { r: 4, class: 'eye' })));
  const svg = s('svg', { viewBox: `0 0 ${W} ${W}`, class: 'board tangle', style: '--ar:1' }, strings, knots), count = h('span.count');
  root.append(svg, h('div.tools', null, count));
  const where = point(svg, 1, 1);
  svg.addEventListener('pointerdown', (e) => {
    if (done) return;
    const q = where(e); let best = -1, near = 0.11;
    pos.forEach((a, i) => { const d = Math.hypot(a[0] - q[0], a[1] - q[1]); if (d < near) { near = d; best = i; } });
    if (best < 0) return;
    e.preventDefault(); svg.setPointerCapture(e.pointerId); drag = best; draw();
  });
  svg.addEventListener('pointermove', (e) => { if (drag < 0) return; const [x, y] = where(e); pos[drag] = [Math.max(0.035, Math.min(0.965, x)), Math.max(0.035, Math.min(0.965, y))]; draw(); });
  const up = () => {
    if (drag < 0) return;
    // Two knots in the same spot would hide a crossing, so nudge them apart.
    pos.forEach((a, i) => { if (i !== drag && Math.hypot(a[0] - pos[drag][0], a[1] - pos[drag][1]) < 0.03) pos[drag] = [Math.min(0.96, a[0] + 0.05), Math.min(0.96, a[1] + 0.03)]; });
    drag = -1; moves++; ctx.sfx('slide'); draw(); ctx.save({ pos, moves });
    if (!crossings(edges, pos).size) { done = true; svg.classList.add('won'); ctx.win(pos, `${moves} moves`); }
  };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  function draw() {
    const bad = crossings(edges, pos);
    edges.forEach(([a, b], i) => { const el = strings[i]; el.setAttribute('x1', pos[a][0] * W); el.setAttribute('y1', pos[a][1] * W); el.setAttribute('x2', pos[b][0] * W); el.setAttribute('y2', pos[b][1] * W); el.classList.toggle('bad', bad.has(i)); });
    knots.forEach((g, i) => { g.setAttribute('transform', `translate(${pos[i][0] * W} ${pos[i][1] * W})`); g.classList.toggle('held', i === drag); });
    count.textContent = bad.size ? `${bad.size} strings crossing` : 'No strings crossing';
    ctx.progress((1 - bad.size / edges.length) * 100);
  }
  draw();
  return {};
}

/* ---------- Bead Sort ---------- */
const MARKS = ['●', '▲', '■', '✚', '◆', '★', '▬', '♥', '◗', '✖'];
export function sort(root, ctx) {
  const { colours, tubes: start } = ctx.puzzle;
  let moves = ctx.saved?.moves || [], tubes = moves.reduce((t, m) => pour(t, m[0], m[1]) || t, start), sel = -1, done = false;
  const cols = start.length <= 6 ? start.length : Math.ceil(start.length / 2);
  const rods = start.map((_, i) => h('button.rod', { type: 'button', onclick: () => tap(i) }));
  const board = h('div.board.beads', { style: { '--cols': cols, '--rows': Math.ceil(start.length / cols) } }, rods), count = h('span.count');
  root.append(board, h('div.tools', null, button('Undo', () => { if (moves.length && !done) { moves.pop(); replay(); } }, { icon: 'undo' }), button('Start over', () => { if (!done) { moves = []; replay(); } }, { icon: 'redo' }),
    !ctx.race && button('Hint', () => { const q = !done && solvePath(tubes); if (q?.length) { ctx.helped(); sel = -1; move(...q[0]); } else if (!done) ctx.note('No way out from here. Undo a few moves.'); }, { icon: 'bulb' }), count));
  function replay() { tubes = moves.reduce((t, m) => pour(t, m[0], m[1]), start); sel = -1; draw(); }
  function tap(i) {
    if (done) return;
    if (sel < 0) { if (tubes[i].length) { sel = i; ctx.sfx('tap'); } draw(); return; }
    if (sel === i) { sel = -1; draw(); return; }
    if (pourable(tubes, sel, i)) { const a = sel; sel = -1; move(a, i); } else { sel = tubes[i].length ? i : -1; ctx.sfx('bad'); draw(); }
  }
  function move(a, b) {
    tubes = pour(tubes, a, b); moves.push([a, b]); ctx.sfx('slide'); draw(b);
    if (sorted(tubes)) { done = true; board.classList.add('won'); ctx.win(moves, `${moves.length} moves`); } else if (!tubes.some((_, x) => tubes.some((__, y) => pourable(tubes, x, y)))) ctx.note('No moves left. Undo, or start over.');
  }
  function draw(fresh = -1) {
    tubes.forEach((t, i) => {
      const top = t[t.length - 1]; let run = 0;
      while (run < t.length && t[t.length - 1 - run] === top) run++;
      rods[i].className = 'rod' + (i === sel ? ' sel' : '') + (t.length === DEPTH && run === DEPTH ? ' full' : '');
      rods[i].replaceChildren(...t.map((c, k) => h('i.bead' + (i === sel && k >= t.length - run ? '.lift' : '') + (i === fresh && k >= t.length - run ? '.drop' : ''), { style: { '--c': INKS[c], '--k': k } }, MARKS[c])));
      rods[i].setAttribute('aria-label', `String ${i + 1}, ${t.length} beads`);
    });
    const ok = tubes.filter((t) => t.length === DEPTH && t.every((c) => c === t[0])).length;
    count.textContent = `${ok} of ${colours} sorted, ${moves.length} moves`;
    ctx.save({ moves }); ctx.progress((ok / colours) * 100);
  }
  draw();
  return {};
}

/* ---------- Word Search ---------- */
export function wordsearch(root, ctx) {
  const p = ctx.puzzle, { w, h: ht, grid, words } = p, U = 30;
  const found = ctx.saved?.found || [];
  let drag = null, done = false;
  const mid = (c) => [(c % w) * U + U / 2, Math.floor(c / w) * U + U / 2];
  const marks = s('g'), live = s('line', { class: 'live' });
  const svg = s('svg', { viewBox: `0 0 ${w * U} ${ht * U}`, class: 'board letters', style: `--ar:${w / ht}` }, marks, live, grid.map((ch, i) => { const [x, y] = mid(i); return s('text', { x, y: y + 6.500 }, ch.toUpperCase()); }));
  const listEl = h('ul.words', null, words.map((x) => h('li', null, x)));
  root.append(svg, h('p.theme', null, `Theme: ${p.theme}`), listEl);
  const where = point(svg, w, ht), names = new Map();
  const cell = (e) => { const [x, y] = where(e); return Math.max(0, Math.min(ht - 1, Math.floor(y))) * w + Math.max(0, Math.min(w - 1, Math.floor(x))); };
  // Snap the finger to the nearest straight line from where it started.
  const snap = (a, e) => {
    const [x, y] = where(e), ax = a % w, ay = Math.floor(a / w), dx = x - ax - 0.5, dy = y - ay - 0.5, len = Math.max(Math.abs(dx), Math.abs(dy));
    if (len < 0.5) return a;
    const k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), ux = Math.round(Math.cos((k * Math.PI) / 4)), uy = Math.round(Math.sin((k * Math.PI) / 4));
    let m = Math.round(len);
    while (m > 0 && (ax + ux * m < 0 || ay + uy * m < 0 || ax + ux * m >= w || ay + uy * m >= ht)) m--;
    return (ay + uy * m) * w + ax + ux * m;
  };
  svg.addEventListener('pointerdown', (e) => { if (done) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); const c = cell(e); drag = { a: c, b: c }; show(); });
  svg.addEventListener('pointermove', (e) => { if (drag) { drag.b = snap(drag.a, e); show(); } });
  svg.addEventListener('pointerup', () => {
    if (!drag) return;
    const { a, b } = drag, x = wordRules.read(p, a, b), y = [...x].reverse().join(''); drag = null; show();
    const hit = words.find((q) => (q === x || q === y) && !names.has(q));
    if (!hit) return;
    found.push([a, b]); ctx.sfx('good'); draw(); ctx.save({ found });
    if (names.size === words.length) { done = true; svg.classList.add('won'); ctx.win(found); }
  });
  svg.addEventListener('pointercancel', () => { drag = null; show(); });
  const place = (el, a, b) => { const [x1, y1] = mid(a), [x2, y2] = mid(b); el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2 + 0.01); el.setAttribute('y2', y2); return el; };
  function show() { live.style.display = drag ? '' : 'none'; if (drag) place(live, drag.a, drag.b); }
  function draw() {
    names.clear();
    marks.replaceChildren(...found.map(([a, b], k) => { const x = wordRules.read(p, a, b); names.set(words.includes(x) ? x : [...x].reverse().join(''), k); return place(s('line', { class: 'mark', stroke: INKS[k % 9] }), a, b); }));
    [...listEl.children].forEach((li, i) => { const k = names.get(words[i]); li.classList.toggle('got', k !== undefined); if (k !== undefined) li.style.setProperty('--c', INKS[k % 9]); });
    ctx.progress((names.size / words.length) * 100);
  }
  show(); draw();
  return {};
}
export { icon };
