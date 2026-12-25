// Screens for the board games. Each returns draw(state, can): can is true when this phone may move now.
import { h, s, button, calm } from '../lib/dom.js';
import { SEAT } from '../games.js';
import { JUMPS } from '../logic/turns.js';

/* ---------- Tic Tac Toe, Four in a Row, Five in a Row ---------- */
function row(root, ctx, kind) {
  let cells = [], board, shown = [];
  return {
    draw(st, can) {
      if (!board) {
        cells = st.board.map((_, i) => h('button.spot', { type: 'button', onclick: () => ctx.play(i) }));
        board = h('div.board.row.' + kind, { style: { '--w': st.w, '--h': st.h, '--ar': st.w / st.h } }, cells); root.append(board);
        if (kind === 'five') board.prepend(s('svg', { viewBox: `0 0 ${st.w} ${st.h}`, class: 'weave' }, s('path', { d: Array.from({ length: st.w }, (_, i) => `M${i + 0.5} .5V${st.h - 0.5}M.5 ${i + 0.5}H${st.w - 0.5}`).join('') })));
        shown = st.board.map(() => -1);
      }
      board.classList.toggle('can', can);
      st.board.forEach((v, i) => {
        const el = cells[i];
        if (v !== shown[i]) {
          el.replaceChildren();
          if (v >= 0) {
            const mark = kind === 'tictac' ? s('svg', { viewBox: '0 0 40 40' }, v ? s('circle', { cx: 20, cy: 20, r: 11, class: 'o' }) : s('path', { d: 'M10 10L30 30M30 10L10 30', class: 'x' })) : h('i.disc');
            el.append(mark);
            if (kind === 'four' && !calm() && i === st.last) mark.animate([{ transform: `translateY(-${(Math.floor(i / st.w) + 1) * 115}%)` }, { transform: 'none' }], { duration: 120 + Math.floor(i / st.w) * 55, easing: 'cubic-bezier(.4,0,.9,.6)' });
          }
          shown[i] = v;
        }
        el.className = 'spot' + (v >= 0 ? ` p${v}` : '') + (i === st.last ? ' last' : '') + (st.line?.includes(i) ? ' line' : '');
        el.setAttribute('aria-label', kind === 'four' ? `Column ${(i % st.w) + 1}` : `Row ${Math.floor(i / st.w) + 1}, column ${(i % st.w) + 1}${v >= 0 ? ', ' + ctx.names[v] : ''}`);
      });
    },
  };
}
export const tictac = (r, c) => row(r, c, 'tictac');
export const four = (r, c) => row(r, c, 'four');
export const five = (r, c) => row(r, c, 'five');

/* ---------- Dots and Boxes ---------- */
export function dots(root, ctx) {
  const U = 50, P = 20; let svg, edges, boxes, cur;
  return {
    draw(st, can) {
      cur = { st, can };
      const { w, h: ht } = st;
      const seg = (i) => (i < (ht + 1) * w ? [i % w, Math.floor(i / w), 1, 0] : [(i - (ht + 1) * w) % (w + 1), Math.floor((i - (ht + 1) * w) / (w + 1)), 0, 1]);
      if (!svg) {
        boxes = st.box.map((_, i) => s('rect', { x: P + (i % w) * U, y: P + Math.floor(i / w) * U, width: U, height: U }));
        edges = st.edges.map((_, i) => { const [x, y, dx, dy] = seg(i); return s('line', { x1: P + x * U, y1: P + y * U, x2: P + (x + dx) * U, y2: P + (y + dy) * U }); });
        svg = s('svg', { viewBox: `0 0 ${w * U + P * 2} ${ht * U + P * 2}`, class: 'board dots', style: `--ar:${(w * U + P * 2) / (ht * U + P * 2)}` }, boxes, edges, Array.from({ length: (w + 1) * (ht + 1) }, (_, i) => s('circle', { cx: P + (i % (w + 1)) * U, cy: P + Math.floor(i / (w + 1)) * U, r: 5.500 })));
        const pick = (e) => { const r = svg.getBoundingClientRect(), k = (w * U + P * 2) / r.width, x = ((e.clientX - r.left) * k - P) / U, y = ((e.clientY - r.top) * k - P) / U; let best = -1, near = 0.42; cur.st.edges.forEach((v, i) => { if (v >= 0) return; const [a, b, dx, dy] = seg(i), d = Math.hypot(x - (a + dx / 2), (y - (b + dy / 2))) - (Math.abs(dx ? x - a - 0.5 : y - b - 0.5) < 0.5 ? Math.abs(dx ? x - a - 0.5 : y - b - 0.5) * 0.7 : 0); if (d < near) { near = d; best = i; } }); return best; };
        svg.addEventListener('pointermove', (e) => { const i = cur.can && e.pointerType === 'mouse' ? pick(e) : -1; edges.forEach((el, k) => el.classList.toggle('aim', k === i)); });
        svg.addEventListener('pointerleave', () => edges.forEach((el) => el.classList.remove('aim')));
        svg.addEventListener('click', (e) => { const i = pick(e); if (i >= 0) ctx.play(i); });
        root.append(svg);
      }
      st.edges.forEach((v, i) => { edges[i].setAttribute('class', (v >= 0 ? 'on' : '') + (i === st.last ? ' last' : '')); edges[i].style.stroke = v >= 0 ? SEAT[v] : ''; });
      st.box.forEach((v, i) => { boxes[i].style.fill = v >= 0 ? SEAT[v] : 'transparent'; });
      svg.classList.toggle('can', can);
    },
  };
}

