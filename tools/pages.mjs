// Writes one plain page for each game (public/games/), the games list inside index.html, robots.txt, sitemap.xml and llms.txt.
// Search engines and AI tools read these, because the games themselves are drawn by scripts. The rules come from public/js/games.js.
// After adding or changing a game, add its line below and run: npm run pages
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { GAMES, GROUPS, LIST } from '../public/js/games.js';
import { RULES, seats } from '../public/js/logic/index.js';
import { stageCount } from '../public/js/logic/stages.js';

const site = 'https://funzone.njuregroup.in', pub = new URL('../public/', import.meta.url), today = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const put = (f, s) => writeFileSync(new URL(f, pub), s);

// id: [address, title for search results, what it is]
const TEXT = {
  evodrop: ['evo-drop', 'Evo Drop: drop and merge evolution game', 'Evo Drop is a drop-and-merge game. Drop creatures into a tank, where two of a kind join and evolve, from a single cell all the way to an astronaut.'],
  evoeat: ['eat-and-grow', 'Eat and Grow: evolution eating game', 'Eat and Grow starts you off as one cell. Eat what is smaller, dodge what is bigger, and evolve through twelve creatures as you grow.'],
  evorun: ['gene-run', 'Gene Run: evolution gate runner', 'Gene Run is a running game with gates. Choose the gate with the most genes, avoid the rocks, and evolve while you run.'],
  evonest: ['creature-nest', 'Creature Nest: merge creatures to evolve', 'Creature Nest is a fast merging game. Eggs keep hatching, and you match twins to evolve them before the nests fill up.'],
  evochain: ['evo-chain', 'Evo Chain: connect and evolve puzzle', 'Evo Chain is a connecting puzzle. Draw a line through three or more matching creatures and they become one creature of the next kind.'],
  evoswarm: ['germ-swarm', 'Germ Swarm: survive and mutate', 'Germ Swarm is a survival game. Germs come from every side, you spit by yourself, and each time you grow you pick a new mutation.'],
  ages: ['age-battle', 'Age Battle: two-player evolution war', 'Age Battle is a two-player battle game. Send out creatures, evolve from the sea to space through five ages, and break the other nest. Play the computer or a friend.'],
  fight: ['kalari-fight', 'Kalari Fight: two-player fighting game', 'Kalari Fight is a quick one-on-one fighting game named after Kalaripayattu, the martial art of Kerala. Punch, kick, guard and jump to win the most rounds, against the computer or a friend.'],
  hockey: ['air-hockey', 'Air Hockey online for two players', 'Air Hockey for one or two players in the browser. Play the computer, share one phone, or play online from two phones.'],
  trails: ['trails', 'Trails: line-dodging game for 2 to 4 players', 'Trails is a light-trail game. Everyone draws a line that never stops growing, and the last player who has not hit a wall or a line wins the round.'],
  boats: ['boat-race', 'Boat Race: Kerala snake boat racing game', 'Boat Race is a rowing game inspired by the snake boat races of Kerala, known as vallam kali. Tap left and right in a steady beat to drive your crew over the line. Up to eight people can race online.'],
  sumo: ['sumo-push', 'Sumo Push: push friends out of the ring', 'Sumo Push is a physics game for two to four players. Bump the other wrestlers out of a ring that keeps shrinking.'],
  arrows: ['arrow-escape', 'Arrow Escape: arrow puzzle game', 'Arrow Escape is an arrow puzzle. Each tap sends an arrow off the board the way it points, and the trick is finding the order that clears them all.'],
  threads: ['threads', 'Threads: connect the colours puzzle', 'Threads is a colour-connecting puzzle of the kind also called Numberlink. Join each pair of pins without crossing threads, and fill the whole board.'],
  untangle: ['untangle', 'Untangle: planar graph string puzzle', 'Untangle is a string puzzle. Move the knots until no two strings cross. It starts with 7 knots and goes up to 24.'],
  sort: ['bead-sort', 'Bead Sort: colour sorting puzzle', 'Bead Sort is a colour sorting puzzle like ball sort and water sort. Move beads between strings until each string holds a single colour.'],
  sudoku: ['sudoku', 'Play Sudoku online free, easy to expert', 'Free online Sudoku with five strengths, from Gentle to Expert, and 100 numbered puzzles. Pencil in notes, see clashes in red, and race friends on the same puzzle.'],
  merge: ['2048', 'Play 2048 online free', '2048 is the number-sliding puzzle where equal tiles join into one. Aim for 256 to warm up, for 2048 itself, or for 4096.'],
  mines: ['mine-sweep', 'Mine Sweep: Minesweeper with no guessing', 'Mine Sweep is a Minesweeper game where every board can be solved by thinking, never by guessing. It works with a finger as well as a mouse.'],
  slide: ['sliding-puzzle', 'Sliding number puzzle: 8, 15, 24 and 35', 'Slide is the classic sliding number puzzle, also called the 15 puzzle. Play it at 3 by 3, 4 by 4, 5 by 5 or 6 by 6.'],
  word: ['word-guess', 'Word Guess: guess the hidden word in six', 'Word Guess gives you six tries to find a hidden word of 4, 5 or 6 letters. It only uses everyday words, and you can play as many as you like.'],
  nonogram: ['nonogram', 'Play Nonograms online free (picross)', 'Nonograms are picture puzzles, also called picross or griddlers. Use the numbers beside each row and column to work out which squares are filled.'],
  pipes: ['pipes', 'Pipes: turn the pipes puzzle', 'Pipes is a turning puzzle. Rotate each piece until water from the tap reaches every pipe on the board, with none left dry.'],
  lights: ['lights-off', 'Lights Off: switch every lamp off', 'Lights Off is a logic puzzle where each lamp also switches its neighbours. Find the taps that leave the whole board dark, from 3 by 3 up to 7 by 7.'],
  wordsearch: ['word-search', 'Word Search online free', 'A free word search with four sizes and 100 numbered puzzles. Drag across the letters to mark each word on the list.'],
  maze: ['maze', 'Maze game: 100 free mazes', 'Trace a path through 100 mazes, from small ones to huge ones. Drag back over your trail to undo a wrong turn.'],
  oneline: ['one-line', 'One Line: one-stroke drawing puzzle', 'One Line is a one-stroke puzzle. Draw a single line that visits every tile once, without lifting it or using a tile twice.'],
  parking: ['car-park', 'Car Park: slide the red car out', 'Car Park is a sliding block puzzle. Move the parked cars forwards and backwards until the red car can drive out.'],
  rings: ['ring-tower', 'Ring Tower: Tower of Hanoi online', 'Ring Tower is the Tower of Hanoi, the old puzzle of moving a pile of rings from post to post without putting a big ring on a small one.'],
  pegs: ['peg-jump', 'Peg Jump: peg solitaire online', 'Peg Jump is peg solitaire. Jump pegs over each other until only one is left. Boards start with 6 pegs and go up to 21.'],
  suns: ['suns-and-moons', 'Suns and Moons: binary puzzle online', 'Suns and Moons is a binary puzzle, also called Binairo or Takuzu. Fill the grid with two symbols so that every row and column is balanced.'],
  slice: ['fruit-slice', 'Fruit Slice: fruit cutting game', 'Fruit Slice is a one-minute fruit cutting game. Swipe through as much fruit as you can and stay away from the crackers.'],
  beads: ['bead-string', 'Bead String: join the colours', 'Bead String is a one-minute colour matching game. Drag through touching beads of one colour. The longer the string, the more it is worth.'],
  snake: ['snake', 'Play Snake online free', 'The classic Snake game with mangoes. Steer with swipes or arrow keys, grow longer with each mango, and do not bite your own tail.'],
  bricks: ['brick-breaker', 'Brick Breaker online free', 'Brick Breaker is the bat-and-ball classic. Knock out bricks, catch falling stars for a wider bat or an extra ball, and keep the ball up.'],
  stack: ['stack-up', 'Stack Up: tower stacking game', 'Stack Up is a one-tap tower building game. Drop each sliding block squarely on the last, because whatever hangs over is cut off.'],
  blocks: ['block-fit', 'Block Fit: block puzzle game', 'Block Fit is a block puzzle on a square board. Place the pieces you are given and clear full rows and columns to make room.'],
  maths: ['quick-maths', 'Quick Maths: mental maths game', 'Quick Maths is a one-minute mental arithmetic game. Pick the right answer fast and keep a run going for more points.'],
  bubble: ['bubble-pop', 'Bubble Pop: bubble shooter game', 'Bubble Pop is a bubble shooter. Aim, join three or more of one colour, and drop the bubbles left hanging for double points.'],
  crabs: ['crab-tap', 'Crab Tap: tap the crabs game', 'Crab Tap is a 45-second reaction game of the whack-a-mole kind. Tap the crabs as they pop up and leave the grey shells alone.'],
  kite: ['kite-flight', 'Kite Flight: one-tap flying game', 'Kite Flight is a one-tap flying game. Lift the kite, let it drop, and slip through the gaps between the palms.'],
  echo: ['echo', 'Echo: drum memory game', 'Echo is a memory game played on drums. Watch the pattern, repeat it, and see how long it can get before you lose the beat.'],
  four: ['four-in-a-row', 'Four in a Row online with friends', 'Four in a Row for two players. Drop discs into the columns and be first to line up four. Play the computer, share one phone, or send a friend a room code.'],
  dots: ['dots-and-boxes', 'Dots and Boxes online, 2 to 4 players', 'Dots and Boxes is the pencil-and-paper game for two to four players. Draw lines, close boxes and go again each time you win one.'],
  memory: ['memory-match', 'Memory Match: card pairs game', 'Memory Match is the card pairs game, also called Concentration or Pelmanism. Up to six people can play, with 16, 24 or 36 cards.'],
  reversi: ['reversi', 'Play Reversi (Othello) online free', 'Reversi, also known as Othello, is a two-player board game of trapping and turning discs. Play the computer at three strengths, or a friend.'],
  checkers: ['checkers', 'Play Checkers (draughts) online free', 'Checkers, called draughts in India and Britain, for two players. Take pieces by jumping, and crown a king at the far side.'],
  tictac: ['tic-tac-toe', 'Tic Tac Toe online, 3 by 3 and 5 by 5', 'Tic Tac Toe, or noughts and crosses. Play the quick 3 by 3 game, or a 5 by 5 board where it takes four in a line.'],
  five: ['five-in-a-row', 'Five in a Row: Gomoku online', 'Five in a Row, also called Gomoku, is a two-player stone game. Get five in a line on a board of up to 15 by 15.'],
  ladders: ['snakes-and-ladders', 'Snakes and Ladders online with friends', 'Snakes and Ladders for two to six players, on one phone or online. The board game began in India, and this one runs from 1 to 100.'],
  pallanguzhi: ['pallanguzhi', 'Play Pallanguzhi online free', 'Pallanguzhi is a traditional South Indian mancala game of sowing seeds around a wooden board. Play it against the computer, on one phone, or online with family.'],
  sea: ['sea-battle', 'Sea Battle: find the hidden ships', 'Sea Battle is the guessing game of hidden ships for two players. Fire at the other sea, and sink the whole fleet before yours is found.'],
};
for (const G of LIST) if (!TEXT[G.id]) throw new Error('Add a line to TEXT for ' + G.id);

