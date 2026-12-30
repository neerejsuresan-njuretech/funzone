// Screens for the grid puzzles: Sudoku, Nonogram, Mine Sweep, Lights Off, Slide and Pipes.
import { h, s, icon, button, calm } from '../lib/dom.js';
import { PEERS } from '../logic/sudoku.js';
import { clue } from '../logic/nonogram.js';
import minesRules, { around } from '../logic/mines.js';
import { press } from '../logic/lights.js';
import { slide as slideMove, solved } from '../logic/slide.js';
import { wet, turn } from '../logic/pipes.js';

/* ---------- Sudoku ---------- */
export function sudoku(root, ctx) {
  const { givens, solution } = ctx.puzzle, need = givens.filter((v) => !v).length;
  let v = ctx.saved?.v || givens.slice(), notes = ctx.saved?.notes || Array(81).fill(0), sel = givens.findIndex((x) => !x), pencil = false, done = false;
  const past = [];
  const cells = v.map((_, i) => h('button.cell', { type: 'button', onclick: () => { sel = i; draw(); } }));
  const board = h('div.board.sudoku', { role: 'grid', 'aria-label': 'Sudoku board' }, cells);
  const pad = h('div.pad', null, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => h('button.digit', { type: 'button', onclick: () => put(d) }, h('b', null, String(d)), h('small'))));
  const notesBtn = button('Notes', () => { pencil = !pencil; draw(); }, { icon: 'pen', on: false });
  const tools = h('div.tools', null, button('Undo', undo, { icon: 'undo' }), button('Erase', () => put(0), { icon: 'erase' }), notesBtn, !ctx.race && !ctx.hard && button('Hint', hint, { icon: 'bulb' }));
  root.append(board, pad, tools);

  function keep() { ctx.save({ v, notes }); ctx.progress((v.filter((x, i) => !givens[i] && x === solution[i]).length / need) * 100); }
  function put(d) {
    if (done || sel < 0 || givens[sel]) return;
    past.push([v.slice(), notes.slice()]);
    if (pencil && d) { if (!v[sel]) notes[sel] ^= 1 << d; }
    else {
      v[sel] = v[sel] === d ? 0 : d;
      if (!d) notes[sel] = 0;
      if (v[sel]) PEERS[sel].forEach((p) => { notes[p] &= ~(1 << v[sel]); });
      ctx.sfx(d ? 'tap' : 'slide');
    }
    draw(); keep(); check();
  }
  function undo() { const p = past.pop(); if (p && !done) { [v, notes] = p; draw(); keep(); } }
  function hint() {
    if (done) return;
    const open = v.map((x, i) => (x === solution[i] ? -1 : i)).filter((i) => i >= 0), at = open.includes(sel) ? sel : open[Math.floor(Math.random() * open.length)];
    if (at == null) return;
    past.push([v.slice(), notes.slice()]);
    sel = at; v[at] = solution[at]; ctx.helped(); draw(); keep(); check();
  }
  function check() {
    if (v.some((x) => !x)) return;
    if (v.every((x, i) => x === solution[i])) { done = true; board.classList.add('won'); ctx.win(v); } else ctx.note('The board is full, but some digits clash. Look for the red ones.');
  }
  function draw() {
    const cur = v[sel];
    cells.forEach((el, i) => {
      const clash = v[i] && PEERS[i].some((p) => v[p] === v[i]);
      el.className = 'cell' + (givens[i] ? ' given' : '') + (i === sel ? ' sel' : PEERS[sel]?.includes(i) ? ' peer' : '') + (cur && v[i] === cur && i !== sel ? ' twin' : '') + (clash ? ' clash' : '') + (i % 9 === 2 || i % 9 === 5 ? ' br' : '') + ([2, 5].includes(Math.floor(i / 9)) ? ' bb' : '');
      el.setAttribute('aria-label', `Row ${Math.floor(i / 9) + 1}, column ${(i % 9) + 1}, ${v[i] || 'empty'}`);
      if (v[i]) el.replaceChildren(String(v[i]));
      else if (notes[i]) el.replaceChildren(h('span.notes', null, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => h('i', null, notes[i] & (1 << d) ? String(d) : ''))));
      else el.replaceChildren();
    });
    [...pad.children].forEach((b, k) => { const left = 9 - v.filter((x) => x === k + 1).length; b.lastChild.textContent = left > 0 ? left : ''; b.classList.toggle('spent', left <= 0); });
    notesBtn.setAttribute('aria-pressed', pencil);
  }
  draw(); keep();
  return {
    key(e) {
      const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (step) { sel = (sel + step + 81) % 81; draw(); return true; }
      if (/^[1-9]$/.test(e.key)) { put(+e.key); return true; }
      if (e.key === 'Backspace' || e.key === '0' || e.key === 'Delete') { put(0); return true; }
      if (e.key === 'n') { pencil = !pencil; draw(); return true; }
    },
  };
}

