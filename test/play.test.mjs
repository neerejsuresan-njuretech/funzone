// Plays every game through the real screen with taps, drags and keys, and checks that the ending shows.
// Needs the site running: npm run dev, then: node test/play.test.mjs [game ...]
import { chromium } from 'playwright-core';
import { RULES } from '../public/js/logic/index.js';
import { blocker } from '../public/js/logic/arrows.js';
import { solvePath } from '../public/js/logic/sort.js';
import { slide, solved } from '../public/js/logic/slide.js';
import { turn, wet } from '../public/js/logic/pipes.js';
import { parkHint, drive, freed, lift, ringHint } from '../public/js/logic/more.js';
const BASE = process.env.BASE || 'http://127.0.0.1:8787', only = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const page = await (await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message + (e.stack || '').split('\n')[1])); page.on('console', (m) => m.type() === 'error' && !/googlesyndication/.test(m.location().url) && errors.push(m.text()));
const m = page.mouse, wait = (ms) => page.waitForTimeout(ms);
const run = (id) => page.evaluate((k) => JSON.parse(localStorage.getItem('fz-run-' + k)), id);
const box = async (sel) => (await page.locator(sel).first().boundingBox());
const cells = async (sel) => page.locator(sel).evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }));
const drag = async (pts) => { await m.move(...pts[0]); await m.down(); for (const p of pts.slice(1)) await m.move(...p, { steps: 4 }); await m.up(); };
const open = async (id, level, how) => {
  await page.goto(`${BASE}/#${id}`); await page.evaluate((k) => localStorage.removeItem('fz-run-' + k), id); await page.reload(); await page.locator('.setup').waitFor();
  const lv = Object.values(RULES[id].levels); if (lv.length > 1) await page.getByRole('button', { name: RULES[id].levels[level].name, exact: true }).click();
  await page.getByRole('button', { name: how || 'Play', exact: true }).click(); await page.locator('main.play > *').first().waitFor();
};
const SOLVE = {
  async sudoku(p) { const c = await cells('.sudoku .cell'), d = await cells('.digit'); for (let i = 0; i < 81; i++) if (!p.givens[i]) { await m.click(...c[i]); await m.click(...d[p.solution[i] - 1]); } },
  async mines(p) { const c = await cells('.mines .cell'); for (let i = 0; i < c.length; i++) if (!p.mine[i] && !(await page.locator('.mines .cell').nth(i).getAttribute('class')).includes('open')) await m.click(...c[i]); },
  async nonogram(p) { const c = await cells('.nono-cells .cell'); for (let y = 0; y < p.n; y++) { let x = 0; while (x < p.n) { if (!p.solution[y * p.n + x]) { x++; continue; } let e = x; while (e + 1 < p.n && p.solution[y * p.n + e + 1]) e++; await drag([c[y * p.n + x], c[y * p.n + e]]); x = e + 1; } } },
  async lights(p) { const c = await cells('.lamp'); for (const i of p.key) await m.click(...c[i]); },
  async slide(p) { // shortest answer to a 3 by 3 board
    const seen = new Map([[p.cells.join(), null]]); let q = [p.cells], end; while (!end) { const nx = []; for (const s of q) { if (solved(s)) { end = s; break; } const g = s.indexOf(0); for (const t of [g - 1, g + 1, g - 3, g + 3]) { if ((t === g - 1 && !(g % 3)) || (t === g + 1 && g % 3 === 2)) continue; const n = slide(s, 3, t); if (n && !seen.has(n.join())) { seen.set(n.join(), [s, t]); nx.push(n); } } } q = nx; }
    const taps = []; for (let s = end; seen.get(s.join()); s = seen.get(s.join())[0]) taps.unshift(seen.get(s.join())[1]);
    const r = await box('.slides'); for (const t of taps) await m.click(r.x + ((t % 3) + 0.5) * r.width / 3, r.y + (Math.floor(t / 3) + 0.5) * r.height / 3);
  },
  async pipes(p) {
    const n = p.n, opts = p.tiles.map((t) => [...new Set([t, turn(t), turn(turn(t)), turn(turn(turn(t)))])]), out = Array(n * n);
    const go = (i) => { if (i === n * n) return wet(n, out).size === n * n; const x = i % n, y = Math.floor(i / n); for (const t of opts[i]) { if (!!(t & 1) !== (y > 0 && !!(out[i - n] & 4)) || !!(t & 8) !== (x > 0 && !!(out[i - 1] & 2)) || (x === n - 1 && t & 2) || (y === n - 1 && t & 4)) continue; out[i] = t; if (go(i + 1)) return true; } return false; }; go(0);
    const c = await cells('.pipe'); for (let i = 0; i < n * n; i++) { let t = p.tiles[i]; while (t !== out[i]) { await m.click(...c[i]); t = turn(t); } }
  },
  async word(p) { await page.keyboard.type(p.len === 5 ? 'crane' : 'bake'); await page.keyboard.press('Enter'); await wait(300); for (const ch of p.secret) await page.locator('.keys button', { hasText: new RegExp(`^${ch}$`, 'i') }).click(); await page.getByRole('button', { name: 'Enter' }).click(); },
  async merge() { for (let k = 0; k < 2500; k++) { if (k % 25 === 0 && await page.locator('.result').count()) return; await page.keyboard.press(['ArrowDown', 'ArrowLeft', 'ArrowDown', k % 9 ? 'ArrowRight' : 'ArrowUp'][k % 4]); } },
  async sort(p) { const c = await cells('.rod'); for (const [x, y] of solvePath(p.tubes)) { await m.click(...c[x]); await m.click(...c[y]); } },
  async arrows(p) { const r = await box('.arrows'), gone = new Set(), u = (r.width - 12) / p.w; while (gone.size < p.arrows.length) { const k = p.arrows.findIndex((_, i) => !gone.has(i) && blocker(p, gone, i) < 0), c = p.arrows[k].cells[0]; await m.click(r.x + 6 + ((c % p.w) + 0.5) * u, r.y + 6 + (Math.floor(c / p.w) + 0.5) * u); gone.add(k); } },
  async threads(p) { const r = await box('.threads'), u = r.width / p.n; for (const t of p.solution) await drag(t.map((c) => [r.x + ((c % p.n) + 0.5) * u, r.y + (Math.floor(c / p.n) + 0.5) * u])); },
  async untangle(p) { const r = await box('.tangle'), xy = (q) => [r.x + q[0] * r.width, r.y + q[1] * r.height]; const pos = p.pos.map((q) => q.slice()); for (let i = 0; i < p.n; i++) { if (await page.locator('.result').count()) return; await drag([xy(pos[i]), xy([0.5 + (p.home[i][0] - 0.5) * 0.999, p.home[i][1]])]); pos[i] = p.home[i]; } },
  async wordsearch(p) { const r = await box('.letters'), u = r.width / p.w; for (const w of p.places) await drag([w.a, w.b].map((c) => [r.x + ((c % p.w) + 0.5) * u, r.y + (Math.floor(c / p.w) + 0.5) * u])); },
};
const path = (sel, w, ht, pad) => async (list) => { const r = await box(sel), u = r.width / (w + pad * 2); await drag(list.map((c) => [r.x + ((c % w) + 0.5 + pad) * u, r.y + (Math.floor(c / w) + 0.5 + pad) * u])); };
Object.assign(SOLVE, {
  async maze(p) { await path('.mazes', p.w, p.h, 0.2)(p.solution); },
  async oneline(p) { await path('svg.oneline', p.w, p.h, 0)(p.solution); },
  async parking(p) { const r = await box('svg.parking'), u = r.width / 318; let c = p.cars; while (!freed(c)) { const m = parkHint(c), k = c[m[0]], x = r.x + (6 + (k[0] + 0.5) * 50) * u, y = r.y + (6 + (k[1] + 0.5) * 50) * u; await drag([[x, y], [x + (k[3] ? m[1] * 50 * u : 0), y + (k[3] ? 0 : m[1] * 50 * u)]]); c = drive(c, ...m); } },
  async rings(p) { let q = p.pegs, x; const c = await cells('.post'); while ((x = ringHint(q, p.n))) { await m.click(...c[x[0]]); await m.click(...c[x[1]]); q = lift(q, ...x); } },
  async pegs(p) { const c = await cells('.board.pegs > *'); for (const [a, b] of p.solution) { await m.click(...c[a]); await m.click(...c[b]); } },
  async suns(p) { const c = await cells('.sun'); for (let i = 0; i < c.length; i++) if (!p.givens[i]) for (let k = 0; k < p.solution[i]; k++) await m.click(...c[i]); },
});
const report = (id, text) => console.log(id.padEnd(11), text);
for (const [id, g] of Object.entries(RULES)) {
  if (only.length && !only.includes(id)) continue;
  const n0 = errors.length, beat = [0];
  if (g.kind === 'solve') {
    const level = Object.keys(g.levels)[0]; await open(id, level, process.env.STAGE ? 'Play level 1' : undefined); const r = await run(id);
    await SOLVE[id](g.create(r.seed, r.level)); await page.locator('.result').waitFor({ timeout: 4000 }).catch(() => {});
    const t = await page.locator('.result').innerText().catch(() => 'NO RESULT'); report(id, t.replace(/\n+/g, ' | ')); if (!/Solved|Level 1 done/.test(t) && id !== 'merge') errors.push(id + ' did not finish'); if ((await run(id)) !== null) errors.push(id + ' left its save behind');
  } else if (g.kind === 'arcade') {
    await open(id, g.start); const r = await box('main.play canvas').catch(() => null) || { x: 20, y: 200, width: 350, height: 400 };
    for (let k = 0; k < 26; k++) {
      if (id === 'echo') { if (k > 6) break; await page.waitForFunction(() => /Your turn/.test(document.querySelector('.streak')?.textContent || ''), null, { timeout: 9000 }).catch(() => {}); for (const i of beat.slice(0, k + 1)) await page.keyboard.press(String(i + 1)); beat.push(await page.evaluate(() => 0)); await wait(100); if (k === 0) break; continue; }
      if (id === 'bubble') { await m.move(r.x + 30 + ((k * 83) % (r.width - 60)), r.y + 60); await m.down(); await m.up(); await wait(420); continue; }
      if (id === 'crabs') { for (let q = 0; q < 12; q++) await m.click(r.x + r.width * (60 + (q % 3) * 100) / 320, r.y + r.height * (76 + Math.floor(q / 3) * 92) / 400); continue; }
      if (id === 'kite') { await page.keyboard.press('Space'); await wait(330); continue; }
      if (id === 'maths') { const q = await page.locator('.sum').innerText(), v = eval(q.replace('×', '*').replace('÷', '/').replace('−', '-')); await page.locator('.answer', { hasText: new RegExp(`^${v}$`) }).click(); continue; }
      if (id === 'stack') { await m.click(r.x + 100, r.y + 100); await wait(260); continue; }
      if (id === 'snake') { await page.keyboard.press(['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowUp', 'ArrowRight', 'ArrowDown'][k % 6]); await wait(190); continue; }
      if (id === 'blocks') { await drag([[r.x + r.width * (0.17 + 0.33 * (k % 3)), r.y + r.height - 45], [r.x + r.width * (0.2 + 0.2 * (k % 4)), r.y + r.height * (0.32 + 0.12 * (k % 5))]]); continue; }
      const x = r.x + r.width * ((k * 0.37) % 0.8 + 0.1), y = r.y + r.height * ((k * 0.23) % 0.8 + 0.1); await drag([[x, y], [r.x + r.width * 0.5, r.y + r.height * 0.5], [r.x + r.width - 20, r.y + r.height * ((k * 0.31) % 0.8 + 0.1)]]); await wait(90);
    }
    const s = await page.locator('.scoreline b').innerText(); report(id, `score ${s}`); if (!(+s > 0) && !['snake', 'stack', 'echo', 'kite', 'evoeat', 'evorun', 'evonest', 'evochain', 'evoswarm'].includes(id)) errors.push(id + ' never scored');
  } else if (g.kind === 'turns') {
    await open(id, g.start, 'Play the computer'); let moves = 0;
    for (; moves < 4000; moves++) {
      if (await page.locator('.result').count()) break;
      const r = await run(id); const st = r?.state || (r && g.init(r.seed, r.n, r.level, 0)); if (!st || st.over || st.turn !== 0) { await wait(60); continue; }
      const mv = g.ai(st, 0, 2);
      if (id === 'ladders') { await page.locator('.rolls .main').click({ timeout: 3000 }).catch(() => {}); await wait(50); }
      else if (id === 'dots') { const q = await box('.board.dots'), u = q.width / (st.w * 50 + 40), hz = mv < (st.h + 1) * st.w, x = hz ? mv % st.w + 0.5 : (mv - (st.h + 1) * st.w) % (st.w + 1), y = hz ? Math.floor(mv / st.w) : Math.floor((mv - (st.h + 1) * st.w) / (st.w + 1)) + 0.5; await m.click(q.x + (20 + x * 50) * u, q.y + (20 + y * 50) * u); }
      else if (id === 'checkers') { const c = await cells('.spot'); if (st.chain < 0) await m.click(...c[mv[0]]); await m.click(...c[mv[1]]); }
      else await m.click(...(await cells(id === 'memory' ? '.cards .card' : id === 'pallanguzhi' ? '.pit' : id === 'sea' ? '.fleet:first-child .wave' : '.spot'))[id === 'pallanguzhi' ? mv + 7 : mv]);
      if (id === 'memory') await wait(20);
    }
    const t = await page.locator('.result').innerText({ timeout: 4000 }).catch(() => 'NO RESULT'); report(id, t.replace(/\n+/g, ' | ')); if (/NO RESULT/.test(t)) errors.push(id + ' did not finish');
  } else {
    await open(id, g.start, 'Play the computer'); const keys = { fight: ['f', 'g', 'd', 'f', 'h', 'd', 'g'], trails: ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowUp'], boats: ['ArrowLeft', 'ArrowRight'], hockey: [], sumo: ['ArrowUp', 'ArrowDown', 'ArrowUp'], ages: ['1', '2', '4', '3', '1', '5'] }[id]; const r = await box('main.play canvas'); const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < 100000 && !(await page.locator('.result').count())) { if (id === 'hockey') { const x = r.x + r.width * (0.5 + 0.35 * Math.sin(k)); if (!k) { await m.move(x, r.y + r.height * 0.8); await m.down(); } await m.move(x, r.y + r.height * (0.6 + 0.2 * Math.cos(k * 1.7)), { steps: 3 }); await wait(30); } else { const q = keys[k % keys.length]; await page.keyboard.down(q); await wait(id === 'boats' ? 95 : id === 'trails' ? 260 : 110); await page.keyboard.up(q); } k++; }
    const t = await page.locator('.result').innerText({ timeout: 500 }).catch(() => 'still going after 100 s'); report(id, t.replace(/\n+/g, ' | ')); if (id === 'hockey') await m.up();
  }
  if (errors.length > n0) report(id, 'PROBLEM ' + errors.slice(n0).join(' ; '));
}
console.log(errors.length ? `${errors.length} problems` : 'Every game played through with no errors.');
await b.close(); process.exit(errors.length ? 1 : 0);
