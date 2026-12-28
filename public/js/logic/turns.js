// Turn-based games. A state is plain JSON. move() returns a new state or throws when the move is not allowed.
import { rng } from './rng.js';

const base = (n, first) => ({ n, turn: first % n, out: Array(n).fill(false), over: false, winners: [], scores: Array(n).fill(0), moves: 0 });
const pass = (s) => { do s.turn = (s.turn + 1) % s.n; while (s.out[s.turn]); };
const finish = (s, winners) => { s.over = true; s.winners = winners; return s; };
const byScore = (s) => {
  const top = Math.max(...s.scores.filter((_, i) => !s.out[i]));
  return finish(s, s.scores.map((v, i) => (v === top && !s.out[i] ? i : -1)).filter((i) => i >= 0));
};
const need = (ok, why) => { if (!ok) throw new Error(why || 'That move is not allowed'); };

// A player left. The rest play on; the last one standing wins.
export function drop(state, p) {
  const s = structuredClone(state);
  if (s.over || s.out[p]) return s;
  s.out[p] = true;
  const alive = s.out.map((o, i) => (o ? -1 : i)).filter((i) => i >= 0);
  if (alive.length <= 1) return finish(s, alive);
  if (s.turn === p) pass(s);
  return s;
}

/* ---------- Pieces in a row: Tic Tac Toe, Four in a Row, Five in a Row ---------- */
function linesOf(w, h, k) {
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const ex = x + dx * (k - 1), ey = y + dy * (k - 1);
    if (ex >= 0 && ey >= 0 && ex < w && ey < h) out.push(Array.from({ length: k }, (_, i) => (y + dy * i) * w + x + dx * i));
  }
  return out;
}
const lineCache = {};
const lines = (s) => (lineCache[[s.w, s.h, s.k]] ||= linesOf(s.w, s.h, s.k));

