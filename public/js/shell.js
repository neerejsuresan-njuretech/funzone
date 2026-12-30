// The parts every screen shares: header, notes, results, help, and loading a game's screen.
import { h, button, dialog, drawing, calm, toast } from './lib/dom.js';
import { GAMES, SEAT, INKS } from './games.js';
import { sfx, buzz, soundOn, toggleSound } from './lib/sfx.js';

export const app = document.getElementById('app');
const FILES = {
  grids: [() => import('./ui/grids.js'), 'sudoku nonogram mines lights slide pipes'], paths: [() => import('./ui/paths.js'), 'arrows threads untangle sort wordsearch'], words: [() => import('./ui/words.js'), 'word merge'], extra: [() => import('./ui/extra.js'), 'maze oneline parking rings pegs suns'],
  evolve: [() => import('./ui/evolve.js'), 'evodrop evoeat evorun evonest evochain evoswarm'], ages: [() => import('./ui/ages.js'), 'ages'],
  arcade: [() => import('./ui/arcade.js'), 'slice beads snake bricks stack blocks maths'], arcade2: [() => import('./ui/arcade2.js'), 'bubble crabs kite echo'], boards2: [() => import('./ui/boards2.js'), 'pallanguzhi sea sumo'], turns: [() => import('./ui/turns.js'), 'tictac four five dots memory reversi checkers ladders'], live: [() => import('./ui/live.js'), 'fight hockey trails boats'],
};
export async function screen(id) {
  const [load] = Object.values(FILES).find(([, ids]) => ids.split(' ').includes(id));
  return (await load())[id];
}

export const go = (hash) => { if (location.hash.slice(1) === hash) dispatchEvent(new Event('hashchange')); else location.hash = hash; };
export function paint(g) {
  const f = g?.field || '#ffc527';
  document.body.style.setProperty('--field', f);
  document.body.classList.toggle('night', !!g?.dark);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', f);
  document.title = g ? `${g.name} on Funzone` : 'Funzone: 45 free online games to play with friends';
}
export const cover = (g) => drawing(g.art, '0 0 120 84', 'cover');

export function help(id) {
  const g = GAMES[id];
  dialog(`How to play ${g.name}`, h('ul.how', null, g.how.map((x) => h('li', null, x))), g.keys && h('p.small', null, g.keys), h('form', { method: 'dialog' }, h('button.main', null, 'Got it')));
}
export function soundButton() {
  const b = button('', () => { b.replaceWith(soundButton2(toggleSound())); }, { icon: soundOn() ? 'sound' : 'mute', aria: soundOn() ? 'Turn sound off' : 'Turn sound on', cls: 'round' });
  return b;
}
const soundButton2 = () => soundButton();

// Header, play area and a one-line note under it.
export function frame(id, sub, back) {
  const g = GAMES[id]; paint(g);
  const time = h('span.time', { 'aria-label': 'Time' }), subEl = h('small', null, sub), main = h('main.play.g-' + id), note = h('p.note', { role: 'status' }), top = h('div.top');
  app.replaceChildren(h('header.bar', null, button('', back, { icon: 'back', aria: 'Back', cls: 'round' }), h('div.title', null, h('b', null, g.name), subEl), time, soundButton(), button('', () => help(id), { icon: 'help', aria: 'How to play', cls: 'round' })), top, main, note);
  scrollTo(0, 0);
  let clear;
  return { main, time, top, sub: subEl, note(text, stay) { note.textContent = text || ''; clearTimeout(clear); if (text && !stay) clear = setTimeout(() => { note.textContent = ''; }, 3600); }, sfx, buzz };
}

export function result({ title, lines = [], actions = [], good, body }) {
  document.querySelector('.result')?.remove();
  const box = h('section.result', { role: 'dialog', 'aria-label': title }, h('h2', null, title), lines.filter(Boolean).map((x) => h('p', null, x)), body, h('div.actions', null, actions.filter(Boolean)));
  app.append(box);
  box.querySelector('button')?.focus({ preventScroll: true });
  if (good) { sfx('win'); burst(); } else if (good === false) sfx('lose');
  return box;
}
export function burst() {
  if (calm()) return;
  const el = h('div.burst', { 'aria-hidden': 'true' }); document.body.append(el);
  for (let i = 0; i < 26; i++) {
    const t = h('i', { style: { background: SEAT[i % 6], left: `${Math.random() * 100}%` } }); el.append(t);
    t.animate([{ transform: 'translateY(-10vh) rotate(0)' }, { transform: `translate(${(Math.random() - 0.5) * 120}px, 108vh) rotate(${(Math.random() - 0.5) * 900}deg)` }], { duration: 1500 + Math.random() * 1400, delay: Math.random() * 260, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' });
  }
  setTimeout(() => el.remove(), 3400);
}

// A row of choices where one is always picked.
export function choose(label, options, value, on) {
  const el = h('div.seg', { role: 'group', 'aria-label': label }, options.map(([v, name]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: (e) => { [...el.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); sfx('tap'); on(v); } }, name)));
  return h('div.field', null, h('span.lab', null, label), el);
}

// Who is playing, whose turn it is and the score.
export function scoreboard(names, st, { me = -1, showScore = true, away = [], id } = {}) {
  return h('div.players', null, names.map((n, i) => h('div.player' + (!st.over && st.turn === i ? '.now' : '') + (st.out?.[i] ? '.out' : ''), { style: { '--c': (INKS[id] || SEAT)[i] } }, h('i'), h('span', null, n + (i === me ? ' (you)' : '') + (away.includes(i) ? ', away' : '')), showScore && h('b', null, String(st.scores[i])))));
}
export { sfx, buzz, toast };
