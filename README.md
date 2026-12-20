# Master Games

Watch and replay real games between the world's top chess players.

- **Watch**: a real top-player game, replayed slowly (speed control, pause, step back and forward). Every move has a plain-English note, arrows for the move (green) and the main threat or reply (red), an evaluation bar (White's view), the engine's best move when it differs, and a move-quality label. Key moments are flagged: the opening, plan changes, the turning point and the decisive mistake.
- **Play**: "Replay as [player]". Your opponent plays the real game's moves while you try to match the real moves. When you play something else, Stockfish (about 2700, adjustable) takes over and you play to the end. Afterwards you see how many real moves you matched, where you left the game, and what the real player played there and why.

## Run it

Node.js 22 or newer.

```bash
npm install
npm run dev
```

`npm run build:static` builds to `dist-static/` (what Vercel serves).

## Games and analysis

- `scripts/pgn/` holds the real PGNs (sources are listed in `scripts/notes.mjs`).
- `scripts/analyze.mjs` runs Stockfish (native, depth 20) over every position and writes `scripts/analysis.json`.
- `scripts/notes.mjs` holds the hand-written key-moment notes, each checked against that analysis.
- `npm run games` (`scripts/build-games.mjs`) checks every move with chess.js and writes `src/games.json`: per move the eval, the engine's best move, the main reply, a quality label and a note. Notes without a hand-written entry are generated from the analysis.

Play mode runs Stockfish.js (WASM) in a Web Worker from `public/stockfish/`.