function inRow(id, levels, gravity) {
  const land = (b, w, h, col) => { for (let y = h - 1; y >= 0; y--) if (b[y * w + col] < 0) return y * w + col; return -1; };
  const won = (s, at) => lines(s).find((l) => l.includes(at) && l.every((c) => s.board[c] === s.board[at]));
  const g = {
    id, kind: 'turns', min: 2, max: 2, levels, start: Object.keys(levels)[0], gravity,
    init(seed, n, level, first = 0) {
      const { w, h, k } = levels[level];
      return { ...base(2, first), w, h, k, board: Array(w * h).fill(-1), last: -1, line: null };
    },
    options(s) {
      if (gravity) return Array.from({ length: s.w }, (_, c) => land(s.board, s.w, s.h, c)).filter((i) => i >= 0);
      return s.board.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
    },
    move(state, p, mv) {
      const s = structuredClone(state);
      need(!s.over && s.turn === p && Number.isInteger(mv) && mv >= 0 && mv < s.w * s.h);
      const at = gravity ? land(s.board, s.w, s.h, mv % s.w) : mv;
      need(at >= 0 && s.board[at] < 0);
      s.board[at] = p; s.last = at; s.moves++;
      const line = won(s, at);
      if (line) { s.line = line; return finish(s, [p]); }
      if (s.board.every((v) => v >= 0)) return finish(s, [0, 1]);
      pass(s);
      return s;
    },
    ai(s, p, skill) {
      const opts = g.options(s);
      if (skill === 0 && Math.random() < 0.45) return opts[Math.floor(Math.random() * opts.length)];
      if (s.k === 5) return fiveAi(s, p, skill, opts);
      const depth = (s.w * s.h <= 9 ? [1, 3, 9] : gravity ? [1, 4, s.w > 7 ? 5 : 6] : [1, 2, 4])[skill];
      const ls = lines(s), b = s.board.slice(), foe = 1 - p, mid = (s.w - 1) / 2;
      const near = ls.reduce((m, l) => { l.forEach((c) => (m[c] ||= []).push(l)); return m; }, {});
      const wins = (at) => near[at].some((l) => l.every((c) => b[c] === b[at]));
      const value = () => {
        let v = 0;
        for (const l of ls) { let a = 0, f = 0; for (const c of l) { if (b[c] === p) a++; else if (b[c] === foe) f++; } if (a && !f) v += a * a * a; else if (f && !a) v -= f * f * f; }
        return v;
      };
      const moves = () => (gravity ? Array.from({ length: s.w }, (_, c) => land(b, s.w, s.h, c)).filter((i) => i >= 0) : b.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0))
        .sort((x, y) => Math.abs((x % s.w) - mid) - Math.abs((y % s.w) - mid));
      const search = (who, d, lo, hi) => {
        const ms = moves();
        if (!ms.length) return 0;
        if (!d) return value();
        let best = who === p ? -1e9 : 1e9;
        for (const m of ms) {
          b[m] = who;
          const v = wins(m) ? (who === p ? 1e6 + d : -1e6 - d) : search(1 - who, d - 1, lo, hi);
          b[m] = -1;
          if (who === p) { best = Math.max(best, v); lo = Math.max(lo, v); } else { best = Math.min(best, v); hi = Math.min(hi, v); }
          if (lo >= hi) break;
        }
        return best;
      };
      let best = -Infinity, pick = [];
      for (const m of moves()) {
        b[m] = p;
        const v = wins(m) ? 1e7 : search(foe, depth - 1, -1e9, 1e9);
        b[m] = -1;
        if (v > best) { best = v; pick = [m]; } else if (v === best) pick.push(m);
      }
      return skill === 2 && s.w > 3 ? pick[0] : pick[Math.floor(Math.random() * pick.length)];
    },
  };
  return g;
}
function fiveAi(s, p, skill, opts) {
  const ls = lines(s), foe = 1 - p, score = Array(s.w * s.h).fill(0);
  const W = [1, 12, 90, 800, 100000], D = skill === 1 ? [1, 8, 60, 700, 50000] : [1, 10, 80, 760, 50000];
  for (const l of ls) {
    let a = 0, f = 0;
    for (const c of l) { if (s.board[c] === p) a++; else if (s.board[c] === foe) f++; }
    if (a && f) continue;
    const v = f ? D[f] : W[a];
    for (const c of l) if (s.board[c] < 0) score[c] += v;
  }
  const mid = (s.w - 1) / 2;
  let best = -1, pick = opts[0];
  for (const c of opts) {
    const v = score[c] * (skill === 0 ? 0.4 + Math.random() : 1) - (Math.abs((c % s.w) - mid) + Math.abs(Math.floor(c / s.w) - mid)) * 0.1 + Math.random() * 0.3;
    if (v > best) { best = v; pick = c; }
  }
  return pick;
}
export const tictac = inRow('tictac', { small: { name: '3 by 3', w: 3, h: 3, k: 3 }, big: { name: '5 by 5, four in a row', w: 5, h: 5, k: 4 } }, false);
export const four = inRow('four', { classic: { name: 'Classic', w: 7, h: 6, k: 4 }, wide: { name: 'Wide, 9 by 7', w: 9, h: 7, k: 4 } }, true);
export const five = inRow('five', { small: { name: '10 by 10', w: 10, h: 10, k: 5 }, big: { name: '13 by 13', w: 13, h: 13, k: 5 }, huge: { name: '15 by 15', w: 15, h: 15, k: 5 } }, false);

