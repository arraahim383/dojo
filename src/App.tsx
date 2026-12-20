import { useState } from 'react';
import Play from './Play';
import Watch from './Watch';
import { games, type Game } from './games';

export default function App() {
  const [open, setOpen] = useState<{ game: Game; mode: 'watch' | 'play' } | null>(null);

  return (
    <div className="mx-auto max-w-5xl p-4">
      <header className="mb-4 flex items-center gap-3">
        {open && <button className="btn" onClick={() => setOpen(null)}>← Games</button>}
        <h1 className="text-xl font-bold">Master Games</h1>
      </header>

      {open ? (
        <>
          <div className="mb-4">
            <h2 className="text-lg font-semibold">{open.game.white} vs {open.game.black}</h2>
            <p className="text-sm text-stone-400">{open.game.event}, {open.game.year} · Result {open.game.result}</p>
          </div>
          {open.mode === 'watch' ? <Watch game={open.game} /> : <Play game={open.game} />}
        </>
      ) : (
        <div className="space-y-2">
          {games.map((g) => (
            <div key={g.id} className="flex items-center gap-3 rounded-lg bg-stone-800 p-3">
              <div className="flex-1">
                <div className="font-semibold">{g.white} vs {g.black}</div>
                <div className="text-sm text-stone-400">{g.event}, {g.year} · {g.result}</div>
              </div>
              <button className="btn" onClick={() => setOpen({ game: g, mode: 'watch' })}>Watch</button>
              <button className="btn" onClick={() => setOpen({ game: g, mode: 'play' })}>Play</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