/* ---------- Nonogram ---------- */
export function nonogram(root, ctx) {
  const { n, rows, cols, solution } = ctx.puzzle, total = solution.filter(Boolean).length;
  let g = ctx.saved?.g || Array(n * n).fill(0), mode = 1, paint = null, done = false;
  const past = [];
  const cells = g.map((_, i) => h('div.cell' + (i % n && n > 5 && (i % n) % 5 === 0 ? '.gl' : '') + (Math.floor(i / n) % 5 === 0 && i >= n && n > 5 ? '.gt' : ''), { 'data-i': i }));
  const rc = rows.map((c) => h('div.rc', null, c.map((x) => h('b', null, String(x))))), cc = cols.map((c) => h('div.cc', null, c.map((x) => h('b', null, String(x)))));
  const area = h('div.nono-cells', { style: { '--n': n } }, cells);
  const board = h('div.board.nono', { style: { '--n': n, '--rc': Math.max(...rows.map((c) => c.length)), '--cc': Math.max(...cols.map((c) => c.length)) } }, h('div'), h('div.ccs', null, cc), h('div.rcs', null, rc), area);
  const fillB = button('Fill', () => { mode = 1; tool(); }, { icon: 'fill', on: true }), crossB = button('Cross', () => { mode = 2; tool(); }, { icon: 'cross', on: false });
  const tool = () => { fillB.setAttribute('aria-pressed', mode === 1); crossB.setAttribute('aria-pressed', mode === 2); };
  root.append(board, h('div.tools', null, fillB, crossB, button('Undo', () => { const p = past.pop(); if (p && !done) { g = p; draw(); keep(); } }, { icon: 'undo' }), !ctx.race && !ctx.hard && button('Hint', hint, { icon: 'bulb' })));

  const at = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.nono-cells .cell'); return el ? +el.dataset.i : -1; };
  area.addEventListener('pointerdown', (e) => {
    const i = at(e); if (i < 0 || done) return;
    e.preventDefault(); area.setPointerCapture(e.pointerId);
    past.push(g.slice());
    const want = e.button === 2 ? 2 : mode;
    paint = { to: g[i] === want ? 0 : want, from: g[i], x: i % n, y: Math.floor(i / n), axis: 0 };
    set(i);
  });
  area.addEventListener('contextmenu', (e) => e.preventDefault());
  area.addEventListener('pointermove', (e) => {
    if (!paint) return;
    let i = at(e); if (i < 0) return;
    const x = i % n, y = Math.floor(i / n);
    if (!paint.axis && (x !== paint.x || y !== paint.y)) paint.axis = Math.abs(x - paint.x) >= Math.abs(y - paint.y) ? 1 : 2;
    if (paint.axis === 1) i = paint.y * n + x; else if (paint.axis === 2) i = y * n + paint.x;
    set(i);
  });
  const up = () => { if (!paint) return; paint = null; keep(); check(); };
  area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
  function set(i) { if (g[i] === paint.to || (g[i] !== paint.from && g[i] !== 0 && paint.to !== 0)) return; g[i] = paint.to; ctx.sfx('tap'); draw(); }
  function hint() {
    if (done) return;
    const bad = g.map((v, i) => ((v === 1) === !!solution[i] && (solution[i] || v === 2 || v === 0) ? -1 : i)).filter((i) => i >= 0);
    if (!bad.length) return;
    past.push(g.slice());
    const i = bad[Math.floor(Math.random() * bad.length)]; g[i] = solution[i] ? 1 : 2; ctx.helped(); draw(); keep(); check();
  }
  function keep() { ctx.save({ g }); const right = g.filter((v, i) => v === 1 && solution[i]).length, wrong = g.filter((v, i) => v === 1 && !solution[i]).length; ctx.progress(Math.max(0, ((right - wrong) / total) * 100)); }
  function check() { if (g.every((v, i) => (v === 1) === !!solution[i])) { done = true; board.classList.add('won'); draw(); ctx.win(g.map((v) => (v === 1 ? 1 : 0))); } }
  function draw() {
    cells.forEach((el, i) => { el.classList.toggle('on', g[i] === 1); el.classList.toggle('x', g[i] === 2 && !done); });
    const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    rc.forEach((el, y) => el.classList.toggle('met', same(clue(g.slice(y * n, y * n + n).map((v) => v === 1)), rows[y])));
    cc.forEach((el, x) => el.classList.toggle('met', same(clue(Array.from({ length: n }, (_, y) => g[y * n + x] === 1)), cols[x])));
  }
  draw(); keep();
  return {};
}