/* ---------- Dots and Boxes ---------- */
const boxEdges = (s, x, y) => [y * s.w + x, (y + 1) * s.w + x, (s.h + 1) * s.w + y * (s.w + 1) + x, (s.h + 1) * s.w + y * (s.w + 1) + x + 1];
const boxesOf = (s) => (s.w > 0 ? Array.from({ length: s.w * s.h }, (_, i) => boxEdges(s, i % s.w, Math.floor(i / s.w))) : []);
export const dots = {
  id: 'dots', kind: 'turns', min: 2, max: 4, start: 'small',
  levels: { small: { name: '4 by 4 boxes', w: 4, h: 4 }, medium: { name: '5 by 5 boxes', w: 5, h: 5 }, large: { name: '6 by 7 boxes', w: 6, h: 7 }, huge: { name: '8 by 9 boxes', w: 8, h: 9 } },
  init(seed, n, level, first = 0) {
    const { w, h } = this.levels[level];
    return { ...base(n, first), w, h, edges: Array((h + 1) * w + h * (w + 1)).fill(-1), box: Array(w * h).fill(-1), last: -1 };
  },
  move(state, p, mv) {
    const s = structuredClone(state);
    need(!s.over && s.turn === p && Number.isInteger(mv) && s.edges[mv] === -1);
    s.edges[mv] = p; s.last = mv; s.moves++;
    let got = 0;
    boxesOf(s).forEach((e, i) => { if (s.box[i] < 0 && e.every((k) => s.edges[k] >= 0)) { s.box[i] = p; got++; } });
    s.scores[p] += got;
    if (s.box.every((b) => b >= 0)) return byScore(s);
    if (!got) pass(s);
    return s;
  },
  ai(s, p, skill) {
    const boxes = boxesOf(s), free = s.edges.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
    const any = (l) => l[Math.floor(Math.random() * l.length)];
    const owners = Array(s.edges.length).fill(null).map(() => []);
    boxes.forEach((e, i) => e.forEach((k) => owners[k].push(i)));
    const on = s.edges.map((v) => v >= 0);
    const count = (i) => boxes[i].filter((k) => on[k]).length;
    const takes = free.filter((k) => owners[k].some((i) => count(i) === 3));
    if (takes.length && !(skill === 0 && Math.random() < 0.3)) {
      if (skill < 2) return any(takes);
    }
    const safe = free.filter((k) => owners[k].every((i) => count(i) < 2));
    // What the next player could sweep up if I draw this line.
    const give = (k) => {
      on[k] = true;
      const added = [k]; let total = 0;
      for (let go = true; go;) {
        go = false;
        for (let i = 0; i < boxes.length; i++) if (count(i) === 3) { const e = boxes[i].find((q) => !on[q]); on[e] = true; added.push(e); total += owners[e].filter((b) => count(b) === 4).length; go = true; }
      }
      added.forEach((q) => { on[q] = false; });
      return total;
    };
    if (takes.length) {
      // Hard: near the end, leave the last two boxes of a chain so the other side must open the next one.
      if (!safe.length && s.n === 2) {
        const left = s.box.filter((b) => b < 0).length;
        const run = give(takes[0]) + owners[takes[0]].filter((i) => count(i) === 3).length;
        if (run === 2 && left > 4) {
          const i = owners[takes[0]].find((b) => count(b) === 3), other = owners[takes[0]].find((b) => b !== i);
          if (other !== undefined && count(other) === 2) { const e = boxes[other].find((q) => !on[q] && q !== takes[0]); if (e !== undefined) return e; }
        }
      }
      return takes[0];
    }
    if (safe.length) return any(safe);
    if (skill === 0) return any(free);
    return free.map((k) => [k, give(k)]).sort((a, b) => a[1] - b[1])[0][0];
  },
};

