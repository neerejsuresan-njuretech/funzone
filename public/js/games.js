// The shelf: every game's name, colour, help text and cover drawing.
const K = '#241a3d', W = '#ffffff', R = '#f0442f', Y = '#ffc21f', T = '#0b9c8a', B = '#2f6fed', P = '#ff86ab', V = '#7a4fe0', O = '#ff8a3c', G = '#5fbf4a', S = '#8fd0f7';
export const SEAT = [R, B, T, V, O, '#c2338f', '#3f7d1f', '#6b4b2a'];
// Some boards use their own two piece colours.
export const INKS = { four: [R, Y], reversi: [K, W], five: [K, W] };
const r = (x, y, w, h, f, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
const c = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
const l = (d, col = K, w = 4) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const t = (x, y, size, str, f = K) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" fill="${f}">${str}</text>`;
const grid = (x0, y0, n, m, size, gap, fn) => Array.from({ length: n * m }, (_, i) => fn(x0 + (i % n) * (size + gap), y0 + Math.floor(i / n) * (size + gap), i)).join('');
const arrow = (x, y, a, f) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 -9L9 3H-9z" fill="${f}"/></g>`;
const face = (x, y, f, flip = 1) => c(x, y, 7, f) + c(x + 2.5 * flip, y - 1, 1.4, K);

export const GROUPS = [
  { id: 'live', name: 'Live action', note: 'Both of you move at the same time.' },
  { id: 'puzzle', name: 'Puzzles', note: 'Take your time alone, or race friends to finish first.' },
  { id: 'arcade', name: 'Quick play', note: 'One minute or so. Highest score wins.' },
  { id: 'board', name: 'Board games', note: 'Take turns with the computer, on one phone or online.' },
];

const list = [
  { id: 'fight', group: 'live', name: 'Kalari Fight', field: '#ff7a5c', how: ['Move in, then punch or kick. A kick reaches further but is slower.', 'Hold Guard to soften a hit. Jump and kick for a flying attack.', 'Landing hits fills your power bar. When it is full, use Power.', 'Win two rounds to win the match.'], keys: 'Keyboard: A and D to move, W to jump, S to guard, F punch, G kick, H power. Second player: arrow keys, then K, L and ; .',
    art: r(0, 68, 120, 16, '#c94a30') + l('M38 40V56M38 56L30 72M38 56L47 71M38 44L56 38', K, 6) + c(38, 31, 8, K) + r(30, 27, 16, 4, Y) + l('M82 42L80 57M80 57L72 72M80 57L90 71M82 45L68 52M82 45L72 40', W, 6) + c(84, 32, 8, W) + r(76, 28, 16, 4, B) + p('M58 26l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z', Y) },
  { id: 'hockey', group: 'live', name: 'Air Hockey', field: '#8fd0f7', how: ['Drag your mallet to hit the puck into the far goal.', 'You cannot cross the middle line.', 'First to the target score wins.'],
    art: r(22, 8, 76, 68, W, 10) + l('M60 8V76', R, 3) + `<circle cx="60" cy="42" r="12" fill="none" stroke="${R}" stroke-width="3"/>` + r(18, 30, 7, 24, K, 2) + r(95, 30, 7, 24, K, 2) + c(38, 50, 10, R) + c(38, 50, 4.500, W) + c(84, 30, 10, B) + c(84, 30, 4.500, W) + c(63, 38, 6, K) },
  { id: 'trails', group: 'live', name: 'Trails', field: '#2b2150', dark: true, how: ['Your line never stops and never disappears.', 'Turn with the arrows or by swiping. Do not hit a wall or any line.', 'The last one moving wins the round.'], keys: 'Keyboard: arrow keys, or W A S D. On one phone, player 2 uses the other set.',
    art: l('M14 70V40H46V18H72', R, 5) + c(72, 18, 5.500, W) + l('M106 12V34H84V62H56', S, 5) + c(56, 62, 5.500, W) + l('M20 12H34V26', Y, 5) + c(34, 26, 5.500, W) },
  { id: 'boats', group: 'live', name: 'Boat Race', field: '#4cc7b0', how: ['Tap left, then right, then left. Each stroke drives the boat.', 'Keep a steady beat. Tap too wildly and your crew gets tired.', 'First boat past the line wins.'], keys: 'Keyboard: left and right arrows. Second player: A and D.',
    art: r(0, 54, 120, 30, '#1f8f7c') + p('M6 46Q50 62 96 50Q108 46 112 22Q104 40 90 43Q50 50 6 46z', K) + [24, 36, 48, 60, 72].map((x) => c(x, 40, 4.500, W) + l(`M${x} 46L${x - 7} 62`, Y, 2.500)).join('') + l('M4 72q8-5 16 0t16 0 16 0 16 0 16 0 16 0 16 0', '#8ee6d5', 3) },

  { id: 'sumo', group: 'live', name: 'Sumo Push', field: '#f7b267', how: ['Drag to push your wrestler around the ring.', 'Bump the others out. The ring shrinks if you wait.', 'The last one inside wins the round.'], keys: 'Keyboard: arrow keys. Second player: W A S D.',
    art: c(60, 42, 36, '#fff3dc') + c(60, 42, 32, '#e0924f') + c(46, 44, 13, R) + c(46, 44, 8, '#ffd9b0') + c(72, 38, 13, B) + c(72, 38, 8, '#ffd9b0') + l('M57 24l4 6M62 21l1 7', K, 3) },
  { id: 'arrows', group: 'puzzle', name: 'Arrow Escape', field: '#ffc21f', how: ['Tap an arrow to send it off the board the way it points.', 'If another arrow is in its way, it bounces back.', 'Clear every arrow to win.'],
    art: l('M22 66V36H40', K, 6) + arrow(47, 36, 90, K) + l('M64 68H92V44', R, 6) + arrow(92, 37, 0, R) + l('M100 16H70V24', B, 6) + arrow(70, 32, 180, B) + l('M42 14H28V18', T, 6) + arrow(20, 14, 270, T) + l('M28 14H26', T, 6) },
  { id: 'threads', group: 'puzzle', name: 'Threads', field: '#ffb0c8', how: ['Drag from a pin to the pin of the same colour.', 'Threads cannot cross.', 'Fill every square on the board to finish.'],
    art: r(26, 8, 68, 68, W, 8) + l('M37 19V65H60', R, 7) + c(37, 19, 6.500, R) + c(60, 65, 6.500, R) + l('M60 19V42', B, 7) + c(60, 19, 6.500, B) + c(60, 42, 6.500, B) + l('M83 19V65', T, 7) + c(83, 19, 6.500, T) + c(83, 65, 6.500, T) },
  { id: 'untangle', group: 'puzzle', name: 'Untangle', field: '#c9b8ff', how: ['Drag the knots to move the strings.', 'Red strings cross another string. White ones are free.', 'Finish when no strings cross.'],
    art: l('M24 22L92 64M30 64L88 18', R, 4) + l('M24 22L30 64M92 64L88 18M60 74L30 64M60 74L92 64', W, 4) + [[24, 22], [92, 64], [30, 64], [88, 18], [60, 74]].map(([x, y]) => c(x, y, 7, K)).join('') },
  { id: 'sort', group: 'puzzle', name: 'Bead Sort', field: '#b8e36b', how: ['Tap a string, then tap where its top beads should go.', 'Beads only sit on the same colour or on an empty string.', 'Finish when each string holds four of one colour.'],
    art: [30, 60, 90].map((x, i) => l(`M${x} 10V72`, K, 3) + r(x - 13, 71, 26, 5, K, 2) + [[R, B, R, Y], [B, Y, Y], [R, B]][i].map((f, k) => c(x, 63 - k * 14, 7.500, f)).join('')).join('') },
  { id: 'sudoku', group: 'puzzle', name: 'Sudoku', field: '#ffe08a', how: ['Each row, column and 3 by 3 box needs the digits 1 to 9, once each.', 'Tap a square, then a digit. Turn on Notes to pencil in options.', 'A digit that clashes turns red.'],
    art: r(24, 6, 72, 72, W, 6) + l('M48 8V76M72 8V76M26 30H94M26 54H94', K, 2.500) + t(36, 25, 19, 5) + t(84, 25, 19, 9) + t(60, 49, 19, 3, R) + t(36, 73, 19, 7) + t(84, 73, 19, 1) },
  { id: 'merge', group: 'puzzle', name: '2048', field: '#ffa24d', how: ['Swipe to slide every tile. Two equal tiles join into one.', 'Reach the target tile to win.', 'The game ends when nothing can move.'], keys: 'Keyboard: arrow keys.',
    art: r(24, 8, 33, 33, W, 7) + r(63, 8, 33, 33, Y, 7) + r(24, 47, 33, 33, R, 7) + r(63, 47, 33, 33, K, 7) + t(40.500, 31, 20, 2) + t(79.500, 31, 20, 0) + t(40.500, 70, 20, 4, W) + t(79.500, 70, 20, 8, W) },
  { id: 'mines', group: 'puzzle', name: 'Mine Sweep', field: '#9bdcc4', how: ['A number tells you how many mines touch that square.', 'Tap to dig. Hold, or use Flag, to mark a mine.', 'Every board can be solved without guessing.'],
    art: grid(24, 8, 4, 4, 15.500, 3, (x, y, i) => r(x, y, 15.500, 15.500, [5, 6, 9, 10, 1].includes(i) ? W : '#3f9c7e', 3)) + t(50.500, 21, 13, 1, B) + t(50.500, 39.500, 13, 2, T) + t(69, 39.500, 13, 3, R) + t(50.500, 58, 13, 1, B) + l('M84 60V48L93 52L84 55', R, 2.500) + c(69, 53.500, 4, K) },
  { id: 'slide', group: 'puzzle', name: 'Slide', field: '#7fb4ff', how: ['Tap a tile next to the gap to slide it.', 'Tap further along the row or column to push several at once.', 'Put the numbers in order with the gap last.'], keys: 'Keyboard: arrow keys.',
    art: grid(25, 7, 3, 3, 21.500, 3, (x, y, i) => (i === 8 ? '' : r(x, y, 21.500, 21.500, i % 2 ? Y : W, 5) + t(x + 10.700, y + 16, 15, i + 1))) },
  { id: 'word', group: 'puzzle', name: 'Word Guess', field: '#ff9d8a', how: ['Find the hidden word in six guesses.', 'Solid teal: right letter, right place.', 'Yellow with a dot: the letter is in the word, but somewhere else.', 'Dark: the letter is not in the word.'], keys: 'You can also type on a keyboard.',
    art: ['F', 'U', 'N'].map((ch, i) => r(20 + i * 28, 14, 25, 25, [T, K, Y][i], 5) + t(32.500 + i * 28, 33, 18, ch, i === 2 ? K : W)).join('') + [0, 1, 2].map((i) => r(20 + i * 28, 45, 25, 25, W, 5)).join('') },
  { id: 'nonogram', group: 'puzzle', name: 'Nonogram', field: '#e9b3f2', how: ['The numbers say how many squares in a row are filled, in order.', 'There is at least one gap between two groups.', 'Mark empty squares with a cross. Finish the picture to win.'],
    art: grid(34, 14, 5, 5, 11.500, 1.500, (x, y, i) => r(x, y, 11.500, 11.500, '01010 11111 11111 01110 00100'.replace(/ /g, '')[i] === '1' ? K : W, 2)) + [2, 5, 5, 3, 1].map((n, i) => t(26, 24.500 + i * 13, 12, n)).join('') + [2, 4, 4, 4, 2].map((n, i) => t(39.700 + i * 13, 11, 11, n)).join('') },
  { id: 'pipes', group: 'puzzle', name: 'Pipes', field: '#6fd3e8', how: ['Tap a pipe to turn it.', 'Lead water from the tap in the middle to every piece.', 'Wet pipes turn blue.'],
    art: r(22, 6, 76, 72, W, 8) + l('M34 18V42H60V66H86', B, 9) + l('M60 42H86V18', B, 9) + l('M34 66H44', '#b9b4c6', 9) + c(60, 42, 9, R) + c(86, 18, 6, B) },
  { id: 'lights', group: 'puzzle', name: 'Lights Off', field: '#3a2b6b', dark: true, how: ['Tap a lamp to switch it and the lamps beside it.', 'Turn every lamp off.'],
    art: grid(27, 9, 3, 3, 20, 3.500, (x, y, i) => r(x, y, 20, 20, [1, 3, 4, 5, 7].includes(i) ? Y : '#574690', 6)) },
  { id: 'wordsearch', group: 'puzzle', name: 'Word Search', field: '#cfe07a', how: ['Drag across letters to mark a word.', 'Words run in straight lines and can overlap.', 'Find every word on the list.'],
    art: r(22, 6, 76, 72, W, 8) + l('M34 20L86 64', Y, 13) + ['K', 'O', 'E', 'A', 'T', 'E', 'N', 'S', 'R'].map((ch, i) => t(34 + (i % 3) * 26, 26 + Math.floor(i / 3) * 22, 16, ch)).join('') },

  { id: 'maze', group: 'puzzle', name: 'Maze', field: '#8ed1fc', how: ['Drag the red ball along the paths to the green spot.', 'Drag back over your trail to undo it.'], keys: 'Keyboard: arrow keys.',
    art: r(24, 6, 72, 72, W, 8) + l('M34 16H86V68H34V30H70V52H50V42', K, 4) + c(40, 23, 5, R) + c(59, 48, 5, T) },
  { id: 'oneline', group: 'puzzle', name: 'One Line', field: '#ffa8a8', how: ['Start at the dark dot and draw one line through every tile.', 'You cannot use a tile twice.', 'Drag back to undo.'], keys: 'Keyboard: arrow keys.',
    art: grid(27, 9, 3, 3, 20, 3, (x, y, i) => (i === 4 ? '' : r(x, y, 20, 20, W, 5))) + l('M37 19H83V65H37V42', R, 8) + c(37, 19, 6, K) },
  { id: 'parking', group: 'puzzle', name: 'Car Park', field: '#b5e48c', how: ['Drag cars forwards and backwards to clear a path.', 'Get the red car out through the gap on the right.'],
    art: r(22, 8, 76, 68, W, 8) + r(28, 34, 32, 15, R, 5) + r(66, 14, 15, 36, B, 5) + r(28, 56, 48, 14, Y, 5) + r(28, 14, 30, 14, T, 5) + l('M88 42h14M97 37l5 5-5 5', K, 3) },
  { id: 'rings', group: 'puzzle', name: 'Ring Tower', field: '#f9c6d7', how: ['Tap a post to lift its top ring, then tap where it goes.', 'A bigger ring cannot sit on a smaller one.', 'Move every ring to the green post.'],
    art: [30, 60, 90].map((x, i) => l(`M${x} 18V68`, K, 4) + r(x - 14, 68, 28, 5, i === 2 ? T : K, 2)).join('') + r(17, 57, 26, 10, V, 4) + r(20, 46, 20, 10, B, 4) + r(23, 35, 14, 10, R, 4) + r(80, 57, 20, 10, Y, 4) },
  { id: 'pegs', group: 'puzzle', name: 'Peg Jump', field: '#ffd6a5', how: ['Jump a peg over its neighbour into an empty hole.', 'The peg you jump over comes off.', 'Finish with one peg left.'],
    art: r(26, 8, 68, 68, W, 14) + grid(37, 19, 4, 4, 0, 15.3, (x, y, i) => c(x, y, 5.5, [1, 5, 6, 9, 12].includes(i) ? B : i === 10 ? R : '#ddd3ee')) + l('M69 48q10-18 14 0', K, 3) },
  { id: 'suns', group: 'puzzle', name: 'Suns and Moons', field: '#cddafd', how: ['Tap a square for a sun, again for a moon.', 'Each row and column has as many suns as moons.', 'Never put three of the same in a row.'],
    art: grid(27, 9, 3, 3, 20, 3, (x, y, i) => r(x, y, 20, 20, W, 5) + ([0, 4, 5].includes(i) ? c(x + 10, y + 10, 6, Y) : [1, 3, 8].includes(i) ? c(x + 10, y + 10, 6.5, B) + c(x + 13, y + 8, 5, W) : '')) },
  { id: 'slice', group: 'arcade', name: 'Fruit Slice', field: '#ffd34f', timed: true, how: ['Swipe through the fruit to slice it.', 'Slice three or more in one swipe for a bonus.', 'Do not touch the crackers. Each one costs 10 points.'],
    art: p('M30 50a19 19 0 0 1 32-20z', R) + p('M35 48a13 13 0 0 1 22-14z', '#ff9d8a') + p('M38 60a19 19 0 0 0 31-19z', G) + p('M41 57a13 13 0 0 0 23-13z', '#ff7a5c') + l('M14 70L104 14', W, 5) + c(92, 56, 12, O) + p('M92 44q4-8 11-6q-3 7-11 6z', G) },
  { id: 'beads', group: 'arcade', name: 'Bead String', field: '#ff9fc0', timed: true, how: ['Drag through touching beads of one colour to string them.', 'Longer strings score much more.', 'Join the string back to itself to clear that whole colour.'],
    art: l('M32 60L56 60L56 36L80 36', K, 6) + grid(32, 12, 4, 3, 0, 24, (x, y, i) => c(x, y, 9.500, [B, Y, R, T, T, R, R, Y, R, R, B, T][i])) },
  { id: 'snake', group: 'arcade', name: 'Snake', field: '#a7dd7c', how: ['Swipe to steer. Eat mangoes to grow.', 'Do not hit the wall or your own tail.', 'The longer you get, the more each mango is worth.'], keys: 'Keyboard: arrow keys.',
    art: l('M20 64H52V40H34V20H70V52H88', '#2c7a3f', 11) + c(88, 52, 8, '#2c7a3f') + c(91, 49, 2, W) + c(104, 22, 8, O) + p('M104 15q3-7 9-5q-2 6-9 5z', K) },
  { id: 'bricks', group: 'arcade', name: 'Brick Breaker', field: '#b7a5ff', how: ['Drag to move the bat and keep the ball up.', 'Hit bricks in a row without touching the bat for more points.', 'Falling stars widen the bat or add a ball.'], keys: 'Keyboard: left and right arrows.',
    art: grid(14, 10, 4, 3, 0, 0, (x, y, i) => r(14 + (i % 4) * 23.500, 10 + Math.floor(i / 4) * 11, 21, 8.500, i === 6 || i === 10 ? 'none' : [R, Y, T][Math.floor(i / 4)], 2)) + c(68, 50, 5, W) + r(46, 70, 34, 7, K, 3.500) },
  { id: 'stack', group: 'arcade', name: 'Stack Up', field: '#7fd6d0', how: ['Tap to drop the sliding block.', 'Whatever hangs over the edge is cut off.', 'A perfect drop keeps the full width.'], keys: 'Keyboard: space.',
    art: r(34, 66, 52, 10, K, 2) + r(34, 54, 52, 10, V, 2) + r(38, 42, 46, 10, R, 2) + r(38, 30, 42, 10, O, 2) + r(54, 14, 42, 10, Y, 2) + l('M20 19H44M38 13l6 6-6 6', W, 3) },
  { id: 'blocks', group: 'arcade', name: 'Block Fit', field: '#ffb867', how: ['Drag a piece onto the board.', 'Fill a whole row or column to clear it.', 'Clear several at once for a bonus. You get three pieces at a time.'],
    art: grid(26, 8, 5, 5, 12, 1.500, (x, y, i) => r(x, y, 12, 12, [15, 16, 17, 18, 19].includes(i) ? T : [20, 21, 10, 11].includes(i) ? R : i === 24 ? V : '#ffe2bd', 2.500)) + r(82, 30, 12, 12, B, 2.500) + r(95.500, 30, 12, 12, B, 2.500) + r(95.500, 16.500, 12, 12, B, 2.500) },
  { id: 'maths', group: 'arcade', name: 'Quick Maths', field: '#8fe0a6', timed: true, how: ['Pick the right answer as fast as you can.', 'A run of right answers earns more.', 'A wrong answer breaks the run and locks you out for a second.'],
    art: r(18, 14, 84, 26, W, 7) + t(60, 34, 20, '7 × 8') + r(18, 46, 25, 24, W, 6) + r(47.500, 46, 25, 24, K, 6) + r(77, 46, 25, 24, W, 6) + t(30.500, 63.500, 14, 54) + t(60, 63.500, 14, 56, W) + t(89.500, 63.500, 14, 64) },

  { id: 'bubble', group: 'arcade', name: 'Bubble Pop', field: '#a0c4ff', how: ['Drag to aim and let go to shoot.', 'Join three or more of one colour to pop them.', 'Bubbles left hanging drop for double points. Do not let the wall reach the red line.'],
    art: grid(26, 16, 5, 2, 0, 17, (x, y, i) => c(x + (i > 4 ? 8 : 0), y, 8, [R, R, B, Y, T, B, R, Y, Y, B][i])) + l('M60 70L74 48', K, 3) + c(60, 72, 8, R) },
  { id: 'crabs', group: 'arcade', name: 'Crab Tap', field: '#ffe08f', timed: true, how: ['Tap crabs as they pop up. Red is 2 points, gold is 5.', 'Leave the grey shells alone. They cost 5.', 'Five in a row without a miss earns extra.'],
    art: r(0, 58, 120, 26, '#eebf6a') + c(60, 48, 17, R) + c(36, 34, 8, R) + c(84, 34, 8, R) + l('M42 40l8 6M78 40l-8 6', R, 5) + c(54, 38, 4.5, W) + c(66, 38, 4.5, W) + c(54, 38, 2, K) + c(66, 38, 2, K) },
  { id: 'kite', group: 'arcade', name: 'Kite Flight', field: '#9be7f0', how: ['Tap to lift the kite. Let it drop between taps.', 'Fly through the gaps between the palms.'], keys: 'Keyboard: space.',
    art: r(88, 0, 11, 26, '#8a5a30') + r(88, 58, 11, 26, '#8a5a30') + l('M93 26l-14 4M93 26l14 4M93 58l-14-4M93 58l14-4', '#2f8a4c', 6) + p('M50 20L66 40 50 62 34 40z', R) + p('M50 20L66 40H50z', Y) + p('M50 62L34 40H50z', B) + l('M50 62q-8 10-20 6t-18 6', K, 2.5) },
  { id: 'echo', group: 'arcade', name: 'Echo', field: '#d0bdf4', how: ['Watch the drums light up, then repeat the pattern.', 'It grows by one beat each time.', 'Longer patterns are worth more points.'], keys: 'Keyboard: 1 to 6.',
    art: c(43, 26, 15, R) + c(77, 26, 15, B) + c(43, 59, 15, Y) + c(77, 59, 18, W) + c(77, 59, 14, T) },
  { id: 'four', group: 'board', name: 'Four in a Row', field: '#ffd873', how: ['Drop a disc into any column.', 'Four in a line wins: across, down or diagonal.'],
    art: r(17, 8, 86, 68, B, 8) + grid(29, 20, 5, 4, 0, 15.500, (x, y, i) => c(x, y, 6.300, [15, 17, 11, 7, 3].includes(i) ? R : [16, 12, 18].includes(i) ? Y : '#dfe9ff')) },
  { id: 'dots', group: 'board', name: 'Dots and Boxes', field: '#ffc4a3', how: ['Take turns drawing one line between two dots.', 'Close a box to win it and draw again.', 'The most boxes wins.'],
    art: r(38, 20, 22, 22, '#f7a08f') + r(60, 42, 22, 22, '#9cbcfb') + l('M38 20H60V42H38zM60 42H82V64H60zM38 42V64', K, 3.500) + grid(38, 20, 3, 3, 0, 22, (x, y) => c(x, y, 4.500, K)) },
  { id: 'memory', group: 'board', name: 'Memory Match', field: '#9cc3ff', how: ['Turn over two cards.', 'If they match, you keep them and go again.', 'The most pairs wins.'],
    art: r(14, 16, 27, 38, K, 5) + r(46, 28, 27, 38, W, 5) + r(78, 16, 27, 38, W, 5) + p('M59.500 38l3 6 7 1-5 5 1 7-6-3.500-6 3.500 1-7-5-5 7-1z', R) + p('M91.500 26l3 6 7 1-5 5 1 7-6-3.500-6 3.500 1-7-5-5 7-1z', R) + c(27.500, 35, 6, Y) },
  { id: 'reversi', group: 'board', name: 'Reversi', field: '#6cc08b', how: ['Trap the other colour between two of your discs to turn them over.', 'You must turn at least one disc each go.', 'The most discs at the end wins.'],
    art: grid(26, 8, 4, 4, 16, 1.500, (x, y, i) => r(x, y, 16, 16, '#3c9161', 2) + ([5, 10, 6].includes(i) ? c(x + 8, y + 8, 6.500, K) : [9, 13, 2].includes(i) ? c(x + 8, y + 8, 6.500, W) : '')) },
  { id: 'checkers', group: 'board', name: 'Checkers', field: '#ff9b7a', how: ['Move diagonally onto dark squares.', 'Jump over a piece to take it. You have to jump when you can.', 'Reach the far side to make a king that moves both ways.'],
    art: grid(26, 8, 4, 4, 17, 0, (x, y, i) => r(x, y, 17, 17, (i + Math.floor(i / 4)) % 2 ? K : '#ffe6d6') + ([1, 4].includes(i) ? c(x + 8.500, y + 8.500, 6, B) : [9, 14, 11].includes(i) ? c(x + 8.500, y + 8.500, 6, R) : '')) },
  { id: 'tictac', group: 'board', name: 'Tic Tac Toe', field: '#d8c9ff', how: ['Take turns placing your mark.', 'Three in a line wins. On the big board, it takes four.'],
    art: l('M48 10V74M72 10V74M28 30H92M28 54H92', K, 4) + l('M33 14l10 10M43 14L33 24M55 37l10 10M65 37L55 47', R, 4.500) + `<circle cx="82" cy="20" r="6" fill="none" stroke="${B}" stroke-width="4.500"/><circle cx="38" cy="64" r="6" fill="none" stroke="${B}" stroke-width="4.500"/>` },
  { id: 'five', group: 'board', name: 'Five in a Row', field: '#f0c58a', how: ['Take turns placing a stone.', 'Five in a line wins: across, down or diagonal.', 'Watch for an open row of three.'],
    art: l('M22 14H98M22 28H98M22 42H98M22 56H98M22 70H98M32 8V76M46 8V76M60 8V76M74 8V76M88 8V76', '#a8773a', 1.600) + [[32, 70], [46, 56], [60, 42], [74, 28]].map(([x, y]) => c(x, y, 6, K)).join('') + [[46, 42], [60, 56], [88, 14]].map(([x, y]) => c(x, y, 6, W)).join('') },
  { id: 'ladders', group: 'board', name: 'Snakes and Ladders', field: '#9fe0c0', how: ['Roll the die and move. A six gives you another roll.', 'Climb ladders, slide down snakes.', 'You need the exact number to land on 100.'],
    art: grid(26, 8, 4, 4, 17, 0, (x, y, i) => r(x, y, 17, 17, (i + Math.floor(i / 4)) % 2 ? W : '#c8f0dc')) + l('M38 70L52 18M48 72L62 21M41 60l9 2M44 49l9 2M47 38l9 2M50 27l9 2', O, 3) + l('M82 18q-12 8-2 18t-4 20t-4 14', R, 6) + c(82, 17, 5, R) + c(83.500, 15.500, 1.300, W) },
  { id: 'pallanguzhi', group: 'board', name: 'Pallanguzhi', field: '#e8a86b', how: ['Tap one of your pits. Its seeds drop one by one into the next pits.', 'After the last seed, the next pit is picked up and sown too.', 'If the next pit is empty, you win the seeds in the pit after it.', 'The most seeds at the end wins. House rules differ, and these are ours.'],
    art: r(12, 18, 96, 48, '#8a4f26', 20) + grid(27, 31, 5, 2, 0, 0, () => '') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const x = 26 + (i % 5) * 17, y = i < 5 ? 31 : 53; return c(x, y, 7.5, '#5d3114') + [0, 1, 2].slice(0, 1 + (i % 3)).map((k) => c(x - 2.5 + k * 2.8, y - 1 + (k % 2) * 3, 2, '#fff0d0')).join(''); }).join('') },
  { id: 'sea', group: 'board', name: 'Sea Battle', field: '#8ecae6', how: ['Fire at the other sea to find hidden ships.', 'A hit gives you another shot. White means a splash.', 'Sink the whole fleet to win. Ships never touch each other.'],
    art: r(0, 54, 120, 30, '#1d5fae') + p('M26 44H94L84 62H36z', K) + r(46, 32, 26, 12, '#55506b', 2) + r(54, 20, 8, 12, R, 1) + l('M72 36H88', K, 4) + l('M8 68q8-5 16 0t16 0 16 0 16 0 16 0 16 0 16 0', '#8ecae6', 3) + c(100, 24, 5, Y) },
];
export const GAMES = Object.fromEntries(list.map((g) => [g.id, g]));
export const LIST = list;
export { face };
