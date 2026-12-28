// Funzone's online server: hands out room codes and passes each room to its own Durable Object.
import { RULES } from '../public/js/logic/index.js';
import { auth } from './auth.js';
export { Room } from './room.js';
export { Account } from './account.js';

// No vowels, so a code never spells a word. No letters that look alike.
const LETTERS = 'BCDFGHJKMNPQRSTVWXZ';
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (v) => LETTERS[v % LETTERS.length]).join('');
const CODE = /^[BCDFGHJKMNPQRSTVWXZ]{4}$/;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const sameSite = (request, url) => { const o = request.headers.get('Origin'); return !o || URL.parse(o)?.host === url.host; };

export default {
  async fetch(request, env) {
    const url = new URL(request.url), [, top, a, b, c] = url.pathname.split('/');

    // Short invite links: /r/ABCD
    if (top === 'r') {
      const code = (a || '').toUpperCase();
      return Response.redirect(`${url.origin}/${CODE.test(code) ? '#room-' + code : ''}`, 302);
    }
    if (top !== 'api') return env.ASSETS.fetch(request);
    if (a === 'health') return json({ ok: true, app: 'funzone' });
    if (a === 'auth' || a === 'sync') return sameSite(request, url) && (request.method === 'GET' || request.headers.get('Sec-Fetch-Site') !== 'cross-site') ? auth(request, env, url, a === 'sync' ? 'sync' : b) : json({ error: 'Not allowed' }, 403);
    if (a !== 'rooms') return json({ error: 'Not found' }, 404);
    if (!sameSite(request, url)) return json({ error: 'Not allowed' }, 403);

    if (!b && request.method === 'POST') {
      if (env.NEW_ROOMS) {
        const { success } = await env.NEW_ROOMS.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
        if (!success) return json({ error: 'That is a lot of rooms. Wait a minute, then try again.' }, 429);
      }
      const body = await request.json().catch(() => null), g = Object.hasOwn(RULES, body?.game) && RULES[body.game];
      if (!g) return json({ error: 'Pick a game first.' }, 400);
      const level = Object.hasOwn(g.levels, body.level) ? body.level : g.start;
      for (let i = 0; i < 6; i++) {
        const code = newCode();
        if (await env.ROOMS.getByName(code).open(code, g.id, level)) return json({ code });
      }
      return json({ error: 'Could not open a room. Try again.' }, 503);
    }

    const code = (b || '').toUpperCase();
    if (!CODE.test(code)) return json({ error: 'No room has that code.' }, 404);
    const room = env.ROOMS.getByName(code);
    if (c === 'ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'Expected a WebSocket' }, 426);
      return room.fetch(request);
    }
    const info = await room.info();
    return info ? json(info) : json({ error: 'No room has that code.' }, 404);
  },
};
