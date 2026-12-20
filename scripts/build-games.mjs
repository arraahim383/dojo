// Builds src/games.json from the real PGNs (scripts/pgn), the Stockfish analysis (scripts/analysis.json,
// made by scripts/analyze.mjs) and the hand-written notes (scripts/notes.mjs).
// Every move is checked with chess.js; every generated note comes straight from the analysis.
import fs from 'fs';
import { Chess } from 'chess.js';
import { NOTES } from './notes.mjs';

const dir = new URL('.', import.meta.url).pathname;
const analysis = JSON.parse(fs.readFileSync(dir + 'analysis.json', 'utf8'));
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CAP = 10000;

const win = (cp) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const clamp = (cp) => Math.max(-CAP, Math.min(CAP, cp));

function describe(cp, mate) {
  if (mate !== undefined && mate !== null) return mate > 0 ? 'White has a forced mate' : 'Black has a forced mate';
  const side = cp > 0 ? 'White' : 'Black';
  const a = Math.abs(cp);
  if (a <= 30) return 'the position is roughly equal';
  if (a <= 80) return `${side} has a slight edge`;
  if (a <= 200) return `${side} has a clear advantage`;
  return `${side} is winning`;
}

function quality(played, best, lossPct) {
  if (played === best) return 'Best';
  if (lossPct < 2) return 'Excellent';
  if (lossPct < 5) return 'Good';
  if (lossPct < 10) return 'Inaccuracy';
  if (lossPct < 20) return 'Mistake';
  return 'Blunder';
}

const uciToSan = (fen, uci) => {
  try {
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
  } catch {
    return undefined;
  }
};

// SAN with move numbers, e.g. "24...Ba6 25.Kh2 h5".
const numbered = (sans, ply) =>
  sans.map((san, i) => {
    const p = ply + i;
    const n = Math.floor(p / 2) + 1;
    return p % 2 === 0 ? `${n}.${san}` : i === 0 ? `${n}...${san}` : san;
  }).join(' ');

const pvToSan = (fen, pv, n) => {
  const c = new Chess(fen);
  const out = [];
  for (const u of pv.slice(0, n)) {
    try {
      out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
    } catch {
      break;
    }
  }
  return out;
};

// What the move does, from the board alone.
const files = 'abcdefgh';
function isPassed(board, sq, color) {
  const f = files.indexOf(sq[0]);
  const r = +sq[1];
  for (let df = -1; df <= 1; df++) {
    const ff = files[f + df];
    if (!ff) continue;
    for (let rr = 1; rr <= 8; rr++) {
      if (color === 'w' ? rr <= r : rr >= r) continue;
      const p = board.get(ff + rr);
      if (p && p.type === 'p' && p.color !== color) return false;
    }
  }
  return true;
}
const pieceCount = (c) => c.board().flat().filter((p) => p && p.type !== 'p' && p.type !== 'k').length;

function actionText(before, mv, ply) {
  const piece = NAMES[mv.piece];
  const after = new Chess(mv.after);
  if (mv.san.startsWith('O-O-O')) return 'Castles queenside, bringing the king to safety and the rook to the centre.';
  if (mv.san.startsWith('O-O')) return 'Castles kingside, tucking the king away and connecting the rooks.';
  const forward = (mv.color === 'w' ? 1 : -1) * (+mv.to[1] - +mv.from[1]);
  const endgame = pieceCount(after) <= 6;
  const wing = 'abc'.includes(mv.to[0]) ? 'queenside' : 'fgh'.includes(mv.to[0]) ? 'kingside' : 'centre';
  let t;
  if (mv.captured) t = `The ${piece} takes the ${NAMES[mv.captured]} on ${mv.to}`;
  else if (mv.promotion) t = `The pawn promotes to a ${NAMES[mv.promotion]} on ${mv.to}`;
  else if (mv.piece === 'p' && isPassed(after, mv.to, mv.color)) t = `Pushes the passed ${mv.to[0]}-pawn to ${mv.to}, one step closer to promotion`;
  else if (mv.piece === 'p' && ply < 20 && /^[cdef][45]$/.test(mv.to)) t = `The ${mv.to[0]}-pawn advances to ${mv.to}, claiming space in the centre`;
  else if (mv.piece === 'p') t = wing === 'centre' ? `The ${mv.to[0]}-pawn advances to ${mv.to} in the centre` : `The ${mv.to[0]}-pawn advances to ${mv.to}, gaining space on the ${wing}`;
  else if (mv.piece !== 'k' && ply < 24 && ['1', '8'].includes(mv.from[1])) t = `Develops the ${piece} to ${mv.to}`;
  else if (mv.piece === 'k' && endgame) t = `The king steps to ${mv.to}, joining the fight as endgames demand`;
  else if (mv.piece === 'k') t = `The king steps to ${mv.to}, out of harm's way`;
  else if (mv.piece === 'r' && !after.board().some((row) => row.some((p) => p && p.type === 'p' && p.square[0] === mv.to[0])) && mv.from[0] !== mv.to[0])
    t = `The rook takes the open ${mv.to[0]}-file`;
  else if (['d4', 'e4', 'd5', 'e5'].includes(mv.to)) t = `The ${piece} centralises on ${mv.to}`;
  else if (forward < 0) t = `The ${piece} drops back to ${mv.to} to regroup`;
  else t = `The ${piece} moves up to ${mv.to}`;
  if (mv.san.includes('+')) t += ' with check';

  // Enemy pieces the moved piece now attacks that are worth more, or are undefended.
  const them = after.turn();
  const targets = [];
  for (const row of after.board())
    for (const sq of row) {
      if (!sq || sq.color !== them || sq.type === 'k') continue;
      if (!after.attackers(sq.square, mv.color).includes(mv.to)) continue;
      const defended = after.attackers(sq.square, them).length > 0;
      if (VALUE[sq.type] > VALUE[mv.promotion || mv.piece] || !defended) targets.push(`the ${NAMES[sq.type]} on ${sq.square}`);
    }
  if (targets.length) t += `, hitting ${targets.slice(0, 2).join(' and ')}`;
  return t + '.';
}

