import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../../content/types';
import { useT } from '../../i18n/useT';
import { useApp } from '../../store/AppState';
import { RichText } from '../common/RichText';
import { DifficultyBadge } from '../common/Badges';

/** Options that sum up the others ("Both", "Neither", "All of them"…) read best last, so they keep their place. */
const AGGREGATE = /^(both|neither|none|all\b)/i;

/** Small seeded PRNG so an attempt keeps one stable option order across re-renders and language switches. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Display order for a question's options: shuffled, with aggregate options kept at the end. */
function optionOrder(q: QuizQuestion, seed: number): number[] {
  const text = (o: QuizQuestion['options'][number]) => (typeof o === 'string' ? o : o.en).trim();
  const free = q.options.map((_, i) => i).filter((i) => !AGGREGATE.test(text(q.options[i])));
  const pinned = q.options.map((_, i) => i).filter((i) => AGGREGATE.test(text(q.options[i])));
  const rand = rng(seed);
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  return [...free, ...pinned];
}

export function Quiz({ lessonId, questions }: { lessonId: string; questions: QuizQuestion[] }) {
  const { tr, L, num } = useT();
  const { saveQuizResult, quizResults } = useApp();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<boolean[]>([]);
  // New option order on every visit and every retry, so the answer's position can't be memorised.
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const done = answers.length === questions.length && checked === false && index >= questions.length;
  const q = questions[Math.min(index, questions.length - 1)];
  const last = quizResults[lessonId];
  const order = useMemo(() => optionOrder(q, seed + index), [q, seed, index]);
  const letter = (originalIndex: number) => String.fromCharCode(65 + order.indexOf(originalIndex));

  const check = () => {
    if (picked === null) return;
    setChecked(true);
    setAnswers((a) => [...a, picked === q.answer]);
  };
  const next = () => {
    const nextIndex = index + 1;
    setPicked(null);
    setChecked(false);
    setIndex(nextIndex);
    if (nextIndex >= questions.length) {
      const score = answers.filter(Boolean).length;
      saveQuizResult(lessonId, score, questions.length);
    }
  };
  const retry = () => {
    setIndex(0);
    setPicked(null);
    setChecked(false);
    setAnswers([]);
    setSeed(Math.floor(Math.random() * 2 ** 31));
  };

  if (done) {
    const score = answers.filter(Boolean).length;
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="rounded-xl border border-line bg-elev p-6 text-center animate-fade-in">
        <Trophy className="mx-auto text-accent-text" size={36} />
        <div className="mt-3 text-3xl font-bold">
          {num(score)} / {num(questions.length)}
        </div>
        <div className="mt-1 text-muted">{pct === 100 ? tr('quizPerfect') : pct >= 60 ? tr('quizGood') : tr('quizLow')}</div>
        <div className="mx-auto mt-4 flex max-w-xs justify-center gap-1.5">
          {answers.map((a, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${a ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          ))}
        </div>
        <button type="button" onClick={retry} className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-sunk">
          <RotateCcw size={15} /> {tr('retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-elev p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-subtle">
        <span>
          {tr('question')} {num(index + 1)} {tr('of')} {num(questions.length)}
        </span>
        <DifficultyBadge level={q.difficulty} />
        {last && (
          <span className="ms-auto text-xs">
            {tr('lastScore')}: {num(last.score)}/{num(last.total)}
          </span>
        )}
      </div>
      <div className="mb-1 h-1 overflow-hidden rounded-full bg-sunk">
        <div className="h-full bg-accent transition-all" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>
      <p className="mt-4 font-semibold">
        <RichText text={L(q.q)} />
      </p>
      <div className="mt-3 space-y-2" role="radiogroup">
        {order.map((i, pos) => {
          const o = q.options[i];
          const isAnswer = i === q.answer;
          const isPicked = i === picked;
          let cls = 'border-line hover:border-line-strong hover:bg-sunk';
          if (checked && isAnswer) cls = 'border-emerald-500 bg-emerald-500/10';
          else if (checked && isPicked) cls = 'border-rose-500 bg-rose-500/10';
          else if (isPicked) cls = 'border-accent bg-accent-soft';
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={isPicked}
              disabled={checked}
              onClick={() => setPicked(i)}
              className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-start text-[0.95em] transition ${cls}`}
            >
              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[0.7rem] font-semibold ${isPicked ? 'border-accent text-accent-text' : 'border-line-strong text-subtle'}`}>
                {String.fromCharCode(65 + pos)}
              </span>
              <span className="min-w-0 flex-1">
                <RichText text={L(o)} />
              </span>
              {checked && isAnswer && <CheckCircle2 size={18} className="shrink-0 text-emerald-500" />}
              {checked && isPicked && !isAnswer && <XCircle size={18} className="shrink-0 text-rose-500" />}
            </button>
          );
        })}
      </div>
      {checked && (
        <div className={`mt-4 rounded-lg border px-4 py-3 text-[0.95em] animate-fade-in ${picked === q.answer ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-rose-500/40 bg-rose-500/5'}`}>
          <div className="font-semibold">{picked === q.answer ? tr('correct') : `${tr('wrong')} — ${tr('correctAnswer')}: ${letter(q.answer)}`}</div>
          <div className="mt-1 text-muted">
            <RichText text={L(q.explanation)} />
          </div>
        </div>
      )}
      <div className="mt-4 flex justify-end">
        {!checked ? (
          <button type="button" onClick={check} disabled={picked === null} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-fg disabled:opacity-40">
            {tr('check')}
          </button>
        ) : (
          <button type="button" onClick={next} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-fg">
            {index + 1 >= questions.length ? tr('seeResult') : tr('nextQuestion')}
          </button>
        )}
      </div>
    </div>
  );
}
