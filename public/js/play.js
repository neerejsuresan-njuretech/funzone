// Playing on one phone: alone, against the computer, or passing it around.
import { h, button, clock, frames } from './lib/dom.js';
import { get, set, record, best, today } from './lib/store.js';
import { RULES, newSeed } from './logic/index.js';
import { stage, stageCount, usual } from './logic/stages.js';
import { reward, missed } from './lib/badges.js';
import { GAMES } from './games.js';
import { besideGame, rewardButton } from './lib/ads.js';
import { frame, screen, result, scoreboard, go, sfx, buzz } from './shell.js';

export const SCORED = ['dots', 'memory', 'reversi', 'pallanguzhi', 'sea', 'ladders'];
export const SKILLS = [[0, 'Easy'], [1, 'Medium'], [2, 'Hard']];
const btn = (label, on, main) => button(label, on, { cls: main ? 'main' : 'plain' });

// Starts a new game with these settings and opens it.
export function begin(id, cfg) {
  const g = RULES[id];
  if (!cfg.stage) set('setup-' + id, { level: cfg.level, skill: cfg.skill, n: cfg.n });
  if (g.kind === 'solve' || g.kind === 'turns') set('run-' + id, { ...cfg, seed: cfg.seed || newSeed(), at: Date.now() }); else pending = { id, cfg };
  go(id + '-play');
}
let pending = null;
// Numbered levels: what this phone has finished, and the next one to play.
export const cleared = (id) => get('stages', {})[id] || {};
export const nextStage = (id) => { const d = cleared(id); let n = 1; while (d[n] != null) n++; return Math.min(n, stageCount(id)); };
// Levels opened early by watching an ad, on top of the two anyone can skip to.
export const opened = (id) => get('opened', {})[id] || 0;
export const openMore = (id, then) => rewardButton('open-levels', () => btn('Watch an ad to open 3 more levels'), () => { const all = get('opened', {}); set('opened', { ...all, [id]: (all[id] || 0) + 3 }); then(); });
export const beginStage = (id, n) => begin(id, stage(id, n, cleared(id)));
const clearStage = (id, n, v) => { const all = get('stages', {}); all[id] = { ...all[id], [n]: Math.max(1, v) }; set('stages', all); };
const onward = (id, n) => (n < stageCount(id) ? btn(`Level ${n + 1}`, () => beginStage(id, n + 1), true) : btn('All levels done', () => go(id), true));

// Opens the game in progress. Returns a function that cleans up when you leave.
export async function play(id) {
  const g = RULES[id], was = get('run-' + id);
  // A level left half done before it became a nightmare starts again as one.
  if (was?.stage && g.nightmare && was.stage >= g.nightmare && was.level !== 'nightmare') return beginStage(id, was.stage);
  if (g.kind === 'solve') return get('run-' + id) ? solve(id) : go(id);
  if (g.kind === 'turns') return get('run-' + id) ? turns(id) : go(id);
  if (pending?.id !== id) return go(id);
  return g.kind === 'arcade' ? arcade(id, pending.cfg) : live(id, pending.cfg);
}

