// Uploaded PGNs: analysed in the browser with Stockfish, then kept in this browser's storage.
import { Chess } from 'chess.js';
import { buildGame, type Openings } from './analysis';
import { analyse } from './engine';
import type { Game } from './games';

const KEY = 'master-games-uploads';

export function loadUploads(): Game[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveUploads(games: Game[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(games));
  } catch {
    // storage full or unavailable: the games still work until the page is closed
  }
}

/** Splits a PGN file into games and keeps the ones chess.js can read. */
export function splitPgn(text: string): string[] {
  return text
    .replace(/\r/g, '')
    .split(/\n(?=\s*\[Event )/)
    .map((g) => g.trim())
    .filter((g) => {
      try {
        const c = new Chess();
        c.loadPgn(g);
        return c.history().length > 0;
      } catch {
        return false;
      }
    });
}

let openings: Promise<Openings> | null = null;

export async function analyseUpload(pgn: string, onProgress: (done: number, total: number) => void): Promise<Game> {
  openings ??= fetch(import.meta.env.BASE_URL + 'openings.json').then((r) => r.json());
  const game = new Chess();
  game.loadPgn(pgn);
  const c = new Chess();
  const fens = [c.fen()];
  for (const san of game.history()) {
    c.move(san);
    fens.push(c.fen());
  }
  const pos = [];
  for (let i = 0; i < fens.length; i++) {
    onProgress(i, fens.length);
    pos.push(await analyse(fens[i]));
  }
  const g = buildGame({ id: 'upload-' + Date.now(), pgn, pos, openings: await openings });
  return { ...g, uploaded: true };
}
