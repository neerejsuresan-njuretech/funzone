// Screens for Word Guess and 2048.
import { h, button, calm } from '../lib/dom.js';
import { mark, ANSWERS } from '../logic/word.js';
import { MergeGame } from '../logic/merge.js';

/* ---------- Word Guess ---------- */
let dict;
const known = async (word) => {
  if (ANSWERS[word.length].includes(word)) return true;
  if (!dict) { const { DICT } = await import('../logic/dictionary.js'); dict = Object.fromEntries(Object.entries(DICT).map(([n, str]) => { const set = new Set(); for (let i = 0; i < str.length; i += +n) set.add(str.slice(i, i + +n)); return [n, set]; })); }
  return dict[word.length].has(word);
};
const ROWS = ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<'];
export function word(root, ctx) {
  const { len, secret, tries: TRIES } = ctx.puzzle, tries = ctx.saved?.tries || [];
  let cur = '', done = false, busy = false;
  const rows = Array.from({ length: TRIES }, () => h('div.wrow', null, Array.from({ length: len }, () => h('div.wtile'))));
  const board = h('div.wordboard', { style: { '--len': len } }, rows);
  const keys = {};
  const kb = h('div.keys', null, ROWS.map((r) => h('div', null, [...r].map((k) => (keys[k] = h('button' + (k === '>' || k === '<' ? '.wide' : ''), { type: 'button', onclick: () => type(k), 'aria-label': { '>': 'Enter', '<': 'Delete' }[k] }, { '>': 'Enter', '<': 'Del' }[k] || k))))));
  root.append(board, kb);
  function type(k) {
    if (done || busy) return;
    if (k === '<') cur = cur.slice(0, -1); else if (k === '>') { enter(); return; } else if (cur.length < len) { cur += k; ctx.sfx('tap'); }
    draw();
  }
  async function enter() {
    if (cur.length < len) { shake(`The word has ${len} letters.`); return; }
    if (tries.includes(cur)) { shake('You already tried that word.'); return; }
    busy = true; let ok; try { ok = await known(cur); } catch { ok = true; } busy = false;
    if (!ok) { shake('That word is not in our list.'); return; }
    tries.push(cur); const won = cur === secret; cur = '';
    draw(tries.length - 1); ctx.sfx(won ? 'good' : 'slide');
    if (won) { done = true; ctx.save(null); setTimeout(() => ctx.win(tries, `${tries.length} of ${TRIES} guesses`), 500); } else if (tries.length === TRIES) { done = true; ctx.save(null); setTimeout(() => ctx.fail(`The word was ${secret.toUpperCase()}.`), 500); } else ctx.save({ tries });
    const got = new Set(); tries.forEach((t) => mark(t, secret).forEach((m, i) => { if (m === 2) got.add(i); }));
    ctx.progress(won ? 100 : (got.size / len) * 90);
  }
  function shake(why) { ctx.note(why); ctx.sfx('bad'); const r = rows[tries.length]; if (!calm()) r.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], { duration: 180, iterations: 2 }); }
  function draw(fresh = -1) {
    const seen = {};
    rows.forEach((r, y) => {
      const w = tries[y] || (y === tries.length ? cur : ''), m = tries[y] && mark(w, secret);
      [...r.children].forEach((el, x) => {
        el.textContent = w[x] || ''; el.className = 'wtile' + (m ? ` m${m[x]}` : w[x] ? ' on' : '') + (y === fresh ? ' fresh' : ''); el.style.setProperty('--i', x);
        if (m) { seen[w[x]] = Math.max(seen[w[x]] ?? 0, m[x]); el.setAttribute('aria-label', `${w[x]}: ${['not in the word', 'in the word, wrong place', 'right place'][m[x]]}`); }
      });
    });
    Object.entries(keys).forEach(([k, el]) => { if (k !== '<' && k !== '>') el.className = seen[k] === undefined ? '' : `m${seen[k]}`; });
  }
  draw();
  return { key(e) { if (/^[a-zA-Z]$/.test(e.key)) { type(e.key.toLowerCase()); return true; } if (e.key === 'Enter') { type('>'); return true; } if (e.key === 'Backspace') { type('<'); return true; } } };
}

