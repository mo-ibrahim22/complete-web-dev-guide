import { useEffect, useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, CheckCircle2, Circle, Clock, Target, ListChecks, Link2, Briefcase, Dumbbell, HelpCircle, Mic,
} from 'lucide-react';
import { lessonById, neighbours, resolveRef } from '../content';
import { useT } from '../i18n/useT';
import { useApp } from '../store/AppState';
import { useToast } from '../components/common/Toast';
import { BlockRenderer } from '../components/lesson/BlockRenderer';
import { Quiz } from '../components/lesson/Quiz';
import { ExerciseCard } from '../components/lesson/ExerciseCard';
import { InterviewCard } from '../components/lesson/InterviewCard';
import { Toc, type TocItem } from '../components/layout/Toc';
import { RichText } from '../components/common/RichText';
import { DifficultyBadge } from '../components/common/Badges';
import { ModuleIcon } from '../components/common/ModuleIcon';
import { useReadingProgress } from '../hooks/useScroll';
import { NotFound } from './NotFound';
import { ui } from '../i18n/ui';

function RefChip({ id }: { id: string }) {
  const { L } = useT();
  const { completed } = useApp();
  const r = resolveRef(id);
  if (!r) return null;
  const done = r.kind === 'lesson' && completed.has(r.ref.lesson.id);
  return (
    <Link to={r.path} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-elev px-2.5 py-1 text-sm transition hover:border-accent hover:text-accent-text">
      {r.kind === 'module' ? <ModuleIcon name={r.module.icon} size={14} /> : done ? <CheckCircle2 size={14} className="text-accent-text" /> : <Circle size={14} className="text-subtle" />}
      {r.kind === 'lesson' ? L(r.ref.lesson.title) : L(r.module.title)}
    </Link>
  );
}

function SectionHeading({ id, icon: Icon, children }: { id: string; icon: typeof Target; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex scroll-mt-20 items-center gap-2">
      <Icon size={22} className="text-accent-text" /> {children}
    </h2>
  );
}

