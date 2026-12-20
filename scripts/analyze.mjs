// Runs native Stockfish (STOCKFISH env var, default /usr/games/stockfish) at DEPTH (default 18) over
// every position of each game in scripts/pgn that scripts/analysis.json does not have yet.
// Scores are from White's view; mates are stored as ±(100000 - 100 * moves).
import fs from 'fs';
import { spawn } from 'child_process';
import { Chess } from 'chess.js';

const dir = new URL('.', import.meta.url).pathname;
const sf = spawn(process.env.STOCKFISH || '/usr/games/stockfish');
let buf = '';
let lines = [];
let waiter = null;
sf.stdout.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const l = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    lines.push(l);
    if (waiter && waiter.re.test(l)) {
      const w = waiter;
      waiter = null;
      w.res(lines);
      lines = [];
    }
  }
});
const send = (s) => sf.stdin.write(s + '\n');
const until = (re) => new Promise((res) => (waiter = { re, res }));

send('uci');
await until(/^uciok/);
send('setoption name Threads value 4');
send('setoption name Hash value 256');
send('isready');
await until(/^readyok/);

async function evalFen(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { mate: 0, cp: c.turn() === 'w' ? -100000 : 100000, best: null, pv: [] };
  if (c.isDraw()) return { cp: 0, best: null, pv: [] };
  send('position fen ' + fen);
  send(`go depth ${process.env.DEPTH || 18}`);
  const ls = await until(/^bestmove/);
  const info = ls.filter((l) => l.startsWith('info') && l.includes(' pv ')).pop();
  const sign = c.turn() === 'w' ? 1 : -1;
  let cp = null;
  let mate = null;
  let m = info.match(/score cp (-?\d+)/);
  if (m) cp = sign * +m[1];
  m = info.match(/score mate (-?\d+)/);
  if (m) {
    mate = sign * +m[1];
    cp = mate > 0 ? 100000 - Math.abs(mate) * 100 : -100000 + Math.abs(mate) * 100;
  }
  const pv = info.split(' pv ')[1].split(' ');
  return { cp, mate, best: pv[0], pv: pv.slice(0, 8), depth: +info.match(/depth (\d+)/)[1] };
}

const file = dir + 'analysis.json';
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
for (const f of fs.readdirSync(dir + 'pgn')) {
  const id = f.replace(/\.pgn$/, '');
  if (out[id]) continue;
  const game = new Chess();
  game.loadPgn(fs.readFileSync(dir + 'pgn/' + f, 'utf8'));
  const c = new Chess();
  const pos = [await evalFen(c.fen())];
  for (const san of game.history()) {
    c.move(san);
    pos.push(await evalFen(c.fen()));
  }
  out[id] = pos;
  console.log(id, pos.length, 'positions');
  fs.writeFileSync(file, JSON.stringify(out));
}
send('quit');