/* ---------- Memory Match ---------- */
// Eighteen shapes, each told apart by outline as well as colour.
const C = ['#f0442f', '#2f6fed', '#0b9c8a', '#ff8a3c', '#7a4fe0', '#c2338f'];
const PICS = [
  '<path d="M20 5l4.500 9.500 10.500 1.300-7.700 7.200 2 10.300L20 28.200l-9.300 5.100 2-10.300L5 15.800l10.500-1.300z"/>', '<path d="M20 34C6 25 4 17 7 11.500 10 6.500 17 7 20 13c3-6 10-6.500 13-1.500C36 17 34 25 20 34z"/>', '<path d="M27 6A15 15 0 1 0 34 26 13 13 0 0 1 27 6z"/>',
  '<path d="M20 4c8 11 11 15 11 20a11 11 0 0 1-22 0c0-5 3-9 11-20z"/>', '<path d="M23 3L8 23h10l-3 14 17-21H21z"/>', '<path d="M5 20C12 8 24 8 30 17l6-6v18l-6-6C24 32 12 32 5 20z"/><circle cx="14" cy="18" r="2.200" fill="#fff"/>',
  '<path d="M4 21a16 14 0 0 1 32 0z"/><path d="M20 20v11a4 4 0 0 0 8 0" fill="none" stroke="currentColor" stroke-width="3"/>', '<path d="M20 5L35 18H31V34H9V18H5z"/><rect x="17" y="24" width="7" height="10" fill="#fff"/>', '<circle cx="20" cy="20" r="8"/><path d="M20 3v6M20 31v6M3 20h6M31 20h6M8 8l4 4M28 28l4 4M32 8l-4 4M12 28l-4 4" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/>',
  '<path d="M20 4L33 19 20 34 7 19z"/><path d="M20 4V34M7 19H33" stroke="#fff" stroke-width="2"/>', '<path d="M6 25H34L29 34H11z"/><path d="M19 23V5L32 23z"/><path d="M16 23V9L8 23z"/>', '<circle cx="20" cy="11" r="6.500"/><circle cx="11.500" cy="17.500" r="6.500"/><circle cx="28.500" cy="17.500" r="6.500"/><circle cx="15" cy="27" r="6.500"/><circle cx="25" cy="27" r="6.500"/><circle cx="20" cy="19.500" r="5" fill="#fff"/>',
  '<path d="M6 33C5 15 15 6 34 6 35 24 26 34 11 32z"/><path d="M8 33L24 16" stroke="#fff" stroke-width="2.500"/>', '<path d="M20 5a10 10 0 0 1 10 10c0 9 2 11 4 14H6c2-3 4-5 4-14A10 10 0 0 1 20 5z"/><circle cx="20" cy="33" r="3.500"/>', '<path d="M7 11h20v14a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z"/><path d="M27 15h3a5 5 0 0 1 0 10h-3" fill="none" stroke="currentColor" stroke-width="3.500"/>',
  '<path d="M4 19a16 13 0 0 1 32 0z"/><path d="M15 20h10v11a5 5 0 0 1-10 0z"/><circle cx="14" cy="13" r="2.300" fill="#fff"/><circle cx="24" cy="11.500" r="2.300" fill="#fff"/>', '<path d="M10 31a8 8 0 0 1 0-16 10 10 0 0 1 19-2 9 9 0 0 1 1 18z"/>', '<circle cx="12" cy="20" r="7.500"/><circle cx="12" cy="20" r="3" fill="#fff"/><path d="M19 18h17v5h-3v5h-4v-5H19z"/>',
];
export function memory(root, ctx) {
  let board, cards = [], hide, faces = [];
  return {
    destroy() { clearTimeout(hide); },
    draw(st, can) {
      if (!board) { cards = st.cards.map((_, i) => h('button.card', { type: 'button', onclick: () => ctx.play(i) }, h('span.back'), h('span.front'))); board = h('div.board.cards', { style: { '--w': st.w, '--h': st.h, '--ar': st.w / st.h } }, cards); root.append(board); faces = st.cards.map(() => -1); }
      clearTimeout(hide);
      board.classList.toggle('can', can);
      const show = (up) => cards.forEach((el, i) => {
        const f = st.cards[i], open = st.owner[i] >= 0 || up.includes(i);
        if (open && f >= 0 && faces[i] !== f) { const g = s('svg', { viewBox: '0 0 40 40' }); g.innerHTML = PICS[f]; el.lastChild.replaceChildren(g); el.lastChild.style.color = C[f % 6]; faces[i] = f; }
        el.className = 'card' + (open ? ' up' : '') + (st.owner[i] >= 0 ? ' won' : ''); el.style.setProperty('--own', st.owner[i] >= 0 ? SEAT[st.owner[i]] : 'transparent');
        el.setAttribute('aria-label', open ? `Picture ${f + 1}` : `Card ${i + 1}, face down`);
      });
      show(st.up);
      if (st.up.length === 2 && st.owner[st.up[0]] < 0) hide = setTimeout(() => show([]), 1300);
    },
  };
}