export function LessonPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const { tr, L, num } = useT();
  const app = useApp();
  const toast = useToast();
  const ref = lessonById.get(id);
  const progress = useReadingProgress();

  useEffect(() => {
    if (ref) app.pushRecent(ref.lesson.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Scroll to section from hash (search deep links), otherwise to top on lesson change.
  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash) {
      requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: 'start' }));
    } else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (ref) document.title = `${L(ref.lesson.title)} · ${L(ui.appShort)}`;
  }, [ref, L]);

  const toc = useMemo<TocItem[]>(() => {
    if (!ref) return [];
    const l = ref.lesson;
    const items: TocItem[] = [{ id: 'objectives', title: ui.objectives }];
    l.sections.forEach((s) => items.push({ id: s.id, title: s.title }));
    if (l.quiz?.length) items.push({ id: 'quiz', title: ui.quiz });
    if (l.exercises?.length) items.push({ id: 'exercises', title: ui.exercises });
    if (l.interview?.length) items.push({ id: 'interview', title: ui.interviewQuestions });
    if (l.realWorld?.length) items.push({ id: 'real-world', title: ui.realWorld });
    if (l.related?.length) items.push({ id: 'related', title: ui.related });
    return items;
  }, [ref]);

  if (!ref) return <NotFound />;
  const { lesson, module, stage } = ref;
  const { prev, next } = neighbours(lesson.id);
  const done = app.completed.has(lesson.id);
  const bookmarked = app.bookmarks.includes(lesson.id);
  const Prev = app.lang === 'ar' ? ArrowRight : ArrowLeft;
  const Next = app.lang === 'ar' ? ArrowLeft : ArrowRight;

  const toggleDone = () => {
    app.toggleCompleted(lesson.id);
    toast(tr(done ? 'markedIncomplete' : 'markedComplete'));
  };
  const toggleBookmark = () => {
    app.toggleBookmark(lesson.id);
    toast(tr(bookmarked ? 'removedBookmark' : 'addedBookmark'));
  };

  return (
    <>
      <div className="fixed inset-x-0 top-14 z-30 h-0.5 bg-transparent" aria-hidden>
        <div className="reading-bar h-full bg-accent" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <div className="mx-auto flex max-w-[87.5rem] gap-10 px-4 py-8 sm:px-6 lg:px-10">
        <article className="min-w-0 max-w-3xl flex-1" key={lesson.id}>
          {/* breadcrumbs */}
          <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-subtle">
            <Link to="/" className="hover:text-fg">{tr('stageOf', { n: num(stage.number) })}</Link>
            <span>/</span>
            <Link to={`/module/${module.id}`} className="inline-flex items-center gap-1 hover:text-fg">
              <ModuleIcon name={module.icon} size={13} /> {L(module.title)}
            </Link>
            {lesson.group && (
              <>
                <span>/</span>
                <span>{L(lesson.group)}</span>
              </>
            )}
          </nav>

          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{L(lesson.title)}</h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            <RichText text={L(lesson.summary)} />
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <DifficultyBadge level={lesson.difficulty} />
            <span className="inline-flex items-center gap-1 text-subtle">
              <Clock size={14} /> {num(lesson.minutes)} {tr('minutes')}
            </span>
            <div className="ms-auto flex gap-2">
              <button
                type="button"
                onClick={toggleBookmark}
                aria-pressed={bookmarked}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 transition ${bookmarked ? 'border-accent bg-accent-soft text-accent-text' : 'border-line hover:bg-sunk'}`}
              >
                {bookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />} {bookmarked ? tr('bookmarked') : tr('bookmark')}
              </button>
              <button
                type="button"
                onClick={toggleDone}
                aria-pressed={done}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition ${done ? 'border-accent bg-accent text-accent-fg' : 'border-line hover:bg-sunk'}`}
              >
                {done ? <CheckCircle2 size={15} /> : <Circle size={15} />} {done ? tr('completed') : tr('markComplete')}
              </button>
            </div>
          </div>

          {/* prerequisites */}
          <div className="mt-6 rounded-xl border border-line bg-elev p-4">
            <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
              <ListChecks size={16} className="text-accent-text" /> {tr('prerequisites')}
            </div>
            {lesson.prerequisites?.length ? (
              <div className="flex flex-wrap gap-2">
                {lesson.prerequisites.map((p) => (
                  <RefChip key={p} id={p} />
                ))}
              </div>
            ) : (
              <div className="text-sm text-subtle">{tr('noPrerequisites')}</div>
            )}
          </div>

          <div className="prose-lesson mt-2">
            <SectionHeading id="objectives" icon={Target}>
              {tr('objectives')}
            </SectionHeading>
            <ul className="!list-none !ps-0">
              {lesson.objectives.map((o, i) => (
                <li key={i} className="flex gap-2">
                  <CheckCircle2 size={18} className="mt-1.5 shrink-0 text-accent-text" />
                  <span>
                    <RichText text={L(o)} />
                  </span>
                </li>
              ))}
            </ul>

            {lesson.sections.map((s) => (
              <section key={s.id}>
                <h2 id={s.id} className="scroll-mt-20">
                  <a href={`#${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' }); }} className="hover:text-accent-text">
                    {L(s.title)}
                  </a>
                </h2>
                {s.blocks.map((b, i) => (
                  <BlockRenderer key={i} block={b} />
                ))}
              </section>
            ))}

            {lesson.quiz && lesson.quiz.length > 0 && (
              <section>
                <SectionHeading id="quiz" icon={HelpCircle}>
                  {tr('quiz')}
                </SectionHeading>
                <Quiz key={lesson.id} lessonId={lesson.id} questions={lesson.quiz} />
              </section>
            )}

            {lesson.exercises && lesson.exercises.length > 0 && (
              <section>
                <SectionHeading id="exercises" icon={Dumbbell}>
                  {tr('exercises')}
                </SectionHeading>
                <div className="space-y-4">
                  {lesson.exercises.map((e, i) => (
                    <ExerciseCard key={`${lesson.id}-${i}`} exercise={e} n={i + 1} />
                  ))}
                </div>
              </section>
            )}

            {lesson.interview && lesson.interview.length > 0 && (
              <section>
                <SectionHeading id="interview" icon={Mic}>
                  {tr('interviewQuestions')}
                </SectionHeading>
                <div className="not-prose space-y-3 text-base">
                  {lesson.interview.map((q, i) => (
                    <InterviewCard key={`${lesson.id}-${i}`} q={q} />
                  ))}
                </div>
              </section>
            )}

            {lesson.realWorld && lesson.realWorld.length > 0 && (
              <section>
                <SectionHeading id="real-world" icon={Briefcase}>
                  {tr('realWorld')}
                </SectionHeading>
                <ul>
                  {lesson.realWorld.map((r, i) => (
                    <li key={i}>
                      <RichText text={L(r)} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {lesson.related && lesson.related.length > 0 && (
              <section>
                <SectionHeading id="related" icon={Link2}>
                  {tr('related')}
                </SectionHeading>
                <div className="flex flex-wrap gap-2">
                  {lesson.related.map((r) => (
                    <RefChip key={r} id={r} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* completion + prev/next */}
          <div className="mt-12 flex flex-col items-center gap-3 rounded-2xl border border-line bg-elev p-6 text-center">
            <button
              type="button"
              onClick={toggleDone}
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-semibold transition ${done ? 'border border-accent text-accent-text' : 'bg-accent text-accent-fg hover:opacity-90'}`}
            >
              {done ? <CheckCircle2 size={18} /> : <Circle size={18} />} {done ? tr('completed') : tr('markComplete')}
            </button>
          </div>

          <nav className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Lesson navigation">
            {prev ? (
              <Link to={`/lesson/${prev.lesson.id}`} className="group rounded-xl border border-line p-4 transition hover:border-accent">
                <div className="flex items-center gap-1 text-xs text-subtle">
                  <Prev size={14} /> {tr('previous')}
                </div>
                <div className="mt-1 font-medium group-hover:text-accent-text">{L(prev.lesson.title)}</div>
                <div className="text-xs text-subtle">{L(prev.module.title)}</div>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={`/lesson/${next.lesson.id}`} className="group rounded-xl border border-line p-4 text-end transition hover:border-accent">
                <div className="flex items-center justify-end gap-1 text-xs text-subtle">
                  {next.module.id !== module.id ? tr('recommendedNext') : tr('next')} <Next size={14} />
                </div>
                <div className="mt-1 font-medium group-hover:text-accent-text">{L(next.lesson.title)}</div>
                <div className="text-xs text-subtle">{L(next.module.title)}</div>
              </Link>
            )}
          </nav>
        </article>

        <aside className="sticky top-20 hidden h-[calc(100vh-6rem)] w-60 shrink-0 overflow-y-auto xl:block">
          <Toc items={toc} />
        </aside>
      </div>
    </>
  );
}
