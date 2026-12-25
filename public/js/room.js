// Playing online: the lobby, races, turns and live rounds in one room.
import { h, button, clock, dialog, toast, frames } from './lib/dom.js';
import { get, set } from './lib/store.js';
import { Connection, online, openRoom, findRoom } from './lib/net.js';
import { RULES, seats } from './logic/index.js';
import { GAMES, GROUPS, LIST, SEAT } from './games.js';
import { app, frame, screen, result, scoreboard, go, paint, cover, choose, sfx, buzz } from './shell.js';
import { done, btn, outcome } from './play.js';

export const SAY = ['Good move', 'Well played', 'Oops', 'Hurry up', 'So close', 'One more?', 'Good luck', 'Haha'];
const OFFLINE = 'Online rooms work on the live site, funzone.njuregroup.in. Everything else plays here.';
export const seatText = (g) => { const [a, b] = seats(g); return a === b ? `${a} players` : `${a} to ${b} players`; };

export function askName(then) {
  const box = h('input', { id: 'name', maxlength: '16', autocomplete: 'nickname', placeholder: 'For example, Anu', value: get('name', '') });
  const d = dialog('What should friends call you?', h('form', { onsubmit: (e) => { e.preventDefault(); const n = box.value.trim(); if (!n) { box.focus(); return; } set('name', n.slice(0, 16)); d.close(); then?.(); } }, h('label.field', { for: 'name' }, h('span.lab', null, 'Your name'), box), h('button.main', { type: 'submit' }, 'Save name')));
  box.focus();
}
// Opens a new room for a game and goes there.
export async function host(id, level) {
  if (!(await online())) { toast(OFFLINE); return; }
  const open = async () => { try { go('room-' + (await openRoom(id, level))); } catch (e) { toast(e.message); } };
  if (get('name')) open(); else askName(open);
}
export async function join(raw) {
  const code = String(raw).toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 4) { toast('A room code has 4 letters.'); return; }
  if (!(await online())) { toast(OFFLINE); return; }
  const r = await findRoom(code).catch(() => null);
  if (!r) { toast(`No room has the code ${code}. Check it with your friend.`); return; }
  go('room-' + code);
}

