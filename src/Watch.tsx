import { useEffect, useState } from 'react';
import Board, { MOVE_COLOR, THREAT_COLOR, type BoardArrow } from './Board';
import EvalBar from './EvalBar';
import { formatEval, moveLabel, START_FEN, type Game } from './games';
import { QualityTag } from './QualityTag';

const SPEEDS = [
  { label: 'Slow', ms: 8000 },
  { label: 'Normal', ms: 4000 },
  { label: 'Fast', ms: 1500 },
];

export default function Watch({ game }: { game: Game }) {
  const [shown, setShown] = useState(0); // number of moves on the board
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(SPEEDS[0].ms);
  const total = game.moves.length;
  const move = shown > 0 ? game.moves[shown - 1] : null;

  useEffect(() => {
    if (!playing) return;
    if (shown >= total) return setPlaying(false);
    const t = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 1500 : speed);
    return () => clearTimeout(t);
  }, [playing, shown, speed, total]);

  const go = (n: number) => {
    setPlaying(false);
    setShown(Math.max(0, Math.min(total, n)));
  };

  const arrows: BoardArrow[] = [];
  if (move) arrows.push({ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), color: MOVE_COLOR });
  if (move?.threatUci) arrows.push({ from: move.threatUci.slice(0, 2), to: move.threatUci.slice(2, 4), color: THREAT_COLOR });

  const moments = game.moves.map((m, i) => ({ ...m, i })).filter((m) => m.moment);

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,560px)_1fr]">
      <div>
        <div className="flex gap-2">
          <EvalBar cp={move ? move.eval : game.startEval} mate={move?.mate} />
          <div className="flex-1">
            <Board fen={move ? move.fen : START_FEN} arrows={arrows} lastMove={move?.uci} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <button className="btn" onClick={() => go(0)} aria-label="Start">⏮</button>
          <button className="btn" onClick={() => go(shown - 1)} aria-label="Back">◀</button>
          <button className="btn w-24" onClick={() => (shown >= total ? (setShown(0), setPlaying(true)) : setPlaying(!playing))}>
            {playing ? 'Pause' : shown >= total ? 'Replay' : 'Play'}
          </button>
          <button className="btn" onClick={() => go(shown + 1)} aria-label="Forward">▶</button>
          <button className="btn" onClick={() => go(total)} aria-label="End">⏭</button>
          <select className="btn" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Speed">
            {SPEEDS.map((s) => (
              <option key={s.ms} value={s.ms}>{s.label}</option>
            ))}
          </select>
          <span className="text-sm text-stone-400 ml-auto">Move {Math.ceil(shown / 2)} of {Math.ceil(total / 2)}</span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg bg-stone-800 p-4 min-h-40">
          {move ? (
            <>
              {move.moment && <div className="text-xs font-semibold uppercase tracking-wide text-amber-400 mb-1">★ {move.moment}</div>}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg font-semibold">{moveLabel(shown - 1, move.san)}</span>
                <QualityTag q={move.quality} />
                <span className="ml-auto text-sm text-stone-400">{formatEval(move.eval, move.mate)}</span>
              </div>
              <p className="leading-relaxed">{move.note}</p>
              {move.bestSan && <p className="mt-2 text-sm text-stone-400">Engine's best move: <b className="text-stone-200">{move.bestSan}</b></p>}
              {move.threatSan && <p className="mt-1 text-sm text-stone-400"><span className="text-red-400">Red arrow</span>: the main threat or reply, {move.threatSan}.</p>}
            </>
          ) : (
            <p className="text-stone-400">The game starts in a moment. Green arrow: the move played. Red arrow: the main threat.</p>
          )}
          {shown >= total && <p className="mt-3 font-semibold">{game.result}. {game.ending}</p>}
        </div>

        <div>
          <h3 className="text-sm font-semibold text-stone-400 mb-2">Key moments</h3>
          <div className="space-y-1">
            {moments.map((m) => (
              <button key={m.i} onClick={() => go(m.i + 1)} className={`block w-full text-left rounded px-3 py-2 text-sm ${shown === m.i + 1 ? 'bg-stone-700' : 'bg-stone-800 hover:bg-stone-700'}`}>
                <span className="text-amber-400">{m.moment}</span> · {moveLabel(m.i, m.san)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
