// Playing on one phone: alone, against the computer, or passing it around.
import { h, button, clock, frames } from './lib/dom.js';
import { get, set, record, best, today } from './lib/store.js';
import { RULES, newSeed } from './logic/index.js';
import { GAMES } from './games.js';
import { frame, screen, result, scoreboard, go, sfx, buzz } from './shell.js';

export const SKILLS = [[0, 'Easy'], [1, 'Medium'], [2, 'Hard']];
const btn = (label, on, main) => button(label, on, { cls: main ? 'main' : 'plain' });

// Starts a new game with these settings and opens it.
export function begin(id, cfg) {
  const g = RULES[id];
  set('setup-' + id, { level: cfg.level, skill: cfg.skill, n: cfg.n });
  if (g.kind === 'solve' || g.kind === 'turns') set('run-' + id, { ...cfg, seed: cfg.seed || newSeed(), at: Date.now() }); else pending = { id, cfg };
  go(id + '-play');
}
let pending = null;

// Opens the game in progress. Returns a function that cleans up when you leave.
export async function play(id) {
  const g = RULES[id];
  if (g.kind === 'solve') return get('run-' + id) ? solve(id) : go(id);
  if (g.kind === 'turns') return get('run-' + id) ? turns(id) : go(id);
  if (pending?.id !== id) return go(id);
  return g.kind === 'arcade' ? arcade(id, pending.cfg) : live(id, pending.cfg);
}

/* ---------- Puzzles ---------- */
async function solve(id) {
  const g = RULES[id], run = get('run-' + id), mount = await screen(id);
  const f = frame(id, run.daily ? "Today's puzzle" : g.levels[run.level].name, () => go(id));
  let ms = run.ms || 0, over = false, ui;
  const keep = () => { if (!over) set('run-' + id, { ...run, ms }); };
  f.time.textContent = clock(ms);
  const tick = setInterval(() => { if (over || document.hidden) return; ms += 500; f.time.textContent = clock(ms); if (ms % 4000 === 0) keep(); }, 500);
  const again = () => begin(id, { level: run.level });
  const end = () => { over = true; set('run-' + id, null); };
  ui = mount(f.main, {
    puzzle: g.create(run.seed, run.level), level: run.level, race: false, saved: run.data, sfx, buzz, note: f.note,
    save(d) { run.data = d ?? undefined; if (d === null) { over = true; set('run-' + id, null); } else keep(); },
    progress() {}, helped() { run.helps = (run.helps || 0) + 1; keep(); },
    win(proof, extra, more) {
      end();
      const rec = run.helps ? null : record(id, run.level, ms, true);
      if (run.daily) { const d = get('daily', {}); set('daily', { day: run.daily, done: { ...(d.day === run.daily ? d.done : {}), [id]: ms } }); }
      result({ good: true, title: `Solved in ${clock(ms)}`, lines: [extra, rec ? (rec.isNew && !rec.first ? 'Your fastest yet.' : rec.first ? null : `Your best is ${clock(rec.best)}.`) : `${run.helps} ${run.helps === 1 ? 'hint' : 'hints'} used, so this time is not recorded.`],
        actions: [more ? btn('Keep going', () => { document.querySelector('.result')?.remove(); over = false; more(); }) : null, btn(run.daily ? 'Back to Funzone' : 'New puzzle', run.daily ? () => go('') : again, true), btn('Change level', () => go(id))] });
    },
    fail(why) { end(); result({ good: false, title: 'Not this time', lines: [why], actions: [btn('Try a new one', again, true), btn('Change level', () => go(id))] }); },
  });
  return done(ui, () => { clearInterval(tick); if (!over) keep(); }, f);
}

/* ---------- Quick play ---------- */
async function arcade(id, cfg) {
  const g = RULES[id], mount = await screen(id), f = frame(id, g.levels[cfg.level].name, () => go(id));
  let score = 0, over = false, left = GAMES[id].timed ? g.seconds * 1000 : 0, ui, tick;
  const show = () => { const b = best(id, cfg.level); f.time.textContent = left ? `${Math.ceil(left / 1000)}s` : ''; f.top.replaceChildren(h('div.scoreline', null, h('b', null, String(score)), h('span', null, b ? `points, best ${b}` : 'points'))); };
  const finish = (why) => {
    if (over) return; over = true; clearInterval(tick);
    const rec = record(id, cfg.level, score, false);
    setTimeout(() => result({ good: rec.isNew && score > 0, title: `${score} points`, lines: [why, rec.isNew ? (rec.first ? null : 'A new best score.') : `Your best is ${rec.best}.`], actions: [btn('Play again', () => { ui?.destroy?.(); go(id + '-play'); }, true), btn('Change level', () => go(id))] }), 250);
  };
  ui = mount(f.main, { seed: newSeed(), level: cfg.level, online: false, sfx, buzz, note: f.note, score(v) { if (!over) { score = v; show(); } }, over: finish });
  show();
  if (left) tick = setInterval(() => { if (document.hidden || over) return; left -= 250; show(); if (left <= 0) { score = ui.final(); ui.destroy?.(); f.main.classList.add('stopped'); finish("Time's up."); } else if (left <= 3000 && left % 1000 === 0) sfx('tap'); }, 250);
  return done(ui, () => clearInterval(tick), f);
}

