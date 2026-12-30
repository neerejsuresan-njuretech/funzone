// Numbered levels. Level 12 of a game is the same puzzle on every phone.
import { RULES } from './index.js';
const GOAL = { slice: [60, 8], beads: [80, 12], snake: [30, 8], bricks: [80, 25], stack: [6, 1], blocks: [60, 20], maths: [20, 2], bubble: [60, 20], crabs: [30, 5], kite: [4, 1.2], echo: [6, 2], evodrop: [80, 24], evoeat: [30, 7], evorun: [60, 15], evonest: [40, 14], evochain: [60, 9], evoswarm: [40, 13] };
// Some games have extra levels after the first hundred.
export const stageCount = (id) => (RULES[id].kind === 'solve' ? 100 + (RULES[id].extra || 0) : RULES[id].kind === 'arcade' ? 30 : 0);
// Puzzles climb through every size, and each tenth level is a taste of the next one.
export function stage(id, n) {
  const g = RULES[id], keys = g.path || Object.keys(g.levels), total = stageCount(id) - (g.extra || 0), k = Math.min(keys.length - 1, Math.floor(((n - 1) * keys.length) / total) + (n % 10 === 0 ? 1 : 0));
  if (g.nightmare && n >= g.nightmare) return { level: 'nightmare', seed: 'L' + n, stage: n };
  return { level: keys[k], seed: 'L' + n, stage: n, goal: g.kind === 'arcade' ? Math.round(GOAL[id][0] + GOAL[id][1] * (n - 1)) : undefined };
}
