import { useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';

export interface BoardArrow {
  from: string;
  to: string;
  color: string;
}

interface Props {
  fen: string;
  orientation?: 'white' | 'black';
  arrows?: BoardArrow[];
  lastMove?: string; // uci
  onMove?: (from: string, to: string) => boolean; // only set when the user may move
}

export const MOVE_COLOR = 'rgba(34,197,94,0.85)';
export const THREAT_COLOR = 'rgba(239,68,68,0.85)';
export const BEST_COLOR = 'rgba(59,130,246,0.85)';

export default function Board({ fen, orientation = 'white', arrows = [], lastMove, onMove }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  const styles: Record<string, React.CSSProperties> = {};
  if (lastMove) {
    styles[lastMove.slice(0, 2)] = { background: 'rgba(250,204,21,0.35)' };
    styles[lastMove.slice(2, 4)] = { background: 'rgba(250,204,21,0.35)' };
  }
  if (selected) styles[selected] = { background: 'rgba(250,204,21,0.6)' };

  const ownPiece = (sq: string) => {
    const c = new Chess(fen);
    const p = c.get(sq as Square);
    return !!p && p.color === c.turn();
  };

  const clickSquare = (sq: string) => {
    if (!onMove) return;
    if (selected && selected !== sq && onMove(selected, sq)) return setSelected(null);
    setSelected(ownPiece(sq) ? sq : null);
  };

  return (
    <Chessboard
      options={{
        position: fen,
        boardOrientation: orientation,
        arrows: arrows.map((a) => ({ startSquare: a.from, endSquare: a.to, color: a.color })),
        squareStyles: styles,
        allowDragging: !!onMove,
        allowDrawingArrows: false,
        onPieceDrop: ({ sourceSquare, targetSquare }) => {
          setSelected(null);
          return !!onMove && !!targetSquare && onMove(sourceSquare, targetSquare);
        },
        onSquareClick: ({ square }) => clickSquare(square),
        darkSquareStyle: { backgroundColor: '#8b6b4e' },
        lightSquareStyle: { backgroundColor: '#e3d3b8' },
      }}
    />
  );
}
