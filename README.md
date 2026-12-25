# Funzone

32 games for funzone.njuregroup.in. Every game can be played alone or online. Board games and live games can also be shared on one phone.

| Group | Games |
| --- | --- |
| Live action | Kalari Fight, Air Hockey, Trails, Boat Race |
| Puzzles | Arrow Escape, Threads, Untangle, Bead Sort, Sudoku, 2048, Mine Sweep, Slide, Word Guess, Nonogram, Pipes, Lights Off, Word Search |
| Quick play | Fruit Slice, Bead String, Snake, Brick Breaker, Stack Up, Block Fit, Quick Maths |
| Board games | Four in a Row, Dots and Boxes, Memory Match, Reversi, Checkers, Tic Tac Toe, Five in a Row, Snakes and Ladders |

## How it is built

- `public/` is the site: plain HTML, CSS and JavaScript modules, with no build step.
- `public/js/logic/` holds the rules of every game. The site and the server use the same files.
- `public/js/ui/` holds the screens. `public/js/games.js` holds names, colours, help text and cover drawings.
- `src/worker.js` is a Cloudflare Worker. It serves the site, opens rooms and handles invite links (`/r/CODE`).
- `src/room.js` is a Durable Object. There is one for each room. It checks every move and puzzle answer, and runs the real-time games.

Arcade scores are counted on the player's phone. The server only rejects scores that are impossibly high.

## Run it on a computer

    npm install
    npm run dev

Open http://localhost:8787. To try online play, open it in two browser windows, one of them private.

## Put it live

The code lives on GitHub. Cloudflare runs both the static site and the online rooms, because GitHub cannot run a live game server.

1. In the Cloudflare dashboard, open Workers & Pages and choose Create application, then GitHub.
2. Pick this repository. Keep the name `funzone`, leave the build command empty and keep the deploy command `npx wrangler deploy`.
3. Choose Save and Deploy.

`wrangler.jsonc` connects the site to funzone.njuregroup.in, so njuregroup.in has to be in that Cloudflare account. After this, every push to `main` updates the live site.

To deploy from a computer instead: `npx wrangler login`, then `npm run deploy`.

## Tests

    npm test                 rules of every game
    npm run test:online      several players in real rooms (needs npm run dev running)
    npm run test:play        plays every game through the screen (needs npm run dev and Chromium)

## Add a game

1. Add its rules in `public/js/logic/` and list it in `logic/index.js`.
2. Add its screen in `public/js/ui/` and list it in `shell.js`.
3. Add its name, colour, help and cover drawing in `games.js`.

Solo play, races, rooms and results then work without further changes.

## Credits

Font: Baloo Chettan 2 by Ek Type, SIL Open Font License 1.1. Word list: an-array-of-english-words, MIT.
