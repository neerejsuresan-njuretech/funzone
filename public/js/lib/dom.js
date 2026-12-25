// Small helpers for building the page. Text always goes in as text, never as markup.
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') Object.entries(v).forEach(([a, b]) => (a.startsWith('--') ? el.style.setProperty(a, b) : (el.style[a] = b)));
    else if (k === 'class') el.className += ' ' + v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(3).filter((x) => x != null && x !== false));
  return el;
}

const NS = 'http://www.w3.org/2000/svg';
export function s(tag, props, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props || {})) if (v != null) el.setAttribute(k, v);
  el.append(...kids.flat(3).filter((x) => x != null));
  return el;
}

// Our own drawings only (see art.js and ICONS): never pass a player's text here.
export function drawing(markup, box, cls = '') {
  const el = s('svg', { viewBox: box, class: cls, 'aria-hidden': 'true' });
  el.innerHTML = markup;
  return el;
}

const line = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
const ICONS = {
  back: line('M15 5l-7 7 7 7'),
  help: line('M9 9a3 3 0 1 1 4.4 2.7c-1 .6-1.4 1.1-1.4 2.3') + '<circle cx="12" cy="18" r="1.7" fill="currentColor"/>',
  sound: line('M4 10v4h3l5 4V6L7 10zM16 9.5a4 4 0 0 1 0 5M18.5 7a8 8 0 0 1 0 10'),
  mute: line('M4 10v4h3l5 4V6L7 10zM16 10l5 5M21 10l-5 5'),
  undo: line('M8 5L4 9l4 4M4 9h9a6 6 0 0 1 0 12h-2'),
  redo: line('M20 5v5h-5M19.5 10A8 8 0 1 0 20 14'),
  bulb: line('M9 17h6M10 20h4M12 3a6 6 0 0 0-3.6 10.8c.4.3.6.8.6 1.2h6c0-.4.2-.9.6-1.2A6 6 0 0 0 12 3z'),
  pen: line('M5 19l1-4L16 5l3 3L9 18z'),
  erase: line('M8 18l-4-4 9-9 6 6-7 7zM8 18h12'),
  flag: line('M6 21V4h11l-2.5 4L17 12H6'),
  dig: line('M14 4l6 6M17 7L9 15M4 20l3-7 4 4z'),
  cross: line('M6 6l12 12M18 6L6 18'),
  fill: '<rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor"/>',
  share: line('M12 15V4M8 7.5L12 4l4 3.5M5 13v6h14v-6'),
  copy: line('M9 9h10v11H9zM5 15V4h10'),
  users: line('M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 19c.4-3.2 2.6-5 5.500-5s5.100 1.800 5.500 5M16 11a2.600 2.600 0 1 0 0-5.200M16.500 14c2.600.2 4.400 1.900 4.900 5'),
  play: '<path d="M7 4.500v15a1 1 0 0 0 1.500.86l12-7.500a1 1 0 0 0 0-1.720l-12-7.500A1 1 0 0 0 7 4.500z" fill="currentColor"/>',
  up: line('M12 19V6M6 11.500L12 5.500l6 6'), down: line('M12 5v13M6 12.500l6 6 6-6'), left: line('M19 12H6M11.500 6l-6 6 6 6'), right: line('M5 12h13M12.500 6l6 6-6 6'),
};
export const icon = (name) => drawing(ICONS[name], '0 0 24 24', 'icon');

export function button(label, onclick, opts = {}) {
  return h('button' + (opts.cls ? '.' + opts.cls : ''), { type: 'button', onclick, disabled: !!opts.off, 'aria-label': opts.aria, title: opts.aria, 'aria-pressed': opts.on == null ? null : String(!!opts.on) }, opts.icon && icon(opts.icon), label && h('span', null, label));
}

let toastTimer;
export function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text; t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
}

export function dialog(title, ...body) {
  const d = h('dialog', { onclose: () => d.remove(), onclick: (e) => { if (e.target === d) d.close(); } }, h('div.box', null, h('h2', null, title), ...body));
  document.body.append(d);
  d.showModal();
  return d;
}

export const clock = (ms) => { const t = Math.floor(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const css = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();

// A canvas that stays sharp on any screen and is drawn in its own fixed units.
export function canvas(w, h2, cls = 'stage') {
  const el = h('canvas.' + cls, { style: { aspectRatio: `${w} / ${h2}`, '--ar': w / h2 } }), ctx = el.getContext('2d');
  const fit = () => { const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return; el.width = Math.round(r.width * d); el.height = Math.round(r.width * d * h2 / w); ctx.setTransform(el.width / w, 0, 0, el.width / w, 0, 0); };
  const ro = new ResizeObserver(fit); ro.observe(el);
  const at = (e) => { const r = el.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h2 }; };
  return { el, ctx, at, stop: () => ro.disconnect() };
}

// Calls draw(dt) every frame until stopped. dt is in 1/60 s steps, never more than 4.
export function frames(draw) {
  let id, last = performance.now(), on = true;
  const go = (t) => { if (!on) return; const dt = Math.min(4, (t - last) / (1000 / 60)); last = t; draw(dt, t); id = requestAnimationFrame(go); };
  id = requestAnimationFrame(go);
  return () => { on = false; cancelAnimationFrame(id); };
}
