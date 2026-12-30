// Funzone: the home page, each game's page, and moving between them.
import { h, button, clock, toast, dialog } from './lib/dom.js';
import { get, set, best, today } from './lib/store.js';
import { RULES } from './logic/index.js';
import { rng } from './logic/rng.js';
import { slide } from './logic/slide.js';
import { GAMES, GROUPS, LIST } from './games.js';
import { GUIDES } from './guides.js';
import { app, go, paint, cover, choose, soundButton, sfx, burst, help } from './shell.js';
import { begin, play, SKILLS, beginStage, nextStage, cleared, opened, openMore } from './play.js';
import { wake, account, signIn, signInReady, accountBox } from './lib/account.js';
import { badgeShelf } from './lib/badges.js';
import { adSpace } from './lib/ads.js';
import { stageCount } from './logic/stages.js';
import { room, host, join, askName, seatText } from './room.js';

/* ---------- Home ---------- */
const FACE = [' ', 'F', 'U', 'N', 'Z', 'O', 'N', 'E'], DONE = 'FUN ZONE';
let mark = [1, 2, 3, 7, 4, 5, 6, 0]; // one move from finished
function wordmark() {
  const line = h('p.hint'), tiles = FACE.slice(1).map((ch, k) => h('button.t' + (k + 1), { type: 'button', onclick: () => move(mark.indexOf(k + 1)), 'aria-label': `Letter ${ch}` }, ch));
  const box = h('div.mark', { 'aria-label': 'Funzone, as a sliding puzzle' }, tiles), mix = button('Shuffle it', () => { const r = rng(Math.random()); let prev = -1; for (let k = 0; k < 60; k++) { const gap = mark.indexOf(0), opts = [gap % 4 && gap - 1, gap % 4 < 3 && gap + 1, gap > 3 && gap - 4, gap < 4 && gap + 4].filter((x, i) => x !== false && !(i === 0 && x === 0 && gap % 4 === 0) && x !== prev); prev = gap; mark = slide(mark, 4, r.pick(opts)); } draw(); sfx('slide'); }, { cls: 'link' });
  const text = () => mark.map((v) => FACE[v]).join('');
  function move(at) { const next = slide(mark, 4, at); if (!next) return; mark = next; sfx('slide'); draw(); if (text() === DONE) { sfx('win'); burst(); } }
  function draw() {
    tiles.forEach((el, k) => { const at = mark.indexOf(k + 1); el.style.transform = `translate(${(at % 4) * 100}%, ${Math.floor(at / 4) * 100}%)`; });
    line.replaceChildren(text() === DONE ? 'Solved. ' : text() === 'FUNEZON ' ? 'Slide the E home. ' : 'Spell FUN ZONE. ', mix);
  }
  draw();
  return h('div.hero-mark', null, box, line);
}
const card = (G) => h('a.card', { href: '#' + G.id, style: { '--field': G.field }, class: G.dark ? 'night' : '' }, cover(G), h('b', null, G.name), stageCount(G.id) ? h('small', null, `Level ${nextStage(G.id)} of ${stageCount(G.id)}`) : null);

function dailies() {
  const day = today(), r = rng('daily' + day), pool = r.shuffle(LIST.filter((g) => RULES[g.id].kind === 'solve' && g.id !== 'merge')).slice(0, 3), saved = get('daily', {}), won = saved.day === day ? saved.done : {};
  return pool.map((G) => h('button.daily', { type: 'button', style: { '--field': G.field }, class: G.dark ? 'night' : '', onclick: () => { const run = get('run-' + G.id); if (run?.daily === day) go(G.id + '-play'); else begin(G.id, { level: 'medium', seed: 'daily-' + day, daily: day }); } }, cover(G), h('span', null, h('b', null, G.name), h('small', null, won[G.id] != null ? `Solved in ${clock(won[G.id])}` : get('run-' + G.id)?.daily === day ? 'Carry on' : 'Not played yet'))));
}

