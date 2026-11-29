import type { Difficulty, InterviewKind, InterviewLevel } from '../../content/types';
import { useT } from '../../i18n/useT';

const levelColor: Record<string, string> = {
  beginner: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  junior: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/30',
  intermediate: 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/30',
  mid: 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/30',
  advanced: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

export function DifficultyBadge({ level }: { level: Difficulty | InterviewLevel }) {
  const { tr } = useT();
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[0.72rem] font-medium ${levelColor[level]}`}>{tr(level)}</span>;
}

export function KindBadge({ kind }: { kind: InterviewKind }) {
  const { tr } = useT();
  return <span className="inline-flex items-center rounded-full border border-line bg-sunk px-2 py-0.5 text-[0.72rem] text-muted">{tr(kind)}</span>;
}
