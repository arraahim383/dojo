// One Stockfish (WASM) Web Worker, used by Play mode after you leave the real game.
let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let busy: Promise<unknown> = Promise.resolve();

function start() {
  if (ready) return ready;
  worker = new Worker(import.meta.env.BASE_URL + 'stockfish/stockfish.js');
  ready = new Promise((resolve) => {
    const onMsg = (e: MessageEvent) => {
      if (String(e.data) === 'readyok') {
        worker!.removeEventListener('message', onMsg);
        resolve();
      }
    };
    worker!.addEventListener('message', onMsg);
    worker!.postMessage('uci');
    worker!.postMessage('isready');
  });
  return ready;
}

/** Best move (UCI) for the position at roughly the given Elo. */
export function engineMove(fen: string, elo: number): Promise<string> {
  const job = busy.then(async () => {
    await start();
    return new Promise<string>((resolve) => {
      const onMsg = (e: MessageEvent) => {
        const line = String(e.data);
        if (line.startsWith('bestmove')) {
          worker!.removeEventListener('message', onMsg);
          resolve(line.split(' ')[1]);
        }
      };
      worker!.addEventListener('message', onMsg);
      worker!.postMessage('setoption name UCI_LimitStrength value true');
      worker!.postMessage(`setoption name UCI_Elo value ${elo}`);
      worker!.postMessage(`position fen ${fen}`);
      worker!.postMessage('go movetime 1500');
    });
  });
  busy = job.catch(() => undefined);
  return job;
}
