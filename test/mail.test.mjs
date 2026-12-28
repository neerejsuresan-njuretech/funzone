// Signs in with a code sent through a pretend Gmail server, after the first email service has failed.
import { spawn } from 'node:child_process'; import net from 'node:net'; import assert from 'node:assert';
const BASE = 'http://127.0.0.1:8792', got = []; let mode = 'ok';
const smtp = net.createServer((s) => {
  let buf = '', data = false, m = {}; s.on('error', () => {}); if (mode === 'drop') return s.destroy(); s.write('220 pretend ESMTP\r\n');
  s.on('data', (d) => { buf += d; for (;;) {
    if (data) { const e = buf.indexOf('\r\n.\r\n'); if (e < 0) return; m.body = buf.slice(0, e); buf = buf.slice(e + 5); data = false; got.push(m); s.write('250 2.0.0 OK\r\n'); continue; }
    const e = buf.indexOf('\r\n'); if (e < 0) return; const l = buf.slice(0, e); buf = buf.slice(e + 2);
    if (l.startsWith('EHLO')) { s.write('250-pretend at your service\r\n250-SIZE 35882577\r\n'); setTimeout(() => s.write('250-AUTH LOGIN PLAIN\r\n250 SMTPUTF8\r\n'), 30); }
    else if (l.startsWith('AUTH PLAIN ')) { m.auth = Buffer.from(l.slice(11), 'base64').toString().split('\0'); s.write(mode === 'badpass' ? '535-5.7.8 Not accepted\r\n535 5.7.8 Bad\r\n' : '235 2.7.0 Accepted\r\n'); }
    else if (l.startsWith('MAIL') || l.startsWith('RCPT')) { m[l.slice(0, 4)] = l; s.write('250 2.1.0 OK\r\n'); } else if (l === 'DATA') { data = true; s.write('354 Go ahead\r\n'); } else if (l === 'QUIT') s.end('221 bye\r\n'); else s.write('502 what\r\n');
  } });
}).listen(8793, '127.0.0.1');
let tried = 0; (await import('node:http')).createServer((q, r) => { tried++; r.writeHead(429).end('{}'); }).listen(8794, '127.0.0.1');
const v = (a) => ['--var', a], dev = spawn('npx', ['wrangler', 'dev', '--port', '8792', '--ip', '127.0.0.1', '--persist-to', `/tmp/fz-mail-${process.pid}`, ...v('GMAIL_USER:funzone.test@gmail.com'), ...v('GMAIL_APP_PASSWORD:abcd efgh ijkl mnop'), ...v('RESEND_API_KEY:test'), ...v('RESEND_URL:http://127.0.0.1:8794/'), ...v('GMAIL_TEST:127.0.0.1:8793')], { stdio: 'ignore', detached: true });
const stop = (c) => { try { process.kill(-dev.pid); } catch { /* gone */ } process.exit(c); };
const post = async (p, b) => { const r = await fetch(BASE + '/api/auth/' + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { s: r.status, b: await r.json() }; };
try {
  for (let i = 0; ; i++) { try { if ((await fetch(BASE + '/api/health')).ok) break; } catch { /* starting */ } assert(i < 90, 'did not start'); await new Promise((r) => setTimeout(r, 500)); }
  assert.equal((await (await fetch(BASE + '/api/auth/me')).json()).ready, true);
  const a = await post('start', { email: 'anu@example.com' }); assert.equal(a.s, 200); const m = got[0]; assert.equal(tried, 1);
  assert.deepEqual(m.auth, ['', 'funzone.test@gmail.com', 'abcdefghijklmnop']); assert.equal(m.MAIL, 'MAIL FROM:<funzone.test@gmail.com>'); assert.equal(m.RCPT, 'RCPT TO:<anu@example.com>');
  assert(m.body.split('\r\n').every((l) => l.length < 200)); const parts = [...m.body.matchAll(/base64\r\n\r\n([\s\S]*?)\r\n--/g)].map((x) => Buffer.from(x[1], 'base64').toString()); assert.equal(parts.length, 2);
  const code = /\b(\d{6})\b/.exec(parts[0])[1]; assert(parts[1].includes(code)); assert.match(m.body, new RegExp(`Subject: ${code} is your Funzone code`));
  assert.equal((await post('verify', { email: 'anu@example.com', ticket: a.b.ticket, code })).s, 200);
  for (mode of ['badpass', 'drop']) assert.equal((await post('start', { email: mode + '@example.com' })).s, 502, mode);
  console.log('Gmail sending ok'); stop(0);
} catch (e) { console.error(e); stop(1); }
