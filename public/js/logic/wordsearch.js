import { rng } from './rng.js';

const LEVELS = {
  easy: { name: 'Small', w: 8, h: 8, words: 6, dirs: 2 },
  medium: { name: 'Medium', w: 9, h: 10, words: 8, dirs: 4 },
  hard: { name: 'Large', w: 10, h: 12, words: 11, dirs: 8 },
  expert: { name: 'Huge', w: 11, h: 14, words: 14, dirs: 8 },
  nightmare: { name: 'Nightmare', w: 15, h: 19, words: 14, dirs: 8 },
};
const THEMES = {
  Kerala: 'coconut backwater houseboat elephant monsoon pepper onam banana kathakali spice beach tea rubber fish temple jasmine',
  Animals: 'tiger rabbit monkey peacock camel giraffe zebra lion parrot turtle donkey goat otter snake crab deer',
  Kitchen: 'spoon kettle plate stove knife fridge sieve ladle bowl oven grater teapot pan lid jug mug',
  Fruits: 'mango papaya guava orange grape lemon cherry apple melon plum lychee pear jackfruit fig dates kiwi',
  Cricket: 'batsman wicket bowler over stump boundary innings catch pitch umpire six yorker googly bails crease duck',
  Space: 'planet comet rocket galaxy orbit moon star saturn venus meteor eclipse earth mars sun nebula pluto',
  School: 'pencil teacher chalk ruler desk eraser lunch bell library science maths exam notebook crayon bag test',
  Travel: 'train ticket airport beach hotel map bridge ferry camera suitcase taxi island road passport tent bus',
  Music: 'drum flute violin guitar tabla song rhythm melody piano veena choir chorus tune harp tempo note',
  Weather: 'rain thunder cloud storm sunny breeze fog lightning rainbow humid frost wind hail mist heat cold',
};
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];

export default {
  id: 'wordsearch', kind: 'solve', levels: LEVELS, start: 'easy',
  create(seed, level) {
    const { w, h, words, dirs } = LEVELS[level], r = rng('wordsearch' + seed + level);
    const theme = r.pick(Object.keys(THEMES));
    for (;;) {
      const grid = Array(w * h).fill(''), placed = [];
      const pool = r.shuffle(THEMES[theme].split(' ')).filter((x) => x.length <= Math.max(w, h));
      for (const word of pool) {
        if (placed.length === words) break;
        if (placed.some((p) => p.word.includes(word) || word.includes(p.word))) continue;
        for (let t = 0; t < 60; t++) {
          const [dx, dy] = DIRS[r.int(dirs)], x = r.int(w), y = r.int(h), ex = x + dx * (word.length - 1), ey = y + dy * (word.length - 1);
          if (ex < 0 || ey < 0 || ex >= w || ey >= h) continue;
          const cells = [...word].map((_, i) => (y + dy * i) * w + x + dx * i);
          if (!cells.every((c, i) => !grid[c] || grid[c] === word[i])) continue;
          cells.forEach((c, i) => { grid[c] = word[i]; });
          placed.push({ word, a: cells[0], b: cells[cells.length - 1] });
          break;
        }
      }
      if (placed.length < words) continue;
      // In the nightmare the spare squares use the letters of the words, so everything looks like a start.
      const fill = level === 'nightmare' ? placed.map((p) => p.word).join('') : 'aabcdeeefghiiklmnnooprrssttuuvwy';
      return { w, h, theme, grid: grid.map((c) => c || fill[r.int(fill.length)]), words: placed.map((p) => p.word).sort(), places: placed };
    }
  },
  // The word along a straight line from cell a to cell b, or ''.
  read(p, a, b) {
    const ax = a % p.w, ay = Math.floor(a / p.w), bx = b % p.w, by = Math.floor(b / p.w);
    const len = Math.max(Math.abs(bx - ax), Math.abs(by - ay)), dx = Math.sign(bx - ax), dy = Math.sign(by - ay);
    if (!len || (bx !== ax && by !== ay && Math.abs(bx - ax) !== Math.abs(by - ay))) return '';
    let s = '';
    for (let i = 0; i <= len; i++) s += p.grid[(ay + dy * i) * p.w + ax + dx * i];
    return s;
  },
  check(p, proof) {
    if (!Array.isArray(proof)) return false;
    const got = new Set();
    for (const f of proof) {
      if (!Array.isArray(f) || !f.every((c) => Number.isInteger(c) && c >= 0 && c < p.w * p.h)) return false;
      const s = this.read(p, f[0], f[1]);
      got.add(s); got.add([...s].reverse().join(''));
    }
    return p.words.every((w) => got.has(w));
  },
};
