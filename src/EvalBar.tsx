import { formatEval } from './games';

/** Vertical bar, White's view: the white part grows as White's advantage grows. */
export default function EvalBar({ cp, mate, flipped }: { cp: number; mate?: number; flipped?: boolean }) {
  const white = mate !== undefined ? (mate > 0 || (mate === 0 && cp > 0) ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-0.004 * cp)) - 1);
  return (
    <div className={`relative w-6 shrink-0 rounded overflow-hidden bg-stone-800 flex ${flipped ? 'flex-col' : 'flex-col-reverse'}`}>
      <div className="bg-stone-100 transition-all duration-500" style={{ height: `${white}%` }} />
      <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-[10px] text-center font-semibold text-stone-400 mix-blend-difference">
        {formatEval(cp, mate)}
      </span>
    </div>
  );
}
