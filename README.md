# Funzone

52 games for funzone.njuregroup.in. Every game can be played alone or online. Board games and live games can also be shared on one phone.

| Group | Games |
| --- | --- |
| Live action | Kalari Fight, Air Hockey, Trails, Boat Race, Sumo Push |
| Puzzles | Arrow Escape, Threads, Untangle, Bead Sort, Sudoku, 2048, Mine Sweep, Slide, Word Guess, Nonogram, Pipes, Lights Off, Word Search, Maze, One Line, Car Park, Ring Tower, Peg Jump, Suns and Moons |
| Quick play | Fruit Slice, Bead String, Snake, Brick Breaker, Stack Up, Block Fit, Quick Maths, Bubble Pop, Crab Tap, Kite Flight, Echo |
| Board games | Four in a Row, Dots and Boxes, Memory Match, Reversi, Checkers, Tic Tac Toe, Five in a Row, Snakes and Ladders, Pallanguzhi, Sea Battle |

## How it is built

- `public/` is the site: plain HTML, CSS and JavaScript modules, with no build step.
- `public/js/logic/` holds the rules of every game. The site and the server use the same files.
- `public/js/ui/` holds the screens. `public/js/games.js` holds names, colours, help text and cover drawings.
- `src/worker.js` is a Cloudflare Worker. It serves the site, opens rooms and handles invite links (`/r/CODE`).
- `src/room.js` is a Durable Object. There is one for each room. It checks every move and puzzle answer, and runs the real-time games.

Arcade scores are counted on the player's phone. The server only rejects scores that are impossibly high.

## Ads

`public/js/lib/ads.js` fills the ad spaces on the home page and each game's page. Puzzle and board games also get still ads in empty parts of the screen, 150 px or more from the game (`besideGame`). Real-time games, arcade games and online rooms have none. `rewards` turns on "Watch an ad to open 3 more levels", once Google has approved the account for H5 Games Ads. The AdSense units are in `UNITS`; when Google has no ad, the space shows Njure Group's own sites. `slot` is for a fixed-size display unit beside games. `src/worker.js` adds the security marks that Google ads need. Keep Auto ads off in AdSense, because they can cover the page.

## Pages for search engines

The games are drawn by scripts, which search engines and AI tools read poorly. So each game also has a plain page, such as `/games/sudoku`, with its rules, sizes and a Play button. `tools/pages.mjs` writes those pages, the list inside `public/index.html`, `robots.txt`, `sitemap.xml` and `llms.txt` from `public/js/games.js`. After adding or changing a game, add its line in that file and run `npm run pages`, then `npm run covers` for its share picture. Do not edit those files by hand.

## Run it on a computer

    npm install
    npm run dev

Open http://localhost:8787. To try online play, open it in two browser windows, one of them private.

## Put it live

Cloudflare is connected to this repository. Every change pushed to `main` is built and deployed to funzone.njuregroup.in by Cloudflare, usually within a minute. The build log is in the Cloudflare dashboard, under Workers & Pages, funzone.

The code lives on GitHub. Cloudflare runs the static site and the online rooms, because GitHub cannot run a live game server.

To deploy from a computer instead: `npx wrangler login`, then `npm run deploy`.

## Levels and badges

Puzzles have 110 numbered levels. `public/js/logic/stages.js` compares a player's last six times with the usual time and moves them to bigger boards sooner or later. Levels 91 to 110 are always the `nightmare` size, and every one can be solved.

`public/js/lib/badges.js` gives a badge or a surprise sticker after each level.

## Accounts

Players can sign in with their email. We send a 6-digit code; there are no passwords. `src/auth.js` handles signing in and the email, `src/account.js` is a Durable Object for each player, and `public/js/logic/progress.js` joins progress from two devices.

Sign-in stays hidden until an email sender is set up. Use one of these:

- add two secrets to the funzone Worker in the Cloudflare dashboard: `GMAIL_USER` (the Gmail address) and `GMAIL_APP_PASSWORD` (an app password for it), or
- add a secret named `RESEND_API_KEY` to the funzone Worker in the Cloudflare dashboard, after verifying njuregroup.in at resend.com, or
- on the Workers Paid plan, set up Email Sending for njuregroup.in and add `"send_email": [{ "name": "EMAIL" }]` to `wrangler.jsonc`.

If both Resend and Gmail are set, Resend sends and Gmail takes over when it fails. With Gmail, codes come from that Gmail address. Otherwise they come from `login@njuregroup.in`. Set a variable named `MAIL_FROM` to change that.

## Tests

    npm test                 rules of every game
    npm run test:online      several players in real rooms (needs npm run dev running)
    npm run test:accounts    signing in, two devices and attacks (starts its own server)
    npm run test:nightmare   Arrow Escape levels 91 to 110
    npm run test:evolve      automatic players for the Evolution games
    npm run test:mail        sending through a pretend Gmail server
    npm run test:play        plays every game through the screen (needs npm run dev and Chromium)

## Numbered levels

Puzzles have 100 numbered levels and quick-play games have 30. `public/js/logic/stages.js` sets how they climb and the scores to reach. Finished levels are kept on the player's device. The Car Park boards are made by `tools/car-parks.mjs`.

## Add a game

1. Add its rules in `public/js/logic/` and list it in `logic/index.js`.
2. Add its screen in `public/js/ui/` and list it in `shell.js`.
3. Add its name, colour, help and cover drawing in `games.js`.

Solo play, races, rooms and results then work without further changes.

## Credits

Font: Baloo Chettan 2 by Ek Type, SIL Open Font License 1.1. Word list: an-array-of-english-words, MIT.
