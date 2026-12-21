import { useEffect, useState } from 'react';
import Board from './Board';
import Play from './Play';
import Watch from './Watch';
import { games as builtIn, START_FEN, type Game } from './games';
import { startMusic, stopMusic } from './music';
import { analyseUpload, loadUploads, saveUploads, splitPgn } from './upload';

export default function App() {
  const [uploads, setUploads] = useState<Game[]>(loadUploads);
  const [open, setOpen] = useState<{ game: Game; mode: 'watch' | 'play' } | null>(null);
  const [selected, setSelected] = useState<Game>(builtIn[0]);
  const [progress, setProgress] = useState<string | null>(null);
  const [music, setMusic] = useState(false);
  const all = [...uploads, ...builtIn];

  const toggleMusic = () => {
    if (music) stopMusic();
    else startMusic();
    setMusic(!music);
  };

  const upload = async (file: File) => {
    const pgns = splitPgn(await file.text());
    if (!pgns.length) return setProgress('No games found in that file.');
    let list = uploads;
    for (let i = 0; i < pgns.length; i++) {
      const g = await analyseUpload(pgns[i], (done, total) =>
        setProgress(`Analysing game ${i + 1} of ${pgns.length}: position ${done + 1} of ${total}…`),
      );
      list = [g, ...list];
      setUploads(list);
      saveUploads(list);
      setSelected(g);
    }
    setProgress(null);
  };

  const remove = (g: Game) => {
    const list = uploads.filter((u) => u.id !== g.id);
    setUploads(list);
    saveUploads(list);
    if (selected.id === g.id) setSelected(builtIn[0]);
  };

  return (
    <div className="mx-auto max-w-5xl p-4">
      <header className="mb-4 flex items-center gap-3">
        {open && <button className="btn" onClick={() => setOpen(null)}>← Games</button>}
        <h1 className="text-xl font-bold">Master Games</h1>
        <button className="btn ml-auto" onClick={toggleMusic} aria-pressed={music}>
          {music ? '♪ Music on' : '♪ Music off'}
        </button>
      </header>

      {open ? (
        <>
          <div className="mb-4">
            <h2 className="text-lg font-semibold">{open.game.white} vs {open.game.black}</h2>
            <p className="text-sm text-stone-400">
              {[open.game.event, open.game.year].filter(Boolean).join(', ')} · Result {open.game.result}
            </p>
          </div>
          {open.mode === 'watch' ? <Watch game={open.game} /> : <Play game={open.game} />}
        </>
      ) : (
        <div className="grid gap-4 md:grid-cols-[minmax(0,420px)_1fr]">
          <div className="md:order-2">
            <div className="md:sticky md:top-4 space-y-3">
              <OpeningPreview game={selected} />
              <div className="flex gap-2">
                <button className="btn flex-1" onClick={() => setOpen({ game: selected, mode: 'watch' })}>Watch</button>
                <button className="btn flex-1" onClick={() => setOpen({ game: selected, mode: 'play' })}>Play</button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className={`btn block text-center ${progress?.startsWith('Analysing') ? 'pointer-events-none opacity-60' : ''}`}>
              Upload PGN
              <input type="file" accept=".pgn,text/plain" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </label>
            {progress && <p className="text-sm text-stone-400">{progress}</p>}
            {all.map((g) => (
              <div
                key={g.id}
                onClick={() => {
                  setSelected(g);
                  if (window.innerWidth < 768) window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex items-center gap-2 rounded-lg p-3 cursor-pointer ${selected.id === g.id ? 'bg-stone-700' : 'bg-stone-800 hover:bg-stone-700'}`}
              >
                <div className="flex-1">
                  <div className="font-semibold">{g.white} vs {g.black}</div>
                  <div className="text-sm text-stone-400">
                    {g.uploaded ? 'Uploaded' : [g.event, g.year].filter(Boolean).join(', ')} · {g.result}
                  </div>
                </div>
                {g.uploaded && (
                  <button className="text-sm text-stone-400 hover:text-stone-200" onClick={(e) => (e.stopPropagation(), remove(g))}>
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** A live board that plays through the selected game's opening, then starts again. */
function OpeningPreview({ game }: { game: Game }) {
  const plies = Math.max(game.openingPlies, Math.min(10, game.moves.length));
  const [shown, setShown] = useState(0);

  useEffect(() => setShown(0), [game.id]);
  useEffect(() => {
    const t = setTimeout(() => setShown((s) => (s >= plies ? 0 : s + 1)), shown >= plies ? 3000 : shown === 0 ? 800 : 1000);
    return () => clearTimeout(t);
  }, [shown, plies]);

  const move = shown > 0 ? game.moves[shown - 1] : null;
  return (
    <div>
      <Board fen={move ? move.fen : START_FEN} lastMove={move?.uci} />
      <p className="mt-2 font-semibold">{game.white} vs {game.black}</p>
      <p className="text-sm text-stone-400">{game.opening || 'Opening'}</p>
    </div>
  );
}
