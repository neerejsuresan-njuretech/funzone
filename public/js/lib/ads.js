// Ad spaces. They sit in the page between sections, never over a game, and keep a fixed height so nothing moves.
// UNITS are the AdSense units, one for each kind of space. On phones the grid would be several screens tall, so its space takes the page unit. If Google has no ad, Njure Group's own sites show.
// `slot` is the display unit for the still ads beside a game.
export const CLIENT = 'ca-pub-4218246922780517', slot = '2123903630';
const UNITS = { page: { adSlot: '9256288193', fullWidthResponsive: 'false' }, article: { adLayout: 'in-article', adFormat: 'fluid', adSlot: '4705834941' }, feed: { adFormat: 'fluid', adLayoutKey: '-7r+f0-1i-42+d5', adSlot: '2379676629' }, grid: { adFormat: 'autorelaxed', adSlot: '6658667133' } };
const real = () => location.hostname === 'funzone.njuregroup.in' && window.top === window.self; // never ask Google for ads while testing
const HOUSE = [
  ['Ludo with friends', 'Open a table, send the link and roll.', 'https://ludo.njuregroup.in/', 'Play Ludo'],
  ['Kadalas', 'Free PDF and photo tools. Your files stay on your device.', 'https://kadalas.njuregroup.in/', 'Open Kadalas'],
  ['Kurukku', 'Make a long link short, with its own name and QR code.', 'https://kurukku.njuregroup.in/', 'Shorten a link'],
];
let turn = Math.floor(Math.random() * HOUSE.length);
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function house(box) {
  const [name, text, href, go] = HOUSE[turn++ % HOUSE.length];
  box.replaceChildren(el('small', { textContent: 'From Njure Group' }), el('a', { href, target: '_blank', rel: 'noopener' }, el('span', {}, el('b', { textContent: name }), text), el('em', { textContent: go })));
}
function google(box, kind = { adSlot: slot, fullWidthResponsive: 'false' }) {
  if (!box.isConnected) return;
  const ins = el('ins', { className: 'adsbygoogle' }); ins.style.textAlign = 'center'; if (kind === UNITS.page) ins.style.height = innerWidth < 760 ? '280px' : '250px'; Object.assign(ins.dataset, { adClient: CLIENT, ...kind });
  box.replaceChildren(el('small', { textContent: 'Advertisement' }), ins);
  const back = () => { watch.disconnect(); if (box.contains(ins)) house(box); };
  const watch = new MutationObserver(() => { if (ins.dataset.adStatus === 'unfilled') back(); }); watch.observe(ins, { attributes: true });
  setTimeout(() => { if (!ins.dataset.adStatus && !ins.firstElementChild) back(); }, 8000); // the ad script was blocked or did not answer
  try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { back(); }
}
const near = 'IntersectionObserver' in window ? new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting) { near.unobserve(x.target); setTimeout(google, 500, x.target, UNITS[x.target.dataset.kind === 'grid' && innerWidth < 760 ? 'page' : x.target.dataset.kind] || UNITS.page); } }), { rootMargin: '200px' }) : null;
export function fill(box) {
  if (near && real()) { box.classList.add('live'); near.observe(box); } else house(box);
  return box;
}
export const adSpace = (kind = 'page') => { const b = el('aside', { className: 'adspace', ariaLabel: 'Advertisement' }); b.dataset.kind = kind; return fill(b); };

/* ---------- While a puzzle or board game is open ----------
   Still ads in empty parts of the screen: beside the game on a wide screen, or under it on a tall one. Always 150 px or more from
   the game, as Google asks, and left out when there is no such room. Real-time and arcade games, and online rooms, have none. */
const GAP = 150;
export function besideGame(app, main) {
  let boxes = [], width = 0;
  const clear = () => { boxes.forEach((b) => b.remove()); boxes = []; };
  const place = () => {
    clear(); width = innerWidth;
    const parts = [...main.querySelectorAll('*'), ...app.querySelectorAll('.top *, .note')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
    if (!parts.length || !main.isConnected) return;
    const left = Math.min(...parts.map((r) => r.left)), right = Math.max(...parts.map((r) => r.right)), low = Math.max(...parts.map((r) => r.bottom)), top = app.querySelector('.bar').getBoundingClientRect().bottom + 24, tall = Math.min(600, innerHeight - top - 40);
    const put = (style, live) => { const b = el('aside', { className: 'adspace beside', ariaLabel: 'Advertisement' }); Object.assign(b.style, style); b.style.setProperty('--h', live + 'px'); app.append(b); boxes.push(b); if (slot && real()) google(b); else house(b); };
    if (Math.min(left, innerWidth - right) >= GAP + 176 && tall >= 400) { put({ left: '12px', top: top + 'px', width: '160px' }, tall); put({ right: '12px', top: top + 'px', width: '160px' }, tall); }
    else if (innerHeight - low >= GAP + 130 && innerWidth >= 336) put({ left: `calc(50% - 160px)`, bottom: '6px', width: '320px' }, 100);
  };
  const wait = setTimeout(place, 600), resized = () => { if (innerWidth !== width) clear(); }; // a turned phone or resized window: take the ads away rather than let them touch the game
  addEventListener('resize', resized);
  return () => { clearTimeout(wait); removeEventListener('resize', resized); clear(); };
}

/* ---------- Watch an ad for a reward ----------
   Off until Google approves this account for H5 Games Ads (developers.google.com/ad-placement/docs/signup). Then set `rewards` to true.
   The button only appears when an ad is ready, the player always chooses, and the reward comes only after the ad was watched. */
export const rewards = false;
let ready = false;
export function rewardButton(name, make, grant) {
  if (!rewards || window.top !== window.self) return null;
  const ask = (o) => (window.adsbygoogle = window.adsbygoogle || []).push(o);
  if (!ready) { ready = true; ask({ preloadAdBreaks: 'on' }); }
  const b = make(); b.hidden = true;
  ask({ type: 'reward', name, beforeReward(show) { b.hidden = false; b.onclick = () => { b.hidden = true; show(); }; }, beforeAd() {}, afterAd() {}, adDismissed() {}, adViewed: grant, adBreakDone() { b.hidden = true; } });
  return b;
}