/* ---------- Reversi ---------- */
export function reversi(root, ctx) {
  let board, cells = [], was = [];
  return {
    draw(st, can) {
      if (!board) { cells = st.board.map((_, i) => h('button.spot', { type: 'button', onclick: () => ctx.play(i) })); board = h('div.board.row.reversi', { style: { '--w': 8, '--h': 8, '--ar': 1 } }, cells); root.append(board); was = st.board.map(() => -1); }
      st.board.forEach((v, i) => {
        const el = cells[i];
        if (v !== was[i]) { const d = h('i.disc'); el.replaceChildren(...(v >= 0 ? [d] : [])); if (v >= 0 && was[i] >= 0 && !calm()) d.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 260 }); was[i] = v; }
        el.className = 'spot' + (v >= 0 ? ` p${v}` : '') + (i === st.last ? ' last' : '') + (can && st.can.includes(i) ? ' hint' : '');
        el.setAttribute('aria-label', `Row ${(i >> 3) + 1}, column ${(i % 8) + 1}${v >= 0 ? ', ' + ctx.names[v] : ''}`);
      });
      if (st.skipped && !st.over) ctx.note(`${ctx.names[1 - st.turn]} has no move, so ${ctx.names[st.turn]} goes again.`);
    },
  };
}

/* ---------- Checkers ---------- */
export function checkers(root, ctx) {
  let board, cells = [], cur, sel = -1;
  const flip = ctx.me === 1; // you always play from the bottom
  const pos = (i) => (flip ? 63 - i : i);
  function tap(i) {
    const { st, can } = cur; if (!can) return;
    if (sel >= 0 && st.can.some((m) => m[0] === sel && m[1] === i)) { const a = sel; sel = -1; ctx.play([a, i]); return; }
    if (st.can.some((m) => m[0] === i)) { sel = sel === i ? -1 : i; ctx.sfx('tap'); } else if (st.board[i] >= 0 && st.board[i] % 2 === st.turn) { const jump = Math.abs((st.can[0][1] >> 3) - (st.can[0][0] >> 3)) === 2; ctx.note(jump ? 'You have to jump. The pieces that can are ringed.' : 'That piece cannot move.'); sel = -1; } else sel = -1;
    paint();
  }
  function paint() {
    const { st, can } = cur, movers = new Set(st.can.map((m) => m[0]));
    st.board.forEach((v, i) => {
      const el = cells[pos(i)], dark = ((i % 8) + (i >> 3)) % 2;
      el.className = 'spot' + (dark ? ' dark' : '') + (v >= 0 ? ` p${v % 2}` : '') + (st.last.includes(i) ? ' last' : '') + (i === sel ? ' sel' : '') + (can && movers.has(i) ? ' mover' : '') + (can && sel >= 0 && st.can.some((m) => m[0] === sel && m[1] === i) ? ' hint' : '');
      el.replaceChildren(...(v >= 0 ? [h('i.disc' + (v > 1 ? '.king' : ''))] : []));
      el.setAttribute('aria-label', `Row ${(i >> 3) + 1}, column ${(i % 8) + 1}${v >= 0 ? `, ${ctx.names[v % 2]}${v > 1 ? ' king' : ''}` : ''}`);
    });
  }
  return {
    draw(st, can) {
      if (!board) { cells = Array.from({ length: 64 }, (_, k) => h('button.spot', { type: 'button', onclick: () => tap(pos(k)) })); board = h('div.board.row.checkers', { style: { '--w': 8, '--h': 8, '--ar': 1 } }, cells); root.append(board); }
      cur = { st, can }; sel = can && st.chain >= 0 ? st.chain : -1; paint();
    },
  };
}

