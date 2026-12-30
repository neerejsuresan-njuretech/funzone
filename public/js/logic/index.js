// The rules of every game, shared by the site and the online server.
import sudoku from './sudoku.js';
import merge from './merge.js';
import mines from './mines.js';
import slide from './slide.js';
import word from './word.js';
import nonogram from './nonogram.js';
import sort from './sort.js';
import lights from './lights.js';
import arrows from './arrows.js';
import threads from './threads.js';
import untangle from './untangle.js';
import pipes from './pipes.js';
import wordsearch from './wordsearch.js';
import * as turns from './turns.js';
import * as live from './live.js';
import * as more from './more.js';
import { pallanguzhi, sea, sumo } from './more-games.js';
import { ages } from './ages.js';

// Arcade games run on the phone. Online, everyone plays the same start for `seconds` and the best score wins.
// `cap` is the most points a second that a real player could reach; the server ignores anything above it.
const pace = { easy: { name: 'Relaxed' }, medium: { name: 'Normal' }, hard: { name: 'Fast' }, expert: { name: 'Extreme' } };
const arcade = (id, seconds, cap, levels = pace, start = 'medium') => ({ id, kind: 'arcade', seconds, cap, levels, start });

export const RULES = Object.fromEntries([
  sudoku, merge, mines, slide, word, nonogram, sort, lights, arrows, threads, untangle, pipes, wordsearch,
  more.maze, more.oneline, more.parking, more.rings, more.pegs, more.suns,
  arcade('slice', 60, 60), arcade('beads', 60, 120), arcade('snake', 90, 30), arcade('bricks', 90, 80), arcade('stack', 60, 12), arcade('blocks', 120, 80, { classic: { name: 'Classic' } }, 'classic'), arcade('maths', 60, 6),
  arcade('bubble', 90, 60), arcade('crabs', 45, 12), arcade('kite', 60, 2), arcade('echo', 90, 4),
  arcade('evodrop', 90, 60), arcade('evoeat', 90, 30), arcade('evorun', 90, 45), arcade('evonest', 90, 40), arcade('evochain', 90, 80), arcade('evoswarm', 90, 30),
  turns.tictac, turns.four, turns.five, turns.dots, turns.memory, turns.reversi, turns.checkers, turns.ladders, pallanguzhi, sea,
  live.fight, live.hockey, live.trails, live.boats, sumo, ages,
].map((g) => [g.id, g]));
// Every puzzle ends in a nightmare: levels 91 to 100, and ten more for players who had already finished the first hundred.
for (const g of Object.values(RULES)) if (g.kind === 'solve') { g.path ||= Object.keys(g.levels).filter((k) => k !== 'nightmare'); g.nightmare = 91; g.extra = 10; }

export const RACE_MAX = 8;
export const seats = (g) => (g.kind === 'turns' || g.kind === 'live' ? [g.min, g.max] : [2, RACE_MAX]);
export const drop = turns.drop;
export { newSeed } from './rng.js';
