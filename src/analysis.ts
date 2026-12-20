// Turns a game plus Stockfish analysis into what Watch and Play show: eval, best move, main reply,
// quality label, a plain-English note and key moments for every move.
// Used by scripts/build-games.ts for the built-in games and in the browser for uploaded games,
// so every note comes straight from the analysis.
import { Chess, type Move } from 'chess.js';
import type { Game, GameMove, Quality } from './games.ts';

/** Stockfish's view of one position: White's view, mates as ±(100000 - 100 * moves). */
export interface PositionEval {
  cp: number;
  mate?: number | null;
  best: string | null; // UCI
  pv: string[];
}

export interface HandNotes {
  moments: Record<number, { label: string; text: string }>;
  notes: Record<number, string>;
}

export type Openings = Record<string, string>; // "e4 e5 Nf3" -> "King's Knight Opening"

const NAMES: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CAP = 10000;

const win = (cp: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const clamp = (cp: number) => Math.max(-CAP, Math.min(CAP, cp));
const fmt = (cp: number, mate?: number | null) =>
  mate != null ? (mate > 0 ? `#${mate}` : `-#${-mate}`) : cp > 0 ? `+${(cp / 100).toFixed(1)}` : (cp / 100).toFixed(1).replace('-0.0', '0.0');

function describe(cp: number, mate?: number | null) {
  if (mate != null) return mate > 0 ? 'White has a forced mate' : 'Black has a forced mate';
  const side = cp > 0 ? 'White' : 'Black';
  const a = Math.abs(cp);
  if (a <= 30) return 'the position is roughly equal';
  if (a <= 80) return `${side} has a slight edge`;
  if (a <= 200) return `${side} has a clear advantage`;
  return `${side} is winning`;
}

function quality(played: string, best: string | null, lossPct: number): Quality {
  if (played === best) return 'Best';
  if (lossPct < 2) return 'Excellent';
  if (lossPct < 5) return 'Good';
  if (lossPct < 10) return 'Inaccuracy';
  if (lossPct < 20) return 'Mistake';
  return 'Blunder';
}

function pvToSan(fen: string, pv: string[], n: number) {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const u of pv.slice(0, n)) {
    try {
      out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
    } catch {
      break;
    }
  }
  return out;
}

/** SAN with move numbers, e.g. "24...Ba6 25.Kh2 h5". */
function numbered(sans: string[], ply: number) {
  return sans
    .map((san, i) => {
      const p = ply + i;
      const n = Math.floor(p / 2) + 1;
      return p % 2 === 0 ? `${n}.${san}` : i === 0 ? `${n}...${san}` : san;
    })
    .join(' ');
}

const label = (ply: number, san: string) => numbered([san], ply);

function isPassed(board: Chess, sq: string, color: string) {
  const files = 'abcdefgh';
  const f = files.indexOf(sq[0]);
  const r = +sq[1];
  for (let df = -1; df <= 1; df++) {
    const ff = files[f + df];
    if (!ff) continue;
    for (let rr = 1; rr <= 8; rr++) {
      if (color === 'w' ? rr <= r : rr >= r) continue;
      const p = board.get((ff + rr) as never);
      if (p && p.type === 'p' && p.color !== color) return false;
    }
  }
  return true;
}

const pieces = (c: Chess) => c.board().flat().filter((p) => p && p.type !== 'p' && p.type !== 'k').length;

