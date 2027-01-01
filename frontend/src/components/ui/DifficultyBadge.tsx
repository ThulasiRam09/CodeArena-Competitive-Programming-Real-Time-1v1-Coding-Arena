import type { Difficulty } from '../../types/domain';

const STYLES: Record<Difficulty, string> = {
  EASY: 'bg-obsidian text-softWhite border-edge-strong',
  MEDIUM: 'bg-deep text-cerulean-electric border-cerulean/50',
  HARD: 'bg-cerulean-dim text-cerulean-electric border-cerulean-electric',
  EXPERT: 'badge-accepted',
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span
      className={`inline-flex items-center rounded-[3px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest ${STYLES[difficulty]}`}
    >
      {difficulty}
    </span>
  );
}