export async function room(code) {
  code = code.toUpperCase();
  const plain = (title, text, ...acts) => { paint(null); app.replaceChildren(h('main.center', null, h('h1', null, title), h('p', null, text), h('div.actions', null, acts))); scrollTo(0, 0); };
  const home = btn('Back to all games', () => go(''), true);
  let left = false, conn, m = null, built = '', view = null, chats = [], up = true;
  if (!(await online())) { plain('This room is not open here', OFFLINE, home); return () => {}; }
  if (left) return;
  const connect = () => {
    plain(`Joining ${code}`, 'One moment.');
    conn = new Connection(code, {
      room(x) { m = x; render(); }, tick(x) { view?.tick?.(x.s); },
      at(x) { const p = m?.players.find((q) => q.id === x.id); if (p) { p.v = x.v; view?.standings?.(); } },
      say(x) { const p = m?.players.find((q) => q.id === x.id); if (p) { chats.push([p.name, SAY[x.k]]); toast(`${p.name}: ${SAY[x.k]}`); } },
      nope(x) { sfx('bad'); view?.note ? view.note(x.why) : toast(x.why); view?.redraw?.(); },
      bye(x) { view?.end?.(); view = null; plain('You are out of the room', x.why, home); },
      state(ok, tries) {
        if (!m) { if (!ok && tries >= 3) plain(`Still trying to join ${code}`, 'The live connection is not getting through. Some office, school and hotel networks block it. Try mobile data or another Wi-Fi. This page keeps trying.', home); return; }
        if (up !== ok) { up = ok; document.body.classList.toggle('offline', !ok); if (ok) toast('Back in the room.'); }
      },
    });
  };
  if (get('name')) connect(); else { plain(`Join room ${code}`, 'Pick a name so your friends know who joined.', btn('Choose a name', () => askName(connect), true)); }

  const me = () => m.players.find((p) => p.id === m.you), isHost = () => m.host === m.you;
  const seated = () => m.players.filter((p) => p.seat >= 0).sort((a, b) => a.seat - b.seat);
  const leaveRoom = () => {
    const d = dialog('Leave this room?', h('p', null, m?.phase === 'play' && me()?.seat >= 0 ? 'You will give up this round.' : 'You can come back with the same code.'), h('div.actions', null, btn('Leave room', () => { d.close(); conn.send({ t: 'bye' }); conn.close(); go(''); }), btn('Stay', () => d.close(), true)));
  };
  const sayBar = () => h('div.says', null, SAY.map((x, k) => h('button', { type: 'button', onclick: () => conn.send({ t: 'say', k }) }, x)));

  function render() {
    const kind = RULES[m.game].kind, key = m.phase === 'lobby' ? 'lobby' : `${m.game}:${m.round}`;
    if (key !== built) { view?.end?.(); document.querySelector('.result')?.remove(); view = null; built = key; if (m.phase === 'lobby') view = lobby(); else if (kind === 'solve' || kind === 'arcade') view = race(); else if (kind === 'turns') view = turns(); else view = live(); }
    view?.update?.();
  }

  /* ---------- Lobby ---------- */
  function lobby() {
    paint(GAMES[m.game]);
    const link = `${location.origin}/r/${m.code}`, text = () => `Play ${GAMES[m.game].name} with me on Funzone. Room code ${m.code}: ${link}`;
    const people = h('ul.people'), pick = h('div.pick'), start = h('div.start');
    app.replaceChildren(h('header.bar', null, button('', leaveRoom, { icon: 'back', aria: 'Leave room', cls: 'round' }), h('div.title', null, h('b', null, 'Room'), h('small', null, 'Friends join with this code')), h('span')),
      h('main.lobby', null,
        h('section', null, h('div.code', { 'aria-label': `Room code ${[...m.code].join(' ')}` }, [...m.code].map((x, i) => h('span', { style: { '--c': SEAT[i] } }, x))),
          h('div.actions', null,
            navigator.share && button('Share invite', () => navigator.share({ title: 'Funzone', text: text() }).catch(() => {}), { icon: 'share', cls: 'main' }),
            h('a.plain.btn', { href: `https://wa.me/?text=${encodeURIComponent(text())}`, target: '_blank', rel: 'noopener' }, 'Send on WhatsApp'),
            button('Copy link', async () => { try { await navigator.clipboard.writeText(link); toast('Link copied.'); } catch { toast(link); } }, { icon: 'copy', cls: 'plain' })),
          h('h2', null, 'Players'), people),
        h('section', null, pick, start)));
    scrollTo(0, 0);
    return {
      update() {
        const g = RULES[m.game], G = GAMES[m.game], here = m.players.filter((p) => p.on).length, [min, max] = seats(g);
        paint(G);
        people.replaceChildren(...m.players.map((p, i) => h('li' + (p.on ? '' : '.off'), { style: { '--c': SEAT[i % 8] } }, h('i'), h('span', null, p.name + (p.id === m.you ? ' (you)' : '')), h('small', null, [p.id === m.host ? 'host' : '', p.on ? '' : 'away', p.wins ? `${p.wins} ${p.wins === 1 ? 'win' : 'wins'}` : ''].filter(Boolean).join(', ')))));
        const lv = Object.entries(g.levels).map(([k, v]) => [k, v.name]);
        pick.replaceChildren(h('div.chosen', null, cover(G), h('div', null, h('h2', null, G.name), h('p', null, seatText(g)))), isHost() ? h('div', null, btn('Choose another game', chooser), lv.length > 1 ? choose('Level', lv, m.level, (level) => conn.send({ t: 'set', game: m.game, level })) : null) : h('p', null, lv.length > 1 ? `Level: ${g.levels[m.level].name}` : ''));
        const need = here < min ? `Waiting for ${min - here} more ${min - here === 1 ? 'player' : 'players'}` : here > max ? `${G.name} is for up to ${max}. Choose another game for ${here} of you.` : '';
        start.replaceChildren(...(isHost() ? [button(need && here < min ? need : 'Start', () => conn.send({ t: 'start' }), { cls: 'main big', off: !!need }), need && here >= min ? h('p', null, need) : ''] : [h('p.wait', null, `${m.players.find((p) => p.id === m.host)?.name || 'The host'} picks the game and starts.`)]));
      },
    };
  }
  function chooser() {
    const d = dialog('Choose a game', GROUPS.map((gr) => h('div', null, h('h3', null, gr.name), h('div.mini', null, LIST.filter((x) => x.group === gr.id).map((G) => h('button', { type: 'button', style: { '--field': G.field }, class: G.dark ? 'night' : '', onclick: () => { d.close(); conn.send({ t: 'set', game: G.id }); } }, cover(G), h('span', null, G.name)))))));
    d.classList.add('wide');
  }

  /* ---------- After a round ---------- */
  function wrap(title, good, rows) {
    const next = isHost() ? [btn('Play again', () => conn.send({ t: 'start' }), true), btn('Change game', () => conn.send({ t: 'lobby' }))] : [h('p', null, `Waiting for ${m.players.find((p) => p.id === m.host)?.name || 'the host'} to start the next round.`)];
    result({ good, title, body: h('div', null, h('ol.table', null, rows.map(([p, info]) => h('li', { style: { '--c': SEAT[Math.max(0, p.seat) % 8] } }, h('i'), h('span', null, p.name + (p.id === m.you ? ' (you)' : '')), h('b', null, info), h('small', null, `${p.wins} ${p.wins === 1 ? 'win' : 'wins'}`)))), sayBar()), actions: [...next, btn('Leave', leaveRoom)] });
  }
  const headline = () => { const w = m.winners, mine = w.includes(m.you), name = (id) => m.players.find((p) => p.id === id)?.name; return !w.length ? 'Nobody wins this one' : w.length > 1 ? (mine ? 'You tie for first' : `${w.map(name).join(' and ')} tie`) : mine ? 'You win' : `${name(w[0])} wins`; };

  /* ---------- Races: same puzzle or same start for everyone ---------- */
  function race() {
    const id = m.game, g = RULES[id], round = m.round, solve = g.kind === 'solve', f = frame(id, `Room ${m.code}`, leaveRoom);
    let ui, stopKeys, dead = false, sent = false, last = 0, ended = false, pend, bestV = me()?.v || 0;
    const strip = h('div.racers'); f.top.append(strip);
    const text = (p) => (p.res?.place ? clock(p.res.ms) : p.res?.quit ? 'out' : p.res ? String(p.res.score) : solve ? `${p.v}%` : String(p.v));
    const standings = () => {
      const top = Math.max(1, ...seated().map((p) => p.res?.score ?? p.v));
      strip.replaceChildren(...seated().map((p) => h('div' + (p.on ? '' : '.off'), { style: { '--c': SEAT[p.seat], '--v': `${p.res?.place ? 100 : solve ? p.v : ((p.res?.score ?? p.v) / top) * 100}%` } }, h('span', null, p.id === m.you ? 'You' : p.name), h('b', null, text(p)))));
    };
    const push = (v, force) => { v = Math.round(v); if (!force && v === last) return; clearTimeout(pend); const wait = 350 - (Date.now() - (push.at || 0)); if (wait > 0 && !force) { pend = setTimeout(() => push(v), wait); return; } last = v; push.at = Date.now(); conn.send({ t: 'at', v }); };
    const mountGame = async () => {
      const mount = await screen(id); if (dead) return;
      f.main.replaceChildren();
      const store = get('race'), mine = store?.code === m.code && store.round === round ? store.data : undefined;
      const common = { level: m.level, sfx, buzz, note: f.note };
      if (solve) ui = mount(f.main, { ...common, puzzle: g.create(m.seed, m.level), race: true, saved: mine, save(data) { set('race', { code: m.code, round, data: data ?? undefined }); }, progress(v) { push(Math.min(99, v)); }, helped() {},
        win(proof) { clearTimeout(pend); sent = true; sfx('win'); const tell = () => conn.send({ t: 'done', proof }); tell(); view.retry = tell; f.note('Done! Waiting for the others.', true); }, fail(why) { conn.send({ t: 'quit' }); f.note(`${why} Waiting for the others.`, true); } });
      else ui = mount(f.main, { ...common, seed: m.seed, online: true, score(v) { bestV = Math.max(bestV, v); push(bestV); }, over() {} });
      stopKeys = done(ui, () => {}, f);
    };
    const count = setInterval(() => {
      const wait = m.startsAt - conn.now();
      if (wait > 0) { const s = Math.ceil(wait / 1000), el = f.main.firstChild; if (!el || el.textContent !== String(s)) { f.main.replaceChildren(h('div.count3', null, String(s))); if (s <= 3) sfx('tap'); } return; }
      if (!count.on) { count2(); }
      if (solve) f.time.textContent = clock(me()?.res?.ms ?? Math.max(0, conn.now() - m.startsAt));
      else { const left = Math.max(0, m.endsAt - conn.now()); f.time.textContent = `${Math.ceil(left / 1000)}s`; if (!left && !ended) { ended = true; clearTimeout(pend); bestV = Math.max(bestV, ui?.final() || 0); conn.send({ t: 'at', v: bestV, end: true }); stopKeys?.(); stopKeys = null; f.main.classList.add('stopped'); f.note("Time's up.", true); } }
    }, 120);
    let begun = false;
    const count2 = () => { if (begun) return; begun = true; if (m.phase === 'over') return; if (me()?.seat >= 0 && !me().res) { sfx('go'); mountGame(); } else f.main.replaceChildren(h('div.watch', null, me()?.seat >= 0 ? 'You have finished. Watching the others.' : 'This round has started. You are in the next one.')); };
    return {
      standings, note: f.note, retry: null,
      update() {
        standings();
        if (sent && !me()?.res && m.phase === 'play') view?.retry?.(); // reconnected before the server heard
        if (m.phase === 'over') {
          clearInterval(count); stopKeys?.(); stopKeys = null; f.main.classList.add('stopped');
          const rank = (p) => (solve ? (p.res?.place ? p.res.place : 100 - p.v / 200) : -(p.res?.score || 0));
          wrap(headline(), m.winners.includes(m.you) ? true : m.winners.length ? false : undefined, seated().sort((a, b) => rank(a) - rank(b)).map((p) => [p, solve ? (p.res?.place ? clock(p.res.ms) : `${p.v}% done`) : `${p.res?.score ?? 0} points`]));
        } else if (solve && me()?.res && isHost() && seated().some((p) => !p.res) && !f.main.querySelector('.endnow')) f.main.prepend(h('div.endnow', null, btn('End the round now', () => conn.send({ t: 'end' }))));
      },
      end() { dead = true; clearInterval(count); clearTimeout(pend); stopKeys?.(); },
    };
  }

  /* ---------- Turn-based ---------- */
  function turns() {
    const id = m.game, f = frame(id, `Room ${m.code}`, leaveRoom), names = seated().map((p) => p.name), mine = me()?.seat ?? -1;
    let ui, stop, dead = false, shown = false;
    screen(id).then((mount) => { if (dead) return; ui = mount(f.main, { me: mine, names, sfx, buzz, note: f.note, play(mv) { if (m.phase === 'play' && m.state.turn === mine) conn.send({ t: 'move', mv }); else if (m.phase === 'play' && mine >= 0) f.note(`It is ${names[m.state.turn]}'s turn.`); } }); stop = done(ui, () => {}, f); update(); });
    let moves = -1;
    const update = () => {
      const st = m.state, mineNow = m.phase === 'play' && st.turn === mine;
      f.top.replaceChildren(scoreboard(names, st, { id, me: mine, showScore: ['dots', 'memory', 'reversi', 'ladders'].includes(id), away: seated().filter((p) => !p.on).map((p) => p.seat) }));
      if (!ui) return;
      if (st.moves !== moves) { if (moves >= 0 && id !== 'ladders') sfx(mineNow ? 'good' : 'slide'); moves = st.moves; ui.draw(st, mineNow); f.time.textContent = mineNow ? 'Your turn' : ''; }
      if (m.phase === 'over' && !shown) { shown = true; ui.draw(st, false); f.time.textContent = ''; setTimeout(() => { if (!dead) wrap(outcome(names, st.winners, mine), st.winners.length === 1 ? st.winners[0] === mine : undefined, seated().map((p) => [p, ['dots', 'memory', 'reversi'].includes(id) ? String(st.scores[p.seat]) : m.winners.includes(p.id) && m.winners.length === 1 ? 'Winner' : ''])); }, id === 'ladders' ? 1500 : 900); }
    };
    f.main.after(sayBar());
    return { update, note: f.note, redraw() { ui?.draw(m.state, m.phase === 'play' && m.state.turn === mine); }, end() { dead = true; stop?.(); } };
  }

  /* ---------- Live ---------- */
  function live() {
    const id = m.game, g = RULES[id], f = frame(id, `Room ${m.code}`, leaveRoom), names = seated().map((p) => p.name), mine = me()?.seat ?? -1, buf = [];
    let ui, stop, dead = false, shown = false, sentAt = 0, queued;
    // Send at most 30 updates a second, and always the latest one.
    const send = (seat, i) => { if (seat !== mine) return; const go2 = () => { sentAt = performance.now(); queued = null; conn.send({ t: 'in', i: send.i }); }; send.i = i; const wait = 33 - (performance.now() - sentAt); if (wait <= 0) go2(); else queued ||= setTimeout(go2, wait); };
    screen(id).then((mount) => {
      if (dead) return;
      ui = mount(f.main, { seats: mine >= 0 ? [mine] : [0], names, remote: true, sfx, buzz, note: f.note, send });
      const end = frames((dt) => {
        // Draw slightly in the past and glide between two server updates, so uneven networks still look smooth.
        const t = performance.now() - 75; while (buf.length > 2 && buf[1].t <= t) buf.shift();
        if (!buf.length) return;
        const [a, b] = buf; ui.draw(b ? g.mix(a.s, b.s, Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1)))) : a.s, dt);
      });
      stop = done(ui, end, f, mine >= 0 ? ui.keys : null);
    });
    if (mine < 0) f.note('This round has started. You are in the next one.', true);
    return {
      note: f.note, tick(s) { buf.push({ s, t: performance.now() }); if (buf.length > 12) buf.shift(); },
      update() { if (m.phase === 'over' && !shown) { shown = true; if (m.state) buf.push({ s: m.state, t: performance.now() }); setTimeout(() => { if (!dead) wrap(headline(), m.winners.length === 1 ? m.winners[0] === m.you : undefined, seated().map((p) => [p, m.state ? (id === 'boats' ? (m.state.scores[p.seat] ? `${m.state.scores[p.seat]} s` : 'Not finished') : String(m.state.scores[p.seat])) : ''])); }, 700); } },
      end() { dead = true; clearTimeout(queued); stop?.(); },
    };
  }

  return () => { left = true; view?.end?.(); conn?.close(); document.body.classList.remove('offline'); };
}
