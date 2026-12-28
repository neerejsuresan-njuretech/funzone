// One online room. It checks every move and answer itself, so a player's phone cannot cheat the others.
import { DurableObject } from 'cloudflare:workers';
import { RULES, RACE_MAX, seats, drop, newSeed } from '../public/js/logic/index.js';

const MIN = 60_000;
const GRACE = 40_000; // how long a dropped player can take to come back mid-game
const TICK = 50;
const cleanName = (v) => String(v ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.load();
    this.rate = new WeakMap();
    // A real-time round lives in memory only. If the object was restarted mid-round, go back to the lobby.
    if (this.room?.phase === 'play' && this.rules.kind === 'live') { this.room.phase = 'lobby'; this.save(); }
  }

  load() {
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS room (id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
    const row = this.ctx.storage.sql.exec('SELECT data FROM room WHERE id = 1').toArray()[0];
    this.room = row ? JSON.parse(row.data) : null;
  }
  save() {
    this.room.touched = Date.now();
    this.ctx.storage.sql.exec('INSERT INTO room (id, data) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data', JSON.stringify(this.room));
  }
  get rules() { return RULES[this.room.game]; }

  /* ---------- Called by the Worker ---------- */
  async open(code, game, level) {
    if (this.room) return false;
    this.room = { code, game, level, phase: 'lobby', round: 0, players: [], nextId: 1, seats: [], winners: [] };
    this.save();
    await this.plan();
    return true;
  }
  async info() {
    return this.room && { code: this.room.code, game: this.room.game, players: this.room.players.filter((p) => !p.off).length, max: RACE_MAX };
  }
  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    if (!this.room) { server.send(JSON.stringify({ t: 'bye', why: 'No room has that code. It may have closed.' })); server.close(4004, 'closed'); }
    return new Response(null, { status: 101, webSocket: client });
  }

  /* ---------- Sockets ---------- */
  sockets(skip) {
    return this.ctx.getWebSockets().filter((ws) => ws !== skip && ws.readyState === WebSocket.OPEN).map((ws) => ({ ws, a: ws.deserializeAttachment() || {} }));
  }
  allow(ws, size) {
    if (size > 90_000) return false;
    const now = Date.now(), r = this.rate.get(ws);
    if (!r || now - r.at > 1000) { this.rate.set(ws, { at: now, n: 1 }); return true; }
    return ++r.n <= 60;
  }
  async webSocketMessage(ws, raw) {
    if (!this.room || typeof raw !== 'string' || !this.allow(ws, raw.length)) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const a = ws.deserializeAttachment() || {};
    if (m.t === 'hello') return this.hello(ws, m);
    const p = this.room.players.find((q) => q.id === a.id);
    if (!p || !Object.hasOwn(Room.on, m.t)) return;
    await Room.on[m.t].call(this, p, m, ws, a);
  }
  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch { /* already closed */ }
    await this.gone(ws);
  }
  async webSocketError(ws) { await this.gone(ws); }

  async gone(ws) {
    const { id } = ws.deserializeAttachment() || {};
    if (!this.room || !id || this.sockets(ws).some((s) => s.a.id === id)) return;
    const p = this.room.players.find((q) => q.id === id);
    if (!p) return;
    p.off = Date.now();
    p.v = ws.deserializeAttachment()?.v || 0;
    if (p.seat >= 0) this.settle(ws);
    this.save(); this.tell(ws);
    await this.plan(ws);
  }

  async hello(ws, m) {
    const R = this.room, key = String(m.key || '').slice(0, 64);
    if (key.length < 16) return;
    let p = R.players.find((q) => q.key === key);
    if (!p) {
      if (R.players.length >= RACE_MAX) R.players = R.players.filter((q) => !q.off || (R.phase === 'play' && q.seat >= 0));
      if (R.players.length >= RACE_MAX) { ws.send(JSON.stringify({ t: 'bye', why: `This room is full. A room holds ${RACE_MAX} players.` })); ws.close(4003, 'full'); return; }
      p = { id: R.nextId++, key, name: '', wins: 0, seat: -1, res: null };
      R.players.push(p);
    }
    p.name = cleanName(m.name) || p.name || `Player ${p.id}`;
    p.off = 0;
    const old = this.sockets(ws).find((s) => s.a.id === p.id);
    ws.serializeAttachment({ id: p.id, v: old?.a.v ?? p.v ?? 0 });
    if (old) { old.ws.serializeAttachment({}); old.ws.close(4001, 'opened elsewhere'); }
    this.save(); this.tell();
    await this.plan();
  }

  /* ---------- What each player sees ---------- */
  host() { return (this.room.players.find((p) => !p.off) || this.room.players[0])?.id; }
  tell(skip) {
    const R = this.room, g = this.rules, list = this.sockets(skip), seen = new Map(list.map((s) => [s.a.id, s.a.v || 0]));
    const race = g.kind === 'solve' || g.kind === 'arcade';
    const body = {
      t: 'room', now: Date.now(), code: R.code, game: R.game, level: R.level, phase: R.phase, round: R.round, startsAt: R.startsAt, endsAt: R.endsAt, host: this.host(), winners: R.winners,
      players: R.players.map((p) => ({ id: p.id, name: p.name, wins: p.wins, on: !p.off, seat: p.seat, res: p.res, v: seen.get(p.id) ?? p.v ?? 0 })),
      // The start of a card game would give the hidden cards away, so only races get it.
      seed: race && R.phase !== 'lobby' ? R.seed : undefined,
      state: g.kind === 'turns' && R.state ? (g.view ? g.view(R.state) : R.state) : g.kind === 'live' && R.phase === 'over' ? R.state : undefined,
    };
    for (const { ws, a } of list) if (a.id) try { ws.send(JSON.stringify({ ...body, ...(g.secret && R.state ? { state: g.view(R.state, R.players.find((p) => p.id === a.id)?.seat ?? -1) } : {}), you: a.id })); } catch { /* closing */ }
  }
  shout(msg) { const s = JSON.stringify(msg); for (const { ws, a } of this.sockets()) if (a.id) try { ws.send(s); } catch { /* closing */ } }

  /* ---------- Rounds ---------- */
  async start() {
    const R = this.room, g = this.rules, [min, max] = seats(g), ready = R.players.filter((p) => !p.off);
    if (ready.length < min || ready.length > max) return;
    R.round++; R.phase = 'play'; R.winners = []; R.seed = newSeed(); R.state = null; R.endsAt = 0;
    R.players.forEach((p) => { p.seat = ready.indexOf(p); p.res = null; p.v = 0; });
    R.seats = ready.map((p) => p.id);
    for (const { ws, a } of this.sockets()) if (a.id) ws.serializeAttachment({ id: a.id, v: 0 });
    const now = Date.now();
    this.puzzle = null;
    if (g.kind === 'solve') R.startsAt = now + 3500;
    if (g.kind === 'arcade') { R.startsAt = now + 3500; R.endsAt = R.startsAt + g.seconds * 1000; }
    if (g.kind === 'turns') { R.startsAt = now; R.state = g.init(R.seed, ready.length, R.level, R.round - 1); }
    if (g.kind === 'live') { R.startsAt = now; this.run(g.init(R.seed, ready.length, R.level)); }
    this.save(); this.tell();
    await this.plan();
  }
  finish(winners) {
    const R = this.room;
    R.phase = 'over'; R.winners = winners;
    if (winners.length === 1) R.players.find((p) => p.id === winners[0]).wins++;
    if (this.loop) { clearInterval(this.loop); this.loop = null; }
  }
  // Ends a race once everyone still here has finished, given up or run out of time.
  settle(skip, force) {
    const R = this.room, g = this.rules;
    if (R.phase !== 'play' || (g.kind !== 'solve' && g.kind !== 'arcade')) return;
    const live = new Set(this.sockets(skip).map((s) => s.a.id));
    const racers = R.players.filter((p) => p.seat >= 0);
    if (!force && racers.some((p) => !p.res && live.has(p.id))) return;
    if (g.kind === 'solve') this.finish(racers.filter((p) => p.res?.place === 1).map((p) => p.id));
    else {
      racers.forEach((p) => { if (!p.res) p.res = { score: this.score(p, skip) }; });
      const top = Math.max(0, ...racers.map((p) => p.res.score));
      this.finish(top ? racers.filter((p) => p.res.score === top).map((p) => p.id) : []);
    }
  }
  score(p, skip) { return this.sockets(skip).find((s) => s.a.id === p.id)?.a.v || p.v || 0; }
  turnOver() {
    const R = this.room;
    if (R.state?.over) this.finish(R.state.winners.map((s) => R.seats[s]));
  }

  /* ---------- Real-time loop ---------- */
  run(state) {
    const R = this.room, g = this.rules;
    this.live = { state, inputs: Array.from({ length: state.n }, () => (g.blank ? { ...g.blank } : undefined)) };
    if (this.loop) clearInterval(this.loop);
    let last = Date.now(), owed = 0;
    this.loop = setInterval(() => {
      const now = Date.now();
      owed = Math.min(owed + (now - last) * 0.06, 15); last = now;
      const s = this.live.state;
      for (const p of R.players) if (p.seat >= 0 && !s.out[p.seat] && p.off && now - p.off > 8000) this.leaveLive(p.seat);
      while (owed >= 1 && !s.over) { g.step(s, this.live.inputs); owed--; }
      const v = g.view(s);
      if (s.over) { R.state = v; this.finish(s.winners.map((k) => R.seats[k])); this.save(); this.tell(); this.plan(); return; }
      this.shout({ t: 'tick', s: v });
    }, TICK);
  }
  leaveLive(seat) {
    const s = this.live?.state;
    if (!s || s.out[seat]) return;
    s.out[seat] = true;
    const alive = s.out.map((o, i) => (o ? -1 : i)).filter((i) => i >= 0);
    if (alive.length <= 1) { s.over = true; s.winners = alive; }
  }

  /* ---------- Clean-up and time limits ---------- */
  async plan(skip) {
    const R = this.room;
    if (!R) return;
    const any = this.sockets(skip).some((s) => s.a.id), times = [Date.now() + (any ? 360 : 30) * MIN];
    if (R.phase === 'play' && R.endsAt) times.push(R.endsAt + 2500);
    if (R.phase === 'play' && this.rules.kind === 'turns') for (const p of R.players) if (p.off && p.seat >= 0 && !R.state.out[p.seat]) times.push(p.off + GRACE);
    await this.ctx.storage.setAlarm(Math.min(...times));
  }
  async alarm() {
    if (!this.room) return;
    const R = this.room, now = Date.now(), any = this.sockets().some((s) => s.a.id);
    if (now - R.touched > (any ? 360 : 30) * MIN - 5000) {
      for (const { ws } of this.sockets()) { try { ws.send(JSON.stringify({ t: 'bye', why: 'This room closed because nobody was playing.' })); ws.close(4000, 'idle'); } catch { /* closing */ } }
      if (this.loop) clearInterval(this.loop);
      this.room = null;
      await this.ctx.storage.deleteAll();
      this.load();
      return;
    }
    if (R.phase === 'play' && R.endsAt && now >= R.endsAt + 2000) this.settle(null, true);
    if (R.phase === 'play' && this.rules.kind === 'turns') {
      for (const p of R.players) if (p.off && p.seat >= 0 && now - p.off >= GRACE - 500) R.state = drop(R.state, p.seat);
      this.turnOver();
    }
    const touched = R.touched;
    this.save(); R.touched = touched;
    this.tell();
    await this.plan();
  }

  /* ---------- Messages from players ---------- */
  static on = {
    async set(p, m) {
      const R = this.room, g = Object.hasOwn(RULES, m.game) && RULES[m.game];
      if (p.id !== this.host() || R.phase === 'play' || !g) return;
      R.game = g.id; R.level = Object.hasOwn(g.levels, m.level) ? m.level : g.start;
      R.phase = 'lobby'; R.state = null; R.winners = []; R.players.forEach((q) => { q.seat = -1; q.res = null; });
      this.save(); this.tell();
    },
    async lobby(p) {
      const R = this.room;
      if (p.id !== this.host() || R.phase !== 'over') return;
      R.phase = 'lobby'; R.state = null; this.save(); this.tell();
    },
    async start(p) { if (p.id === this.host() && this.room.phase !== 'play') await this.start(); },
    async name(p, m) { const n = cleanName(m.name); if (n) { p.name = n; this.save(); this.tell(); } },
    async say(p, m) { if (Number.isInteger(m.k) && m.k >= 0 && m.k < 8) this.shout({ t: 'say', id: p.id, k: m.k }); },

    async move(p, m, ws) {
      const R = this.room;
      if (R.phase !== 'play' || this.rules.kind !== 'turns' || p.seat < 0) return;
      try { R.state = this.rules.move(R.state, p.seat, m.mv); } catch (e) { ws.send(JSON.stringify({ t: 'nope', why: e instanceof TypeError ? 'That move is not allowed' : e.message })); return; }
      this.turnOver(); this.save(); this.tell();
      if (R.phase === 'over') await this.plan();
    },
    // How far along a racer is, or their score so far. Kept with the connection, not in storage.
    async at(p, m, ws, a) {
      const R = this.room, g = this.rules;
      if (R.phase !== 'play' || p.seat < 0 || p.res || !Number.isFinite(m.v)) return;
      const sec = Math.max(0, (Date.now() - R.startsAt) / 1000 + 1);
      const v = g.kind === 'solve' ? Math.max(0, Math.min(99, Math.round(m.v))) : g.kind === 'arcade' ? Math.max(0, Math.min(Math.round(m.v), Math.round(g.cap * sec))) : 0;
      ws.serializeAttachment({ ...a, v });
      this.shout({ t: 'at', id: p.id, v });
      if (g.kind === 'arcade' && m.end && Date.now() >= R.endsAt - 1500) {
        p.res = { score: v }; this.settle(); this.save(); this.tell();
        if (R.phase === 'over') await this.plan();
      }
    },
    async done(p, m, ws) {
      const R = this.room, g = this.rules;
      if (R.phase !== 'play' || g.kind !== 'solve' || p.seat < 0 || p.res) return;
      this.puzzle ||= g.create(R.seed, R.level);
      let ok = false;
      try { ok = g.check(this.puzzle, m.proof); } catch { ok = false; }
      if (!ok) { ws.send(JSON.stringify({ t: 'nope', why: 'That answer did not check out. Keep going.' })); return; }
      p.res = { ms: Math.max(0, Date.now() - R.startsAt), place: 1 + R.players.filter((q) => q.res?.place).length };
      this.settle(); this.save(); this.tell();
      if (R.phase === 'over') await this.plan();
    },
    async quit(p) {
      const R = this.room, g = this.rules;
      if (R.phase !== 'play' || p.seat < 0) return;
      if (g.kind === 'solve' && !p.res) { p.res = { quit: true }; this.settle(); }
      else if (g.kind === 'turns') { R.state = drop(R.state, p.seat); this.turnOver(); }
      else if (g.kind === 'live') { this.leaveLive(p.seat); return; }
      else return;
      this.save(); this.tell();
      if (R.phase === 'over') await this.plan();
    },
    async end(p) { if (p.id === this.host() && this.rules.kind === 'solve') { this.settle(null, true); this.save(); this.tell(); await this.plan(); } },
    in(p, m) {
      if (this.loop && p.seat >= 0 && m.i && typeof m.i === 'object') this.live.inputs[p.seat] = this.rules.clean(m.i);
    },
    async bye(p, m, ws) {
      const R = this.room;
      if (R.phase === 'play' && p.seat >= 0) { await Room.on.quit.call(this, p); p.off = 1; } else R.players = R.players.filter((q) => q !== p);
      ws.serializeAttachment({}); ws.close(1000, 'left');
      this.settle(ws); this.save(); this.tell(ws);
      await this.plan(ws);
    },
  };
}