const people = (g) => { const [a, b] = seats(g); return a === b ? `${a} players` : `${a} to ${b} players`; };
const facts = (G) => {
  const g = RULES[G.id], names = Object.values(g.levels).map((x) => x.name), n = stageCount(G.id), vs = g.kind === 'turns' || g.kind === 'live';
  return [
    n && ['Numbered levels', String(n)],
    names.length > 1 && [g.kind === 'arcade' ? 'Speeds' : vs ? (g.kind === 'live' ? 'Match lengths' : 'Boards') : 'Sizes and strengths', names.join('; ')],
    g.seconds && ['One round', `${g.seconds} seconds`],
    ['Play alone', vs ? 'Yes, against the computer' : 'Yes'],
    vs && ['Share one phone', 'Yes'],
    ['Play online', `${people(g)}, with a room code`],
    ['Price', 'Free, with nothing to install'],
  ].filter(Boolean);
};
const url = (G) => `/games/${TEXT[G.id][0]}`, art = (G) => `<svg class="cover" viewBox="0 0 120 84" role="img" aria-label="${esc(G.name)}">${G.art}</svg>`;
const card = (G) => `<a class="card${G.dark ? ' night' : ''}" href="${url(G)}" style="--field:${G.field}">${art(G).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"')}<b>${esc(G.name)}</b></a>`;
const maker = { '@type': 'Organization', name: 'Njure Entertainments', url: 'https://njuregroup.in/verticals/#njure-entertainments', parentOrganization: { '@type': 'Organization', name: 'Njure Group', url: 'https://njuregroup.in' } };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

