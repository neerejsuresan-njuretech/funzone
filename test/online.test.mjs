// Joins real rooms on the running server with several players and plays every game online, then tries to cheat.
import WebSocket from 'ws';
import assert from 'node:assert';
import { RULES, seats } from '../public/js/logic/index.js';
import { blocker } from '../public/js/logic/arrows.js';
import { solvePath } from '../public/js/logic/sort.js';
const BASE = process.env.BASE || 'http://127.0.0.1:8787', only = process.argv.slice(2), LAG = Number(process.env.LAG || 1), sleep = (ms) => new Promise((r) => setTimeout(r, ms > 14 && ms < 1000 ? ms * LAG : ms));
const post = (body) => fetch(BASE + '/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
class P {
  constructor(code, name, key) { this.code = code; this.name = name; this.key = key || name.padEnd(20, 'x') + Math.random(); this.m = null; this.ticks = []; this.log = []; }
  open() { this.ws = new WebSocket(`${BASE.replace('http', 'ws')}/api/rooms/${this.code}/ws`); this.ws.on('message', (d) => { if (String(d) === 'pong') { this.pong = true; return; } const m = JSON.parse(d); this.log.push(m.t); if (m.t === 'room') this.m = m; else if (m.t === 'tick') this.ticks.push(m.s); else this[m.t] = m; }); return new Promise((r) => this.ws.on('open', () => { this.send({ t: 'hello', key: this.key, name: this.name }); r(this); })); }
  send(m) { this.ws.send(JSON.stringify(m)); }
  async until(f, why, ms = 6000 * LAG) { const t = Date.now(); while (!(this.m && f(this.m))) { if (Date.now() - t > ms) throw new Error(`${this.name} waited too long: ${why} (phase ${this.m?.phase})`); await sleep(15); } return this.m; }
  get seat() { return this.m.players.find((p) => p.id === this.m.you).seat; }
}
import { parkHint, drive, freed, lift, ringHint } from '../public/js/logic/more.js';
const ANSWER = { maze: (p) => p.solution, oneline: (p) => p.solution, pegs: (p) => p.solution, suns: (p) => p.solution, parking: (p) => { const o = []; let c = p.cars; while (!freed(c)) { const m = parkHint(c); o.push(m); c = drive(c, ...m); } return o; }, rings: (p) => { const o = []; let q = p.pegs, m; while ((m = ringHint(q, p.n))) { q = lift(q, ...m); o.push(m); } return o; }, sudoku: (p) => p.solution, mines: (p) => p.mine.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0), nonogram: (p) => p.solution, sort: (p) => solvePath(p.tubes), lights: (p) => p.key, word: (p) => [p.secret], threads: (p) => p.solution, untangle: (p) => p.home, wordsearch: (p) => p.places.map((x) => [x.a, x.b]), arrows: (p) => { const g = new Set(), o = []; while (o.length < p.arrows.length) { const k = p.arrows.findIndex((_, i) => !g.has(i) && blocker(p, g, i) < 0); g.add(k); o.push(k); } return o; } };

assert.equal((await post({ game: 'nope' })).status, 400); assert.equal((await fetch(BASE + '/api/rooms/BBBB')).status, 404); assert.equal((await fetch(BASE + '/api/rooms/__proto__')).status, 404);
assert.equal((await fetch(BASE + '/api/rooms', { method: 'POST', headers: { origin: 'https://evil.example' }, body: '{"game":"sudoku"}' })).status, 403);
{ const r = await fetch(BASE + '/r/bcdf', { redirect: 'manual' }); assert.equal(r.status, 302); assert(r.headers.get('location').endsWith('/#room-BCDF')); }
const { code } = await (await post({ game: 'sudoku', level: 'easy' })).json();
const [a, b, c] = await Promise.all(['Anu', 'Biju', '  <b>Chitra Long Name</b> '].map((n) => new P(code, n).open()));
await a.until((m) => m.players.length === 3, 'three players'); const all = [a, b, c], host = all.find((p) => p.m.host === p.m.you), guest = all.find((p) => p !== host);
assert(!JSON.stringify(a.m).includes('xxxx'), 'a private key leaked'); assert(!a.m.players.some((p) => /[<>]/.test(p.name) || p.name.length > 16));
guest.send({ t: 'start' }); guest.send({ t: 'set', game: 'fight' }); await sleep(120); assert.equal(a.m.phase, 'lobby'); assert.equal(a.m.game, 'sudoku');
host.send({ t: 'say', k: 2 }); await sleep(80); assert.equal(guest.say.k, 2);

