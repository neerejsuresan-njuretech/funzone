// Draws a 1200 by 630 share picture for each game into public/img/games/. Needs Chrome: set CHROME if it is somewhere unusual.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { LIST } from '../public/js/games.js';
import { TEXT } from './pages.mjs';
const out = new URL('../public/img/games/', import.meta.url), fonts = readFileSync(new URL('../public/css/fonts.css', import.meta.url), 'utf8');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const G of LIST) {
  await page.setContent(`<style>${fonts}body{margin:0;width:1200px;height:630px;background:${G.field};color:${G.dark ? '#fdf6e6' : '#241a3d'};display:grid;grid-template-columns:690px 1fr;align-items:center;font:800 84px/1 "Baloo Chettan 2",sans-serif}svg{width:640px;margin-left:40px}p{margin:0 50px 0 20px;overflow-wrap:break-word}small{display:block;font-size:34px;margin-top:18px;opacity:.85}</style><svg viewBox="0 0 120 84">${G.art}</svg><p>${G.name}<small>Free on Funzone</small></p>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(TEXT[G.id][0] + '.png', out).pathname });
}
await browser.close(); console.log(LIST.length + ' pictures drawn');