const out = [];
for (const [id, meta] of Object.entries(NOTES)) {
  const pgn = fs.readFileSync(`${dir}pgn/${id}.pgn`, 'utf8');
  const game = new Chess();
  game.loadPgn(pgn);
  const h = game.header();
  const history = game.history({ verbose: true });
  const pos = analysis[id];
  if (!pos || pos.length !== history.length + 1) throw new Error(`${id}: analysis does not match the game`);
  for (const k of Object.keys(meta.moments).concat(Object.keys(meta.notes))) if (+k >= history.length) throw new Error(`${id}: note on ply ${k} past the end`);

  const moves = history.map((mv, ply) => {
    const pre = pos[ply];
    const post = pos[ply + 1];
    const mover = mv.color === 'w' ? 1 : -1;
    const lossPct = Math.max(0, win(mover * pre.cp) - win(mover * post.cp));
    const uci = mv.from + mv.to + (mv.promotion || '');
    const q = quality(uci, pre.best, lossPct);
    const bestSan = q !== 'Best' && pre.best ? uciToSan(mv.before, pre.best) : undefined;
    const threatSan = post.best ? uciToSan(mv.after, post.best) : undefined;

    let note = meta.notes[ply] || meta.moments[ply]?.text;
    if (!note) {
      note = actionText(mv.before, mv, ply);
      if (q === 'Best' || q === 'Excellent' || q === 'Good') note += ` Afterwards ${describe(post.cp, post.mate)}.`;
      else {
        const line = numbered(pvToSan(mv.before, pre.pv, 3), ply);
        note += ` ${q === 'Blunder' ? 'A serious error' : q === 'Mistake' ? 'A mistake' : 'Not the most accurate'}: ${describe(post.cp, post.mate)} now, where before ${describe(pre.cp, pre.mate)}. Stockfish wanted ${line}.`;
      }
      if (post.best && threatSan) {
        note += ` The likely plan from here, per Stockfish: ${numbered(pvToSan(mv.after, post.pv, 4), ply + 1)}.`;
      }
    }
    return {
      san: mv.san,
      uci,
      fen: mv.after,
      eval: clamp(post.cp),
      ...(post.mate !== undefined && post.mate !== null ? { mate: post.mate } : {}),
      ...(bestSan ? { bestSan, bestUci: pre.best } : {}),
      ...(post.best ? { threatUci: post.best, threatSan } : {}),
      quality: q,
      note,
      ...(meta.moments[ply] ? { moment: meta.moments[ply].label } : {}),
    };
  });

  out.push({
    id,
    white: meta.white,
    black: meta.black,
    event: meta.event,
    year: h.Date.slice(0, 4),
    result: h.Result,
    ending: meta.ending,
    source: meta.source,
    startEval: clamp(pos[0].cp),
    moves,
  });
  console.log(id, moves.length, 'moves', Object.keys(meta.moments).length, 'moments', Object.keys(meta.notes).length, 'hand notes');
}
fs.writeFileSync(new URL('../src/games.json', import.meta.url), JSON.stringify(out));