/* ---------- Snakes and Ladders ---------- */
const PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export function ladders(root, ctx) {
  const U = 36, xy = (n) => { if (!n) return [-14, 342]; const y = Math.floor((n - 1) / 10), x = (n - 1) % 10; return [(y % 2 ? 9 - x : x) * U + U / 2, (9 - y) * U + U / 2]; };
  let svg, men = [], die, roll, at = [], timers = [];
  const wait = (f, ms) => timers.push(setTimeout(f, ms));
  return {
    destroy() { timers.forEach(clearTimeout); },
    key(e) { if (e.key === ' ' || e.key === 'Enter') { roll?.click(); return true; } },
    draw(st, can) {
      if (!svg) {
        const tiles = Array.from({ length: 100 }, (_, i) => { const [x, y] = xy(i + 1); return s('g', null, s('rect', { x: x - U / 2, y: y - U / 2, width: U, height: U, class: `t${(i + Math.floor(i / 10) * 0) % 2}` }), s('text', { x: x - U / 2 + 3, y: y - U / 2 + 10 }, String(i + 1))); });
        const art = Object.entries(JUMPS).map(([a, b]) => {
          const [x1, y1] = xy(+a), [x2, y2] = xy(b), L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
          if (b > +a) { const k = Math.floor(L / 13), o = 6; return s('g', { class: 'ladder' }, s('path', { d: `M${x1 + nx * o} ${y1 + ny * o}L${x2 + nx * o} ${y2 + ny * o}M${x1 - nx * o} ${y1 - ny * o}L${x2 - nx * o} ${y2 - ny * o}` + Array.from({ length: k - 1 }, (_, i) => { const t = (i + 1) / k, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; return `M${x + nx * o} ${y + ny * o}L${x - nx * o} ${y - ny * o}`; }).join('') })); }
          const k = Math.max(2, Math.round(L / 45)), pts = []; for (let i = 0; i <= k * 8; i++) { const t = i / (k * 8), w = Math.sin(t * Math.PI * k) * 9 * Math.min(1, (1 - t) * 4, t * 6); pts.push(`${(x1 + (x2 - x1) * t + nx * w).toFixed(1)} ${(y1 + (y2 - y1) * t + ny * w).toFixed(1)}`); }
          const f = ['#f0442f', '#7a4fe0', '#0b9c8a', '#c2338f'][+a % 4];
          return s('g', { class: 'snake' }, s('path', { d: 'M' + pts.join('L'), stroke: f }), s('circle', { cx: x1, cy: y1, r: 7, fill: f }), s('circle', { cx: x1 - 2.500, cy: y1 - 1.500, r: 1.700, fill: '#fff' }), s('circle', { cx: x1 + 2.500, cy: y1 - 1.500, r: 1.700, fill: '#fff' }));
        });
        men = st.at.map((_, i) => s('g', { class: 'man' }, s('circle', { r: 9, fill: SEAT[i] }), s('text', { y: 4 }, String(i + 1))));
        svg = s('svg', { viewBox: '-2 -2 364 364', class: 'board snakes', style: '--ar:1' }, tiles, art, men);
        die = h('div.die', null, Array.from({ length: 9 }, () => h('i'))); roll = button('Roll', () => ctx.play(0), { cls: 'main' });
        root.append(svg, h('div.tools.rolls', null, die, roll)); at = st.at.slice();
        men.forEach((m, i) => put(m, i, at[i]));
      }
      function put(m, i, n) { const [x, y] = xy(n); m.style.transform = `translate(${n ? x + ((i % 3) - 1) * 6 : 14 + i * 20}px, ${n ? y + (Math.floor(i / 3) * 10 - 3) : 347}px)`; }
      if (st.who >= 0 && st.path.length) {
        die.classList.remove('spin'); void die.offsetWidth; if (!calm()) die.classList.add('spin');
        [...die.children].forEach((el, i) => el.classList.toggle('on', PIP[st.die].includes(i))); ctx.sfx('slide');
        const i = st.who, [, mid, end] = st.path;
        timers.forEach(clearTimeout); timers = []; at.forEach((_, k) => { if (k !== i) put(men[k], k, st.at[k]); });
        if (mid) { wait(() => { put(men[i], i, mid); ctx.sfx('tap'); }, 260); if (end) wait(() => { put(men[i], i, end); ctx.sfx(end > mid ? 'good' : 'lose'); }, 820); } else wait(() => ctx.note(`${ctx.names[i]} needs ${100 - st.at[i]} exactly.`), 260);
      } else st.at.forEach((n, i) => put(men[i], i, n));
      at = st.at.slice(); roll.disabled = !can;
    },
  };
}
