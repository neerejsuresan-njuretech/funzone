// Short made-in-the-browser sounds. Nothing to download, and off with one tap.
import { get, set } from './store.js';
let ac, on = get('sound', true);
const SOUNDS = {
  tap: [[420, 0.05, 'triangle', 0.12]],
  slide: [[260, 0.06, 'triangle', 0.14]],
  good: [[520, 0.08, 'triangle', 0.16], [780, 0.12, 'triangle', 0.16, 0.07]],
  bad: [[170, 0.16, 'square', 0.06]],
  pop: [[640, 0.05, 'sine', 0.2]],
  cut: [[900, 0.05, 'sawtooth', 0.05], [420, 0.08, 'sawtooth', 0.05, 0.03]],
  hit: [[130, 0.1, 'square', 0.12], [70, 0.16, 'sine', 0.3]],
  guard: [[300, 0.06, 'square', 0.06]],
  boom: [[80, 0.3, 'sawtooth', 0.16]],
  win: [[523, 0.12, 'triangle', 0.18], [659, 0.12, 'triangle', 0.18, 0.11], [784, 0.12, 'triangle', 0.18, 0.22], [1046, 0.3, 'triangle', 0.18, 0.33]],
  lose: [[330, 0.16, 'triangle', 0.16], [247, 0.3, 'triangle', 0.16, 0.15]],
  go: [[880, 0.25, 'triangle', 0.16]],
};
export function sfx(name) {
  if (!on || !SOUNDS[name]) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    for (const [f, len, type, vol, wait = 0] of SOUNDS[name]) {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    }
  } catch { /* no sound on this device */ }
}
export const soundOn = () => on;
export const toggleSound = () => { on = !on; set('sound', on); if (on) sfx('good'); return on; };
export const buzz = (ms) => { try { if (on) navigator.vibrate?.(ms); } catch { /* not supported */ } };
