// The creatures of the Evolution games, from a single cell to an astronaut. Each is drawn about 40 units wide, facing right.
const K = '#241a3d', W = '#fff', R = '#f0442f', Y = '#ffc21f', O = '#ff8a3c';
export const KIN = ['Cell', 'Jellyfish', 'Snail', 'Fish', 'Frog', 'Turtle', 'Dinosaur', 'Bird', 'Elephant', 'Monkey', 'Cave person', 'Astronaut', 'Robot', 'Flying saucer'];
// The bubble behind each one, so every step is easy to tell apart.
export const TINT = ['#d9f27a', '#ffc2dc', '#ffdf9e', '#9fd8ff', '#c3f0a0', '#8fe0c8', '#ffb48f', '#ffe873', '#c9d0ea', '#f0c79a', '#ffa9a0', '#b9a7f5', '#cfd8dc', '#a6f0ea'];
export const LAST = 11;

export function kit(c) {
  const o = {
    e(x, y, a, b, f, rot = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, 7); c.fill(); return o; },
    r(x, y, w, h, q, f) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, q); c.fill(); return o; },
    l(pts, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? (p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p))); c.stroke(); return o; },
    p(pts, f) { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => (i ? (p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p))); c.closePath(); c.fill(); return o; },
    eye(x, y, q = 3.4) { return o.e(x, y, q, q, W).e(x + q * 0.3, y, q * 0.55, q * 0.55, K); },
    smile(x, y, w = 4) { return o.l([[x - w, y], [x, y + w, x + w, y]], K, 1.8); },
  };
  return o;
}
const DRAW = [
  (o, s) => { for (let i = 0; i < 9; i++) { const a = i * 0.698; o.l([[Math.cos(a) * 14, Math.sin(a) * 13], [Math.cos(a) * (18 + s), Math.sin(a) * (17 + s)]], '#5f9e2f', 2.4); } o.e(0, 0, 15.5, 14.5, '#8ccf45').e(-5, 4, 5, 4.4, '#4f8f27').e(5, 7, 2, 2, '#b8e67f').eye(1, -4).eye(9, -3, 3).smile(6, 3, 3); },
  (o, s) => { [-10, -4, 3, 9].forEach((x, i) => o.l([[x, 2], [x + (i % 2 ? 5 : -5) + s, 9, x + s * 0.7, 18]], '#d9487f', 2.8)); o.p([[-16, 4], [-16, -17, 0, -17], [16, -17, 16, 4], [8, 0, 0, 4], [-8, 0, -16, 4]], '#ff7fae').e(-6, -10, 4, 2.4, '#ffd0e2', -0.5).eye(-1, -4).eye(8, -4).smile(4, 1, 2.6); },
  (o, s) => { o.l([[-16, 13], [-4, 15], [12, 13], [17, 8, 15, 0]], '#e8a86b', 8).l([[13, -2], [11 + s * 0.4, -11]], '#e8a86b', 2.4).l([[17, -2], [19 + s * 0.4, -10]], '#e8a86b', 2.4).e(-3, 0, 13, 12.5, '#a2572e').l([[-3, 0], [2, -3, 1, 3], [-6, 8, -9, 0], [-8, -9, 2, -8]], '#ffd9a0', 2.6).eye(16, 2, 2.6); },
  (o, s) => { o.p([[-9, 0], [-20, -11 + s], [-17, 0], [-20, 11 - s]], '#1d5fc4').p([[-3, -9], [2, -18, 9, -9]], '#1d5fc4').e(3, 0, 16, 11.5, '#3d8bfd').e(5, 5, 11, 5.5, '#b9dcff').p([[-2, 2], [-9, 9 + s, 3, 7]], '#1d5fc4').eye(11, -3, 3.6).l([[14, 5], [11, 6.500, 8.500, 5]], K, 1.8); },
  (o, s) => { o.e(-13, 10 - s * 0.4, 7, 5, '#3f8f35', -0.5).l([[-12, 14], [-18, 16]], '#3f8f35', 4).l([[7, 9], [9, 16], [14, 16]], '#3f8f35', 4).e(0, 4, 16, 11.5, '#62b84b').e(3, 8, 11, 6, '#dff5b8').e(1, -7, 5.4, 5.4, '#62b84b').e(12, -7, 5.4, 5.4, '#62b84b').eye(1, -8, 3.7).eye(12, -8, 3.7).l([[0, 3], [7, 7, 14, 2]], K, 2); },
  (o, s) => { [-9, 6].forEach((x, i) => o.r(x - 3, 7 + (i ? s : -s) * 0.4, 7, 9, 3, '#4f9b72')); o.l([[-15, 6], [-20, 8]], '#4f9b72', 4).e(15, -1, 6, 5.5, '#6cc092').p([[-16, 8], [-15, -13, -1, -13], [12, -13, 12, 8]], '#2f7a4f').l([[-8, 5], [-5, -4], [3, -4], [6, 5]], '#8fd6a0', 2.4).l([[-5, -4], [-7, -9]], '#8fd6a0', 2.4).l([[3, -4], [5, -9]], '#8fd6a0', 2.4).eye(16, -2, 2.6).smile(18, 1.5, 1.8); },
  (o, s) => { o.p([[-6, 0], [-21, 3 + s, -20, 11], [-10, 13, 2, 11]], '#e0633a').r(-6, 8 + s * 0.4, 5.500, 10, 2.500, '#c44f2a').r(3, 8 - s * 0.4, 5.500, 10, 2.500, '#c44f2a').e(-1, 4, 11, 9.500, '#f07a4a').p([[1, 6], [1, -17, 9, -17], [19, -17, 19, -9], [18, -4, 9, -5]], '#f07a4a').e(2, 7, 6, 5.500, '#ffd9b0').l([[7, 3], [11, 5]], '#c44f2a', 2.8); [[-15, 3], [-10, -2], [-5, -6], [0, -12]].forEach(([x, y]) => o.p([[x - 3, y + 3], [x - 2, y - 5], [x + 3, y]], '#8d2f16')); o.eye(11, -12, 3).l([[12, -7], [18, -8]], K, 1.7); },
  (o, s) => { o.l([[-1, 11], [-1, 18], [3, 18]], '#d9761f', 2.4).l([[5, 11], [5, 18], [9, 18]], '#d9761f', 2.4).p([[-10, 2], [-21, -3], [-19, 6]], '#c98a00').e(1, 2, 13.500, 11, Y).e(9, -9, 8, 7.500, Y).p([[15, -12], [22, -8], [15, -5]], '#e0501f').p([[-6, -1], [-14, 10 - s * 1.5, 4, 8]], '#e39b00').p([[6, -16], [5, -21], [11, -16]], '#e0501f').eye(11, -10, 3); },
  (o, s) => { [-12, -4, 4].forEach((x, i) => o.r(x, 6 + (i % 2 ? s : -s) * 0.3, 6.500, 12, 2.500, '#7f89b0')); o.l([[-15, 0], [-19, 7 + s]], '#7f89b0', 2.4).e(-3, 1, 14, 11, '#98a3cc').l([[14, -3], [20, 4, 17, 12], [16, 15, 20, 15]], '#98a3cc', 5).e(10, -5, 9, 8.500, '#a9b3d9').p([[14, 1], [20, 5], [14, 5]], W).e(4, -5, 6, 8, '#7f89b0', 0.2).eye(13, -7, 2.6); },
  (o, s) => { o.l([[-9, 9], [-21, 10, -18, -2], [-16, -7, -13, -3]], '#8a5230', 3).l([[-4, 13], [-6, 18]], '#8a5230', 5).l([[5, 13], [7, 18]], '#8a5230', 5).l([[7, 4], [15, 2 - s]], '#8a5230', 4).e(0, 8, 9, 8.500, '#a5653c').e(1, 9, 5.500, 5.500, '#f3cfa0').e(-9, -6, 4.500, 4.500, '#f3cfa0').e(12, -6, 4.500, 4.500, '#f3cfa0').e(1.500, -7, 11, 10, '#a5653c').e(2.500, -3, 7.500, 6, '#f3cfa0').e(-0.500, -8, 4, 4, '#f3cfa0').e(5.500, -8, 4, 4, '#f3cfa0').e(0, -8, 1.800, 1.800, K).e(5.500, -8, 1.800, 1.800, K).smile(3, -2, 3.500); },
  (o, s) => { o.l([[-4, 12], [-5 - s * 0.5, 18]], '#8a5234', 4.500).l([[4, 12], [5 + s * 0.5, 18]], '#8a5234', 4.500).l([[7, 3], [13, 0]], '#8a5234', 4.500).l([[13, 6], [17, -13]], '#8d6236', 4).e(17, -14, 4.500, 5.500, '#a87a48').p([[-8, 14], [-8, 0], [7, -2], [8, 14], [3, 12], [0, 15], [-4, 12]], O).e(-3, 5, 1.800, 1.800, '#a34a10').e(3, 9, 1.800, 1.800, '#a34a10').e(0, -8, 9.500, 9, '#8a5234').p([[-10, -4], [-13, -20, 1, -18], [12, -18, 9, -10], [2, -14, -6, -10]], K).eye(1, -8, 2.500).eye(7, -8, 2.500).smile(4, -3, 2.800); },
  (o, s) => { o.r(-13, -2, 7, 13, 3, '#8d95b5').l([[-4, 11], [-5 - s * 0.5, 17]], '#dfe5f5', 6).l([[4, 11], [5 + s * 0.5, 17]], '#dfe5f5', 6).l([[7, 4], [14, 0 - s]], '#dfe5f5', 5).r(-8, -1, 16, 14, 5, W).r(-3, 4, 8, 4, 1.500, R).e(1, -9, 11.500, 10.500, W).e(4, -9, 8, 7.500, '#2b2a5c').e(2, -12, 2.600, 1.600, '#8fb6ff', -0.5).e(6, -8, 1.600, 1.600, Y).l([[-6, -18], [-8, -22]], '#8d95b5', 2).e(-8, -22, 2, 2, R); },
  (o, s) => { o.r(-10, 9 + s * 0.3, 7, 9, 2, '#546072').r(3, 9 - s * 0.3, 7, 9, 2, '#546072').r(-13, -5, 26, 17, 4, '#8fa3b8').r(-8, 0, 16, 7, 2, '#33405a').e(-4, 3.500, 1.800, 1.800, R).e(1, 3.500, 1.800, 1.800, Y).l([[13, 0], [19, 4 + s]], '#546072', 5).r(-8, -17, 17, 11, 3, '#b5c4d4').r(-4, -14, 13, 5, 2, '#1f2a40').e(5, -11.500, 1.900, 1.900, '#6ff0e0').e(0, -11.500, 1.900, 1.900, '#6ff0e0'); },
  (o, s) => { o.e(1, -5 + s * 0.4, 9, 9, '#b8f5ff').e(2, -5 + s * 0.4, 5, 5.500, '#6cc04a').e(0.500, -6 + s * 0.4, 1.500, 2, K).e(5, -6 + s * 0.4, 1.500, 2, K).e(0, 3 + s * 0.4, 20, 7, '#7a4fe0').e(0, 1 + s * 0.4, 14, 3.500, '#a98bf5'); [-12, -4, 4, 12].forEach((x) => o.e(x, 5 + s * 0.4, 1.900, 1.900, Y)); },
];
// t moves arms, tails and fins; flip faces left.
export function creature(c, k, x, y, size, { t = 0, flip = false, bubble = false, turn = 0 } = {}) {
  c.save(); c.translate(x, y);
  if (bubble) { c.fillStyle = TINT[k]; c.beginPath(); c.arc(0, 0, size, 0, 7); c.fill(); c.strokeStyle = 'rgba(36,26,61,.28)'; c.lineWidth = Math.max(1.5, size * 0.06); c.beginPath(); c.arc(0, 0, size - c.lineWidth / 2, 0, 7); c.stroke(); }
  if (turn) c.rotate(turn); const q = (size / 22) * (bubble ? 0.76 : 1); c.scale(flip ? -q : q, q); DRAW[k](kit(c), Math.sin(t * 0.16) * 2.4); c.restore();
}
// A small picture for buttons.
export function badge(k, px = 44, flip) { const el = document.createElement('canvas'), d = Math.min(3, devicePixelRatio || 1); el.width = el.height = px * d; el.style.width = el.style.height = px + 'px'; el.setAttribute('aria-hidden', 'true'); const c = el.getContext('2d'); c.scale(d, d); creature(c, k, px / 2, px / 2, px / 2 - 2, { flip }); return el; }
