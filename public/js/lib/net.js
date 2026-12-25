// The connection to an online room. Reconnects by itself and goes back to the same seat.
import { seatKey, get } from './store.js';

let known = null;
export async function online() {
  if (known !== null) return known;
  try { const r = await fetch('api/health', { cache: 'no-store' }); known = r.ok && (await r.json()).app === 'funzone'; } catch { known = false; }
  if (!known) setTimeout(() => { known = null; }, 8000);
  return known;
}
export async function openRoom(game, level) {
  const r = await fetch('api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game, level }) });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error || 'Could not open a room. Try again.');
  return body.code;
}
export async function findRoom(code) {
  const r = await fetch('api/rooms/' + code, { cache: 'no-store' });
  return r.ok ? r.json() : null;
}

export class Connection {
  constructor(code, on) {
    this.code = code; this.on = on; this.tries = 0; this.shift = 0; this.closed = false;
    this.wake = () => { if (document.visibilityState === 'visible' && !this.closed && this.ws?.readyState > 1) { this.tries = 0; this.connect(); } };
    document.addEventListener('visibilitychange', this.wake);
    addEventListener('online', this.wake);
    this.connect();
  }
  connect() {
    clearTimeout(this.timer);
    const url = new URL(`api/rooms/${this.code}/ws`, location.href);
    url.protocol = url.protocol.replace('http', 'ws'); url.hash = '';
    const ws = (this.ws = new WebSocket(url));
    ws.onopen = () => { this.tries = 0; this.send({ t: 'hello', key: seatKey(), name: get('name', '') }); this.on.state?.(true); clearInterval(this.beat); this.beat = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); }, 25000); };
    ws.onmessage = (e) => {
      if (e.data === 'pong') return;
      const m = JSON.parse(e.data);
      if (m.t === 'room') this.shift = m.now - Date.now();
      if (m.t === 'bye') this.close();
      this.on[m.t]?.(m);
    };
    ws.onclose = (e) => {
      if (this.ws !== ws || this.closed) return;
      if (e.code === 4001) { this.close(); this.on.bye?.({ why: 'You opened this room somewhere else, so this page stepped out.' }); return; }
      this.timer = setTimeout(() => this.connect(), Math.min(6000, 500 * 2 ** this.tries++));
      this.on.state?.(false, this.tries);
    };
  }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  now() { return Date.now() + this.shift; }
  close() {
    this.closed = true; clearTimeout(this.timer); clearInterval(this.beat);
    document.removeEventListener('visibilitychange', this.wake); removeEventListener('online', this.wake);
    try { this.ws.close(); } catch { /* already closed */ }
  }
}
