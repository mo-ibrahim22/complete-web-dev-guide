import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, CornerDownRight, AlertOctagon } from 'lucide-react';
import type { InterviewQuestion } from '../../content/types';
import type { LessonRef } from '../../content';
import { useT } from '../../i18n/useT';
import { RichText } from '../common/RichText';
import { DifficultyBadge, KindBadge } from '../common/Badges';
import { CodeBlock } from './CodeBlock';

export function InterviewAnswer({ q }: { q: InterviewQuestion }) {
  const { tr, L } = useT();
  return (
    <div className="animate-fade-in">
      <div className="prose-lesson">
        {L(q.a)
          .split(/\n{2,}/)
          .map((para, i) => (
            <p key={i}>
              <RichText text={para} />
            </p>
          ))}
      </div>
      {q.code && <CodeBlock lang={q.code.lang} code={q.code.code} />}
      {q.followUps && q.followUps.length > 0 && (
        <div className="mt-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-muted">
            <CornerDownRight size={15} /> {tr('followUps')}
          </div>
          <div className="mt-0.5 text-xs text-subtle">{tr('followUpsHint')}</div>
          <ul className="mt-1.5 list-disc space-y-1 ps-6 text-[0.95em] text-muted">
            {q.followUps.map((f, i) => (
              <li key={i}>
                <RichText text={L(f)} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {q.mistakes && q.mistakes.length > 0 && (
        <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/5 px-3 py-2">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-rose-500">
            <AlertOctagon size={15} /> {tr('commonMistakes')}
          </div>
          <ul className="mt-1 list-disc space-y-1 ps-6 text-[0.95em]">
            {q.mistakes.map((m, i) => (
              <li key={i}>
                <RichText text={L(m)} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function InterviewCard({ q, source }: { q: InterviewQuestion; source?: LessonRef }) {
  const { tr, L } = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-line bg-elev">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3.5 text-start">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <DifficultyBadge level={q.level} />
            {q.kind && <KindBadge kind={q.kind} />}
          </div>
          <div className="font-medium leading-relaxed">
            <RichText text={L(q.q)} />
          </div>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs text-subtle">
          {open ? tr('hideAnswer') : tr('showAnswer')}
          <ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {open && (
        <div className="border-t border-line px-4 pb-4 pt-1">
          <InterviewAnswer q={q} />
          {source && (
            <div className="mt-3 text-xs text-subtle">
              {tr('fromLesson')}:{' '}
              <Link to={`/lesson/${source.lesson.id}`} className="xref">
                {L(source.lesson.title)}
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