/* ---------- 2048 ---------- */
const TILE = { 2: ['#fff3dc', '#241a3d'], 4: ['#ffe3ad', '#241a3d'], 8: ['#ffc21f', '#241a3d'], 16: ['#ff9a3c', '#241a3d'], 32: ['#ff7a5c', '#241a3d'], 64: ['#f0442f', '#fff'], 128: ['#ff86ab', '#241a3d'], 256: ['#c2338f', '#fff'], 512: ['#7a4fe0', '#fff'], 1024: ['#2f6fed', '#fff'], 2048: ['#0b9c8a', '#fff'], 4096: ['#241a3d', '#fff'] };
export function merge(root, ctx) {
  const { seed, goal } = ctx.puzzle;
  let attempt = ctx.saved?.attempt || 0, g, done = false, won = !!ctx.saved?.won, start = null;
  const layer = h('div.mlayer'), board = h('div.board.merge', null, Array.from({ length: 16 }, () => h('i')), layer), count = h('span.count'), els = new Map();
  root.append(board, h('div.tools', null, button('Start over', () => fresh(attempt + 1), { icon: 'redo' }), count));
  function fresh(a, moves = '') { attempt = a; g = new MergeGame(seed, a); for (const d of moves) g.move(d); done = false; layer.replaceChildren(); els.clear(); draw(); keep(); }
  function keep() { ctx.save({ attempt, moves: g.moves, won }); }
  function go(d) {
    if (done) return;
    const r = g.move(d);
    if (!r) return;
    ctx.sfx(r.merged.length ? 'pop' : 'slide');
    draw(r); keep();
    if (!won && g.best() >= goal) { won = true; done = ctx.race; ctx.win({ attempt, moves: g.moves }, `Score ${g.score}`, () => { done = false; }); return; }
    if (g.stuck()) {
      if (ctx.race) { ctx.note('No moves left, so here is a fresh board.'); setTimeout(() => fresh(attempt + 1), 900); done = true; } else { done = true; ctx.save(null); if (won) ctx.note(`No moves left. Final score ${g.score}.`); else ctx.fail(`No moves left. Your best tile was ${g.best()}.`); }
    }
  }
  function draw(r) {
    const live = new Set();
    r?.gone.forEach(({ id, to }) => { const el = els.get(id); if (!el) return; put(el, to); els.delete(id); setTimeout(() => el.remove(), 110); });
    g.cells.forEach((c, i) => {
      if (!c) return;
      live.add(c.id);
      let el = els.get(c.id);
      if (!el) { el = h('div.mtile' + (r ? '.new' : ''), null, h('b')); els.set(c.id, el); put(el, i); layer.append(el); } else put(el, i);
      const [bg, fg] = TILE[c.v] || TILE[4096];
      el.firstChild.textContent = c.v; el.firstChild.style.background = bg; el.firstChild.style.color = fg; el.firstChild.style.fontSize = `${[0, 1, 1, 0.84, 0.66][String(c.v).length] || 0.5}em`;
      if (r?.merged.includes(c.id) && !calm()) el.firstChild.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 170, delay: 60 });
    });
    els.forEach((el, id) => { if (!live.has(id)) { el.remove(); els.delete(id); } });
    count.textContent = `Score ${g.score}, goal ${goal}`;
    ctx.progress((Math.log2(g.best()) / Math.log2(goal)) * 100);
  }
  const put = (el, i) => { el.style.transform = `translate(${(i % 4) * 100}%, ${Math.floor(i / 4) * 100}%)`; };
  board.addEventListener('pointerdown', (e) => { start = [e.clientX, e.clientY]; board.setPointerCapture(e.pointerId); });
  board.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    start = null; go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
  });
  board.addEventListener('pointerup', () => { start = null; });
  fresh(attempt, ctx.saved?.moves || '');
  return { key(e) { const d = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' }[e.key]; if (d) { go(d); return true; } } };
}
