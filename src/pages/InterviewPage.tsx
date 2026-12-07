import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mic, Shuffle, Search, ThumbsUp, Minus, ThumbsDown, SkipForward, RotateCcw } from 'lucide-react';
import { orderedLessons, modules, type LessonRef } from '../content';
import type { InterviewKind, InterviewLevel, InterviewQuestion } from '../content/types';
import { useT } from '../i18n/useT';
import { InterviewAnswer, InterviewCard } from '../components/lesson/InterviewCard';
import { DifficultyBadge, KindBadge } from '../components/common/Badges';
import { RichText } from '../components/common/RichText';
import { ModuleIcon } from '../components/common/ModuleIcon';
import { ui } from '../i18n/ui';

interface Item {
  q: InterviewQuestion;
  ref: LessonRef;
  key: string;
}

/** Every interview question in the curriculum, tagged with its technology (module). */
const allItems = (): Item[] => orderedLessons.flatMap((ref) => (ref.lesson.interview ?? []).map((q, i) => ({ q, ref, key: `${ref.lesson.id}:${i}` })));

const levels: InterviewLevel[] = ['beginner', 'junior', 'mid', 'advanced'];
const kinds: InterviewKind[] = ['concept', 'coding', 'debugging', 'scenario', 'system-design'];

/**
 * Questions are grouped by technology (module). Lessons of the interview-prep module are
 * per-technology categories (e.g. `interview-prep-react`), so map them onto that technology.
 */
const categoryAlias: Record<string, string> = {
  'web-fundamentals': 'web', web: 'web', javascript: 'js-advanced', js: 'js-advanced', rxjs: 'angular',
  'software-engineering': 'se-principles', 'design-patterns': 'patterns', patterns: 'patterns',
  'backend-architecture': 'backend-arch', 'system-design': 'sd-basics', 'database-design': 'db-design',
  'api': 'api-design', next: 'nextjs', nest: 'nestjs', mongo: 'mongodb', 'node-js': 'node', tailwindcss: 'tailwind',
};
const moduleIds = new Set(modules.map((m) => m.id));
function techOf(item: Item): string {
  const { module, lesson } = item.ref;
  if (module.id !== 'interview-prep') return module.id;
  const suffix = lesson.id.replace(/^interview-prep-/, '');
  if (moduleIds.has(suffix)) return suffix;
  for (const [k, v] of Object.entries(categoryAlias)) if (suffix === k || suffix.startsWith(k + '-')) return v;
  const hit = [...moduleIds].find((id) => suffix.startsWith(id));
  return hit ?? module.id;
}

