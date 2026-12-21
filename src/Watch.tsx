import { useEffect, useState } from 'react';
import Board, { MOVE_COLOR, THREAT_COLOR, type BoardArrow } from './Board';
import EvalBar from './EvalBar';
import { formatEval, moveLabel, START_FEN, type Game } from './games';
import { QualityTag } from './QualityTag';

// Seconds per move at 1x. Slow by default so there is time to read each note.
const BASE_MS = 6000;
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export default function Watch({ game }: { game: Game }) {
  const [shown, setShown] = useState(0); // number of moves on the board
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const total = game.moves.length;
  const move = shown > 0 ? game.moves[shown - 1] : null;

  useEffect(() => {
    if (!playing) return;
    if (shown >= total) return setPlaying(false);
    const t = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 1500 : BASE_MS / speed);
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
          <SpeedControl speed={speed} onChange={setSpeed} />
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

/** YouTube-style playback speed: a button showing the speed, opening a panel with -, +, a slider and presets. */
function SpeedControl({ speed, onChange }: { speed: number; onChange: (s: number) => void }) {
  const [open, setOpen] = useState(false);
  const i = SPEEDS.indexOf(speed);
  return (
    <div className="relative">
      <button className="btn w-16" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Playback speed">
        {speed}x
      </button>
      {open && <div className="fixed inset-0 z-0" onClick={() => setOpen(false)} />}
      {open && (
        <div className="absolute bottom-full left-0 mb-2 z-10 w-64 rounded-lg bg-stone-900 border border-stone-700 p-3 shadow-xl">
          <div className="text-sm text-stone-400 mb-2">Playback speed</div>
          <div className="flex items-center gap-2">
            <button className="btn" onClick={() => onChange(SPEEDS[Math.max(0, i - 1)])} aria-label="Slower">−</button>
            <span className="flex-1 text-center font-semibold">{speed}x</span>
            <button className="btn" onClick={() => onChange(SPEEDS[Math.min(SPEEDS.length - 1, i + 1)])} aria-label="Faster">+</button>
          </div>
          <input
            type="range"
            min={0}
            max={SPEEDS.length - 1}
            value={i}
            onChange={(e) => onChange(SPEEDS[Number(e.target.value)])}
            className="w-full mt-3 accent-stone-200"
            aria-label="Speed slider"
          />
          <div className="flex gap-1 mt-2">
            {[0.5, 1, 1.5, 2].map((s) => (
              <button key={s} className={`flex-1 rounded py-1 text-sm ${s === speed ? 'bg-stone-200 text-stone-900' : 'bg-stone-700 hover:bg-stone-600'}`} onClick={() => onChange(s)}>
                {s}x
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
