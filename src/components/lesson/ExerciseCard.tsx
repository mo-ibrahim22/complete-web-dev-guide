import { useState } from 'react';
import { Eye, EyeOff, Lightbulb, Target, ClipboardList } from 'lucide-react';
import type { Exercise } from '../../content/types';
import { useT } from '../../i18n/useT';
import { RichText } from '../common/RichText';
import { DifficultyBadge } from '../common/Badges';
import { CodeBlock } from './CodeBlock';

export function ExerciseCard({ exercise, n }: { exercise: Exercise; n: number }) {
  const { tr, L, num } = useT();
  const [hints, setHints] = useState(0);
  const [solution, setSolution] = useState(false);
  const allHints = exercise.hints ?? [];

  return (
    <div className="rounded-xl border border-line bg-elev p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-sm font-bold text-accent-text">{num(n)}</span>
        <h3 className="!m-0 text-[1.05em] font-semibold">{L(exercise.title)}</h3>
        <DifficultyBadge level={exercise.difficulty} />
      </div>

      <div className="mt-4">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-muted">
          <ClipboardList size={15} /> {tr('requirements')}
        </div>
        <ul className="!mt-1">
          {exercise.requirements.map((r, i) => (
            <li key={i}>
              <RichText text={L(r)} />
            </li>
          ))}
        </ul>
      </div>

      {exercise.expected && (
        <div className="mt-3 rounded-lg bg-sunk px-4 py-2.5">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-muted">
            <Target size={15} /> {tr('expected')}
          </div>
          <div className="mt-1 text-[0.95em]">
            <RichText text={L(exercise.expected)} />
          </div>
        </div>
      )}

      {hints > 0 && (
        <ol className="!mt-3 space-y-1.5 !ps-0 !list-none">
          {allHints.slice(0, hints).map((h, i) => (
            <li key={i} className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[0.95em] animate-fade-in">
              <Lightbulb size={16} className="mt-1 shrink-0 text-amber-500" />
              <span>
                <strong>
                  {tr('hint')} {num(i + 1)}:
                </strong>{' '}
                <RichText text={L(h)} />
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {hints < allHints.length && (
          <button type="button" onClick={() => setHints((h) => h + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-sunk">
            <Lightbulb size={15} /> {tr('showHint')} ({num(hints + 1)}/{num(allHints.length)})
          </button>
        )}
        <button
          type="button"
          onClick={() => setSolution((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-sunk"
          aria-expanded={solution}
        >
          {solution ? <EyeOff size={15} /> : <Eye size={15} />} {solution ? tr('hideSolution') : tr('showSolution')}
        </button>
      </div>
      {!solution && <p className="!mb-0 !mt-2 text-xs text-subtle">{tr('solutionWarning')}</p>}

      {solution && (
        <div className="mt-2 animate-fade-in">
          <CodeBlock lang={exercise.solution.lang} code={exercise.solution.code} title={{ ar: tr('solution'), en: tr('solution') }} />
          <div className="rounded-lg border-s-4 border-accent bg-accent-soft/50 px-4 py-2.5">
            <div className="text-sm font-semibold text-accent-text">{tr('explanation')}</div>
            <p className="!my-1">
              <RichText text={L(exercise.explanation)} />
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
