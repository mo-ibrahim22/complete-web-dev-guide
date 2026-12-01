import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';
import { lessonById, lessonsOf, moduleById, stages, totals } from '../content';
import { useT } from '../i18n/useT';
import { useApp } from '../store/AppState';
import { useProgress } from '../hooks/useProgress';
import { ProgressBar, ProgressRing } from '../components/common/ProgressRing';
import { ModuleIcon } from '../components/common/ModuleIcon';
import { useToast } from '../components/common/Toast';
import { ui } from '../i18n/ui';

export function ProgressPage() {
  const { tr, L, num } = useT();
  const { quizResults, resetProgress, recent } = useApp();
  const progress = useProgress();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    document.title = `${L(ui.progress)} · ${L(ui.appShort)}`;
  }, [L]);
  const quizzes = Object.values(quizResults);
  const avg = quizzes.length ? quizzes.reduce((s, q) => s + q.score / q.total, 0) / quizzes.length : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-bold">
        <BarChart3 className="text-accent-text" /> {tr('progress')}
      </h1>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-xl border border-line bg-elev p-4">
          <ProgressRing value={progress.overall} size={56} stroke={6} />
          <div>
            <div className="text-2xl font-bold">{num(Math.round(progress.overall * 100))}%</div>
            <div className="text-sm text-subtle">{tr('overall')}</div>
          </div>
        </div>
        <div className="rounded-xl border border-line bg-elev p-4">
          <div className="text-2xl font-bold">
            {num(progress.overallCount)} <span className="text-base font-normal text-subtle">/ {num(totals.lessons)}</span>
          </div>
          <div className="text-sm text-subtle">{tr('completedLessons')}</div>
        </div>
        <div className="rounded-xl border border-line bg-elev p-4">
          <div className="text-2xl font-bold">
            {num(quizzes.length)} · {num(Math.round(avg * 100))}%
          </div>
          <div className="text-sm text-subtle">
            {tr('quizzesTaken')} · {tr('avgScore')}
          </div>
        </div>
      </div>

      <div className="mt-10 space-y-8">
        {stages.map((s) => (
          <section key={s.id}>
            <div className="mb-3 flex items-center gap-3">
              <h2 className="flex-1 font-semibold">
                {tr('stageOf', { n: num(s.number) })} · {L(s.title)}
              </h2>
              <span className="font-mono text-sm text-subtle">{num(Math.round(progress.stage(s.id) * 100))}%</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {s.moduleIds.map((mid) => {
                const m = moduleById.get(mid)!;
                return (
                  <Link key={mid} to={`/module/${mid}`} className="flex items-center gap-3 rounded-lg border border-line bg-elev px-3 py-2.5 hover:border-accent">
                    <ModuleIcon name={m.icon} size={16} className="text-accent-text" />
                    <span className="min-w-0 flex-1 truncate text-sm">{L(m.title)}</span>
                    <ProgressBar value={progress.module(mid)} className="w-20" />
                    <span className="w-12 text-end font-mono text-xs text-subtle">
                      {num(progress.moduleCount(mid))}/{num(lessonsOf(mid).length)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {quizzes.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-semibold">{tr('quizzesTaken')}</h2>
          <ul className="divide-y divide-line rounded-xl border border-line bg-elev">
            {Object.entries(quizResults)
              .sort((a, b) => b[1].at - a[1].at)
              .map(([id, r]) => {
                const ref = lessonById.get(id);
                if (!ref) return null;
                return (
                  <li key={id} className="flex items-center gap-3 px-4 py-2 text-sm">
                    <Link to={`/lesson/${id}#quiz`} className="flex-1 hover:text-accent-text">
                      {L(ref.lesson.title)}
                    </Link>
                    <span className="font-mono">
                      {num(r.score)}/{num(r.total)}
                    </span>
                  </li>
                );
              })}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-3 font-semibold">{tr('recentlyViewed')}</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-subtle">{tr('noRecent')}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {recent.map((id) => {
              const r = lessonById.get(id);
              return r ? (
                <Link key={id} to={`/lesson/${id}`} className="rounded-lg border border-line bg-elev px-3 py-1 text-sm hover:border-accent">
                  {L(r.lesson.title)}
                </Link>
              ) : null;
            })}
          </div>
        )}
      </section>

      <div className="mt-12 border-t border-line pt-6">
        {!confirm ? (
          <button type="button" onClick={() => setConfirm(true)} className="rounded-lg border border-rose-500/50 px-4 py-2 text-sm text-rose-500 hover:bg-rose-500/10">
            {tr('resetProgress')}
          </button>
        ) : (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/5 p-4 text-sm">
            <p>{tr('resetConfirm')}</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  setConfirm(false);
                  toast(tr('progressReset'));
                }}
                className="rounded-lg bg-rose-500 px-3 py-1.5 font-semibold text-white"
              >
                {tr('confirm')}
              </button>
              <button type="button" onClick={() => setConfirm(false)} className="rounded-lg border border-line px-3 py-1.5">
                {tr('cancel')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