for (const [id, g] of Object.entries(RULES)) {
  if (only.length && !only.includes(id)) continue;
  const [, max] = seats(g), duo = max === 2; if (duo && c.ws.readyState === 1) { c.ws.close(); await a.until((m) => m.players.filter((p) => p.on).length === 2, 'third player away'); } else if (!duo && c.ws.readyState > 1) { await c.open(); await a.until((m) => m.players.filter((p) => p.on).length === 3, 'third player back'); }
  const team = duo ? [a, b] : [a, b, c], h = team.find((p) => p.m.host === p.m.you);
  await sleep(1050); const round = a.m.round, wins0 = a.m.players.reduce((s, p) => s + p.wins, 0);
  if (a.m.phase === 'over') { h.send({ t: 'lobby' }); await a.until((m) => m.phase === 'lobby', 'lobby'); }
  h.send({ t: 'set', game: id, level: Object.keys(g.levels)[0] }); await Promise.all(team.map((p) => p.until((m) => m.game === id && m.phase === 'lobby', 'game set')));
  team.forEach((p) => { p.ticks = []; p.nope = null; }); h.send({ t: 'start' }); await Promise.all(team.map((p) => p.until((m) => m.phase === 'play' && m.round > round, 'round start')));
  let note = '';
  if (g.kind === 'solve') {
    assert.equal(a.m.seed, b.m.seed); const p = g.create(a.m.seed, a.m.level);
    b.send({ t: 'done', proof: ['cheat'] }); await sleep(60); assert(b.nope, `${id}: a false answer was not refused`);
    b.send({ t: 'at', v: 40 }); await sleep(60); assert.equal(a.at.v, 40);
    if (ANSWER[id]) { b.send({ t: 'done', proof: ANSWER[id](p) }); await a.until((m) => m.players.find((q) => q.name === 'Biju').res, 'answer accepted'); note = 'Biju solved it'; a.send({ t: 'quit' }); c.send({ t: 'quit' }); } else { team.forEach((q) => q !== h && q.send({ t: 'quit' })); h.send({ t: 'end' }); note = 'ended by host'; }
    await a.until((m) => m.phase === 'over', 'race over'); if (ANSWER[id]) assert.deepEqual(a.m.winners, [b.m.you]);
  } else if (g.kind === 'arcade') {
    b.send({ t: 'at', v: 1e9 }); await sleep(80); assert(b.at.v < 1000, 'an impossible score was accepted'); a.send({ t: 'at', v: 3 }); note = `capped at ${b.at.v}, ${Math.round((a.m.endsAt - a.m.startsAt) / 1000)} s round`;
    if (process.env.FULL && id === 'slice') { await sleep(a.m.endsAt - a.m.now + 200); a.send({ t: 'at', v: 12, end: true }); b.send({ t: 'at', v: 20, end: true }); await a.until((m) => m.phase === 'over', 'time up', 8000); assert.deepEqual(a.m.winners, [b.m.you]); note += ', finished on time with player 3 silent'; } else { // nobody left in the round: leave and come back
      for (const p of team) p.ws.close(); await sleep(150); for (const p of team) await p.open(); await a.until((m) => m.phase === 'over' && m.players.filter((p) => p.on).length === team.length, 'round closed'); }
  } else if (g.kind === 'turns') {
    if (id === 'memory') assert(a.m.state.cards.every((x) => x === -1) && !a.m.seed && !a.m.state.seen, 'hidden cards were sent'); if (id === 'ladders') assert(!('seed' in a.m.state), 'the die can be predicted');
    if (id === 'sea') assert(a.m.state.fleet[1 - a.seat] === null && a.m.state.fleet[a.seat] && b.m.state.fleet[a.seat] === null, 'the other fleet was sent');
    let moves = 0;
    while (a.m.phase === 'play') {
      const st = a.m.state, p = team.find((q) => q.seat === st.turn), other = team.find((q) => q.seat !== st.turn);
      if (!moves) { other.nope = null; other.send({ t: 'move', mv: 0 }); await sleep(50); assert(other.nope, `${id}: moved out of turn`); assert.equal(a.m.state.moves, 0); }
      const mv = id === 'memory' ? g.ai({ ...st, seen: [] }, st.turn, 0) : g.ai(st, st.turn, 1); await p.until((m) => m.state.moves === st.moves, 'same state'); p.send({ t: 'move', mv }); await a.until((m) => m.phase === 'over' || m.state.moves > st.moves, `${id} move ${moves}`); if (++moves % 40 === 0) await sleep(700); else await sleep(18);
      if (id === 'memory' && moves > 24) { p.send({ t: 'quit' }); await a.until((m) => m.phase === 'over' || m.state.out.some(Boolean), 'someone quit'); note = 'one player quit, '; }
    }
    note += `${moves} moves, winners ${a.m.winners.length}`;
  } else {
    const t0 = Date.now(), mem = team.map(() => ({})); let n = 0;
    while (a.m.phase === 'play' && Date.now() - t0 < 9000) { team.forEach((p, i) => { const s = p.ticks.at(-1); if (!s) return; const inp = id === 'boats' ? { n: Math.floor(n * 0.4 * (i + 1) / team.length) } : id === 'sumo' ? { x: Math.sin(n / 9), y: Math.cos(n / 9) } : id === 'trails' ? { d: (i + Math.floor(n / 12)) % 4 } : g.ai(s, p.seat, 2, mem[i]); p.send({ t: 'in', i: inp }); }); n++; await sleep(40); }
    const rate = a.ticks.length / ((Date.now() - t0) / 1000); note = `${rate.toFixed(0)} updates a second`; assert(rate > 14, `${id}: only ${rate} updates a second`);
    if (a.m.phase === 'play') { team.slice(1).forEach((p) => p.send({ t: 'quit' })); await a.until((m) => m.phase === 'over', 'last one standing'); assert.deepEqual(a.m.winners, [a.m.you]); note += ', others gave up'; } else note += ', played to the end';
  }
  const gained = a.m.players.reduce((s, p) => s + p.wins, 0) - wins0; assert.equal(gained, a.m.winners.length === 1 ? 1 : 0, id + ': wins were counted wrongly');
  console.log(id.padEnd(11), `${team.length} players`, note);
}
if (!only.length) { // Dropping out mid-game: the seat is kept, and the same key gets it back.
  if (c.ws.readyState > 1) await c.open(); await Promise.all(all.map((p) => p.until((m) => m.players.filter((q) => q.on).length === 3, 'everyone back'))); const h = all.find((p) => p.m.host === p.m.you); h.send({ t: 'lobby' }); await sleep(200); h.send({ t: 'set', game: 'dots', level: 'small' }); await sleep(100); h.send({ t: 'start' }); await b.until((m) => m.phase === 'play' && m.game === 'dots', 'dots'); const seat = b.seat; b.ws.terminate(); await a.until((m) => !m.players.find((p) => p.name === 'Biju').on, 'away'); assert.equal(a.m.phase, 'play'); await b.open(); await a.until((m) => m.players.find((p) => p.name === 'Biju').on, 'back'); assert.equal(b.seat, seat); assert.equal(a.m.players.length, 3);
  b.ws.send('ping'); await sleep(60); assert(b.pong); c.send({ t: 'bye' }); await a.until((m) => m.state.out.some(Boolean), 'left game'); console.log('reconnect, ping and leaving work');
  const more = []; for (let i = 0; i < 8; i++) more.push(await new P(code, 'P' + i).open()); await sleep(200); assert(more.some((p) => p.bye?.why.includes('full')), 'the room took too many'); console.log('room size limit works'); more.forEach((p) => p.ws.close());
}
all.forEach((p) => p.ws.close()); console.log('Online tests passed.'); setTimeout(() => process.exit(0), 200);
