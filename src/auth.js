// Sign-in by email: ask for a code, type it in, and stay signed in with a cookie that page scripts cannot read.
import { hash } from './account.js';
import { gmail } from './gmail.js';

const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
const EMAIL = /^[^\s@<>"',;:()[\]\\]{1,64}@[a-z0-9](?:[a-z0-9.-]{0,180}[a-z0-9])?\.[a-z]{2,24}$/;
export const canMail = (env) => !!((env.GMAIL_USER && env.GMAIL_APP_PASSWORD) || env.RESEND_API_KEY || env.EMAIL);
const cookieName = (url) => (url.protocol === 'https:' ? '__Host-fz' : 'fz');
const cookie = (url, value, age) => `${cookieName(url)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${url.protocol === 'https:' ? '; Secure' : ''}`;
function session(request, url, env) {
  const m = new RegExp(`(?:^|; )${cookieName(url)}=([0-9a-f]{64})\\.([0-9a-f]{64})(?:;|$)`).exec(request.headers.get('Cookie') || '');
  return m && { id: m[1], key: m[2], box: env.ACCOUNTS.getByName(m[1]) };
}
async function mail(env, to, code) {
  const from = env.MAIL_FROM || 'Funzone <login@njuregroup.in>', subject = `${code} is your Funzone code`;
  const text = `Your Funzone sign-in code is ${code}\n\nIt works for 10 minutes. If you did not ask for it, you can ignore this email.\n\nFunzone, by Njure Entertainments\nhttps://funzone.njuregroup.in`;
  const html = `<div style="background:#ffc527;padding:32px 16px;font-family:Arial,sans-serif;color:#241a3d"><div style="max-width:420px;margin:0 auto;background:#ffffff;border-radius:20px;padding:28px 24px"><p style="font-size:22px;font-weight:bold;margin:0 0 14px">Your Funzone code</p><p style="font-size:40px;font-weight:bold;letter-spacing:8px;margin:0 0 14px">${code}</p><p style="font-size:16px;line-height:1.5;margin:0">Type it into the page where you asked for it. It works for 10 minutes.</p><p style="font-size:14px;line-height:1.5;color:#665b80;margin:18px 0 0">If you did not ask for this, you can ignore this email.</p></div></div>`;
  // Our own address first. If that service is down or out of emails for the day, Gmail takes over.
  if (env.RESEND_API_KEY) {
    try {
      const r = await fetch(env.RESEND_URL || 'https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, text, html }) });
      if (r.ok) return true; console.error('Email service answered', r.status); // never log the address or the code
    } catch (e) { console.error('Email service failed', e?.name); }
  }
  if (env.GMAIL_USER && env.GMAIL_APP_PASSWORD) { try { await gmail(env, { to, subject, text, html }); return true; } catch (e) { console.error('Gmail sending failed at', e?.message); return false; } }
  if (!env.EMAIL) return false;
  try { const m = /^(.*?)\s*<(.+)>$/.exec(from); await env.EMAIL.send({ from: m ? { email: m[2], name: m[1] } : from, to, subject, text, html }); return true; } catch (e) { console.error('Email sending failed', e?.code); return false; }
}

export async function auth(request, env, url, action) {
  const me = session(request, url, env);
  if (action === 'me' && request.method === 'GET') { const card = me && (await me.box.me(me.key)); return json({ ready: canMail(env), user: card ? { ...card, id: me.id } : null }); }
  if (request.method !== 'POST') return json({ error: 'Not found' }, 404);
  if (action === 'sync') {
    if (!me) return json({ error: 'Signed out' }, 401);
    const raw = await request.text(); if (raw.length > 1_500_000) return json({ error: 'Too much to save at once' }, 413);
    let body; try { body = JSON.parse(raw); } catch { return json({ error: 'Bad request' }, 400); }
    const out = body && typeof body === 'object' ? await me.box.sync(me.key, body) : null;
    return out ? json(out) : json({ error: 'Signed out' }, 401);
  }
  if (action === 'logout') { if (me) await me.box.logout(me.key); return json({ ok: true }, 200, { 'set-cookie': cookie(url, '', 0) }); }
  if (action === 'delete') { if (!me || !(await me.box.remove(me.key))) return json({ error: 'Sign in first.' }, 401); return json({ ok: true }, 200, { 'set-cookie': cookie(url, '', 0) }); }

  if (action !== 'start' && action !== 'verify') return json({ error: 'Not found' }, 404);
  if (env.SIGN_INS && !(await env.SIGN_INS.limit({ key: `${action}:${request.headers.get('CF-Connecting-IP') || 'local'}` })).success) return json({ error: 'Too many tries. Wait a minute, then try again.' }, 429);
  const body = await request.json().catch(() => null), email = String(body?.email || '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email) || email.includes('..')) return json({ error: 'Check the email address and try again.' }, 400);
  const id = await hash('funzone:' + email), box = env.ACCOUNTS.getByName(id);
  if (action === 'start') {
    if (!canMail(env)) return json({ error: 'Sign-in is not switched on yet.' }, 503);
    const r = await box.start(email);
    if (r.wait) return json({ error: r.wait > 60 ? `Too many codes for this address. Try again in ${Math.ceil(r.wait / 60)} minutes.` : `Wait ${r.wait} seconds before asking for another code.` }, 429);
    return (await mail(env, email, r.code)) ? json({ ticket: r.ticket }) : json({ error: 'The email could not be sent. Try again in a minute.' }, 502);
  }
  const code = String(body.code || '').replace(/\D/g, ''), ticket = String(body.ticket || '');
  if (code.length !== 6 || !/^[0-9a-f]{64}$/.test(ticket)) return json({ error: 'The code has 6 digits.' }, 400);
  const { key, error, ...card } = await box.verify(ticket, code, body.name);
  return error ? json({ error }, 400) : json({ user: { ...card, id } }, 200, { 'set-cookie': cookie(url, `${id}.${key}`, 180 * 86400) });
}