function home() {
  paint(null);
  const code = h('input', { id: 'code', maxlength: '4', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'Code', 'aria-label': 'Room code', oninput: () => { code.value = code.value.toUpperCase().replace(/[^A-Z]/g, ''); } });
  const runs = LIST.map((G) => [G, get('run-' + G.id)]).filter(([, r]) => r && !r.daily && (r.data || r.state)).sort((a, b) => b[1].at - a[1].at).slice(0, 4);
  const name = get('name');
  app.replaceChildren(
    h('header.hero', null,
      h('div.herotop', null, button(name ? `Hi, ${name}` : account() ? 'Your account' : 'Set your name', () => (account() ? accountBox(() => askName(home)) : askName(home)), { cls: 'link' }), !account() && signInReady() && button('Sign in', signIn, { cls: 'plain' }), soundButton()),
      h('div.herobody', null, wordmark(),
        h('div.pitch', null, h('p', null, `${LIST.length} games and ${LIST.reduce((n, g) => n + stageCount(g.id), 0).toLocaleString('en-IN')} levels. Play alone, share one phone, or race friends online.`),
          h('form.join', { onsubmit: (e) => { e.preventDefault(); join(code.value); } }, code, h('button.main', { type: 'submit' }, 'Join a room'))))),
    h('main.home', null,
      !account() && signInReady() ? h('section.keep', null, h('div', null, h('h2', null, 'Keep your progress'), h('p', null, 'Sign in with your email to save scores, levels and unfinished games.')), button('Sign in', signIn, { cls: 'main' })) : null,
      runs.length ? h('section', null, h('h2', null, 'Carry on'), h('div.runs', null, runs.map(([G, r]) => h('a.run', { href: `#${G.id}-play`, style: { '--field': G.field }, class: G.dark ? 'night' : '' }, h('b', null, G.name), h('small', null, r.stage ? `Level ${r.stage}` : r.ms ? clock(r.ms) : r.mode === 'phone' ? 'On one phone' : r.mode ? 'With the computer' : ''))))) : null,
      badgeShelf(),
      h('section', null, h('h2', null, "Today's three"), h('p.sub', null, 'Everyone gets the same puzzles. New ones at midnight.'), h('div.dailies', null, dailies())),
      adSpace(),
      h('nav.jump', { 'aria-label': 'Kinds of game' }, GROUPS.map((g) => h('button', { type: 'button', onclick: () => document.getElementById('g-' + g.id).scrollIntoView({ behavior: 'smooth' }) }, g.name))),
      GROUPS.map((g, i) => [i && i % 2 === 0 ? adSpace(i === 2 ? 'feed' : 'article') : null, h('section', { id: 'g-' + g.id }, h('h2', null, g.name), h('p.sub', null, g.note), h('div.shelf', null, LIST.filter((x) => x.group === g.id).map(card)))]), adSpace('grid')),
    h('footer', null, h('details', null, h('summary', null, 'How to play each game'), h('p.guides', null, LIST.map((G) => h('a', { href: GUIDES[G.id] }, G.name)))), h('p', null, 'Funzone is made by ', h('a', { href: 'https://njuregroup.in/verticals/#njure-entertainments' }, 'Njure Entertainments'), '.'), h('p', null, 'Without an account, your progress stays on this device. If you sign in, we keep your email, name, scores, levels and saved games so they follow you, and you can delete them at any time. Online rooms share only your name. Google and its partners may use cookies to show ads here: ', h('a', { href: '/privacy' }, 'privacy and ad choices'), '. No ad covers a game.')));
}

// The ladder of numbered levels. You can skip ahead by two, so one hard puzzle never blocks you.
function ladder(id) {
  const total = stageCount(id), did = cleared(id), next = nextStage(id), n = Object.keys(did).length;
  if (!total) return null;
  const pick = () => { const d = dialog(`${GAMES[id].name} levels`, h('div.stages', null, Array.from({ length: total }, (_, i) => i + 1).map((k) => h('button' + (did[k] != null ? '.did' : k === next ? '.next' : ''), { type: 'button', disabled: did[k] == null && k > next + 2 + opened(id), 'aria-label': `Level ${k}${did[k] != null ? ', done' : ''}`, onclick: () => { d.close(); beginStage(id, k); } }, String(k)))), h('form', { method: 'dialog' }, h('button.main', null, 'Close'))); d.querySelector('.next')?.scrollIntoView({ block: 'center' }); };
  return h('div.panel', null, h('h2', null, 'Levels'), h('p', null, n ? `${n} of ${total} done` : RULES[id].kind === 'solve' ? `${total} puzzles that adjust to your speed. From 91 on they are nightmares, but every one can be won.` : `${total} levels, each with a score to reach.`), h('div.bars', null, h('i', { style: { width: `${(n / total) * 100}%` } })), h('div.climb', null, button(`Play level ${next}`, () => beginStage(id, next), { cls: 'main big', icon: 'play' }), button('All levels', pick, { cls: 'plain' })), openMore(id, () => { toast('3 more levels are open.'); pick(); }));
}