/* ---------- Memory Match ---------- */
export const memory = {
  id: 'memory', kind: 'turns', min: 2, max: 6, start: 'small', solo: true,
  levels: { small: { name: '16 cards', w: 4, h: 4 }, medium: { name: '24 cards', w: 4, h: 6 }, large: { name: '36 cards', w: 6, h: 6 } },
  init(seed, n, level, first = 0) {
    const { w, h } = this.levels[level], r = rng('memory' + seed);
    const faces = r.shuffle([...Array(18).keys()]).slice(0, (w * h) / 2);
    return { ...base(n, first), w, h, cards: r.shuffle([...faces, ...faces]), owner: Array(w * h).fill(-1), up: [], seen: [] };
  },
  move(state, p, mv) {
    const s = structuredClone(state);
    need(!s.over && s.turn === p && Number.isInteger(mv) && s.owner[mv] === -1);
    if (s.up.length === 2) s.up = [];
    need(!s.up.includes(mv));
    s.up.push(mv); s.moves++;
    if (!s.seen.includes(mv)) s.seen.push(mv);
    if (s.up.length < 2) return s;
    const [a, b] = s.up;
    if (s.cards[a] === s.cards[b]) {
      s.owner[a] = s.owner[b] = p; s.scores[p]++;
      if (s.owner.every((o) => o >= 0)) return byScore(s);
    } else pass(s);
    return s;
  },
  // Face-down cards are never sent to the players.
  view(s) {
    const { seen, ...v } = s;
    return { ...v, cards: s.cards.map((c, i) => (s.owner[i] >= 0 || s.up.includes(i) ? c : -1)) };
  },
  ai(s, p, skill) {
    const recall = [0.25, 0.65, 0.97][skill], any = (l) => l[Math.floor(Math.random() * l.length)];
    const hidden = s.cards.map((_, i) => i).filter((i) => s.owner[i] < 0);
    const first = s.up.length === 1 ? s.up[0] : -1;
    const known = s.seen.filter((i) => s.owner[i] < 0 && i !== first && Math.random() < recall);
    if (first >= 0) {
      const twin = known.find((i) => s.cards[i] === s.cards[first]);
      if (twin !== undefined) return twin;
      const fresh = hidden.filter((i) => i !== first && !s.seen.includes(i));
      return any(fresh.length ? fresh : hidden.filter((i) => i !== first));
    }
    for (const i of known) if (known.some((j) => j !== i && s.cards[j] === s.cards[i])) return i;
    const fresh = hidden.filter((i) => !s.seen.includes(i));
    return any(fresh.length ? fresh : hidden);
  },
};

/* ---------- Reversi ---------- */
const EIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function flips(b, p, at) {
  if (b[at] >= 0) return [];
  const out = [], x = at % 8, y = at >> 3;
  for (const [dx, dy] of EIGHT) {
    const run = [];
    let a = x + dx, c = y + dy;
    while (a >= 0 && c >= 0 && a < 8 && c < 8 && b[c * 8 + a] === 1 - p) { run.push(c * 8 + a); a += dx; c += dy; }
    if (run.length && a >= 0 && c >= 0 && a < 8 && c < 8 && b[c * 8 + a] === p) out.push(...run);
  }
  return out;
}
const legal = (b, p) => b.map((_, i) => i).filter((i) => flips(b, p, i).length);
const SPOT = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5];
export const reversi = {
  id: 'reversi', kind: 'turns', min: 2, max: 2, start: 'classic', levels: { classic: { name: 'Classic' } },
  init(seed, n, level, first = 0) {
    const board = Array(64).fill(-1);
    board[27] = board[36] = 1; board[28] = board[35] = 0;
    return { ...base(2, first), board, last: -1, turned: [], skipped: false, scores: [2, 2], can: legal(board, first % 2) };
  },
  move(state, p, mv) {
    const s = structuredClone(state);
    need(!s.over && s.turn === p && Number.isInteger(mv));
    const f = mv >= 0 && mv < 64 ? flips(s.board, p, mv) : [];
    need(f.length, 'You have to turn over at least one piece');
    s.board[mv] = p; f.forEach((i) => { s.board[i] = p; });
    s.last = mv; s.turned = f; s.moves++; s.skipped = false;
    s.scores = [0, 1].map((q) => s.board.filter((v) => v === q).length);
    s.can = legal(s.board, 1 - p);
    if (s.can.length) pass(s);
    else { s.can = legal(s.board, p); s.skipped = true; if (!s.can.length) return byScore(s); }
    return s;
  },
  ai(s, p, skill) {
    const opts = legal(s.board, p);
    if (skill === 0) return opts[Math.floor(Math.random() * opts.length)];
    const worth = (b) => {
      let v = 0, left = 0;
      for (let i = 0; i < 64; i++) { if (b[i] < 0) { left++; continue; } const k = i < 32 ? i : 63 - i; v += b[i] === p ? SPOT[k] : -SPOT[k]; }
      if (left < 9) return b.reduce((t, q) => t + (q === p ? 12 : q < 0 ? 0 : -12), 0) + v / 10;
      return v + 6 * (legal(b, p).length - legal(b, 1 - p).length);
    };
    const go = (b, who, d, lo, hi) => {
      if (!d) return worth(b);
      const ms = legal(b, who);
      if (!ms.length) return legal(b, 1 - who).length ? go(b, 1 - who, d - 1, lo, hi) : b.reduce((t, q) => t + (q === p ? 1000 : q < 0 ? 0 : -1000), 0);
      let best = who === p ? -1e9 : 1e9;
      for (const m of ms) {
        const c = b.slice(); flips(b, who, m).forEach((i) => { c[i] = who; }); c[m] = who;
        const v = go(c, 1 - who, d - 1, lo, hi);
        if (who === p) { best = Math.max(best, v); lo = Math.max(lo, v); } else { best = Math.min(best, v); hi = Math.min(hi, v); }
        if (lo >= hi) break;
      }
      return best;
    };
    return opts.map((m) => {
      const c = s.board.slice(); flips(s.board, p, m).forEach((i) => { c[i] = p; }); c[m] = p;
      return [m, go(c, 1 - p, skill === 1 ? 1 : 3, -1e9, 1e9)];
    }).sort((a, b) => b[1] - a[1])[0][0];
  },
};

