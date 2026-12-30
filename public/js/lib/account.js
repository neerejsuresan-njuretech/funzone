// Signing in, and keeping this device and the player's account in step.
import { h, button, dialog, toast } from './dom.js';
import { get, set, onChange, keys } from './store.js';
import { clean, join } from '../logic/progress.js';

let user = null, ready = false, timer, busy = null, again = false, status = '';
const dirty = new Set();
export const account = () => user;
export const signInReady = () => ready;
const call = async (path, body, extra) => {
  const r = await fetch('api/' + path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), ...extra }), out = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(out.error || 'Something went wrong. Try again.'), { status: r.status });
  return out;
};
const changed = () => dispatchEvent(new Event('fz-account'));
const local = () => clean({ best: get('best', {}), stages: get('stages', {}), daily: get('daily', {}), badges: get('badges', {}) });
const wipe = () => keys().filter((k) => /^(run-|setup-|best$|stages$|daily$|badges$|name$|times$|race$|owner$)/.test(k)).forEach((k) => set(k, null, true));

// Every saved game carries the time it last changed, so the newest copy wins.
onChange((key) => {
  const run = key.startsWith('run-') ? key.slice(4) : null;
  if (run || key === 'name') { set('times', { ...get('times', {}), [run || 'name']: Date.now() }, true); }
  if (!run && !['name', 'best', 'stages', 'daily', 'badges'].includes(key)) return;
  if (run) dirty.add(run);
  if (user) { clearTimeout(timer); timer = setTimeout(sync, 2500); }
});

