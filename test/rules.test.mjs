// Plays every game's rules many times over. Run with: npm test
import assert from 'node:assert';
import { RULES, drop } from '../public/js/logic/index.js';
import { blocker } from '../public/js/logic/arrows.js';
import { solvePath } from '../public/js/logic/sort.js';
import { MergeGame } from '../public/js/logic/merge.js';
import { ANSWERS, mark } from '../public/js/logic/word.js';
import { turn } from '../public/js/logic/pipes.js';

import { parkHint, drive, freed, lift, ringHint } from '../public/js/logic/more.js';
import { stage, stageCount } from '../public/js/logic/stages.js';
const SEEDS = Number(process.argv[2] || 12);
const answers = {
  sudoku: (p) => p.solution,
  mines: (p) => p.mine.map((m, i) => (m ? -1 : i)).filter((i) => i >= 0),
  nonogram: (p) => p.solution,
  sort: (p) => solvePath(p.tubes),
  lights: (p) => p.key,
  word: (p) => [p.secret],
  arrows: (p) => { const gone = new Set(), out = []; while (out.length < p.arrows.length) { const k = p.arrows.findIndex((_, i) => !gone.has(i) && blocker(p, gone, i) < 0); assert(k >= 0, 'arrow board is stuck'); gone.add(k); out.push(k); } return out; },
  threads: (p) => p.solution, maze: (p) => p.solution, oneline: (p) => p.solution, pegs: (p) => p.solution, suns: (p) => p.solution,
  parking: (p) => { const o = []; let c = p.cars; while (!freed(c)) { const m = parkHint(c); o.push(m); c = drive(c, ...m); } assert(o.length <= p.moves); return o; },
  rings: (p) => { const o = []; let q = p.pegs, m; while ((m = ringHint(q, p.n))) { q = lift(q, ...m); assert(q, 'bad ring hint'); o.push(m); } return o; },
  untangle: (p) => p.home,
  wordsearch: (p) => p.places.map((x) => [x.a, x.b]),
};
for (const g of Object.values(RULES).filter((x) => x.kind === 'solve')) {
  for (const level of Object.keys(g.levels)) {
    let worst = 0, sum = 0; const extra = [];
    for (let k = 0; k < SEEDS; k++) {
      const t = performance.now(), p = g.create('s' + k, level), ms = performance.now() - t;
      worst = Math.max(worst, ms); sum += ms;
      assert.deepEqual(p, g.create('s' + k, level), `${g.id} is not repeatable`);
      if (answers[g.id]) assert(g.check(p, answers[g.id](p)), `${g.id} ${level} s${k}: known answer refused`);
      for (const bad of [null, [], {}, 'x', [null], [[1, 2]], [99999]]) assert(!g.check(p, bad), `${g.id} took a bad answer ${JSON.stringify(bad)}`);
      if (g.id === 'sudoku') { extra.push(p.givens.filter(Boolean).length); assert.equal(g.countSolutions(p.givens, 2), 1); }
      if (g.id === 'parking') extra.push(p.moves);
      if (g.id === 'suns') extra.push(p.givens.filter(Boolean).length);
      if (g.id === 'mines') extra.push(g.solve(p) ? 1 : 0);
      if (g.id === 'arrows') extra.push(Math.round(100 * p.arrows.reduce((s, a) => s + a.cells.length, 0) / (p.w * p.h)));
      if (g.id === 'pipes') { const t2 = p.tiles.map((m) => turn(turn(turn(turn(m))))); assert.deepEqual(t2, p.tiles); }
    }
    console.log(g.id.padEnd(11), level.padEnd(7), `avg ${(sum / SEEDS).toFixed(1)} ms, worst ${worst.toFixed(0)} ms`, extra.length ? JSON.stringify(extra.slice(0, 12)) : '');
  }
}
{ // 2048: play to the goal, then replay on the "server"
  const g = RULES.merge, p = g.create('m', 'easy');
  let won = false;
  for (let a = 0; a < 40 && !won; a++) { const m = new MergeGame('m', a); while (!m.stuck() && m.best() < p.goal) { for (const d of 'DLRU') if (m.move(d)) break; } if (m.best() >= p.goal) { won = true; assert(g.check(p, { attempt: a, moves: m.moves })); assert(!g.check(p, { attempt: a + 1, moves: m.moves })); } }
  assert(won); console.log('merge replay ok');
}
assert.deepEqual(mark('allow', 'loyal'), [1, 1, 1, 1, 0]);
assert.deepEqual(mark('eerie', 'there'), [1, 0, 1, 0, 2]);
console.log('words', Object.entries(ANSWERS).map(([k, v]) => k + ':' + v.length).join(' '));

