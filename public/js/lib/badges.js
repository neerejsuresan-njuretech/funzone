// What a player gets for finishing a level: a badge when they earned one, or else a creature sticker for their collection.
import { h, drawing, dialog, calm } from './dom.js';
import { get, set } from './store.js';
import { MEDALS, STICKERS } from '../logic/badges.js';
import { badge, KIN } from '../ui/creatures.js';
import { sfx, buzz } from './sfx.js';

let run = 0; const falls = {};
const GLYPH = { bolt: '<path d="M34 14L20 36h9l-4 16 16-22h-9z" fill="#fff"/>', up: '<path d="M30 16l14 16h-8v16H24V32h-8z" fill="#fff"/>', star: '<path d="M30 14l5.500 11 12 1.700-8.700 8.500 2 12L30 41.500l-10.800 5.700 2-12-8.700-8.500 12-1.700z" fill="#ffd34d"/>' };
export const medal = (id) => { const [, , f, t] = MEDALS[id]; return drawing(`<path d="M16 44L10 74l13-7 7 7V46zM44 44l6 30-13-7-7 7V46z" fill="${f}" opacity=".6"/><circle cx="30" cy="31" r="27" fill="${f}"/><circle cx="30" cy="31" r="22" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 4" opacity=".75"/>${GLYPH[t] || `<text x="30" y="39" font-size="${t.length > 2 ? 18 : 23}" font-weight="800" text-anchor="middle" fill="#fff">${t}</text>`}`, '0 0 60 76', 'medal'); };
const picture = (id, px) => (id[0] === 'c' ? h('span.sticker', null, badge(+id.slice(1), px)) : medal(id));
export const nameOf = (id) => (id[0] === 'c' ? KIN[+id.slice(1)] : MEDALS[id][0]);
export const missed = (id, n) => { run = 0; falls[id + n] = (falls[id + n] || 0) + 1; };

const NEXT = [[3, 's3'], [5, 's5'], [10, 's10'], [20, 's20']], pick = (l) => l[Math.floor(Math.random() * l.length)];
// won: { id, n, ms, usual, helps }. Call it after the level is saved. Returns what to show on the result.
export function reward({ id, n, ms, usual, helps }) {
  run++; const have = { ...get('badges', {}) }, all = get('stages', {}), total = Object.values(all).reduce((s, l) => s + Object.keys(l).length, 0), games = Object.keys(all).length, fresh = (k) => !have[k];
  const earned = [];
  if (n >= 91 && usual) earned.push('boss'); if (n === 100) earned.push('top'); if (n === 50) earned.push('half');
  for (const [k, b] of NEXT) if (run === k) earned.push(b); if (falls[id + n] >= 2) earned.push('back'); delete falls[id + n];
  for (const k of [1000, 500, 250, 100, 50, 25, 10]) if (total >= k && fresh('l' + k)) { earned.push('l' + k); break; }
  if (games >= 20 && fresh('g20')) earned.push('g20'); else if (games >= 5 && fresh('g5')) earned.push('g5'); if (fresh('first')) earned.push('first');
  if (usual && ms < usual / 2 && !helps && (fresh('fast') || Math.random() < 0.4)) earned.push('fast');
  // A surprise when nothing was earned: usually a creature that is still missing.
  const missing = Array.from({ length: STICKERS }, (_, i) => 'c' + i).filter(fresh), got = earned.sort((a, b) => fresh(b) - fresh(a)).slice(0, 2); if (!got.length) got.push(missing.length && Math.random() < 0.7 ? pick(missing) : 'c' + Math.floor(Math.random() * STICKERS));
  const isNew = got.map(fresh); got.forEach((k) => { have[k] = Math.min(9999, (have[k] || 0) + 1); }); set('badges', have);
  setTimeout(() => { sfx('good'); buzz(35); }, 420); const next = NEXT.find(([k]) => k > run); if (run >= 3) hype(run === 3 ? 'Hat-trick!' : run === 5 ? 'On fire!' : run === 10 ? 'Unstoppable!' : `${run} in a row!`);
  return h('div.won', null, got.map((k, i) => h('div.prize', { style: { '--i': i } }, picture(k, 62), h('div', null, h('b', null, `${isNew[i] ? 'New' : `Now ${have[k]}`}: ${nameOf(k)}`), h('span', null, k[0] === 'c' ? `A surprise sticker. You have ${Object.keys(have).filter((q) => q[0] === 'c').length} of ${STICKERS}.` : MEDALS[k][1])))),
    next ? h('div.chain', null, h('div.pips', { 'aria-hidden': 'true' }, Array.from({ length: next[0] }, (_, i) => h('i' + (i < run ? '.on' : '')))), h('span', null, `${run} in a row. ${next[0] - run} more for ${MEDALS[next[1]][0]}.`)) : null);
}
// Big words that flash over the screen on a winning run.
function hype(text) { const el = h('div.hype', { 'aria-hidden': 'true' }, text); document.body.append(el); if (calm()) { setTimeout(() => el.remove(), 900); return; } el.animate([{ transform: 'scale(.3) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(-4deg)', opacity: 1, offset: 0.25 }, { transform: 'scale(1) rotate(-4deg)', opacity: 1, offset: 0.75 }, { transform: 'scale(1.4) rotate(-4deg)', opacity: 0 }], { duration: 1300, easing: 'ease-out' }).onfinish = () => el.remove(); }

export function badgeShelf() {
  const have = get('badges', {}), ids = Object.keys(have); if (!ids.length) return null;
  const total = Object.keys(MEDALS).length + STICKERS;
  return h('button.shelfbtn', { type: 'button', onclick: showBadges }, h('span.row', null, ids.slice(-4).map((k) => picture(k, 44))), h('span', null, h('b', null, 'Your badges'), h('small', null, `${ids.length} of ${total} found`)));
}
function showBadges() {
  const have = get('badges', {}), one = (k) => h('li' + (have[k] ? '' : '.no'), null, picture(k, 52), h('b', null, have[k] || k[0] !== 'c' ? nameOf(k) : 'Not found yet'), h('small', null, have[k] > 1 ? `${have[k]} times` : k[0] === 'c' ? '' : MEDALS[k][1]));
  const d = dialog('Your badges', h('ul.badges', null, Object.keys(MEDALS).map(one)), h('h3', null, 'Surprise stickers'), h('ul.badges', null, Array.from({ length: STICKERS }, (_, i) => one('c' + i))), h('form', { method: 'dialog' }, h('button.main', null, 'Close')));
  d.scrollTop = 0; requestAnimationFrame(() => { d.scrollTop = 0; });
}
