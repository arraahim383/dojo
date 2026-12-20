// Builds src/games.json from the real PGNs (scripts/pgn, each with its Source header), the Stockfish
// analysis (scripts/analysis.json, made by scripts/analyze.mjs) and the hand-written notes
// (scripts/notes.mjs). chess.js checks every move. Run with: npm run games
import fs from 'fs';
import { buildGame, type PositionEval } from '../src/analysis.ts';
import { NOTES } from './notes.mjs';

const dir = new URL('.', import.meta.url).pathname;
const analysis: Record<string, PositionEval[]> = JSON.parse(fs.readFileSync(dir + 'analysis.json', 'utf8'));
const openings = JSON.parse(fs.readFileSync(dir + '../public/openings.json', 'utf8'));

const games = fs
  .readdirSync(dir + 'pgn')
  .filter((f) => analysis[f.replace(/\.pgn$/, '')])
  .map((f) => {
    const id = f.replace(/\.pgn$/, '');
    const hand = (NOTES as Record<string, any>)[id];
    return buildGame({
      id,
      pgn: fs.readFileSync(dir + 'pgn/' + f, 'utf8'),
      pos: analysis[id],
      openings,
      hand,
      meta: hand ? { ending: hand.ending } : {},
    });
  })
  .sort((a, b) => b.year.localeCompare(a.year) || a.id.localeCompare(b.id));

for (const g of games) console.log(g.id, g.moves.length, g.opening, g.moves.filter((m) => m.moment).map((m) => m.moment).join(', '));
fs.writeFileSync(dir + '../src/games.json', JSON.stringify(games));
