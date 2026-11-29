import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, Link2, Rocket } from 'lucide-react';
import { groupedLessons, moduleById, modules, stageById } from '../content';
import { useT } from '../i18n/useT';
import { useApp } from '../store/AppState';
import { useProgress } from '../hooks/useProgress';
import { ModuleIcon } from '../components/common/ModuleIcon';
import { ProgressBar } from '../components/common/ProgressRing';
import { DifficultyBadge } from '../components/common/Badges';
import { RichText } from '../components/common/RichText';
import { NotFound } from './NotFound';
import { ui } from '../i18n/ui';

export function ModulePage() {
  const { id = '' } = useParams();
  const { tr, L, num } = useT();
  const { completed } = useApp();
  const progress = useProgress();
  const m = moduleById.get(id);
  useEffect(() => {
    if (m) document.title = `${L(m.title)} · ${L(ui.appShort)}`;
    window.scrollTo({ top: 0 });
  }, [m, L]);
  if (!m) return <NotFound />;

  const stage = stageById.get(m.stageId)!;
  const groups = groupedLessons(m.id);
  const lessons = groups.flatMap((g) => g.lessons);
  const minutes = lessons.reduce((s, l) => s + l.minutes, 0);
  const firstOpen = lessons.find((l) => !completed.has(l.id)) ?? lessons[0];
  const nextModule = modules[m.number]; // modules are 1-indexed by number

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="text-sm text-subtle">
        <Link to="/" className="hover:text-fg">
          {tr('stageOf', { n: num(stage.number) })} · {L(stage.title)}
        </Link>
      </div>
      <div className="mt-3 flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-text">
          <ModuleIcon name={m.icon} size={28} />
        </span>
        <div className="min-w-0">
          <div className="font-mono text-xs text-subtle">{tr('moduleOf', { n: num(m.number) })}</div>
          <h1 className="text-3xl font-bold tracking-tight">{L(m.title)}</h1>
          <p className="mt-2 text-lg text-muted">{L(m.description)}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-muted">
        <span>
          {num(lessons.length)} {tr('lessons')}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock size={14} /> {num(Math.round(minutes / 6) / 10)} {tr('hours')}
        </span>
        <div className="flex min-w-40 flex-1 items-center gap-2">
          <ProgressBar value={progress.module(m.id)} className="flex-1" />
          <span className="font-mono text-xs">{num(Math.round(progress.module(m.id) * 100))}%</span>
        </div>
        {firstOpen && (
          <Link to={`/lesson/${firstOpen.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 font-semibold text-accent-fg">
            <Rocket size={16} /> {progress.moduleCount(m.id) ? tr('continueLearning') : tr('startLearning')}
          </Link>
        )}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-elev p-4">
          <div className="mb-2 text-sm font-semibold">{tr('buildsOn')}</div>
          {m.prerequisites.length ? (
            <div className="flex flex-wrap gap-2">
              {m.prerequisites.map((pid) => {
                const pm = moduleById.get(pid)!;
                return (
                  <Link key={pid} to={`/module/${pid}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-sm hover:border-accent">
                    <ModuleIcon name={pm.icon} size={14} /> {L(pm.title)}
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-sm text-subtle">{tr('noPrerequisites')}</div>
          )}
        </div>
        <div className="rounded-xl border border-line bg-elev p-4">
          <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <Link2 size={15} /> {tr('connections')}
          </div>
          <p className="text-sm leading-relaxed text-muted">
            <RichText text={L(m.connections)} />
          </p>
        </div>
      </div>

      <div className="mt-10 space-y-8">
        {groups.length === 0 && <div className="rounded-xl border border-dashed border-line p-8 text-center text-subtle">{tr('contentComing')}</div>}
        {groups.map((g) => (
          <section key={g.key || 'all'}>
            {g.group && <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-subtle">{L(g.group)}</h2>}
            <ol className="space-y-2">
              {g.lessons.map((l) => {
                const done = completed.has(l.id);
                const idx = lessons.indexOf(l) + 1;
                return (
                  <li key={l.id}>
                    <Link to={`/lesson/${l.id}`} className="group flex items-start gap-3 rounded-xl border border-line bg-elev p-4 transition hover:border-accent">
                      {done ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-accent-text" /> : <Circle size={20} className="mt-0.5 shrink-0 text-line-strong" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-subtle">{num(idx)}.</span>
                          <span className="font-semibold group-hover:text-accent-text">{L(l.title)}</span>
                          <DifficultyBadge level={l.difficulty} />
                          <span className="text-xs text-subtle">
                            {num(l.minutes)} {tr('minutes')}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          <RichText text={L(l.summary)} />
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>

      {nextModule && (
        <Link to={`/module/${nextModule.id}`} className="mt-10 flex items-center gap-3 rounded-xl border border-line p-4 hover:border-accent">
          <ModuleIcon name={nextModule.icon} size={20} className="text-accent-text" />
          <div>
            <div className="text-xs text-subtle">{tr('whatNext')}</div>
            <div className="font-semibold">{L(nextModule.title)}</div>
          </div>
        </Link>
      )}
    </div>
  );
}