mkdirSync(new URL('games/', pub), { recursive: true });
for (const G of LIST) {
  const [slug, title, about] = TEXT[G.id], group = GROUPS.find((x) => x.id === G.group), at = site + url(G), g = RULES[G.id], full = `${title} | Funzone`;
  const more = LIST.filter((x) => x.group === G.group && x !== G), i = LIST.indexOf(G), pick = more.map((_, k) => more[(i + k) % more.length]).slice(0, 5);
  put(`games/${slug}.html`, `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<title>${esc(full)}</title>
<meta name="description" content="${esc(about)}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="canonical" href="${at}">
<meta name="theme-color" content="${G.field}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Funzone">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(about)}">
<meta property="og:url" content="${at}">
<meta property="og:image" content="${site}/img/games/${slug}.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/img/icon-192.png">
<link rel="stylesheet" href="/css/fonts.css">
<link rel="stylesheet" href="/css/app.css">
${ld({ '@context': 'https://schema.org', '@graph': [
    { '@type': ['VideoGame', 'WebApplication'], '@id': at + '#game', name: G.name, url: at, description: about, image: `${site}/img/games/${slug}.png`, genre: group.name, gamePlatform: 'Web browser', operatingSystem: 'Any', applicationCategory: 'GameApplication', browserRequirements: 'JavaScript', playMode: ['SinglePlayer', 'MultiPlayer'], inLanguage: 'en', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, publisher: maker, isPartOf: { '@id': site + '/#website' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Funzone', item: site + '/' }, { '@type': 'ListItem', position: 2, name: G.name, item: at }] },
  ] })}
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4218246922780517"
     crossorigin="anonymous"></script>
</head>
<body${G.dark ? ' class="night"' : ''} style="--field:${G.field}">
<header class="bar"><a class="plain" href="/">All games</a></header>
<main class="game">
<div class="poster">${art(G)}<h1>${esc(G.name)}</h1><p>${esc(about)}</p></div>
<div class="setup"><a class="main big" href="/#${G.id}">Play ${esc(G.name)}</a>
<section class="panel"><h2>How to play</h2><ul class="how">${G.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${G.keys ? `<p class="small">${esc(G.keys)}</p>` : ''}</section>
<section class="panel"><h2>Good to know</h2><dl class="facts">${facts(G).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></section></div>
</main>
<aside class="adspace" aria-label="Advertisement"></aside>
<section class="home"><section><h2>More ${esc(group.name.toLowerCase())}</h2><div class="shelf">${pick.map(card).join('')}</div></section><aside class="adspace" data-kind="grid" aria-label="Advertisement"></aside></section>
<footer><p>Funzone is made by <a href="https://njuregroup.in/verticals/#njure-entertainments">Njure Entertainments</a>, part of Njure Group in Kozhikode, Kerala.</p><p>Google and its partners may use cookies to show ads here: <a href="https://policies.google.com/technologies/partner-sites">how Google uses this data</a>, <a href="/privacy">privacy and ad choices</a>. No ad covers a game.</p></footer>
<script type="module" src="/js/ads-page.js"></script>
</body>
</html>
`);
}