/* ---------- Mine Sweep ---------- */
export function mines(root, ctx) {
  const p = ctx.puzzle, { w, h: ht, mine, num } = p, safe = w * ht - p.mines;
  const open = new Set(ctx.saved?.open || []), flags = new Set(ctx.saved?.flags || []);
  let flagging = false, dead = false, stuckUntil = 0, hold = null;
  if (!open.size) minesRules.flood(p, open, p.start);
  const cells = mine.map((_, i) => h('button.cell', { type: 'button', 'data-i': i }));
  const board = h('div.board.mines', { style: { '--w': w, '--h': ht } }, cells);
  const left = h('span.count'), digB = button('Dig', () => { flagging = false; draw(); }, { icon: 'dig', on: true }), flagB = button('Flag', () => { flagging = true; draw(); }, { icon: 'flag', on: false });
  root.append(board, h('div.tools', null, digB, flagB, left));
  const stop = () => { clearTimeout(hold?.t); hold = null; };
  board.addEventListener('contextmenu', (e) => { e.preventDefault(); });
  board.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.cell'); if (!el) return;
    const i = +el.dataset.i;
    if (e.button === 2) { mark(i); return; }
    hold = { i, x: e.clientX, y: e.clientY, t: setTimeout(() => { mark(i); hold = null; ctx.buzz(20); }, 380) };
  });
  board.addEventListener('pointermove', (e) => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 12) stop(); });
  board.addEventListener('pointercancel', stop);
  board.addEventListener('pointerup', () => { if (!hold) return; const { i } = hold; stop(); act(i); });
  board.addEventListener('keydown', (e) => { const el = e.target.closest('.cell'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(+el.dataset.i); } if (el && e.key === 'f') mark(+el.dataset.i); });

  const locked = () => dead || Date.now() < stuckUntil;
  function mark(i) { if (locked() || open.has(i)) return; flags.has(i) ? flags.delete(i) : flags.add(i); ctx.sfx('tap'); draw(); keep(); }
  function act(i) {
    if (locked()) return;
    if (open.has(i)) { // Tapping a finished number opens the squares around it.
      const nb = around(w, ht, i);
      if (num[i] && nb.filter((j) => flags.has(j)).length === num[i]) nb.filter((j) => !open.has(j) && !flags.has(j)).every((j) => dig(j));
    } else if (flagging) { mark(i); return; } else if (!flags.has(i)) dig(i);
    draw(); keep();
    if (!dead && open.size === safe) { dead = true; board.classList.add('won'); ctx.win([...open]); }
  }
  function dig(i) {
    if (!mine[i]) { minesRules.flood(p, open, i).forEach((j) => flags.delete(j)); ctx.sfx('pop'); return true; }
    ctx.sfx('boom'); ctx.buzz(120);
    if (ctx.race) { flags.add(i); stuckUntil = Date.now() + 8000; cells[i].classList.add('boom'); ctx.note('Mine! You are held for 8 seconds. It is flagged for you.'); board.classList.add('held'); setTimeout(() => board.classList.remove('held'), 8000); return false; }
    dead = true; cells[i].classList.add('boom'); draw(); ctx.save(null); ctx.fail('You hit a mine.');
    return false;
  }
  function keep() { if (!dead) ctx.save({ open: [...open], flags: [...flags] }); ctx.progress((open.size / safe) * 100); }
  function draw() {
    cells.forEach((el, i) => {
      const boom = el.classList.contains('boom'), up = open.has(i), show = dead && mine[i] && open.size < safe;
      el.className = 'cell' + (up ? ' open n' + num[i] : '') + (boom ? ' boom' : '');
      el.replaceChildren(...(up ? (num[i] ? [String(num[i])] : []) : flags.has(i) ? [icon('flag')] : show ? [h('i.bomb')] : []));
      el.setAttribute('aria-label', up ? (num[i] ? `${num[i]} mines near` : 'Clear') : flags.has(i) ? 'Flagged' : 'Not dug');
    });
    left.textContent = `${Math.max(0, p.mines - flags.size)} mines left`;
    digB.setAttribute('aria-pressed', !flagging); flagB.setAttribute('aria-pressed', flagging);
  }
  draw(); keep();
  return { destroy: stop };
}

