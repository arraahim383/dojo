import data from './games.json';

export type Quality = 'Best' | 'Excellent' | 'Good' | 'Inaccuracy' | 'Mistake' | 'Blunder';

export interface GameMove {
  san: string;
  uci: string;
  fen: string; // position after the move
  eval: number; // centipawns, White's view, after the move (mates are capped at ±10000)
  mate?: number; // White's view: +3 = White mates in 3
  bestSan?: string; // engine's choice in the position before, when it differs from the move played
  bestUci?: string;
  threatUci?: string; // the opponent's best reply after this move
  threatSan?: string;
  quality: Quality;
  note: string;
  moment?: string; // Opening, Plan change, Turning point, Decisive mistake
  lossPct?: number; // only while building
}

export interface Game {
  id: string;
  white: string;
  black: string;
  event: string;
  year: string;
  result: string;
  ending: string;
  source: string;
  opening?: string;
  openingPlies: number;
  uploaded?: boolean;
  startEval: number;
  moves: GameMove[];
}

export const games = data as Game[];

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** "23. Qc2" or "23... g6" for the move at index ply (0-based). */
export function moveLabel(ply: number, san: string) {
  const n = Math.floor(ply / 2) + 1;
  return ply % 2 === 0 ? `${n}. ${san}` : `${n}... ${san}`;
}

export function formatEval(cp: number, mate?: number) {
  if (mate !== undefined) return mate === 0 ? '#' : mate > 0 ? `#${mate}` : `-#${-mate}`;
  const p = (cp / 100).toFixed(1);
  return cp > 0 ? `+${p}` : p === '-0.0' ? '0.0' : p;
}
