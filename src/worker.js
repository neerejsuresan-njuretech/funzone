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

// The pages, with a security rule that lets Google's ad scripts in. Each page view gets its own nonce.
// Every other file is served straight from public/ with the stricter rule in public/_headers.
const GOOGLE = 'https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com https://*.googletagservices.com https://*.adtrafficquality.google https://*.google.com https://*.google.co.in https://*.gstatic.com';
async function page(request, env, url) {
  const ask = new Request(request); ask.headers.delete('if-none-match'); ask.headers.delete('if-modified-since'); // the nonce makes every copy different
  const r = await env.ASSETS.fetch(ask); if (!r.ok || !/html/.test(r.headers.get('content-type') || '')) return r;
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const out = new HTMLRewriter().on('script', { element: (e) => { e.setAttribute('nonce', nonce); } }).transform(r);
  out.headers.delete('etag'); out.headers.set('cache-control', 'no-cache');
  out.headers.set('content-security-policy', `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'unsafe-eval' ${GOOGLE}; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data: https:; connect-src 'self' wss://${url.host} https:; frame-src https:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'`);
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), [, top, a, b, c] = url.pathname.split('/');

    // Short invite links: /r/ABCD
    if (top === 'r') {
      const code = (a || '').toUpperCase();
      return Response.redirect(`${url.origin}/${CODE.test(code) ? '#room-' + code : ''}`, 302);
    }
    if (!top || top === 'games') return page(request, env, url);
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