/* ---------- Lights Off ---------- */
export function lights(root, ctx) {
  const { n } = ctx.puzzle;
  let taps = ctx.saved?.taps || [], lit = taps.reduce((a, i) => press(a, n, i), ctx.puzzle.lit), done = false;
  const start = ctx.puzzle.lit.filter(Boolean).length;
  const cells = lit.map((_, i) => h('button.lamp', { type: 'button', onclick: () => tap(i) }));
  const board = h('div.board.lamps', { style: { '--n': n } }, cells), count = h('span.count');
  root.append(board, h('div.tools', null, button('Start over', () => { if (done) return; taps = []; lit = ctx.puzzle.lit; draw(); }, { icon: 'redo' }), count));
  function tap(i) {
    if (done) return;
    if (taps.length > 4000) taps = [];
    lit = press(lit, n, i); taps.push(i); ctx.sfx('tap'); draw();
    if (lit.every((v) => !v)) { done = true; board.classList.add('won'); ctx.win(taps, `${taps.length} taps`); }
  }
  function draw() {
    const on = lit.filter(Boolean).length;
    cells.forEach((el, i) => { el.classList.toggle('on', !!lit[i]); el.setAttribute('aria-label', `Lamp ${i + 1}, ${lit[i] ? 'on' : 'off'}`); });
    count.textContent = `${on} on, ${taps.length} taps`;
    ctx.save({ taps }); ctx.progress(Math.max(0, (1 - on / start) * 100));
  }
  draw();
  return {};
}

/* ---------- Slide ---------- */
export function slide(root, ctx) {
  const { n } = ctx.puzzle;
  let taps = ctx.saved?.taps || [], cells = taps.reduce((a, t) => slideMove(a, n, t) || a, ctx.puzzle.cells), done = false;
  const tiles = Array.from({ length: n * n - 1 }, (_, k) => h('button.tile' + (((k % n) + Math.floor(k / n)) % 2 ? '.alt' : ''), { type: 'button', onclick: () => go(cells.indexOf(k + 1)) }, String(k + 1)));
  const board = h('div.board.slides', { style: { '--n': n } }, tiles), count = h('span.count');
  root.append(board, h('div.tools', null, button('Start over', () => { if (!done) { taps = []; cells = ctx.puzzle.cells; draw(); } }, { icon: 'redo' }), count));
  function go(at) {
    if (done) return;
    const next = slideMove(cells, n, at);
    if (!next) return;
    if (taps.length > 5900) { ctx.note('That is a lot of moves. Use Start over for a clean run.'); return; }
    cells = next; taps.push(at); ctx.sfx('slide'); draw();
    if (solved(cells)) { done = true; board.classList.add('won'); ctx.win(taps, `${taps.length} moves`); }
  }
  function draw() {
    tiles.forEach((el, k) => { const at = cells.indexOf(k + 1); el.style.transform = `translate(${(at % n) * 100}%, ${Math.floor(at / n) * 100}%)`; el.classList.toggle('home', at === k); });
    count.textContent = `${taps.length} moves`;
    ctx.save({ taps }); ctx.progress((cells.filter((v, i) => v && v === i + 1).length / (n * n - 1)) * 100);
  }
  draw();
  return { key(e) { const gap = cells.indexOf(0), x = gap % n, y = Math.floor(gap / n), at = { ArrowLeft: x < n - 1 && gap + 1, ArrowRight: x > 0 && gap - 1, ArrowUp: y < n - 1 && gap + n, ArrowDown: y > 0 && gap - n }[e.key]; if (at !== undefined) { if (at !== false) go(at); return true; } } };
}

/* ---------- Pipes ---------- */
export function pipes(root, ctx) {
  const { n, mid } = ctx.puzzle;
  let tiles = ctx.saved?.tiles || ctx.puzzle.tiles.slice(), done = false, moves = ctx.saved?.moves || 0;
  const spin = Array(n * n).fill(0);
  const arm = { 1: 'M50 50V0', 2: 'M50 50H100', 4: 'M50 50V100', 8: 'M50 50H0' };
  const cells = tiles.map((m, i) => h('button.pipe', { type: 'button', onclick: () => tap(i) }, s('svg', { viewBox: '0 0 100 100' }, [1, 2, 4, 8].filter((b) => m & b).map((b) => s('path', { d: arm[b] })), i === mid ? s('circle', { cx: 50, cy: 50, r: 27, class: 'tap' }) : [1, 2, 4, 8].includes(m) ? s('circle', { cx: 50, cy: 50, r: 21 }) : null)));
  const board = h('div.board.pipes', { style: { '--n': n } }, cells), count = h('span.count');
  root.append(board, h('div.tools', null, count));
  function tap(i) {
    if (done) return;
    tiles[i] = turn(tiles[i]); spin[i] += 90; moves++; ctx.sfx('slide'); draw();
    if (wet(n, tiles).size === n * n) { done = true; board.classList.add('won'); ctx.win(tiles, `${moves} turns`); }
  }
  function draw() {
    const w = wet(n, tiles);
    cells.forEach((el, i) => { el.firstChild.style.transform = `rotate(${spin[i]}deg)`; el.classList.toggle('wet', w.has(i)); });
    count.textContent = `${w.size} of ${n * n} pieces wet`;
    ctx.save({ tiles, moves }); ctx.progress((w.size / (n * n)) * 100);
  }
  draw();
  return {};
}
export { calm };