/* ---------- One game's page ---------- */
function game(id) {
  const G = GAMES[id], g = RULES[id], levels = Object.entries(g.levels).map(([k, v]) => [k, v.name]), last = get('setup-' + id, {}), many = g.max > 2;
  const cfg = { level: g.levels[last.level] ? last.level : g.start, skill: last.skill ?? 1, n: last.n || (many && g.kind === 'live' ? Math.min(4, g.max) : 2) };
  if (cfg.n > (g.max || 2)) cfg.n = 2;
  paint(G);
  const bestEl = h('p.best'), showBest = () => { const b = best(id, cfg.level); bestEl.textContent = b == null ? '' : g.kind === 'solve' ? `Your best time: ${clock(b)}` : `Your best score: ${b}`; };
  const run = get('run-' + id), vs = g.kind === 'turns' || g.kind === 'live';
  const twoUp = (label, options, key) => choose(label, options, cfg[key], (v) => { cfg[key] = v; showBest(); });
  const start = (extra) => () => begin(id, { ...cfg, ...extra });
  const main = (label, on, ico) => button(label, on, { cls: 'main big', icon: ico });
  app.replaceChildren(
    h('header.bar', null, button('', () => go(''), { icon: 'back', aria: 'All games', cls: 'round' }), h('div.title', null, h('small', null, GROUPS.find((x) => x.id === G.group).name)), h('span'), soundButton()),
    h('main.game', null,
      h('div.poster', null, cover(G), h('h1', null, G.name), h('ul.how', null, G.how.map((x) => h('li', null, x))), G.keys && h('p.small.keys', null, G.keys)),
      h('div.setup', null,
        run && (run.data || run.state) ? h('div.panel', null, main(run.daily ? "Carry on with today's puzzle" : 'Carry on', () => go(id + '-play'), 'play')) : null,
        ladder(id),
        h('div.panel', null,
          stageCount(id) ? h('h2', null, 'Free play') : null,
          levels.length > 1 ? twoUp(g.kind === 'arcade' ? 'Speed' : vs ? (g.kind === 'live' ? 'Length' : 'Board') : 'Level', levels, 'level') : null,
          vs ? [
            g.luck ? null : twoUp('Computer skill', SKILLS, 'skill'),
            many ? twoUp('Players', Array.from({ length: Math.min(g.max, 6) - 1 }, (_, i) => [i + 2, String(i + 2)]), 'n') : null,
            main('Play the computer', start({ mode: 'cpu' }), 'play'), button(g.kind === 'live' ? 'Two players, this phone' : 'Share this phone', start({ mode: 'phone', ...(g.kind === 'live' ? { n: 2 } : {}) }), { cls: 'plain big', icon: 'users' }),
          ] : [main('Play', start({}), 'play'), bestEl]),
        h('div.panel', null, h('h2', null, 'Play online'), h('p', null, g.kind === 'solve' ? `Everyone gets the same puzzle. First to finish wins. ${seatText(g)}.` : g.kind === 'arcade' ? `Same start for everyone, ${g.seconds} seconds, best score wins. ${seatText(g)}.` : `Send a friend the room code. ${seatText(g)}.`), button('Open a room', () => host(id, cfg.level), { cls: 'plain big', icon: 'share' })))),
    adSpace());
  const like = LIST.filter((x) => x.group === G.group && x !== G), from = LIST.indexOf(G);
  document.querySelector('main.game + .adspace').after(h('section.home.after', null, h('h2', null, 'More like this'), h('div.shelf', null, Array.from({ length: Math.min(4, like.length) }, (_, i) => card(like[(from + i) % like.length]))), adSpace('grid')));
  showBest(); scrollTo(0, 0);
}

/* ---------- Moving around ---------- */
let leave = null, turnNo = 0;
async function route() {
  const mine = ++turnNo;
  if (typeof leave === 'function') leave();
  leave = null;
  document.querySelectorAll('dialog').forEach((d) => d.close());
  document.body.classList.remove('offline');
  const [a, b] = location.hash.slice(1).split('-');
  try {
    let out;
    if (a === 'room' && b) out = await room(b); else if (GAMES[a] && b === 'play') out = await play(a); else if (GAMES[a]) game(a); else home();
    if (mine !== turnNo) { if (typeof out === 'function') out(); } else leave = out;
  } catch (e) {
    console.error(e);
    if (GAMES[a] && b === 'play') { set('run-' + a, null); toast('That game could not be opened, so here is a new start.'); go(a); } else home();
  }
}
addEventListener('hashchange', route);
// Progress arrived from the account: redraw the home page or a game's page, but never a game in play.
addEventListener('fz-account', () => { const [a, b] = location.hash.slice(1).split('-'); if (b || document.querySelector('dialog[open]') || document.activeElement?.id === 'code') return; const y = scrollY; if (GAMES[a]) game(a); else home(); scrollTo(0, y); });
wake();
route();
export { help };
