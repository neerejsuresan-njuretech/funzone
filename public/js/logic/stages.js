// Numbered levels, and how they adjust to the player.
import { RULES } from './index.js';
const GOAL = { slice: [60, 8], beads: [80, 12], snake: [30, 8], bricks: [80, 25], stack: [6, 1], blocks: [60, 20], maths: [20, 2], bubble: [60, 20], crabs: [30, 5], kite: [4, 1.2], echo: [6, 2], evodrop: [80, 24], evoeat: [30, 7], evorun: [60, 15], evonest: [40, 14], evochain: [60, 9], evoswarm: [40, 13] };
// Seconds a steady player needs for each size of a puzzle, smallest first.
const PAR = {
  sudoku: [200, 320, 500, 760, 1000], merge: [90, 180, 360, 800], mines: [60, 150, 270, 420], slide: [40, 150, 360, 700], word: [60, 75, 100], nonogram: [30, 90, 180, 330], sort: [40, 90, 160, 260], lights: [25, 60, 150, 300, 500], arrows: [20, 45, 80, 140, 190],
  threads: [20, 40, 80, 130, 200], untangle: [20, 45, 90, 150, 260], pipes: [25, 60, 120, 200], wordsearch: [45, 80, 140, 220], maze: [15, 30, 55, 100], oneline: [20, 50, 110, 220], parking: [30, 80, 160, 260], rings: [40, 80, 160, 330], pegs: [25, 60, 130, 260], suns: [60, 150, 320, 600],
};
export const stageCount = (id) => (RULES[id].kind === 'solve' ? 100 + (RULES[id].extra || 0) : RULES[id].kind === 'arcade' ? 30 : 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plain = (id, n) => { const k = RULES[id].path.length; return clamp(Math.floor(((n - 1) * k) / 100) + (n % 10 === 0 ? 1 : 0), 0, k - 1); };

// How far ahead of the usual pace this player is, in sizes: 1 means one size harder. It looks at the last six levels they
// finished before level n and compares their times with what those levels usually take. times: { level: milliseconds }.
export function pace(id, n, times = {}) {
  const last = Object.keys(times).map(Number).filter((k) => k < n && k < RULES[id].nightmare && times[k] > 0).sort((a, b) => b - a).slice(0, 6); if (last.length < 3) return 0;
  return clamp(last.reduce((s, k) => s + clamp(Math.log2((PAR[id][plain(id, k)] * 1000) / times[k]), -1.5, 3), 0) / last.length, -1, 2);
}
// Usual time for level n, in milliseconds. Used for speed badges.
export const usual = (id, n) => PAR[id][n >= RULES[id].nightmare ? PAR[id].length - 1 : plain(id, n)] * 1000;
// Puzzles climb through every size, and faster players climb sooner. The last levels are always the nightmare.
export function stage(id, n, times) {
  const g = RULES[id];
  if (g.kind === 'solve') return { level: n >= g.nightmare ? 'nightmare' : g.path[clamp(Math.round(plain(id, n) + pace(id, n, times)), 0, g.path.length - 1)], seed: 'L' + n, stage: n };
  const keys = Object.keys(g.levels), total = stageCount(id), k = Math.min(keys.length - 1, Math.floor(((n - 1) * keys.length) / total) + (n % 10 === 0 ? 1 : 0));
  return { level: keys[k], seed: 'L' + n, stage: n, goal: Math.round(GOAL[id][0] + GOAL[id][1] * (n - 1)) };
}
