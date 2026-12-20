import type { Quality } from './games';

const COLORS: Record<Quality, string> = {
  Best: 'bg-green-700',
  Excellent: 'bg-green-800',
  Good: 'bg-stone-600',
  Inaccuracy: 'bg-yellow-700',
  Mistake: 'bg-orange-700',
  Blunder: 'bg-red-700',
};

export function QualityTag({ q }: { q: Quality }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${COLORS[q]}`}>{q}</span>;
}
