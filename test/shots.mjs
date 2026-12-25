// Opens every game on a phone-size screen, reports errors and overflow, and saves pictures.
import { chromium } from 'playwright-core';
import { RULES } from '../public/js/logic/index.js';
const OUT = process.env.OUT || '/tmp/shots', BASE = process.env.BASE || 'http://127.0.0.1:8787', scheme = process.env.SCHEME || 'light';
const [w, ht] = (process.env.SIZE || '390x844').split('x').map(Number), only = process.argv.slice(2);
import { mkdirSync } from 'node:fs'; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const page = await b.newPage({ viewport: { width: w, height: ht }, deviceScaleFactor: 1, hasTouch: w < 700, isMobile: w < 700, colorScheme: scheme });
let where = 'home'; const bad = [];
page.on('pageerror', (e) => bad.push(`${where}: ${e.message}\n${(e.stack || '').split('\n')[1]}`)); page.on('console', (m) => m.type() === 'error' && bad.push(`${where}: ${m.text()}`));
const over = async () => { const o = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight, innerHeight]); return o[0] > o[1] ? ` WIDE ${o[0]}` : '' + (o[2] > o[3] ? ` scrolls ${o[2] - o[3]}` : ''); };
if (!only.length || only.includes('home')) { await page.goto(BASE); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/home.png`, fullPage: true }); console.log('home', await over()); }
for (const id of Object.keys(RULES)) {
  if (only.length && !only.includes(id)) continue;
  where = id; const g = RULES[id];
  await page.goto(`${BASE}/#${id}`); await page.reload(); await page.waitForTimeout(150);
  if (!only.length || only.includes('page')) await page.screenshot({ path: `${OUT}/${id}-page.png`, fullPage: true });
  const o1 = await over();
  const lv = Object.values(g.levels).at(-1).name; if (process.env.HARD && Object.keys(g.levels).length > 1) await page.getByRole('button', { name: lv, exact: true }).click();
  await page.getByRole('button', { name: process.env.PHONE && g.min ? /this phone/i : g.kind === 'turns' || g.kind === 'live' ? 'Play the computer' : 'Play', exact: !(process.env.PHONE && g.min) }).click();
  await page.waitForTimeout(g.kind === 'live' ? 2600 : g.kind === 'arcade' ? 1500 : 500);
  await page.screenshot({ path: `${OUT}/${id}.png` });
  console.log(id.padEnd(11), 'page:' + o1, 'play:' + (await over()));
}
console.log(bad.length ? 'ERRORS\n' + bad.join('\n') : 'no errors');
await b.close();