/* ---------- Puzzles ---------- */
async function solve(id) {
  const g = RULES[id], run = get('run-' + id), mount = await screen(id);
  const f = frame(id, run.daily ? "Today's puzzle" : run.stage ? `Level ${run.stage}, ${g.levels[run.level].name}` : g.levels[run.level].name, () => go(id));
  let ms = run.ms || 0, over = false, ui;
  const keep = () => { if (!over) set('run-' + id, { ...run, ms }); };
  f.time.textContent = clock(ms);
  const tick = setInterval(() => { if (over || document.hidden) return; ms += 500; f.time.textContent = clock(ms); if (ms % 4000 === 0) keep(); }, 500);
  const again = () => (run.stage ? beginStage(id, run.stage) : begin(id, { level: run.level }));
  const end = () => { over = true; set('run-' + id, null); };
  ui = mount(f.main, {
    puzzle: g.create(run.seed, run.level), level: run.level, race: false, hard: run.level === 'nightmare', saved: run.data, sfx, buzz, note: f.note,
    save(d) { run.data = d ?? undefined; if (d === null) { over = true; set('run-' + id, null); } else keep(); },
    progress() {}, helped() { run.helps = (run.helps || 0) + 1; keep(); },
    win(proof, extra, more) {
      end();
      const rec = run.helps ? null : record(id, run.level, ms, true);
      if (run.stage) clearStage(id, run.stage, ms);
      if (run.daily) { const d = get('daily', {}); set('daily', { day: run.daily, done: { ...(d.day === run.daily ? d.done : {}), [id]: ms } }); }
      const prize = run.stage || run.daily ? reward({ id, n: run.stage || 0, ms, usual: run.stage ? usual(id, run.stage) : 0, helps: run.helps }) : null;
      result({ good: true, body: prize, title: run.stage ? `Level ${run.stage} done in ${clock(ms)}` : `Solved in ${clock(ms)}`, lines: [extra, rec ? (rec.isNew && !rec.first ? 'Your fastest yet.' : rec.first ? null : `Your best is ${clock(rec.best)}.`) : `${run.helps} ${run.helps === 1 ? 'hint' : 'hints'} used, so this time is not recorded.`],
        actions: [more ? btn('Keep going', () => { document.querySelector('.result')?.remove(); over = false; more(); }) : null, run.stage ? onward(id, run.stage) : btn(run.daily ? 'Back to Funzone' : 'New puzzle', run.daily ? () => go('') : again, true), btn('Change level', () => go(id))] });
    },
    fail(why) { end(); if (run.stage) missed(id, run.stage); result({ good: false, title: 'Not this time', lines: [why], actions: [btn(run.stage ? 'Try again' : 'Try a new one', again, true), btn('Change level', () => go(id)), run.stage && openMore(id, () => go(id))] }); },
  });
  const away = besideGame(f.main.parentNode, f.main);
  if (run.level === 'nightmare' && id !== 'arrows') f.note(id === 'merge' ? 'Very few people ever reach 8192. It can be done.' : 'Nightmare: no hints. It looks impossible, but it can be won.');
  return done(ui, () => { away(); clearInterval(tick); if (!over) keep(); }, f);
}

/* ---------- Quick play ---------- */
async function arcade(id, cfg) {
  const g = RULES[id], mount = await screen(id), f = frame(id, cfg.stage ? `Level ${cfg.stage}, ${g.levels[cfg.level].name.toLowerCase()}` : g.levels[cfg.level].name, () => go(id));
  let score = 0, over = false, left = GAMES[id].timed ? g.seconds * 1000 : 0, ui, tick;
  const show = () => { const b = best(id, cfg.level); f.time.textContent = left ? `${Math.ceil(left / 1000)}s` : ''; f.top.replaceChildren(h('div.scoreline', null, h('b', null, String(score)), h('span', null, cfg.goal ? `of ${cfg.goal} points` : b ? `points, best ${b}` : 'points'))); };
  const finish = (why) => {
    if (over) return; over = true; clearInterval(tick);
    if (cfg.goal) { const won = score >= cfg.goal; if (won) clearStage(id, cfg.stage, score); else missed(id, cfg.stage); const prize = won ? reward({ id, n: cfg.stage }) : null; setTimeout(() => result({ good: won, body: prize, title: won ? `Level ${cfg.stage} done` : `${score} of ${cfg.goal} points`, lines: [won ? `You scored ${score}.` : why, won ? null : 'Have another go at this level.'], actions: [won ? onward(id, cfg.stage) : btn('Try again', () => { ui?.destroy?.(); beginStage(id, cfg.stage); }, true), btn('Back to the game', () => go(id))] }), 250); return; }
    const rec = record(id, cfg.level, score, false);
    setTimeout(() => result({ good: rec.isNew && score > 0, title: `${score} points`, lines: [why, rec.isNew ? (rec.first ? null : 'A new best score.') : `Your best is ${rec.best}.`], actions: [btn('Play again', () => { ui?.destroy?.(); go(id + '-play'); }, true), btn('Change level', () => go(id))] }), 250);
  };
  ui = mount(f.main, { seed: cfg.seed || newSeed(), level: cfg.level, online: false, sfx, buzz, note: f.note, score(v) { if (!over) { score = v; show(); if (cfg.goal && v >= cfg.goal) { finish(); setTimeout(() => { ui.destroy?.(); f.main.classList.add('stopped'); }, 200); } } }, over: finish });
  show();
  if (left) tick = setInterval(() => { if (document.hidden || over) return; left -= 250; show(); if (left <= 0 && !over) { score = ui.final(); ui.destroy?.(); f.main.classList.add('stopped'); finish("Time's up."); } else if (left <= 3000 && left % 1000 === 0) sfx('tap'); }, 250);
  return done(ui, () => clearInterval(tick), f);
}

