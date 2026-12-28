// One player's account. Its name is a hash of the email address, so the address itself is stored only inside.
import { DurableObject } from 'cloudflare:workers';
import { clean, join, isGame } from '../public/js/logic/progress.js';

const MIN = 60_000, DAY = 1440 * MIN, CODE_LIFE = 10 * MIN, SESSION_LIFE = 180 * DAY, TRIES = 5;
export const hash = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, '0')).join('');
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
const sixDigits = () => { for (;;) { const [v] = crypto.getRandomValues(new Uint32Array(1)); if (v < 4_294_000_000) return String(v % 1_000_000).padStart(6, '0'); } };
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const cleanName = (v) => String(v ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);

export class Account extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.setup(); }
  setup() { this.sql('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)'); this.sql('CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, t INTEGER NOT NULL, v TEXT)'); }
  sql(q, ...a) { return this.ctx.storage.sql.exec(q, ...a).toArray(); }
  get(k, or = null) { const r = this.sql('SELECT v FROM kv WHERE k = ?', k)[0]; return r ? JSON.parse(r.v) : or; }
  put(k, v) { this.sql('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v)); }

  /* ---------- Signing in ---------- */
  // Makes a code. The ticket stays in the browser that asked, so nobody else can try to guess the code.
  async start(email) {
    const now = Date.now(), sent = this.get('sent', []).filter((t) => now - t < 60 * MIN);
    if (sent.length && now - sent[sent.length - 1] < 45_000) return { wait: Math.ceil((45_000 - now + sent[sent.length - 1]) / 1000) };
    if (sent.length >= 5) return { wait: Math.ceil((60 * MIN - now + sent[0]) / 1000) };
    const code = sixDigits(), ticket = token(), item = { ticket: await hash(ticket), code: await hash(ticket + code), until: now + CODE_LIFE, tries: 0 };
    this.put('codes', [...this.get('codes', []).filter((c) => c.until > now).slice(-2), item]); this.put('sent', [...sent, now]); this.put('email', email);
    if (!this.get('made')) await this.ctx.storage.setAlarm(now + 90 * MIN);
    return { code, ticket };
  }
  async verify(ticket, code, name) {
    const now = Date.now(), t = await hash(ticket), h = await hash(ticket + code), codes = this.get('codes', []).filter((c) => c.until > now), item = codes.find((c) => same(c.ticket, t));
    if (!item) return { error: 'That code has expired. Ask for a new one.' };
    if (!same(item.code, h)) { item.tries++; const left = TRIES - item.tries; this.put('codes', left > 0 ? codes : codes.filter((c) => c !== item)); return { error: left > 0 ? `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong tries. Ask for a new code.' }; }
    const key = token(), hashed = await hash(key);
    this.put('codes', []); this.put('sessions', [...this.get('sessions', []).filter((s) => s.until > now).slice(-9), { h: hashed, until: now + SESSION_LIFE }]);
    if (!this.get('made')) { this.put('made', now); if (cleanName(name)) this.put('name', { v: cleanName(name), t: now }); await this.ctx.storage.deleteAlarm(); }
    return { key, ...this.card() };
  }
  // Clears away addresses that never finished signing in.
  async alarm() { if (!this.get('made')) { await this.ctx.storage.deleteAll(); this.setup(); } }
  async known(key) { const h = await hash(key), now = Date.now(); return this.get('sessions', []).some((s) => s.until > now && same(s.h, h)); }
  card() { return { email: this.get('email'), name: this.get('name')?.v || '' }; }
  async me(key) { return (await this.known(key)) ? this.card() : null; }
  async logout(key) { const h = await hash(key); this.put('sessions', this.get('sessions', []).filter((s) => s.h !== h)); }
  async remove(key) { if (!(await this.known(key))) return false; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); this.setup(); return true; }

  /* ---------- Progress ---------- */
  async sync(key, m) {
    if (!(await this.known(key))) return null;
    const now = Date.now(), old = this.get('doc', clean({})), doc = join(old, clean(m));
    if (JSON.stringify(doc) !== JSON.stringify(old)) this.put('doc', doc);
    const name = this.get('name'); if (m.name && Number.isFinite(m.name.t) && cleanName(m.name.v) && m.name.t > (name?.t || 0)) this.put('name', { v: cleanName(m.name.v), t: Math.min(now, m.name.t) });
    const have = m.have && typeof m.have === 'object' ? m.have : {}, mine = new Map(this.sql('SELECT id, t FROM runs').map((r) => [r.id, r.t]));
    for (const [id, r] of Object.entries(m.runs && typeof m.runs === 'object' ? m.runs : {})) {
      if (!isGame(id) || !Number.isFinite(r?.t)) continue; const t = Math.min(now, Math.floor(r.t)), v = r.v && typeof r.v === 'object' ? JSON.stringify(r.v) : null;
      if (t <= (mine.get(id) || 0) || (v && v.length > 120_000)) continue;
      this.sql('INSERT INTO runs (id, t, v) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET t = excluded.t, v = excluded.v', id, t, v);
    }
    const runs = {}; for (const r of this.sql('SELECT id, t, v FROM runs')) if (r.t > (Number(have[r.id]) || 0)) runs[r.id] = { t: r.t, v: r.v ? JSON.parse(r.v) : null };
    return { ...doc, name: this.get('name'), runs, now };
  }
}
