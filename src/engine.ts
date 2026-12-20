// One Stockfish (WASM) Web Worker: Play mode's opponent and the analysis of uploaded games.
import { Chess } from 'chess.js';
import type { PositionEval } from './analysis';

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

/** Sends the commands and collects output lines until "bestmove". Jobs run one at a time. */
function run(cmds: string[]): Promise<string[]> {
  const job = busy.then(async () => {
    await start();
    return new Promise<string[]>((resolve) => {
      const lines: string[] = [];
      const onMsg = (e: MessageEvent) => {
        const line = String(e.data);
        lines.push(line);
        if (line.startsWith('bestmove')) {
          worker!.removeEventListener('message', onMsg);
          resolve(lines);
        }
      };
      worker!.addEventListener('message', onMsg);
      cmds.forEach((c) => worker!.postMessage(c));
    });
  });
  busy = job.catch(() => undefined);
  return job;
}

/** Best move (UCI) for the position at roughly the given Elo. */
export async function engineMove(fen: string, elo: number): Promise<string> {
  const lines = await run(['setoption name UCI_LimitStrength value true', `setoption name UCI_Elo value ${elo}`, `position fen ${fen}`, 'go movetime 1500']);
  return lines[lines.length - 1].split(' ')[1];
}

/** Full-strength evaluation of a position, from White's view. */
export async function analyse(fen: string, depth = 14): Promise<PositionEval> {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { cp: c.turn() === 'w' ? -100000 : 100000, mate: 0, best: null, pv: [] };
  if (c.isDraw()) return { cp: 0, best: null, pv: [] };
  const lines = await run(['setoption name UCI_LimitStrength value false', `position fen ${fen}`, `go depth ${depth}`]);
  const info = lines.filter((l) => l.startsWith('info') && l.includes(' pv ')).pop() || '';
  const sign = c.turn() === 'w' ? 1 : -1;
  let cp = 0;
  let mate: number | null = null;
  let m = info.match(/score cp (-?\d+)/);
  if (m) cp = sign * +m[1];
  m = info.match(/score mate (-?\d+)/);
  if (m) {
    mate = sign * +m[1];
    cp = mate > 0 ? 100000 - Math.abs(mate) * 100 : -100000 + Math.abs(mate) * 100;
  }
  const pv = info.includes(' pv ') ? info.split(' pv ')[1].trim().split(' ') : [lines[lines.length - 1].split(' ')[1]];
  return { cp, mate, best: pv[0] || null, pv: pv.slice(0, 8) };
}