for (const g of Object.values(RULES).filter((x) => x.kind === 'turns')) {
  for (const level of Object.keys(g.levels)) for (const skill of [0, 1, 2]) {
    const wins = {}; let slow = 0, moves = 0;
    const games = skill === 2 ? 4 : 8;
    for (let k = 0; k < games; k++) {
      const n = Math.min(g.max, g.min + (k % 3));
      let s = g.init('t' + k, n, level, k), guard = 0;
      while (!s.over) {
        const t = performance.now(), mv = g.ai(s, s.turn, s.turn === 0 ? skill : 0);
        slow = Math.max(slow, performance.now() - t);
        assert.throws(() => g.move(s, (s.turn + 1) % s.n, mv), `${g.id}: played out of turn`);
        s = g.move(s, s.turn, mv); moves++;
        if (g.view) g.view(s);
        assert(++guard < 3000, g.id + ' never ends');
      }
      assert(s.winners.length >= 1, g.id);
      const w = s.winners.length > 1 ? 'draw' : s.winners[0]; wins[w] = (wins[w] || 0) + 1;
    }
    console.log(g.id.padEnd(11), level.padEnd(7), 'skill', skill, 'vs easy', JSON.stringify(wins), `slowest move ${slow.toFixed(0)} ms, ${Math.round(moves / games)} moves`);
  }
  let s = g.init('d', g.max, Object.keys(g.levels)[0], 0);
  for (let p = 0; p < g.max - 1; p++) s = drop(s, p);
  assert(s.over && s.winners[0] === g.max - 1);
}
for (const g of Object.values(RULES).filter((x) => x.kind === 'live')) for (const skill of [1, 2]) {
  const wins = {}; let len = 0;
  for (let k = 0; k < 6; k++) {
    const n = Math.min(g.max, 2 + k), s = g.init('l' + k, n, g.start), mem = Array.from({ length: n }, () => ({}));
    let f = 0;
    while (!s.over && f < 60 * 600) { const inp = mem.map((m, i) => g.clean(g.ai(s, i, i === 0 ? skill : 0, m))); g.step(s, inp); f++; if (f % 50 === 0) { const v = JSON.parse(JSON.stringify(g.view(s))); g.mix(v, v, 0.5); } }
    assert(s.over, g.id + ' never ends'); len += f / 60;
    const w = s.winners.join('+'); wins[w] = (wins[w] || 0) + 1;
  }
  console.log(g.id.padEnd(11), 'skill', skill, 'vs easy', JSON.stringify(wins), `avg ${(len / 6).toFixed(0)} s, state ${JSON.stringify(g.view(g.init('x', g.max, g.start))).length} bytes`);
}
{ // Levels adjust: quick players climb sooner, slow ones later, and everyone ends in the nightmare.
  for (const g of Object.values(RULES).filter((x) => x.kind === 'solve')) {
    const times = (ms) => Object.fromEntries(Array.from({ length: 110 }, (_, i) => [i + 1, ms])), at = (n, t) => { const { level } = stage(g.id, n, t); return level === 'nightmare' ? 99 : g.path.indexOf(level); };
    for (let n = 1; n <= 110; n++) { const [slow, plain, fast] = [at(n, times(3e6)), at(n), at(n, times(3000))]; assert(slow <= plain && plain <= fast && slow >= 0, g.id + ' level ' + n); if (n >= 91) assert.equal(slow, 99); }
    assert(at(40, times(3000)) > at(40, times(3e6)), g.id + ' does not adjust'); assert.equal(at(5, { 1: 10 }), at(5));
  }
  console.log('levels adjust to the player');
}
{ // Every numbered level can be opened, and the known answer finishes it.
  let n = 0; for (const g of Object.values(RULES)) for (let k = 1; k <= stageCount(g.id); k += process.env.ALL ? 1 : 7) { const s = stage(g.id, k); assert(g.levels[s.level], g.id); if (g.kind === 'solve') { const p = g.create(s.seed, s.level); if (answers[g.id]) assert(g.check(p, answers[g.id](p)), g.id + ' level ' + k); } n++; }
  console.log(n, 'numbered levels checked of', Object.keys(RULES).reduce((a, id) => a + stageCount(id), 0));
}
console.log('All rules tests passed:', Object.keys(RULES).length, 'games');