/* ---------- Checkers ---------- */
// Pieces: 0/1 men, 2/3 kings (owner = piece % 2). Player 0 starts at the bottom and moves up.
function steps(b, i) {
  const v = b[i], own = v % 2, king = v > 1, x = i % 8, y = i >> 3, walk = [], jump = [];
  for (const dy of king ? [-1, 1] : [own ? 1 : -1]) for (const dx of [-1, 1]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx > 7 || ny > 7) continue;
    const t = b[ny * 8 + nx];
    if (t < 0) walk.push([i, ny * 8 + nx]);
    else if (t % 2 !== own) { const jx = nx + dx, jy = ny + dy; if (jx >= 0 && jy >= 0 && jx < 8 && jy < 8 && b[jy * 8 + jx] < 0) jump.push([i, jy * 8 + jx]); }
  }
  return { walk, jump };
}
function checkerMoves(b, p, only = -1) {
  const walk = [], jump = [];
  for (let i = 0; i < 64; i++) if (b[i] >= 0 && b[i] % 2 === p && (only < 0 || only === i)) { const s = steps(b, i); walk.push(...s.walk); jump.push(...s.jump); }
  return jump.length ? jump : only >= 0 ? [] : walk;
}
function checkerStep(b, [from, to]) {
  const c = b.slice(), v = b[from], jump = Math.abs((to >> 3) - (from >> 3)) === 2;
  c[from] = -1;
  if (jump) c[(from + to) / 2] = -1;
  const crown = v < 2 && (v === 0 ? to < 8 : to > 55);
  c[to] = crown ? v + 2 : v;
  return { board: c, jump, crown };
}
export const checkers = {
  id: 'checkers', kind: 'turns', min: 2, max: 2, start: 'classic', levels: { classic: { name: 'Classic' } },
  init(seed, n, level, first = 0) {
    const board = Array(64).fill(-1);
    for (let i = 0; i < 64; i++) if (((i % 8) + (i >> 3)) % 2) { if (i < 24) board[i] = 1; else if (i >= 40) board[i] = 0; }
    return { ...base(2, first), board, last: [], chain: -1, quiet: 0, scores: [0, 0], can: checkerMoves(board, first % 2) };
  },
  move(state, p, mv) {
    const s = structuredClone(state);
    need(!s.over && s.turn === p && Array.isArray(mv) && s.can.some((c) => c[0] === mv[0] && c[1] === mv[1]), s.can?.length && Math.abs((s.can[0][1] >> 3) - (s.can[0][0] >> 3)) === 2 ? 'You have to jump when you can' : '');
    const man = s.board[mv[0]] < 2, r = checkerStep(s.board, mv);
    s.board = r.board; s.last = mv; s.moves++;
    s.quiet = r.jump || man ? 0 : s.quiet + 1;
    if (r.jump) s.scores[p]++;
    if (r.jump && !r.crown) { const more = checkerMoves(s.board, p, mv[1]); if (more.length) { s.chain = mv[1]; s.can = more; return s; } }
    s.chain = -1;
    s.can = checkerMoves(s.board, 1 - p);
    if (!s.can.length) return finish(s, [p]);
    if (s.quiet >= 60) return finish(s, [0, 1]);
    pass(s);
    return s;
  },
  ai(s, p, skill) {
    const any = (l) => l[Math.floor(Math.random() * l.length)];
    if (skill === 0 && Math.random() < 0.6) return any(s.can);
    const worth = (b) => {
      let v = 0;
      for (let i = 0; i < 64; i++) { if (b[i] < 0) continue; const own = b[i] % 2, y = i >> 3, adv = own ? y : 7 - y; const w = b[i] > 1 ? 175 : 100 + adv * 4 + (adv === 0 ? 8 : 0); v += own === p ? w : -w; }
      return v;
    };
    const go = (b, who, chain, d, lo, hi) => {
      const ms = checkerMoves(b, who, chain);
      if (!ms.length) return who === p ? -9000 - d : 9000 + d;
      if (d <= 0 && Math.abs((ms[0][1] >> 3) - (ms[0][0] >> 3)) < 2) return worth(b);
      if (d <= -6) return worth(b);
      let best = who === p ? -1e9 : 1e9;
      for (const m of ms) {
        const r = checkerStep(b, m), on = r.jump && !r.crown && checkerMoves(r.board, who, m[1]).length;
        const v = on ? go(r.board, who, m[1], d, lo, hi) : go(r.board, 1 - who, -1, d - 1, lo, hi);
        if (who === p) { best = Math.max(best, v); lo = Math.max(lo, v); } else { best = Math.min(best, v); hi = Math.min(hi, v); }
        if (lo >= hi) break;
      }
      return best;
    };
    const depth = [1, 3, 6][skill];
    return s.can.map((m) => {
      const r = checkerStep(s.board, m), on = r.jump && !r.crown && checkerMoves(r.board, p, m[1]).length;
      return [m, (on ? go(r.board, p, m[1], depth, -1e9, 1e9) : go(r.board, 1 - p, -1, depth - 1, -1e9, 1e9)) + Math.random()];
    }).sort((a, b) => b[1] - a[1])[0][0];
  },
};

/* ---------- Snakes and Ladders ---------- */
export const JUMPS = { 4: 25, 9: 31, 20: 42, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91, 17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 79 };
export const ladders = {
  id: 'ladders', kind: 'turns', min: 2, max: 6, start: 'classic', levels: { classic: { name: 'Classic, 100 squares' } }, luck: true,
  init(seed, n, level, first = 0) { return { ...base(n, first), seed, at: Array(n).fill(0), die: 0, who: -1, path: [] }; },
  move(state, p) {
    const s = structuredClone(state);
    need(!s.over && s.turn === p);
    const die = 1 + rng('die' + s.seed + s.moves).int(6), from = s.at[p];
    s.moves++; s.die = die; s.who = p;
    let to = from + die;
    if (to > 100) { s.path = [from]; to = from; }
    else { s.path = [from, to]; if (JUMPS[to]) { to = JUMPS[to]; s.path.push(to); } }
    s.at[p] = to; s.scores[p] = to;
    if (to === 100) return finish(s, [p]);
    if (die !== 6) pass(s);
    return s;
  },
  view(s) { const { seed, ...v } = s; return v; },
  ai() { return 0; },
};
