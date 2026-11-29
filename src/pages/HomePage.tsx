import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckSquare, ChevronDown, Flag, Rocket, Target, ListChecks } from 'lucide-react';
import { lessonById, lessonsOf, moduleById, modules, stages, totals } from '../content';
import { useT } from '../i18n/useT';
import { useApp } from '../store/AppState';
import { useProgress } from '../hooks/useProgress';
import { ModuleIcon } from '../components/common/ModuleIcon';
import { ProgressBar, ProgressRing } from '../components/common/ProgressRing';
import { ui } from '../i18n/ui';
import { readJSON, writeJSON } from '../lib/storage';

const CHECK_KEY = 'cwdg:stage-checklist';

export function HomePage() {
  const { tr, L, num, lang } = useT();
  const { recent } = useApp();
  const progress = useProgress();
  const [checks, setChecks] = useState<Record<string, boolean>>(() => readJSON(CHECK_KEY, {}));
  const [openStage, setOpenStage] = useState<string | null>(null);
  useEffect(() => writeJSON(CHECK_KEY, checks), [checks]);
  useEffect(() => {
    document.title = L(ui.appName);
  }, [L]);

  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const resume = recent.map((id) => lessonById.get(id)).find(Boolean) ?? progress.nextUp;
  const hours = Math.round(totals.minutes / 60);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-10">
      {/* Hero */}
      <section className="rounded-2xl border border-line bg-gradient-to-br from-accent-soft via-elev to-elev p-6 sm:p-10">
        <div className="flex items-center gap-2 font-mono text-xs text-accent-text">
          <span className="h-2 w-2 rounded-full bg-accent" /> {num(stages.length)} {tr('stagesLabel')} · {num(modules.length)} {tr('modules')} · {num(totals.lessons)} {tr('lessons')}
        </div>
        <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">{tr('appName')}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">{tr('tagline')}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {resume && (
            <Link to={`/lesson/${resume.lesson.id}`} className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-fg hover:opacity-90">
              <Rocket size={18} /> {progress.overallCount > 0 || recent.length ? tr('continueLearning') : tr('startLearning')}
              <span className="hidden max-w-56 truncate font-normal opacity-80 sm:inline">· {L(resume.lesson.title)}</span>
            </Link>
          )}
          <Link to="/interview" className="inline-flex items-center gap-2 rounded-lg border border-line bg-elev px-4 py-2.5 font-medium hover:bg-sunk">
            {tr('interviewTitle')} <Arrow size={16} />
          </Link>
        </div>
        <div className="mt-8 max-w-md">
          <div className="mb-1.5 flex justify-between text-sm">
            <span className="text-muted">{tr('overall')}</span>
            <span className="font-mono">
              {num(progress.overallCount)}/{num(totals.lessons)}
            </span>
          </div>
          <ProgressBar value={progress.overall} />
        </div>
        <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            [num(hours), tr('hours')],
            [num(totals.quizzes), tr('quizQuestions')],
            [num(totals.exercises), tr('exercisesLabel')],
            [num(totals.interview), tr('interviewLabel')],
          ].map(([n, label]) => (
            <div key={label} className="rounded-xl border border-line bg-elev/70 px-4 py-3">
              <dt className="text-xs text-subtle">{label}</dt>
              <dd className="text-2xl font-bold">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Learning path */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold">{tr('learningPath')}</h2>
        <p className="mt-2 max-w-3xl text-muted">{tr('learningPathHint')}</p>

        <ol className="relative mt-8 space-y-8 border-s-2 border-line ps-6 sm:ps-8">
          {stages.map((stage) => {
            const ratio = progress.stage(stage.id);
            const open = openStage === stage.id;
            return (
              <li key={stage.id} className="relative">
                <span className="absolute -start-[2.15rem] top-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-line bg-bg font-mono text-sm font-bold sm:-start-[2.65rem]">
                  {ratio === 1 ? <CheckSquare size={16} className="text-accent-text" /> : num(stage.number)}
                </span>
                <div className="rounded-2xl border border-line bg-elev p-5 sm:p-6">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-accent-text">{tr('stageOf', { n: num(stage.number) })}</div>
                      <h3 className="mt-1 text-xl font-bold">{L(stage.title)}</h3>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted">
                      <ProgressRing value={ratio} size={22} stroke={3} /> {num(Math.round(ratio * 100))}%
                    </div>
                  </div>
                  <p className="mt-3 flex gap-2 leading-relaxed text-muted">
                    <Target size={17} className="mt-1 shrink-0 text-accent-text" />
                    <span>{L(stage.objective)}</span>
                  </p>

                  <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    {stage.moduleIds.map((mid) => {
                      const m = moduleById.get(mid)!;
                      const count = lessonsOf(mid).length;
                      return (
                        <Link key={mid} to={`/module/${mid}`} className="group flex items-start gap-3 rounded-xl border border-line bg-bg/60 p-3 transition hover:border-accent">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sunk text-accent-text">
                            <ModuleIcon name={m.icon} size={18} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="font-mono text-xs text-subtle">{num(m.number)}</span>
                              <span className="font-semibold group-hover:text-accent-text">{L(m.title)}</span>
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{L(m.description)}</span>
                            <span className="mt-2 flex items-center gap-2">
                              <ProgressBar value={progress.module(mid)} className="flex-1" />
                              <span className="font-mono text-[0.7rem] text-subtle">
                                {num(progress.moduleCount(mid))}/{num(count)}
                              </span>
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenStage(open ? null : stage.id)}
                    aria-expanded={open}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent-text"
                  >
                    <ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} />
                    {tr('prerequisites')} · {tr('stageChecklist')} · {tr('finalProject')}
                  </button>
                  {open && (
                    <div className="mt-4 grid gap-4 animate-fade-in md:grid-cols-3">
                      <div>
                        <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                          <ListChecks size={15} /> {tr('prerequisites')}
                        </div>
                        <ul className="space-y-1.5 text-sm text-muted">
                          {stage.prerequisites.map((p, i) => (
                            <li key={i}>• {L(p)}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                          <CheckSquare size={15} /> {tr('stageChecklist')}
                        </div>
                        <ul className="space-y-1.5 text-sm">
                          {stage.checklist.map((c, i) => {
                            const key = `${stage.id}:${i}`;
                            return (
                              <li key={key}>
                                <label className="flex cursor-pointer gap-2 text-muted">
                                  <input type="checkbox" className="mt-1 accent-[var(--accent)]" checked={!!checks[key]} onChange={(e) => setChecks((s) => ({ ...s, [key]: e.target.checked }))} />
                                  <span className={checks[key] ? 'line-through opacity-70' : ''}>{L(c)}</span>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                      <div>
                        <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                          <Flag size={15} /> {tr('finalProject')}
                        </div>
                        <p className="text-sm leading-relaxed text-muted">{L(stage.finalProject)}</p>
                      </div>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <footer className="mt-16 border-t border-line pt-6 text-center text-sm text-subtle">{tr('footer')}</footer>
    </div>
  );
}