function Select<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { v: T; label: string }[]; label: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-subtle">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="rounded-lg border border-line bg-elev px-2.5 py-2 text-sm text-fg outline-none focus:border-accent">
        {options.map((o) => (
          <option key={o.v} value={o.v}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function InterviewPage() {
  const { tr, L, num } = useT();
  const [mode, setMode] = useState<'browse' | 'mock'>('browse');
  const [tech, setTech] = useState<string>('all');
  const [level, setLevel] = useState<string>('all');
  const [kind, setKind] = useState<string>('all');
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(30);

  useEffect(() => {
    document.title = `${L(ui.interviewTitle)} · ${L(ui.appShort)}`;
  }, [L]);
  useEffect(() => setLimit(30), [tech, level, kind, text]);

  const techCounts = useMemo(() => {
    const c = new Map<string, number>();
    const items = allItems();
    items.forEach((it) => c.set(techOf(it), (c.get(techOf(it)) ?? 0) + 1));
    return c;
  }, []);
  const techOptions = [{ v: 'all', label: `${tr('all')} (${num(allItems().length)})` }, ...modules.filter((m) => techCounts.get(m.id)).map((m) => ({ v: m.id, label: `${L(m.title)} (${num(techCounts.get(m.id)!)})` }))];

  const filtered = useMemo(() => {
    const needle = text.trim().toLowerCase();
    return allItems().filter(
      (it) =>
        (tech === 'all' || techOf(it) === tech) &&
        (level === 'all' || it.q.level === level) &&
        (kind === 'all' || (it.q.kind ?? 'concept') === kind) &&
        (!needle || (it.q.q.ar + ' ' + it.q.q.en + ' ' + it.ref.lesson.title.en + ' ' + it.ref.lesson.title.ar).toLowerCase().includes(needle)),
    );
  }, [tech, level, kind, text]);

  // Group browse results by lesson (category) for readability.
  const groups = useMemo(() => {
    const out: { ref: LessonRef; items: Item[] }[] = [];
    for (const it of filtered.slice(0, limit)) {
      const last = out[out.length - 1];
      if (last && last.ref.lesson.id === it.ref.lesson.id) last.items.push(it);
      else out.push({ ref: it.ref, items: [it] });
    }
    return out;
  }, [filtered, limit]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-bold">
        <Mic className="text-accent-text" /> {tr('interviewTitle')}
      </h1>
      <p className="mt-3 max-w-3xl text-muted">{tr('interviewIntro')}</p>

      <div className="mt-6 inline-flex rounded-lg border border-line p-0.5" role="tablist">
        {(['browse', 'mock'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-md px-4 py-1.5 text-sm font-medium ${mode === m ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg'}`}>
            {m === 'browse' ? tr('browse') : tr('mockInterview')}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Select label={tr('technology')} value={tech} onChange={setTech} options={techOptions} />
        <Select label={tr('level')} value={level} onChange={setLevel} options={[{ v: 'all', label: tr('all') }, ...levels.map((l) => ({ v: l, label: tr(l) }))]} />
        <Select label={tr('type')} value={kind} onChange={setKind} options={[{ v: 'all', label: tr('all') }, ...kinds.map((k) => ({ v: k, label: tr(k) }))]} />
      </div>

      {mode === 'browse' ? (
        <>
          <div className="relative mt-3">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={tr('search')} className="w-full rounded-lg border border-line bg-elev py-2 pe-3 ps-9 text-sm outline-none focus:border-accent" />
          </div>
          <div className="mt-4 text-sm text-subtle">
            {num(filtered.length)} {tr('questions')}
          </div>
          <div className="mt-3 space-y-8">
            {groups.map((g) => (
              <section key={g.ref.lesson.id + g.items[0].key}>
                <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted">
                  <ModuleIcon name={g.ref.module.icon} size={15} className="text-accent-text" />
                  <span>{L(g.ref.module.title)}</span>
                  <span className="text-subtle">›</span>
                  <Link to={`/lesson/${g.ref.lesson.id}`} className="xref">
                    {L(g.ref.lesson.title)}
                  </Link>
                </h2>
                <div className="space-y-2.5">
                  {g.items.map((it) => (
                    <InterviewCard key={it.key} q={it.q} />
                  ))}
                </div>
              </section>
            ))}
          </div>
          {filtered.length > limit && (
            <div className="mt-6 text-center">
              <button type="button" onClick={() => setLimit((l) => l + 30)} className="rounded-lg border border-line px-4 py-2 text-sm hover:bg-sunk">
                {tr('loadMore')} ({num(limit)}/{num(filtered.length)})
              </button>
            </div>
          )}
        </>
      ) : (
        <MockInterview pool={filtered} />
      )}
    </div>
  );
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Rating = 'good' | 'partial' | 'miss' | 'skip';

function MockInterview({ pool }: { pool: Item[] }) {
  const { tr, L, num } = useT();
  const [count, setCount] = useState(5);
  const [session, setSession] = useState<Item[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [ratings, setRatings] = useState<Rating[]>([]);

  // Fixed steps up to 100; when the filtered pool is smaller than that, offer "All (n)".
  const countOptions = [3, 5, 10, 15, 20, 30, 50, 100].filter((n) => n < pool.length);
  if (pool.length && pool.length <= 100) countOptions.push(pool.length);

  // A session belongs to the filters it was started with: when they change, go back to the setup
  // screen, and keep the chosen question count valid for the new pool.
  useEffect(() => {
    setSession(null);
    setIndex(0);
    setAnswer('');
    setRevealed(false);
    setRatings([]);
    if (countOptions.length && !countOptions.includes(count)) setCount(countOptions.filter((n) => n <= count).pop() ?? countOptions[0]);
  }, [pool]);

  const start = () => {
    setSession(shuffle(pool).slice(0, Math.min(count, pool.length)));
    setIndex(0);
    setAnswer('');
    setRevealed(false);
    setRatings([]);
  };

  const rate = (r: Rating) => {
    setRatings((x) => [...x, r]);
    setIndex((i) => i + 1);
    setAnswer('');
    setRevealed(false);
  };

  if (!session) {
    return (
      <div className="mt-6 rounded-2xl border border-line bg-elev p-6">
        <p className="text-muted">{tr('mockSetup')}</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-subtle">
            {tr('numQuestions')}
            <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="rounded-lg border border-line bg-bg px-2.5 py-2 text-sm text-fg">
              {countOptions.map((n) => (
                <option key={n} value={n}>
                  {n === pool.length ? `${tr('all')} (${num(n)})` : num(n)}
                </option>
              ))}
            </select>
          </label>
          <button type="button" disabled={!pool.length} onClick={start} className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 font-semibold text-accent-fg disabled:opacity-40">
            <Shuffle size={16} /> {tr('startMock')}
          </button>
          <span className="text-sm text-subtle">
            {num(pool.length)} {tr('questions')}
          </span>
        </div>
      </div>
    );
  }

  if (index >= session.length) {
    const good = ratings.filter((r) => r === 'good').length;
    const partial = ratings.filter((r) => r === 'partial').length;
    return (
      <div className="mt-6 rounded-2xl border border-line bg-elev p-6 animate-fade-in">
        <h2 className="text-xl font-bold">{tr('mockDone')}</h2>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <span className="rounded-lg bg-emerald-500/10 px-3 py-1 text-emerald-500">
            {tr('nailedIt')}: {num(good)}
          </span>
          <span className="rounded-lg bg-amber-500/10 px-3 py-1 text-amber-500">
            {tr('partially')}: {num(partial)}
          </span>
          <span className="rounded-lg bg-rose-500/10 px-3 py-1 text-rose-500">
            {tr('missedIt')}: {num(session.length - good - partial)}
          </span>
        </div>
        <ul className="mt-5 space-y-2 text-sm">
          {session.map((it, i) => (
            <li key={it.key} className="flex items-start gap-2">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${ratings[i] === 'good' ? 'bg-emerald-500' : ratings[i] === 'partial' ? 'bg-amber-500' : 'bg-rose-500'}`} />
              <Link to={`/lesson/${it.ref.lesson.id}#interview`} className="hover:text-accent-text">
                <RichText text={L(it.q.q)} />
              </Link>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setSession(null)} className="mt-6 inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm hover:bg-sunk">
          <RotateCcw size={15} /> {tr('mockAgain')}
        </button>
      </div>
    );
  }

  const cur = session[index];
  return (
    <div className="mt-6 rounded-2xl border border-line bg-elev p-6" key={cur.key}>
      <div className="flex flex-wrap items-center gap-2 text-sm text-subtle">
        <span>
          {tr('question')} {num(index + 1)} {tr('of')} {num(session.length)}
        </span>
        <DifficultyBadge level={cur.q.level} />
        {cur.q.kind && <KindBadge kind={cur.q.kind} />}
        <span className="ms-auto">{L(cur.ref.module.title)}</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-sunk">
        <div className="h-full bg-accent transition-all" style={{ width: `${(index / session.length) * 100}%` }} />
      </div>
      <p className="mt-5 text-lg font-semibold leading-relaxed">
        <RichText text={L(cur.q.q)} />
      </p>
      <label className="mt-4 block text-sm font-medium text-muted">
        {tr('yourAnswer')}
        <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={6} placeholder={tr('yourAnswerPlaceholder')} className="mt-1.5 w-full rounded-lg border border-line bg-bg p-3 text-[0.95rem] text-fg outline-none focus:border-accent" />
      </label>
      {!revealed ? (
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setRevealed(true)} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-fg">
            {tr('reveal')}
          </button>
          <button type="button" onClick={() => rate('skip')} className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-sm hover:bg-sunk">
            <SkipForward size={15} /> {tr('skip')}
          </button>
        </div>
      ) : (
        <div className="mt-5 border-t border-line pt-4">
          <InterviewAnswer q={cur.q} />
          <div className="mt-5 text-sm font-semibold">{tr('rateYourself')}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => rate('good')} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 px-3 py-1.5 text-sm text-emerald-500 hover:bg-emerald-500/10">
              <ThumbsUp size={15} /> {tr('nailedIt')}
            </button>
            <button type="button" onClick={() => rate('partial')} className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 px-3 py-1.5 text-sm text-amber-500 hover:bg-amber-500/10">
              <Minus size={15} /> {tr('partially')}
            </button>
            <button type="button" onClick={() => rate('miss')} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/50 px-3 py-1.5 text-sm text-rose-500 hover:bg-rose-500/10">
              <ThumbsDown size={15} /> {tr('missedIt')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