/* ---------- Board games ---------- */
const seatNames = (cfg) => Array.from({ length: cfg.n }, (_, i) => (cfg.mode === 'cpu' ? (i ? (cfg.n > 2 ? `Computer ${i}` : 'Computer') : 'You') : `Player ${i + 1}`));
export const outcome = (names, winners, me) => (winners.length === 0 ? 'Nobody wins' : winners.length > 1 ? (winners.length === names.length ? "It's a draw" : `${winners.map((w) => names[w]).join(' and ')} tie`) : winners[0] === me ? 'You win' : `${names[winners[0]]} wins`);
async function turns(id) {
  const g = RULES[id], run = get('run-' + id), mount = await screen(id), names = seatNames(run), cpu = run.mode === 'cpu';
  const f = frame(id, cpu ? (g.luck ? 'With the computer' : `Computer: ${SKILLS[run.skill][1].toLowerCase()}`) : 'On one phone', () => go(id));
  let st = run.state || g.init(run.seed, run.n, run.level, run.first || 0), timer, gone = false;
  const human = () => !cpu || st.turn === 0, slow = { ladders: 1350, memory: 1000 }[id] || 480;
  const ui = mount(f.main, { me: cpu ? 0 : -1, names, sfx, buzz, note: f.note, play(mv) { if (st.over || !human() || gone) return; try { st = g.move(st, st.turn, mv); } catch (e) { sfx('bad'); if (e.message && e.name === 'Error') f.note(e.message); return; } if (id !== 'ladders') sfx('tap'); after(); } });
  const paint = () => { ui.draw(g.view ? g.view(st) : st, !st.over && human()); f.top.replaceChildren(scoreboard(names, st, { id, showScore: ['dots', 'memory', 'reversi', 'ladders'].includes(id) })); };
  function after() {
    paint();
    if (st.over) {
      set('run-' + id, null); const me = cpu ? 0 : -1;
      timer = setTimeout(() => result({ good: cpu ? (st.winners.length === 1 ? st.winners[0] === 0 : undefined) : true, title: outcome(names, st.winners, me), lines: [['dots', 'memory', 'reversi'].includes(id) ? names.map((n, i) => `${n} ${st.scores[i]}`).join(', ') : null], actions: [btn('Play again', () => begin(id, { mode: run.mode, level: run.level, skill: run.skill, n: run.n, first: ((run.first || 0) + 1) % run.n }), true), btn('Change settings', () => go(id))] }), slow + 250);
      return;
    }
    set('run-' + id, { ...run, state: st });
    if (cpu && st.turn !== 0) timer = setTimeout(() => { const mv = g.ai(st, st.turn, run.skill); st = g.move(st, st.turn, mv); if (id !== 'ladders') sfx('slide'); after(); }, id === 'memory' && st.up.length === 2 ? 1500 : slow);
  }
  after();
  return done(ui, () => { gone = true; clearTimeout(timer); }, f);
}

/* ---------- Live games ---------- */
async function live(id, cfg) {
  const g = RULES[id], mount = await screen(id), cpu = cfg.mode === 'cpu', names = seatNames(cfg), seats = cpu ? [0] : [0, 1];
  const f = frame(id, cpu ? `Computer: ${SKILLS[cfg.skill][1].toLowerCase()}` : 'On one phone', () => go(id));
  const st = g.init(newSeed(), cfg.n, cfg.level), inputs = Array.from({ length: cfg.n }, () => (g.blank ? { ...g.blank } : undefined)), mem = inputs.map(() => ({}));
  let owed = 0, over = false;
  const ui = mount(f.main, { seats, names, sfx, buzz, note: f.note, send(seat, i) { inputs[seat] = g.clean(i); } });
  const stop = frames((dt) => {
    owed += dt;
    while (owed >= 1 && !st.over) { owed--; for (let i = seats.length; i < cfg.n; i++) inputs[i] = g.clean(g.ai(st, i, cfg.skill, mem[i])); g.step(st, inputs); }
    ui.draw(st, dt);
    if (st.over && !over) {
      over = true;
      const mine = cpu ? st.winners.includes(0) && st.winners.length === 1 : true;
      setTimeout(() => result({ good: mine, title: outcome(names, st.winners, cpu ? 0 : -1), lines: [id === 'boats' ? st.done.map((i, k) => `${k + 1}. ${names[i]}, ${st.scores[i]} s`).join('\n') : names.map((n, i) => `${n} ${st.scores[i]}`).join(', ')], actions: [btn('Play again', () => begin(id, cfg), true), btn('Change settings', () => go(id))] }), 500);
    }
  });
  return done(ui, stop, f, ui.keys);
}

function done(ui, end, f, keys) {
  const on = (down) => (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open], .result') || (e.target.matches?.('input, textarea') )) return;
    if (!keys && !down && !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    if (e.target.matches?.('main.play button') && (e.key === 'Enter' || e.key === ' ')) return;
    if ((keys || ui?.key)?.(e, down)) e.preventDefault();
  };
  const dn = on(true), up = on(false);
  addEventListener('keydown', dn); addEventListener('keyup', up);
  return () => { removeEventListener('keydown', dn); removeEventListener('keyup', up); end(); ui?.destroy?.(); };
}
export { done, btn, today };
