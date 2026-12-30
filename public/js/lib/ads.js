// Google AdSense units. They only go on the home page and on a game's own page. Google does not allow them on game
// screens or between levels, and close to buttons they get tapped by mistake.
import { h } from './dom.js';
const UNIT = { feed: { 'data-ad-format': 'fluid', 'data-ad-layout-key': '-7r+f0-1i-42+d5', 'data-ad-slot': '2379676629' }, article: { 'data-ad-layout': 'in-article', 'data-ad-format': 'fluid', 'data-ad-slot': '4705834941' } };
export function ad(kind) {
  const ins = h('ins.adsbygoogle', { style: { display: 'block', textAlign: 'center' }, 'data-ad-client': 'ca-pub-4218246922780517', ...UNIT[kind] }), box = h('aside.ad', { 'aria-label': 'Advertisement' }, h('small', null, 'Advertisement'), ins);
  if (location.hostname !== 'funzone.njuregroup.in') return box;
  // Asked for only when it is about to be seen, and only once.
  const see = new IntersectionObserver((l) => { if (!l.some((e) => e.isIntersecting)) return; see.disconnect(); setTimeout(() => { if (box.isConnected && ins.offsetWidth) try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* blocked by the browser */ } }, 700); }, { rootMargin: '250px' });
  see.observe(box); new MutationObserver(() => { box.classList.toggle('on', ins.dataset.adStatus === 'filled'); box.hidden = ins.dataset.adStatus === 'unfilled'; }).observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
  return box;
}