function payload(all) {
  const times = get('times', {}), runs = {};
  for (const id of all ? Object.keys(times).filter((k) => k !== 'name') : dirty) runs[id] = { t: times[id] || 1, v: get('run-' + id) };
  return { ...local(), runs, have: Object.fromEntries(Object.entries(times).filter(([k]) => k !== 'name')), name: get('name') ? { v: get('name'), t: times.name || 1 } : undefined };
}
export async function sync(all) {
  if (!user) return; if (busy) { again = true; return busy; }
  clearTimeout(timer);
  const sent = [...dirty], who = user.id; dirty.clear();
  busy = (async () => {
    try {
      const r = await call('sync', payload(all === true)); if (user?.id !== who) return;
      const before = JSON.stringify([get('best'), get('stages'), get('daily'), get('name'), get('badges')]), now = join(clean(r), local()), times = { ...get('times', {}) }; let news = false;
      for (const k of ['best', 'stages', 'daily', 'badges']) set(k, now[k], true);
      if (r.name && r.name.t >= (times.name || 0)) { set('name', r.name.v, true); times.name = r.name.t; }
      for (const [id, q] of Object.entries(r.runs)) { if (location.hash.startsWith(`#${id}-play`) || q.t <= (times[id] || 0)) continue; set('run-' + id, q.v, true); times[id] = q.t; news = true; }
      set('times', times, true); status = 'All saved';
      if (news || before !== JSON.stringify([get('best'), get('stages'), get('daily'), get('name'), get('badges')])) changed();
    } catch (e) {
      sent.forEach((id) => dirty.add(id)); status = 'Not saved yet. It will try again by itself.';
      if (e.status === 401) { user = null; toast('You are signed out. Sign in again to keep saving.'); changed(); } else timer = setTimeout(sync, 20000);
    } finally { busy = null; if (again) { again = false; sync(); } }
  })();
  return busy;
}
async function enter(u) {
  if (get('owner') && get('owner') !== u.id) wipe(); // progress left by someone else's account stays out of this one
  user = u; set('owner', u.id, true); changed(); await sync(true); changed();
}
export async function wake() {
  try { const r = await call('auth/me'); ready = r.ready === true; if (r.user) await enter(r.user); else changed(); } catch { ready = false; }
}
document.addEventListener('visibilitychange', () => {
  if (!user) return;
  if (document.visibilityState === 'visible') sync(); else if (dirty.size) { const body = JSON.stringify(payload()); if (body.length < 60000) fetch('api/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {}); }
});
addEventListener('online', () => sync());

/* ---------- Windows ---------- */
export function signIn() {
  const err = h('p.err', { role: 'alert' }), form = h('form'), d = dialog('Sign in to Funzone', form);
  const act = (b, f) => async (e) => { e.preventDefault(); if (b.disabled) return; b.disabled = true; err.textContent = ''; try { await f(); } catch (x) { err.textContent = x instanceof TypeError ? 'No connection. Check your internet and try again.' : x.message; } b.disabled = false; };
  const askEmail = (was = '') => {
    const box = h('input', { id: 'email', type: 'email', name: 'email', autocomplete: 'email', inputmode: 'email', required: true, maxlength: '254', placeholder: 'you@example.com', value: was }), b = h('button.main', { type: 'submit' }, 'Email me a code');
    form.replaceChildren(h('p', null, 'Your scores, levels and saved games then follow you to any phone or computer. There is no password.'), h('label.field', { for: 'email' }, h('span.lab', null, 'Your email'), box), err, b); box.focus();
    form.onsubmit = act(b, async () => { const email = box.value.trim(), { ticket } = await call('auth/start', { email }); askCode(email, ticket); });
  };
  const askCode = (email, ticket) => {
    const box = h('input.codebox', { id: 'otp', name: 'otp', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '7', required: true, placeholder: '000000' }), b = h('button.main', { type: 'submit' }, 'Sign in');
    const more = button('Send a new code', act({ disabled: false }, async () => { ticket = (await call('auth/start', { email })).ticket; box.value = ''; toast('A new code is on its way.'); }), { cls: 'link' });
    form.replaceChildren(h('p', null, `We sent a 6-digit code to ${email}. Check spam if you cannot see it.`), h('label.field', { for: 'otp' }, h('span.lab', null, 'Code from the email'), box), err, b, h('div.pairs', null, more, button('Change email', () => { err.textContent = ''; askEmail(email); }, { cls: 'link' }))); box.focus();
    const go = act(b, async () => { const r = await call('auth/verify', { email, ticket, code: box.value, name: get('name', '') }); d.close(); await enter(r.user); toast('Signed in. Your progress is saved.'); });
    form.onsubmit = go; box.oninput = () => { box.value = box.value.replace(/\D/g, '').slice(0, 6); if (box.value.length === 6) form.requestSubmit(); };
  };
  askEmail();
}
export function accountBox(rename) {
  const levels = Object.values(get('stages', {})).reduce((n, l) => n + Object.keys(l).length, 0), state = h('p.small', { role: 'status' }, status || 'Saving');
  const leave = async () => { await sync(); if (dirty.size && status !== 'All saved') { state.textContent = 'Some games are not saved yet. Connect to the internet first.'; return; } await call('auth/logout', {}).catch(() => {}); user = null; status = ''; wipe(); d.close(); toast('Signed out. This device is clear.'); changed(); };
  const erase = () => { const q = dialog('Delete your account?', h('p', null, 'This erases your email, scores, levels and saved games from Funzone for good. It cannot be undone.'), h('div.actions', null, button('Delete for good', async () => { try { await call('auth/delete', {}); user = null; status = ''; wipe(); q.close(); toast('Your account is deleted.'); changed(); } catch (e) { toast(e.message); } }, { cls: 'plain' }), button('Keep it', () => q.close(), { cls: 'main' }))); d.close(); };
  const d = dialog(get('name') || 'Your account', h('p', null, user.email), h('p', null, `${levels} ${levels === 1 ? 'level' : 'levels'} done`), state, h('div.actions', null, button('Change name', () => { d.close(); rename(); }, { cls: 'main' }), button('Sign out', leave, { cls: 'plain' })), button('Delete my account', erase, { cls: 'link' }));
  sync().then(() => { state.textContent = status; });
}