// The list of games inside the home page. The scripts replace it as soon as they start.
const home = `<main class="home plainhome"><h1>Funzone: ${LIST.length} free online games</h1><p class="sub">Play alone, share one phone, or race friends online. No download, and no account needed.</p>${GROUPS.map((g) => `<section><h2>${g.name}</h2><p class="sub">${g.note}</p><ul>${LIST.filter((x) => x.group === g.id).map((G) => `<li><a href="${url(G)}">${esc(G.name)}</a></li>`).join('')}</ul></section>`).join('')}</main>`;
let html = readFileSync(new URL('index.html', pub), 'utf8');
const between = (a, b, s) => { const i = html.indexOf(a), j = html.indexOf(b); if (i < 0 || j < 0) throw new Error('index.html lost its marker ' + a); html = html.slice(0, i + a.length) + s + html.slice(j); };
between('<!--games-->', '<!--/games-->', home);
between('<!--ld-->', '<!--/ld-->', ld({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', '@id': site + '/#website', name: 'Funzone', url: site + '/', description: `${LIST.length} free browser games to play alone, on one phone or online with friends.`, inLanguage: 'en-IN', publisher: maker },
  { '@type': 'ItemList', name: 'Games on Funzone', numberOfItems: LIST.length, itemListElement: LIST.map((G, i) => ({ '@type': 'ListItem', position: i + 1, name: G.name, url: site + url(G) })) },
] }));
put('index.html', html);
put('js/guides.js', `// Made by tools/pages.mjs: the address of each game's own page.\nexport const GUIDES = ${JSON.stringify(Object.fromEntries(LIST.map((G) => [G.id, url(G)])))};\n`);
put('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /r/\n\nSitemap: ${site}/sitemap.xml\n`);
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...LIST.map(url), '/privacy'].map((p) => `  <url><loc>${site}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
put('llms.txt', `# Funzone\n\n> ${LIST.length} free browser games by Njure Entertainments, part of Njure Group (Kozhikode, Kerala, India). Play alone, share one phone, or play online with friends using a four-letter room code. Nothing to install, and an account is optional.\n\nWebsite: ${site}\n\n${GROUPS.map((g) => `## ${g.name}\n\n${g.note}\n\n${LIST.filter((x) => x.group === g.id).map((G) => `- [${G.name}](${site}${url(G)}): ${TEXT[G.id][2]}`).join('\n')}`).join('\n\n')}\n`);
put('ads.txt', 'google.com, pub-4218246922780517, DIRECT, f08c47fec0942fa0\n');
put('privacy.html', `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<title>Privacy | Funzone</title>
<meta name="description" content="What Funzone keeps, why, and how Google ads use cookies.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="canonical" href="${site}/privacy">
<link rel="icon" href="/img/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/fonts.css">
<link rel="stylesheet" href="/css/app.css">
</head>
<body>
<header class="bar"><a class="plain" href="/">All games</a></header>
<main class="home privacy"><h1>Privacy</h1>
<h2>Playing without an account</h2><p>Your name, scores, levels, badges and unfinished games stay on your own device. Clearing your browser data removes them.</p>
<h2>With an account</h2><p>We keep your email address, name, scores, levels, badges and saved games so they follow you to other devices. We use your email only to send sign-in codes. You can delete your account and everything in it at any time: open your account on the home page and choose Delete my account.</p>
<h2>Online rooms</h2><p>Other players in a room see the name you typed and how you are doing in the game. Rooms are erased after they have been empty for a while.</p>
<h2>Ads and cookies</h2><p>Funzone shows ads from Google. Google and its partners use cookies to show ads based on your visits to this and other websites. You can turn off personalised ads in <a href="https://adssettings.google.com">Google's ad settings</a>, and read <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites that use its services</a>. Our own sign-in cookie only keeps you signed in.</p>
<h2>Who we are</h2><p>Funzone is made by <a href="https://njuregroup.in/verticals/#njure-entertainments">Njure Entertainments</a>, part of Njure Group in Kozhikode, Kerala.</p>
</main>
</body>
</html>
`);
console.log(LIST.length + ' game pages written');
export { TEXT };
