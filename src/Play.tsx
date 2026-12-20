import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import Board from './Board';
import { engineMove } from './engine';
import { moveLabel, type Game } from './games';

interface Deviation {
  ply: number;
  yourSan: string;
  realSan: string;
  realNote: string;
}

export default function Play({ game }: { game: Game }) {
  const [side, setSide] = useState<'w' | 'b' | null>(null);
  const [elo, setElo] = useState(2700);

  if (!side) {
    return (
      <div className="max-w-md space-y-4">
        <p>Pick a side. Your opponent plays the real game's moves while you match them. Play a different move and Stockfish takes over.</p>
        <div className="flex gap-2">
          <button className="btn flex-1" onClick={() => setSide('w')}>Replay as {game.white} (White)</button>
          <button className="btn flex-1" onClick={() => setSide('b')}>Replay as {game.black} (Black)</button>
        </div>
        <label className="block text-sm text-stone-400">
          Stockfish strength after you leave the game: <b className="text-stone-200">{elo}</b>
          <input type="range" min={1500} max={3100} step={100} value={elo} onChange={(e) => setElo(Number(e.target.value))} className="w-full mt-1" />
        </label>
      </div>
    );
  }
  return <PlayGame key={side} game={game} side={side} elo={elo} onRestart={() => setSide(null)} />;
}

function PlayGame({ game, side, elo, onRestart }: { game: Game; side: 'w' | 'b'; elo: number; onRestart: () => void }) {
  const chess = useRef(new Chess());
  const [fen, setFen] = useState(chess.current.fen());
  const [lastMove, setLastMove] = useState<string>();
  const [matched, setMatched] = useState(0);
  const [deviation, setDeviation] = useState<Deviation | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);

  const player = side === 'w' ? game.white : game.black;
  const waiting = thinking || chess.current.turn() !== side;
  const realTotal = game.moves.filter((_, i) => (i % 2 === 0) === (side === 'w')).length;

  const apply = (m: { from: string; to: string; promotion?: string } | string) => {
    const mv = chess.current.move(m);
    setLastMove(mv.from + mv.to);
    setFen(chess.current.fen());
    const c = chess.current;
    if (c.isCheckmate()) setOver(c.turn() === side ? 'You lost by checkmate.' : 'You won by checkmate!');
    else if (c.isDraw()) setOver('Draw.');
    return mv;
  };

  // The opponent's turn: the real move while you are still in the game, Stockfish after that.
  useEffect(() => {
    const c = chess.current;
    if (over) return;
    const ply = c.history().length;
    if (!deviation && ply >= game.moves.length) {
      setOver(`The real game ended here: ${game.ending}`);
      return;
    }
    if (c.turn() === side) return;
    let cancelled = false;
    setThinking(true);
    if (!deviation) {
      const t = setTimeout(() => {
        if (!cancelled) apply(game.moves[ply].san);
        setThinking(false);
      }, 800);
      return () => {
        cancelled = true;
        clearTimeout(t);
      };
    }
    engineMove(c.fen(), elo).then((uci) => {
      if (cancelled) return;
      apply({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      setThinking(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fen, deviation, over]); // eslint-disable-line react-hooks/exhaustive-deps

  const onMove = (from: string, to: string) => {
    const c = chess.current;
    if (over || waiting) return false;
    const ply = c.history().length;
    let mv;
    try {
      mv = apply({ from, to, promotion: 'q' });
    } catch {
      return false;
    }
    if (!deviation) {
      const real = game.moves[ply];
      if (mv.san === real.san) setMatched((n) => n + 1);
      else setDeviation({ ply, yourSan: mv.san, realSan: real.san, realNote: real.note });
    }
    return true;
  };

  const realResult = game.result === '1-0' ? 'w' : game.result === '0-1' ? 'b' : null;

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,560px)_1fr]">
      <Board fen={fen} orientation={side === 'w' ? 'white' : 'black'} lastMove={lastMove} onMove={over ? undefined : onMove} />
      <div className="space-y-3">
        <div className="rounded-lg bg-stone-800 p-4">
          <p className="font-semibold">You are {player}.</p>
          {!over && (
            <p className="mt-1 text-stone-300">
              {deviation
                ? waiting ? `Stockfish (${elo}) is thinking…` : 'Your move. You are playing Stockfish now.'
                : waiting ? 'Your opponent is playing the real move…' : `Your move. Find what ${player} played.`}
            </p>
          )}
          {!over && <p className="mt-2 text-sm text-stone-400">Real moves matched: {matched}</p>}
          {deviation && !over && (
            <p className="mt-2 text-sm text-stone-400">
              You left the game at {moveLabel(deviation.ply, deviation.yourSan)}. {player} played {deviation.realSan}.
            </p>
          )}
        </div>

        {over && (
          <div className="rounded-lg bg-stone-800 p-4 space-y-2">
            <p className="text-lg font-semibold">
              {over}
              {!deviation && realResult && (realResult === side ? ' You won.' : ' You lost.')}
            </p>
            <p>You matched {matched} of {player}'s {realTotal} real moves.</p>
            {deviation ? (
              <>
                <p>
                  You left the game at {moveLabel(deviation.ply, deviation.yourSan)}. {player} played{' '}
                  <b>{moveLabel(deviation.ply, deviation.realSan)}</b>.
                </p>
                <p className="text-stone-300">Why: {deviation.realNote}</p>
              </>
            ) : (
              <p>You played every move of the real game.</p>
            )}
            <button className="btn" onClick={onRestart}>Play again</button>
          </div>
        )}
      </div>
    </div>
  );
}