/* ---------- Board games ---------- */
const seatNames = (cfg) => Array.from({ length: cfg.n }, (_, i) => (cfg.mode === 'cpu' ? (i ? (cfg.n > 2 ? `Computer ${i}` : 'Computer') : 'You') : `Player ${i + 1}`));
export const outcome = (names, winners, me) => (winners.length === 0 ? 'Nobody wins' : winners.length > 1 ? (winners.length === names.length ? "It's a draw" : `${winners.map((w) => names[w]).join(' and ')} tie`) : winners[0] === me ? 'You win' : `${names[winners[0]]} wins`);
async function turns(id) {
  const g = RULES[id], run = get('run-' + id), mount = await screen(id), names = seatNames(run), cpu = run.mode === 'cpu';
  const f = frame(id, cpu ? (g.luck ? 'With the computer' : `Computer: ${SKILLS[run.skill][1].toLowerCase()}`) : 'On one phone', () => go(id));
  let st = run.state || g.init(run.seed, run.n, run.level, run.first || 0), timer, gone = false;
  const human = () => !cpu || st.turn === 0, slow = { ladders: 1350, memory: 1000, pallanguzhi: 1100, sea: 700 }[id] || 480;
  const ui = mount(f.main, { me: cpu ? 0 : -1, names, sfx, buzz, note: f.note, play(mv) { if (st.over || !human() || gone) return; try { st = g.move(st, st.turn, mv); } catch (e) { sfx('bad'); if (e.message && e.name === 'Error') f.note(e.message); return; } if (id !== 'ladders') sfx('tap'); after(); } });
  const paint = () => { ui.draw(g.view ? g.view(st, cpu ? 0 : -1) : st, !st.over && human()); f.top.replaceChildren(scoreboard(names, st, { id, showScore: SCORED.includes(id) })); };
  function after() {
    paint();
    if (st.over) {
      set('run-' + id, null); const me = cpu ? 0 : -1;
      timer = setTimeout(() => result({ good: cpu ? (st.winners.length === 1 ? st.winners[0] === 0 : undefined) : true, title: outcome(names, st.winners, me), lines: [SCORED.slice(0, 5).includes(id) ? names.map((n, i) => `${n} ${st.scores[i]}`).join(', ') : null], actions: [btn('Play again', () => begin(id, { mode: run.mode, level: run.level, skill: run.skill, n: run.n, first: ((run.first || 0) + 1) % run.n }), true), btn('Change settings', () => go(id))] }), slow + 250);
      return;
    }
    set('run-' + id, { ...run, state: st });
    if (cpu && st.turn !== 0) timer = setTimeout(() => { const mv = g.ai(st, st.turn, run.skill); st = g.move(st, st.turn, mv); if (id !== 'ladders') sfx('slide'); after(); }, id === 'memory' && st.up.length === 2 ? 1500 : slow);
  }
  after();
  const away = besideGame(f.main.parentNode, f.main);
  return done(ui, () => { away(); gone = true; clearTimeout(timer); }, f);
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