/** What the move does, from the board alone. */
function actionText(mv: Move, ply: number) {
  const piece = NAMES[mv.piece];
  const after = new Chess(mv.after);
  if (mv.san.startsWith('O-O-O')) return 'Castles queenside, bringing the king to safety and the rook to the centre.';
  if (mv.san.startsWith('O-O')) return 'Castles kingside, tucking the king away and connecting the rooks.';
  const forward = (mv.color === 'w' ? 1 : -1) * (+mv.to[1] - +mv.from[1]);
  const wing = 'abc'.includes(mv.to[0]) ? 'queenside' : 'fgh'.includes(mv.to[0]) ? 'kingside' : 'centre';
  let t: string;
  if (mv.captured) t = `The ${piece} takes the ${NAMES[mv.captured]} on ${mv.to}`;
  else if (mv.promotion) t = `The pawn promotes to a ${NAMES[mv.promotion]} on ${mv.to}`;
  else if (mv.piece === 'p' && isPassed(after, mv.to, mv.color)) t = `Pushes the passed ${mv.to[0]}-pawn to ${mv.to}, one step closer to promotion`;
  else if (mv.piece === 'p' && ply < 20 && /^[cdef][45]$/.test(mv.to)) t = `The ${mv.to[0]}-pawn advances to ${mv.to}, claiming space in the centre`;
  else if (mv.piece === 'p') t = wing === 'centre' ? `The ${mv.to[0]}-pawn advances to ${mv.to} in the centre` : `The ${mv.to[0]}-pawn advances to ${mv.to}, gaining space on the ${wing}`;
  else if (mv.piece !== 'k' && ply < 24 && ['1', '8'].includes(mv.from[1])) t = `Develops the ${piece} to ${mv.to}`;
  else if (mv.piece === 'k' && pieces(after) <= 6) t = `The king steps to ${mv.to}, joining the fight as endgames demand`;
  else if (mv.piece === 'k') t = `The king steps to ${mv.to}, out of harm's way`;
  else if (mv.piece === 'r' && mv.from[0] !== mv.to[0] && !after.board().some((row) => row.some((p) => p && p.type === 'p' && p.square[0] === mv.to[0])))
    t = `The rook takes the open ${mv.to[0]}-file`;
  else if (['d4', 'e4', 'd5', 'e5'].includes(mv.to)) t = `The ${piece} centralises on ${mv.to}`;
  else if (forward < 0) t = `The ${piece} drops back to ${mv.to} to regroup`;
  else t = `The ${piece} moves up to ${mv.to}`;
  if (mv.san.includes('+')) t += ' with check';

  // Enemy pieces the moved piece now attacks that are worth more, or are undefended.
  const them = after.turn();
  const targets: string[] = [];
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

/** Longest prefix of the game found in the openings list: [ply count, name]. */
export function findOpening(sans: string[], openings: Openings): [number, string] | null {
  let found: [number, string] | null = null;
  for (let n = 1; n <= Math.min(sans.length, 36); n++) {
    const name = openings[sans.slice(0, n).join(' ')];
    if (name) found = [n, name];
  }
  return found;
}

interface BuildInput {
  id: string;
  pgn: string;
  pos: PositionEval[];
  openings: Openings;
  hand?: HandNotes;
  meta?: Partial<Pick<Game, 'white' | 'black' | 'event' | 'ending' | 'source'>>;
}

export function buildGame({ id, pgn, pos, openings, hand, meta = {} }: BuildInput): Game {
  const game = new Chess();
  game.loadPgn(pgn);
  const h = game.header();
  const history = game.history({ verbose: true });
  if (pos.length !== history.length + 1) throw new Error(`${id}: analysis does not match the game`);
  const sans = history.map((m) => m.san);
  const opening = findOpening(sans, openings);
  const white = meta.white || h.White || 'White';
  const black = meta.black || h.Black || 'Black';

  const moves: GameMove[] = history.map((mv, ply) => {
    const pre = pos[ply];
    const post = pos[ply + 1];
    const mover = mv.color === 'w' ? 1 : -1;
    const lossPct = Math.max(0, win(mover * pre.cp) - win(mover * post.cp));
    const uci = mv.from + mv.to + (mv.promotion || '');
    const q = quality(uci, pre.best, lossPct);
    const bestSan = q !== 'Best' && pre.best ? pvToSan(mv.before, [pre.best], 1)[0] : undefined;
    const threatSan = post.best ? pvToSan(mv.after, [post.best], 1)[0] : undefined;

    let note = actionText(mv, ply);
    if (q === 'Best' || q === 'Excellent' || q === 'Good') note += ` Afterwards ${describe(post.cp, post.mate)}.`;
    else
      note += ` ${q === 'Blunder' ? 'A serious error' : q === 'Mistake' ? 'A mistake' : 'Not the most accurate'}: ${describe(post.cp, post.mate)} now, where before ${describe(pre.cp, pre.mate)}. Stockfish wanted ${numbered(pvToSan(mv.before, pre.pv, 3), ply)}.`;
    if (post.best) note += ` The likely plan from here, per Stockfish: ${numbered(pvToSan(mv.after, post.pv, 4), ply + 1)}.`;

    return {
      san: mv.san,
      uci,
      fen: mv.after,
      eval: clamp(post.cp),
      ...(post.mate != null ? { mate: post.mate } : {}),
      ...(bestSan ? { bestSan, bestUci: pre.best! } : {}),
      ...(post.best ? { threatUci: post.best, threatSan } : {}),
      quality: q,
      note,
      lossPct,
    };
  });

  if (hand && Object.keys(hand.moments).length) {
    for (const [k, m] of Object.entries(hand.moments)) {
      moves[+k].moment = m.label;
      moves[+k].note = m.text;
    }
  } else autoMoments(moves, history, pos, h.Result || '*', opening, white, black);
  if (hand) for (const [k, text] of Object.entries(hand.notes)) moves[+k].note = text;
  moves.forEach((m) => delete m.lossPct);

  const winner = h.Result === '1-0' ? white : h.Result === '0-1' ? black : '';

  const last = moves.length ? label(moves.length - 1, moves[moves.length - 1].san) : '';
  const mated = game.isCheckmate();
  return {
    id,
    white,
    black,
    event: meta.event || h.EventName || h.Event || '',
    year: (h.Date || '').slice(0, 4).replace(/\?/g, ''),
    result: h.Result || '*',
    ending: meta.ending || (mated ? `${winner} won by checkmate.` : winner ? `The game ended after ${last} with a win for ${winner}.` : h.Result === '1/2-1/2' ? 'The game was drawn.' : 'The game ended here.'),
    source: meta.source || h.Source || '',
    opening: opening?.[1],
    openingPlies: opening?.[0] ?? 0,
    startEval: clamp(pos[0].cp),
    moves,
  };
}

/** Key moments from the analysis, for games without hand-written notes. */
function autoMoments(moves: GameMove[], history: Move[], pos: PositionEval[], result: string, opening: [number, string] | null, white: string, black: string) {
  const set = (ply: number, label: string, text: string) => {
    if (ply < 0 || ply >= moves.length || moves[ply].moment) return false;
    moves[ply].moment = label;
    moves[ply].note = text;
    return true;
  };
  const who = (ply: number) => (ply % 2 === 0 ? white : black);
  const ev = (ply: number) => fmt(pos[ply + 1].cp, pos[ply + 1].mate);

  if (opening && opening[0] >= 2) {
    const p = opening[0] - 1;
    set(p, 'Opening', `${label(p, moves[p].san)} reaches the ${opening[1]}. From here the players follow their own plans. Eval ${ev(p)}.`);
  }

  // Plan change: the queens come off, or the first pawn exchange after the opening.
  const queens = (fen: string) => (fen.split(' ')[0].match(/q/gi) || []).length;
  const qTrade = history.findIndex((m, i) => i > 0 && queens(m.after) === 0 && queens(history[i - 1].after) > 0);
  if (qTrade > 0)
    set(qTrade, 'Plan change', `After ${label(qTrade, moves[qTrade].san)} the queens are off the board. Without queens, king safety matters less: the kings come forward and the pawn structure decides the plans. Eval ${ev(qTrade)}.`);
  else {
    const start = opening ? opening[0] : 10;
    const px = history.findIndex((m, i) => i >= start && m.piece === 'p' && m.captured === 'p');
    if (px >= 0) set(px, 'Plan change', `${label(px, moves[px].san)} exchanges pawns and opens lines, changing what both sides aim for. Eval ${ev(px)}.`);
  }

  const winSide = result === '1-0' ? 0 : result === '0-1' ? 1 : -1;
  if (winSide < 0) return;
  const winner = winSide === 0 ? white : black;
  // Decisive mistake: the loser's costliest move.
  let worst = -1;
  moves.forEach((m, i) => {
    if (i % 2 !== winSide && (worst < 0 || m.lossPct! > moves[worst].lossPct!)) worst = i;
  });
  if (worst >= 0 && moves[worst].lossPct! >= 8) {
    const m = moves[worst];
    set(
      worst,
      'Decisive mistake',
      `${label(worst, m.san)} is the costliest move of the game. ${m.bestSan ? `Stockfish wanted ${numbered(pvToSan(history[worst].before, pos[worst].pv, 3), worst)}. ` : ''}The eval swings from ${fmt(pos[worst].cp, pos[worst].mate)} to ${ev(worst)}, and ${winner} goes on to win.`,
    );
  }
  // Turning point: from this move on the winner keeps at least a clear edge to the end.
  const sign = winSide === 0 ? 1 : -1;
  let tp = moves.length - 1;
  while (tp > 0 && sign * pos[tp].cp > 150) tp--;
  if ((worst < 0 || tp < worst) && tp < moves.length - 1 && sign * pos[tp + 1].cp > 150) {
    const m = moves[tp];
    set(
      tp,
      'Turning point',
      `${label(tp, m.san)} by ${who(tp)} is where the game turns: from here ${winner} keeps a clear advantage to the end (eval ${ev(tp)}).${m.bestSan ? ` Stockfish preferred ${m.bestSan}.` : ''}`,
    );
  }
}
