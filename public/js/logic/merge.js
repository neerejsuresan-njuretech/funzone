import { rng } from './rng.js';

const LEVELS = {
  easy: { name: 'Reach 256', goal: 256 },
  medium: { name: 'Reach 512', goal: 512 },
  hard: { name: 'Reach 1024', goal: 1024 },
  expert: { name: 'Reach 2048', goal: 2048 },
  master: { name: 'Reach 4096', goal: 4096 },
  nightmare: { name: 'Reach 8192', goal: 8192 },
};
const N = 4;

// One playthrough. The same seed and the same swipes always give the same board.
export class MergeGame {
  constructor(seed, attempt = 0) {
    this.r = rng('2048' + seed + ':' + attempt);
    this.nextId = 1;
    this.score = 0;
    this.cells = Array(N * N).fill(null);
    this.moves = '';
    this.spawn(); this.spawn();
  }
  spawn() {
    const free = this.cells.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
    if (!free.length) return null;
    const at = this.r.pick(free), t = { id: this.nextId++, v: this.r() < 0.9 ? 2 : 4 };
    this.cells[at] = t;
    return at;
  }
  // dir: U D L R. Returns null when nothing moves, else what happened (for drawing).
  move(dir) {
    const lines = [];
    for (let a = 0; a < N; a++) {
      const line = [];
      for (let b = 0; b < N; b++) line.push(dir === 'L' ? a * N + b : dir === 'R' ? a * N + N - 1 - b : dir === 'U' ? b * N + a : (N - 1 - b) * N + a);
      lines.push(line);
    }
    const next = Array(N * N).fill(null), gone = [], merged = [];
    let moved = false;
    for (const line of lines) {
      let put = 0, last = null;
      for (const i of line) {
        const t = this.cells[i];
        if (!t) continue;
        if (last && last.v === t.v && !last.fresh) {
          last.v *= 2; last.fresh = true; this.score += last.v;
          gone.push({ id: t.id, to: line[put - 1] }); merged.push(last.id); moved = true;
        } else {
          const to = line[put++];
          last = { id: t.id, v: t.v, fresh: false };
          next[to] = last;
          if (to !== i) moved = true;
        }
      }
    }
    if (!moved) return null;
    this.cells = next.map((t) => (t ? { id: t.id, v: t.v } : null));
    this.moves += dir;
    return { gone, merged, spawned: this.spawn() };
  }
  best() { return Math.max(...this.cells.map((c) => (c ? c.v : 0))); }
  stuck() {
    return this.cells.every((c, i) => c && !((i % N) < N - 1 && this.cells[i + 1]?.v === c.v) && !(i + N < N * N && this.cells[i + N]?.v === c.v));
  }
}

export default {
  id: 'merge', kind: 'solve', path: ['easy', 'medium', 'hard', 'expert'], levels: LEVELS, start: 'medium',
  create(seed, level) { return { seed, goal: LEVELS[level].goal }; },
  check(p, proof) {
    if (!proof || typeof proof.moves !== 'string' || !/^[UDLR]{1,40000}$/.test(proof.moves) || !(proof.attempt >= 0)) return false;
    const g = new MergeGame(p.seed, proof.attempt);
    for (const d of proof.moves) if (!g.move(d)) return false;
    return g.best() >= p.goal;
  },
};
