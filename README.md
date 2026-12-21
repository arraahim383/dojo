# Master Games

Watch and replay real games between the world's top chess players: 43 decisive games between Carlsen, Caruana, Nakamura, Gukesh, Ding, Nepomniachtchi and Firouzja, plus any game you upload.

The first screen lists the games; picking one plays its opening on a live board, with the opening's name. **Upload PGN** adds your own games: they are analysed in the browser with Stockfish (depth 14) and kept in that browser. A **Music** button turns calm background music (made in the browser with Web Audio) on and off.

- **Watch**: a real top-player game, replayed slowly (YouTube-style speed control from 0.25x to 2x, pause, step back and forward). Every move has a plain-English note, arrows for the move (green) and the main threat or reply (red), an evaluation bar (White's view), the engine's best move when it differs, and a move-quality label. Key moments are flagged: the opening, plan changes, the turning point and the decisive mistake.
- **Play**: "Replay as [player]". Your opponent plays the real game's moves while you try to match the real moves. When you play something else, Stockfish (about 2700, adjustable) takes over and you play to the end. Afterwards you see how many real moves you matched, where you left the game, and what the real player played there and why.

## Run it

Node.js 22 or newer.

```bash
npm install
npm run dev
```

`npm run build:static` builds to `dist-static/` (what Vercel serves).

## Games and analysis

- `scripts/pgn/` holds the real PGNs; each has a `Source` header saying where it came from.
- `npm run analyze` (`scripts/analyze.mjs`) runs native Stockfish (depth 18; the first 6 games at depth 20) over every position of any game not yet in `scripts/analysis.json`.
- `scripts/notes.mjs` holds hand-written key-moment notes for 6 games, each checked against that analysis.
- `npm run games` (`scripts/build-games.ts`, using `src/analysis.ts`) checks every move with chess.js and writes `src/games.json`: per move the eval, the engine's best move, the main reply, a quality label, a note and key moments. Notes and key moments without a hand-written entry are generated from the analysis. Opening names come from `public/openings.json` (built from lichess-org/chess-openings, CC0).

Play mode runs Stockfish.js (WASM) in a Web Worker from `public/stockfish/`.
