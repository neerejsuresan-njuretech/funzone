// Sends one email through a Gmail account, using an app password kept as a Cloudflare secret.
import { connect } from 'cloudflare:sockets';

const b64 = (s) => { let out = ''; for (const b of new TextEncoder().encode(s)) out += String.fromCharCode(b); return btoa(out); };
const lines = (s) => b64(s).replace(/.{76}(?=.)/g, '$&\r\n');

export async function gmail(env, { to, subject, text, html }) {
  const user = env.GMAIL_USER.trim(), pass = env.GMAIL_APP_PASSWORD.replace(/\s/g, '');
  // GMAIL_TEST is only for the tests: a pretend server on this computer, without encryption.
  const socket = env.GMAIL_TEST ? connect(env.GMAIL_TEST) : connect({ hostname: 'smtp.gmail.com', port: 465 }, { secureTransport: 'on' });
  socket.closed.catch(() => {});
  const reader = socket.readable.getReader(), writer = socket.writable.getWriter(), dec = new TextDecoder(), enc = new TextEncoder(); let got = '', timer;
  // A reply can be several lines; the last one has a space after its number.
  const reply = async (step, want) => {
    for (;;) {
      const m = /^(?:\d{3}-.*\r\n)*(\d{3})(?: .*)?\r\n/.exec(got);
      if (m) { got = got.slice(m[0].length); if (m[1] !== want) throw new Error(`${step}: ${m[1]}`); return; }
      const { value, done } = await reader.read(); if (done) throw new Error(`${step}: closed`); got += dec.decode(value, { stream: true });
    }
  };
  const say = async (step, line, want) => { await writer.write(enc.encode(line + '\r\n')); await reply(step, want); };
  const talk = async () => {
    await reply('hello', '220'); await say('ehlo', 'EHLO funzone.njuregroup.in', '250');
    await say('sign in', 'AUTH PLAIN ' + b64(`\0${user}\0${pass}`), '235');
    await say('from', `MAIL FROM:<${user}>`, '250'); await say('to', `RCPT TO:<${to}>`, '250'); await say('data', 'DATA', '354');
    const edge = 'fz' + crypto.randomUUID().replaceAll('-', ''), part = (type, body) => `--${edge}\r\nContent-Type: ${type}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${lines(body)}\r\n`;
    await say('message', `From: Funzone <${user}>\r\nTo: <${to}>\r\nSubject: ${subject}\r\nDate: ${new Date().toUTCString().replace('GMT', '+0000')}\r\nMessage-ID: <${crypto.randomUUID()}@funzone.njuregroup.in>\r\nMIME-Version: 1.0\r\nContent-Type: multipart/alternative; boundary="${edge}"\r\n\r\n${part('text/plain', text)}${part('text/html', html)}--${edge}--\r\n.`, '250');
    await writer.write(enc.encode('QUIT\r\n')).catch(() => {});
  };
  try { await Promise.race([talk(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('timed out')), 15000); })]); }
  finally { clearTimeout(timer); socket.close().catch(() => {}); }
}
