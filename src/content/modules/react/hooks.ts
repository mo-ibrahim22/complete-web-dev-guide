import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const group = t('الـ Hooks', 'Hooks');

export const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 6. react-effects-refs
  {
    id: 'react-effects-refs',
    title: t('الـ useEffect و useRef ودورة حياة الـ Component', 'useEffect, useRef and the Component Lifecycle'),
    summary: t(
      'الـ lifecycle بلغة الـ hooks: إزاي `useEffect` بيزامن الـ component مع أنظمة برا React، الـ cleanup، الـ race conditions، إمتى **متستخدمش** effect، و`useRef` للـ DOM والقيم اللي مش بتعمل render.',
      'The lifecycle in hooks terms: how `useEffect` synchronizes a component with external systems, cleanup, race conditions, when **not** to use an effect, and `useRef` for DOM nodes and values that do not trigger renders.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group,
    prerequisites: ['react-state-events', 'react-conditional-lists', 'browser-async-await'],
    objectives: [
      t('تشرح الـ mount و update و unmount بلغة الـ hooks', 'Explain mount, update and unmount in hooks terms'),
      t('تكتب `useEffect` بـ dependencies و cleanup صح وتفهم ليه StrictMode بيشغّله مرتين', 'Write `useEffect` with correct dependencies and cleanup, and understand why StrictMode runs it twice'),
      t('تمنع الـ race conditions في الـ data fetching بـ `AbortController`', 'Prevent data-fetching race conditions with `AbortController`'),
      t('تعرف الحالات اللي **مش** محتاجة effect', 'Recognize cases that do **not** need an effect'),
      t('تستخدم `useRef` للـ DOM وللقيم المتغيرة اللي مش بتأثر على الـ UI', 'Use `useRef` for DOM access and mutable values that do not affect the UI'),
    ],
    sections: [
      sec('lifecycle', t('الـ Lifecycle بلغة الـ hooks', 'The lifecycle in hooks terms'), [
        p(
          "أي component بيعدّي بـ 3 مراحل: **mount** (أول مرة يظهر في الشاشة)، **update** (re-render لأن props أو state اتغيروا)، و **unmount** (اتشال من الشجرة). في الـ class components كان فيه `componentDidMount` و `componentDidUpdate` و `componentWillUnmount`. في الـ hooks مفيش methods منفصلة — فيه فكرة واحدة: **الـ effect بيزامن الـ component مع حاجة برا React**، وبيتعمل setup لما الـ dependencies تتغير، و cleanup قبل الـ setup اللي بعده وعند الـ unmount.",
          "Every component goes through three phases: **mount** (first appears), **update** (re-renders because props or state changed) and **unmount** (removed from the tree). Class components had `componentDidMount`, `componentDidUpdate` and `componentWillUnmount`. Hooks have no separate methods — just one idea: **an effect synchronizes the component with something outside React**; it sets up when its dependencies change and cleans up before the next setup and on unmount.",
        ),
        diagram(t(`
          flowchart TB
            M["Mount: أول render"] --> C1["Commit: تحديث الـ DOM"]
            C1 --> E1["Effect setup يشتغل بعد الـ paint"]
            E1 --> U{"state أو props اتغيروا؟"}
            U -- "أيوه" --> R["Re-render + Commit"]
            R --> D{"الـ deps اتغيرت؟"}
            D -- "أيوه" --> CL["Cleanup للـ effect القديم"]
            CL --> E2["Setup بالقيم الجديدة"]
            D -- "لأ" --> U
            E2 --> U
            U -- "اتشال من الشجرة" --> UN["Unmount: آخر cleanup"]
        `, `
          flowchart TB
            M["Mount: first render"] --> C1["Commit: DOM updated"]
            C1 --> E1["Effect setup runs after paint"]
            E1 --> U{"state or props changed?"}
            U -- "yes" --> R["Re-render + Commit"]
            R --> D{"deps changed?"}
            D -- "yes" --> CL["Cleanup previous effect"]
            CL --> E2["Setup with new values"]
            D -- "no" --> U
            E2 --> U
            U -- "removed from tree" --> UN["Unmount: final cleanup"]
        `), t('الـ effect = setup + cleanup بيتكرروا كل ما الـ dependencies تتغير.', 'An effect is a setup/cleanup pair repeated whenever its dependencies change.')),
        table(
          [t('الحاجة', 'Need'), t('Class component (legacy)', 'Class component (legacy)'), 'Hooks', 'Angular'],
          [t('بعد أول render', 'After first render'), '`componentDidMount`', '`useEffect(fn, [])`', '`ngOnInit` / `afterNextRender`'],
          [t('لما input يتغير', 'When an input changes'), '`componentDidUpdate`', '`useEffect(fn, [dep])`', '`ngOnChanges` / `effect()`'],
          [t('قبل ما يتشال', 'Before removal'), '`componentWillUnmount`', t('الـ cleanup function', 'The cleanup function'), '`ngOnDestroy` / `DestroyRef`'],
          [t('الوصول للـ DOM', 'DOM access'), '`createRef`', '`useRef`', '`viewChild()`'],
        ),
        info(
          "متفكرش في الـ effects كـ \"lifecycle events\". فكّر فيها كـ \"لما القيم دي تتغير، زامن النظام الخارجي ده معاها\". ده هيخليك تكتب dependencies صح من غير ما تحاول تخدع الـ linter.",
          "Do not think of effects as \"lifecycle events\". Think \"whenever these values change, synchronize this external system with them\". That mindset produces correct dependencies without fighting the linter.",
        ),
      ]),
      sec('use-effect', t('الـ useEffect: الـ setup والـ dependencies والـ cleanup', 'useEffect: setup, dependencies and cleanup'), [
        code('tsx', `
          import { useEffect, useState } from 'react';

          export function ChatRoom({ roomId }: { roomId: string }) {
            const [messages, setMessages] = useState<string[]>([]);

            useEffect(() => {
              const socket = new WebSocket('wss://chat.example.com/rooms/' + roomId);
              socket.onmessage = (e) => setMessages((m) => [...m, e.data]);

              return () => {
                socket.close();
                setMessages([]);
              };
            }, [roomId]);

            return <ul>{messages.map((m, i) => <li key={i}>{m}</li>)}</ul>;
          }
        `, {
          title: t('effect بيتصل بـ WebSocket وبيقفله', 'An effect that opens and closes a WebSocket'),
          notes: [
            [7, 'الـ setup: بيفتح connection للـ room الحالية.', 'Setup: opens a connection to the current room.'],
            [8, 'بنستخدم updater function عشان منحتاجش `messages` في الـ deps.', 'An updater function avoids needing `messages` in the deps.'],
            ['10-13', 'الـ cleanup: بيشتغل قبل الاتصال بـ room جديدة، وعند الـ unmount.', 'Cleanup runs before connecting to a new room and on unmount.'],
            [14, 'أي قيمة reactive (props، state، حاجة متحسبة منهم) مستخدمة جوه لازم تبقى هنا.', 'Every reactive value (props, state, anything derived from them) used inside must be listed.'],
          ],
          output: 'roomId "a" → connect a\nroomId changes to "b" → close a, connect b\nunmount → close b',
        }),
        table(
          [t('الـ dependencies', 'Dependencies'), t('بيشتغل إمتى', 'Runs when')],
          [t('مفيش array', 'No array'), t('بعد كل render (نادراً ما يكون ده المطلوب)', 'After every render (rarely what you want)')],
          ['`[]`', t('بعد الـ mount بس، و cleanup عند الـ unmount', 'After mount only; cleanup on unmount')],
          ['`[a, b]`', t('بعد الـ mount ولما `a` أو `b` يتغيروا (`Object.is`)', 'After mount and whenever `a` or `b` change (`Object.is`)')],
        ),
        warn(
          "في الـ development مع `<StrictMode>`، React بتعمل mount ← unmount ← mount تاني لكل component، فالـ effect بيعمل setup ← cleanup ← setup. ده **مقصود** عشان يطلّعلك الـ effects اللي ناقصها cleanup. لو حصل bug من ده، الحل إنك تصلّح الـ cleanup — مش تشيل StrictMode ولا تحط `useRef` عشان \"ميشتغلش مرتين\".",
          "In development with `<StrictMode>`, React mounts → unmounts → remounts every component, so effects run setup → cleanup → setup. This is **intentional**, to surface effects missing cleanup. If it causes a bug, fix the cleanup — do not remove StrictMode or add a `useRef` flag to \"run only once\".",
        ),
        mistake(
          "تكدب على الـ dependencies: تستخدم `userId` جوه الـ effect وتسيب الـ array `[]` عشان \"عايزه يشتغل مرة واحدة\". النتيجة: الـ effect شايف قيمة قديمة (stale closure، زي ما شفنا في [[js-advanced-closures]]). فعّل `eslint-plugin-react-hooks` ومتتجاهلش `exhaustive-deps`.",
          "Lying about dependencies: using `userId` inside the effect but leaving `[]` because you \"want it to run once\". The effect then sees a stale value (a stale closure, as in [[js-advanced-closures]]). Enable `eslint-plugin-react-hooks` and do not ignore `exhaustive-deps`.",
        ),
        mistake(
          "تحط object أو function متعرّفة في الـ render جوه الـ deps (`[options]`). بتتعمل reference جديد كل render فالـ effect بيشتغل كل مرة. عرّفها جوه الـ effect، أو برا الـ component، أو استخدم قيم primitive.",
          "Putting an object or function created during render in the deps (`[options]`). It is a new reference every render, so the effect re-runs every time. Define it inside the effect, outside the component, or depend on primitive values.",
        ),
      ]),
      sec('fetching', t('الـ Data fetching والـ race conditions', 'Data fetching and race conditions'), [
        p(
          "تخيّل المستخدم بيكتب في search بسرعة: `r` ثم `re` ثم `rea`. اتبعت 3 requests، ولو رد `r` وصل **آخر واحد**، هتعرض نتايج غلط. ده race condition. الحل: الـ cleanup يلغي الـ request القديم بـ `AbortController` (اللي شفناه في [[browser-async-await]]).",
          "Imagine a user typing fast: `r`, then `re`, then `rea`. Three requests fly, and if the response for `r` arrives **last**, you display wrong results. That is a race condition. The fix: cleanup aborts the stale request with `AbortController` (seen in [[browser-async-await]]).",
        ),
        code('tsx', `
          interface Product { id: string; name: string }

          export function ProductSearch({ query }: { query: string }) {
            const [results, setResults] = useState<Product[]>([]);
            const [error, setError] = useState<string | null>(null);

            useEffect(() => {
              if (!query) { setResults([]); return; }
              const controller = new AbortController();

              fetch('/api/products?q=' + encodeURIComponent(query), { signal: controller.signal })
                .then((res) => {
                  if (!res.ok) throw new Error('HTTP ' + res.status);
                  return res.json() as Promise<Product[]>;
                })
                .then((data) => { setResults(data); setError(null); })
                .catch((err) => {
                  if (err.name !== 'AbortError') setError(err.message);
                });

              return () => controller.abort();
            }, [query]);

            if (error) return <p role="alert">{error}</p>;
            return <ul>{results.map((p) => <li key={p.id}>{p.name}</li>)}</ul>;
          }
        `, {
          notes: [
            [9, 'controller جديد لكل query.', 'A fresh controller per query.'],
            [18, 'الـ abort بيرمي `AbortError` — ده مش error حقيقي فبنتجاهله.', 'Aborting throws `AbortError` — not a real error, so we ignore it.'],
            [21, 'لما `query` يتغير، الـ cleanup بيلغي الـ request اللي فات قبل ما يبدأ الجديد.', 'When `query` changes, cleanup cancels the previous request before the new one starts.'],
          ],
        }),
        best(
          "في الـ production متكتبش fetching بالـ `useEffect` بإيدك في كل مكان: مفيش caching ولا dedup ولا retry. استخدم TanStack Query ([[react-data-fetching]]) أو framework زي [[nextjs]] — الـ effect اللي فوق مهم تفهمه بس.",
          "In production, do not hand-write `useEffect` fetching everywhere: no caching, deduplication or retries. Use TanStack Query ([[react-data-fetching]]) or a framework such as [[nextjs]] — understanding the effect above is still essential.",
        ),
      ]),
      sec('not-needed', t('غالباً إنت مش محتاج Effect', 'You might not need an effect'), [
        p(
          "أكتر غلطة في React إن الناس بتستخدم effects لحاجات مش محتاجاها. الـ effect **للتزامن مع أنظمة خارجية** (network، DOM APIs، timers، third-party widgets). لو مفيش نظام خارجي، غالباً مفيش effect:",
          "The most common React mistake is using effects where none are needed. Effects exist **to synchronize with external systems** (network, DOM APIs, timers, third-party widgets). No external system usually means no effect:",
        ),
        code('tsx', `
          // ✗ Effect to derive state: extra render + risk of stale values
          const [fullName, setFullName] = useState('');
          useEffect(() => { setFullName(first + ' ' + last); }, [first, last]);

          // ✓ Just compute it during render
          const fullName = first + ' ' + last;

          // ✗ Effect reacting to a user action
          useEffect(() => { if (submitted) postOrder(order); }, [submitted]);

          // ✓ Do it in the event handler that caused it
          function handleSubmit() { postOrder(order); }

          // ✗ Effect resetting state when a prop changes
          useEffect(() => { setComment(''); }, [postId]);

          // ✓ Give the component a key (see react-conditional-lists)
          <CommentBox key={postId} />
        `, {
          notes: [
            ['2-3', 'كده بتعمل render بقيمة قديمة، وبعدين render تاني بالجديدة.', 'This renders once with a stale value, then again with the new one.'],
            ['8-9', 'الـ side effect سببه click — مكانه الـ handler مش effect.', 'The side effect is caused by a click — it belongs in the handler.'],
          ],
        }),
        table(
          [t('عايز تعمل', 'You want to'), t('استخدم', 'Use')],
          [t('قيمة محسوبة من props/state', 'A value derived from props/state'), t('حسبة في الـ render (و `useMemo` لو تقيلة)', 'A render-time calculation (`useMemo` if expensive)')],
          [t('رد فعل على click أو submit', 'React to a click or submit'), t('الـ event handler', 'The event handler')],
          [t('reset لما prop يتغير', 'Reset when a prop changes'), '`key`'],
          [t('subscribe لـ store خارجي', 'Subscribe to an external store'), '`useSyncExternalStore`'],
          [t('fetch داتا', 'Fetch data'), t('TanStack Query أو framework', 'TanStack Query or a framework')],
          [t('connection، timer، DOM listener، widget', 'Connection, timer, DOM listener, widget'), t('**useEffect** ✓', '**useEffect** ✓')],
        ),
        version(
          "React 19.2+: `useEffectEvent` بيخليك تقرا آخر قيمة لـ prop أو state جوه effect من غير ما تحطها في الـ deps — مفيد لما تحتاج مثلاً `theme` في notification بس مش عايز تعيد الاتصال لما الـ theme يتغير.",
          "React 19.2+: `useEffectEvent` lets an effect read the latest value of a prop or state without listing it as a dependency — useful when, for example, a notification needs `theme` but you do not want to reconnect when the theme changes.",
        ),
        code('tsx', `
          import { useEffect, useEffectEvent } from 'react';

          function Room({ roomId, theme }: { roomId: string; theme: 'light' | 'dark' }) {
            const onConnected = useEffectEvent(() => showToast('Connected!', theme));

            useEffect(() => {
              const conn = connect(roomId);
              conn.on('connected', onConnected);
              return () => conn.disconnect();
            }, [roomId]); // theme is NOT a dependency
          }
        `, {
          notes: [[4, 'الـ effect event دايماً شايف أحدث `theme` ومش reactive.', 'The effect event always sees the latest `theme` and is not reactive.']],
        }),
      ]),
      sec('layout-effect', t('الـ useLayoutEffect', 'useLayoutEffect'), [
        p(
          "الـ `useEffect` بيشتغل **بعد** ما المتصفح يرسم. لو محتاج تقيس عنصر (`getBoundingClientRect`) وتعدّل مكانه قبل ما المستخدم يشوف (زي tooltip)، استخدم `useLayoutEffect` — بيشتغل بعد تحديث الـ DOM وقبل الـ paint، فمفيش flicker. بس هو بيوقف الرسم، فاستخدمه في الحالات دي بس.",
          "`useEffect` runs **after** the browser paints. If you must measure an element (`getBoundingClientRect`) and reposition it before the user sees it (a tooltip, for example), use `useLayoutEffect` — it runs after DOM mutation but before paint, so there is no flicker. It blocks painting, so reserve it for these cases.",
        ),
        code('tsx', `
          function Tooltip({ anchor, text }: { anchor: DOMRect; text: string }) {
            const ref = useRef<HTMLDivElement>(null);
            const [top, setTop] = useState(0);

            useLayoutEffect(() => {
              const { height } = ref.current!.getBoundingClientRect();
              const fitsAbove = anchor.top - height > 0;
              setTop(fitsAbove ? anchor.top - height : anchor.bottom);
            }, [anchor]);

            return <div ref={ref} style={{ position: 'fixed', top, left: anchor.left }}>{text}</div>;
          }
        `),
      ]),
      sec('use-ref', t('الـ useRef: الـ DOM والقيم اللي مش بتعمل render', 'useRef: DOM nodes and non-rendering values'), [
        p(
          "الـ `useRef` بيرجّع object `{ current }` ثابت طول عمر الـ component. تغيير `current` **مش** بيعمل re-render. ليه استخدامين:",
          "`useRef` returns a `{ current }` object that stays the same for the component's whole life. Changing `current` does **not** trigger a re-render. It has two uses:",
        ),
        ol(
          ["**توصل لـ DOM node**: focus، scroll، قياس، أو تدّيه لـ library (chart، map).", "**Access a DOM node**: focus, scroll, measure, or hand it to a library (chart, map)."],
          ["**تخزّن قيمة متغيرة مش بتظهر في الـ UI**: timer id، الـ value اللي فاتت، instance لـ library.", "**Store a mutable value not shown in the UI**: a timer id, a previous value, a library instance."],
        ),
        code('tsx', `
          export function Stopwatch() {
            const [elapsed, setElapsed] = useState(0);
            const intervalRef = useRef<number | null>(null);
            const inputRef = useRef<HTMLInputElement>(null);

            function start() {
              if (intervalRef.current !== null) return;
              intervalRef.current = window.setInterval(() => setElapsed((s) => s + 1), 1000);
            }
            function stop() {
              if (intervalRef.current !== null) clearInterval(intervalRef.current);
              intervalRef.current = null;
              inputRef.current?.focus();
            }

            useEffect(() => stop, []);

            return (
              <>
                <p>{elapsed}s</p>
                <button onClick={start}>Start</button>
                <button onClick={stop}>Stop</button>
                <input ref={inputRef} placeholder="Lap note" />
              </>
            );
          }
        `, {
          title: t('ساعة إيقاف: ref لـ timer و ref لـ input', 'Stopwatch: a ref for the timer and a ref for an input'),
          notes: [
            [3, 'الـ interval id مش بيظهر في الـ UI، فمكانه ref مش state.', 'The interval id is not rendered, so it belongs in a ref, not state.'],
            [13, 'بعد الـ stop بنعمل focus على الـ input مباشرة — ده imperative API مسموح في الـ event handler.', 'After stopping we focus the input — an imperative call that is fine inside an event handler.'],
            [16, 'الـ cleanup عند الـ unmount بيوقف الـ timer عشان ميحصلش memory leak.', 'Cleanup on unmount stops the timer to avoid a leak.'],
          ],
        }),
        mistake(
          "تقرا أو تكتب `ref.current` **أثناء الـ render** (`return <p>{countRef.current}</p>`). الـ UI مش هيتحدث لما الـ ref يتغير. لو القيمة بتظهر في الشاشة، يبقى مكانها state.",
          "Reading or writing `ref.current` **during render** (`return <p>{countRef.current}</p>`). The UI will not update when the ref changes. If the value is displayed, it belongs in state.",
        ),
        version(
          "React 19+: الـ `ref` بقى prop عادي للـ function components (من غير `forwardRef`)، والـ ref callback يقدر يرجّع cleanup function: `<div ref={(node) => { observer.observe(node); return () => observer.unobserve(node); }} />`.",
          "React 19+: `ref` is a regular prop for function components (no `forwardRef`), and a ref callback may return a cleanup function: `<div ref={(node) => { observer.observe(node); return () => observer.unobserve(node); }} />`.",
        ),
        code('tsx', `
          // React 19: ref as a normal prop
          function TextInput({ ref, ...props }: React.ComponentProps<'input'>) {
            return <input ref={ref} className="input" {...props} />;
          }

          function Search() {
            const ref = useRef<HTMLInputElement>(null);
            return (
              <>
                <TextInput ref={ref} />
                <button onClick={() => ref.current?.focus()}>Focus</button>
              </>
            );
          }
        `),
        table(
          [t('', ''), 'useState', 'useRef'],
          [t('التغيير بيعمل render؟', 'Change triggers render?'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('القيمة بتتحدث إمتى', 'Value updates'), t('في الـ render الجاي (snapshot)', 'On the next render (snapshot)'), t('فوراً (mutable)', 'Immediately (mutable)')],
          [t('تقراها في الـ render؟', 'Read during render?'), t('أيوه', 'Yes'), t('لأ (إلا للـ lazy init)', 'No (except lazy init)')],
          [t('مثال', 'Example'), t('نص input، قائمة', 'Input text, a list'), t('timer id، DOM node', 'Timer id, DOM node')],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ cleanup بتاع `useEffect(fn, [id])` بيشتغل إمتى؟', 'When does the cleanup of `useEffect(fn, [id])` run?'),
        options: [t('عند الـ unmount بس', 'Only on unmount'), t('قبل كل setup جديد لما `id` يتغير، وعند الـ unmount', 'Before each new setup when `id` changes, and on unmount'), t('بعد كل render', 'After every render'), t('مبيشتغلش', 'Never')],
        answer: 1,
        explanation: t('React بتنضّف الـ effect القديم قبل ما تشغّل الجديد بالقيم الجديدة.', 'React cleans up the old effect before running the new one with new values.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في الـ dev الـ effect بتاعك بيشتغل مرتين على الـ mount. ليه؟', 'In development your effect runs twice on mount. Why?'),
        options: [t('bug في React', 'A React bug'), t('StrictMode بيعمل mount/unmount/mount عشان يكشف cleanup ناقص', 'StrictMode mounts/unmounts/remounts to expose missing cleanup'), t('الـ deps غلط', 'Wrong deps'), t('Vite', 'Vite')],
        answer: 1,
        explanation: t('ده سلوك development بس ومقصود.', 'This is development-only and intentional.'),
        difficulty: 'intermediate',
      },
      {
        q: t('عايز تعرض `total = price * qty`. أحسن طريقة؟', 'You need to display `total = price * qty`. Best approach?'),
        options: [t('`useEffect` يعمل `setTotal`', 'A `useEffect` that calls `setTotal`'), t('`const total = price * qty` في الـ render', '`const total = price * qty` during render'), t('`useRef`', '`useRef`'), t('`useLayoutEffect`', '`useLayoutEffect`')],
        answer: 1,
        explanation: t('القيم الـ derived بتتحسب في الـ render — مفيش نظام خارجي.', 'Derived values are computed during render — no external system involved.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي بيحصل لما تغيّر `ref.current`؟', 'What happens when you change `ref.current`?'),
        options: [t('re-render فوري', 'Immediate re-render'), t('القيمة بتتغير ومفيش re-render', 'The value changes; no re-render'), t('error', 'An error'), t('re-render في الـ tick الجاي', 'Re-render next tick')],
        answer: 1,
        explanation: t('الـ refs mutable containers مش مربوطة بالـ rendering.', 'Refs are mutable containers unrelated to rendering.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('hook لـ window size + debounce search', 'Window size tracker + debounced search'),
        difficulty: 'intermediate',
        requirements: [
          t('component بيعرض عرض الـ window ويتحدث مع الـ resize، ويشيل الـ listener عند الـ unmount', 'A component showing window width, updating on resize and removing the listener on unmount'),
          t('search input بيعمل fetch بعد 300ms من آخر حرف، ويلغي أي request قديم', 'A search input fetching 300ms after the last keystroke, aborting any stale request'),
        ],
        hints: [t('الـ cleanup يقدر يعمل `clearTimeout` و `abort` الاتنين.', 'Cleanup can both `clearTimeout` and `abort`.')],
        solution: {
          lang: 'tsx',
          code: `export function WindowWidth() {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return <p>Width: {width}px</p>;
}

export function DebouncedSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string[]>([]);

  useEffect(() => {
    if (!query) { setResults([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch('/api/search?q=' + encodeURIComponent(query), { signal: controller.signal })
        .then((r) => r.json())
        .then(setResults)
        .catch((e) => { if (e.name !== 'AbortError') console.error(e); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul>{results.map((r) => <li key={r}>{r}</li>)}</ul>
    </>
  );
}`,
        },
        explanation: t(
          "كل حرف بيغيّر `query`، فالـ cleanup بيلغي الـ timer والـ request القديم، والـ timer الجديد بيستنى 300ms. لو المستخدم كمّل كتابة، مفيش request بيتبعت. الـ resize listener بيتشال في الـ cleanup فمفيش leak.",
          "Each keystroke changes `query`, so cleanup clears the old timer and aborts the old request, and a new 300ms timer starts. If the user keeps typing, no request is sent. The resize listener is removed in cleanup, so nothing leaks.",
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ lifecycle بتاع function component بالـ hooks.', 'Explain a function component\'s lifecycle using hooks.'),
        a: t(
          "الـ mount: أول render ثم commit ثم الـ effects بتعمل setup. الـ update: re-render، commit، ولكل effect الـ deps بتاعته اتغيرت: cleanup للقديم ثم setup للجديد. الـ unmount: cleanup لكل الـ effects. الـ `useLayoutEffect` بيشتغل sync بعد الـ DOM mutation وقبل الـ paint، و `useEffect` بعد الـ paint. الأهم إن الـ effect مش event — هو تزامن مع نظام خارجي بناءً على قيم.",
          "Mount: first render, commit, then effects set up. Update: re-render, commit, and for each effect whose deps changed: clean up the old one, then set up the new. Unmount: clean up all effects. `useLayoutEffect` runs synchronously after DOM mutation and before paint; `useEffect` after paint. Crucially, an effect is not an event — it synchronizes with an external system based on values.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الـ stale closure في effect؟', 'What is a stale closure in an effect?')],
      },
      {
        q: t('search بيعرض نتايج قديمة ساعات. إيه السبب وإزاي تصلّحه؟', 'A search sometimes shows outdated results. Cause and fix?'),
        a: t(
          "race condition: الـ responses بترجع بترتيب مختلف عن الـ requests. الحل إن الـ cleanup يعمل `abort()` بـ AbortController، أو flag `ignore = true` في الـ cleanup والـ `then` يتأكد منه. وأحسن من الاتنين library زي TanStack Query بتربط النتيجة بالـ query key.",
          "A race condition: responses arrive in a different order than requests. Fix it by aborting in cleanup with AbortController, or by setting an `ignore = true` flag in cleanup that the `then` checks. Better still, use a library like TanStack Query that binds results to the query key.",
        ),
        level: 'mid',
        kind: 'debugging',
      },
      {
        q: t('إمتى تستخدم `useRef` بدل `useState`؟', 'When do you use `useRef` instead of `useState`?'),
        a: t(
          "لما القيمة مش بتظهر في الـ UI ومحتاج تفضل موجودة بين الـ renders: timer ids، DOM nodes، instances لـ libraries، أو الـ previous value. لو القيمة بتظهر في الشاشة لازم state، لأن تغيير الـ ref مش بيعمل render.",
          "When the value is not rendered but must persist across renders: timer ids, DOM nodes, library instances or a previous value. If it appears on screen it must be state, because changing a ref does not re-render.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه الـ effect بتاعك بيشتغل في loop لا نهائي؟', 'Why is your effect running in an infinite loop?'),
        a: t(
          "غالباً الـ effect بيعمل `setState` بقيمة جديدة (object/array جديد) والـ state ده نفسه في الـ deps، أو الـ deps فيها object/function بيتعمل جديد كل render. الحل: شيل الـ derived state، استخدم updater function، أو حرّك الـ object جوه الـ effect أو اعتمد على primitives.",
          "Usually the effect sets state to a new object/array and that state is itself a dependency, or the deps include an object/function recreated every render. Fix: remove derived state, use an updater function, or move the object inside the effect / depend on primitives.",
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['react-state-events', 'react-custom-hooks', 'react-data-fetching', 'react-rendering', 'js-advanced-closures', 'angular'],
    realWorld: [
      t('الاتصال بـ WebSocket لتتبع الطلب في تطبيق توصيل، مع cleanup لما المستخدم يسيب الصفحة.', 'Connecting to a WebSocket for live order tracking in a delivery app, with cleanup when the user leaves the page.'),
      t('دمج libraries زي Leaflet أو Chart.js: الـ ref للـ container، والـ effect بيعمل init و destroy.', 'Integrating Leaflet or Chart.js: a ref for the container, an effect for init and destroy.'),
      t('Analytics: إرسال page view لما الـ route يتغير.', 'Analytics: sending a page view whenever the route changes.'),
    ],
  },
  // ───────────────────────────────────────────── 7. react-context-reducer
  {
    id: 'react-context-reducer',
    title: t('الـ Context API و useReducer', 'Context API and useReducer'),
    summary: t(
      'إزاي تحل الـ prop drilling بـ `createContext` و `useContext`، وتنظّم الـ state المعقد بـ `useReducer`، وتجمعهم مع بعض في store صغير — ومشاكل الأداء اللي لازم تعرفها.',
      'Solving prop drilling with `createContext` and `useContext`, organizing complex state with `useReducer`, combining them into a small store — and the performance pitfalls you must know.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group,
    prerequisites: ['react-state-events', 'react-effects-refs', 'typescript-unions-aliases'],
    objectives: [
      t('تعرف الـ prop drilling وإمتى يبقى مشكلة فعلاً', 'Recognize prop drilling and when it is actually a problem'),
      t('تعمل context typed بـ TypeScript و custom hook بيحميه', 'Create a typed context with a guarding custom hook'),
      t('تكتب reducer pure بـ discriminated union actions', 'Write a pure reducer with discriminated-union actions'),
      t('تجمع context + reducer وتقسّم الـ contexts عشان تقلل الـ re-renders', 'Combine context with a reducer and split contexts to reduce re-renders'),
    ],
    sections: [
      sec('prop-drilling', t('مشكلة الـ prop drilling', 'The prop drilling problem'), [
        p(
          "بص، الـ one-way data flow حلو، بس لما داتا زي المستخدم الحالي أو الـ theme أو اللغة يحتاجها component في level 6، بتلاقي نفسك بتعدّيها في 5 components مش محتاجينها أصلاً — بس بيوصّلوها. ده اسمه **prop drilling**. زي ما تبعت طلب من الكاشير للمطبخ عن طريق 4 موظفين كل واحد يقول للي بعده.",
          "One-way data flow is great, but when data such as the current user, theme or language is needed six levels deep, you end up threading it through five components that do not use it — they merely forward it. That is **prop drilling**. It is like a cashier passing an order to the kitchen through four staff members, each repeating it to the next.",
        ),
        diagram(t(`
          flowchart TB
            subgraph Drilling["من غير Context"]
              A1["App: user"] -->|user| B1["Layout"]
              B1 -->|user| C1["Sidebar"]
              C1 -->|user| D1["Menu"]
              D1 -->|user| E1["Avatar - بيستخدمه"]
            end
            subgraph Ctx["بـ Context"]
              A2["App: UserContext value=user"] --> B2["Layout"]
              B2 --> C2["Sidebar"]
              C2 --> D2["Menu"]
              D2 --> E2["Avatar: useContext"]
              A2 -. "مباشرة" .-> E2
            end
        `, `
          flowchart TB
            subgraph Drilling["Without Context"]
              A1["App: user"] -->|user| B1["Layout"]
              B1 -->|user| C1["Sidebar"]
              C1 -->|user| D1["Menu"]
              D1 -->|user| E1["Avatar - uses it"]
            end
            subgraph Ctx["With Context"]
              A2["App: UserContext value=user"] --> B2["Layout"]
              B2 --> C2["Sidebar"]
              C2 --> D2["Menu"]
              D2 --> E2["Avatar: useContext"]
              A2 -. "directly" .-> E2
            end
        `)),
        tip(
          "مش كل drilling وحش. 2-3 levels عادي وواضح. وقبل الـ context جرّب **composition**: ابعت الـ component نفسه كـ `children` بدل ما تبعت الداتا لتحت — `<Layout sidebar={<Menu user={user} />} />`.",
          "Not all drilling is bad. Two or three levels is fine and explicit. Before reaching for context, try **composition**: pass the component as `children` instead of passing data down — `<Layout sidebar={<Menu user={user} />} />`.",
        ),
      ]),
      sec('context-basics', t('الـ createContext و useContext', 'createContext and useContext'), [
        code('tsx', `
          import { createContext, useContext, useState, type ReactNode } from 'react';

          type Theme = 'light' | 'dark';
          interface ThemeCtx { theme: Theme; toggle: () => void }

          const ThemeContext = createContext<ThemeCtx | null>(null);

          export function ThemeProvider({ children }: { children: ReactNode }) {
            const [theme, setTheme] = useState<Theme>('light');
            const toggle = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

            return <ThemeContext value={{ theme, toggle }}>{children}</ThemeContext>;
          }

          export function useTheme() {
            const ctx = useContext(ThemeContext);
            if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
            return ctx;
          }

          // Anywhere below the provider:
          function ThemeButton() {
            const { theme, toggle } = useTheme();
            return <button onClick={toggle}>Current: {theme}</button>;
          }
        `, {
          title: t('context للـ theme بـ TypeScript', 'A typed theme context'),
          notes: [
            [6, 'الـ default `null` بيخلينا نكتشف لو حد استخدم الـ context برا الـ provider.', 'A `null` default lets us detect usage outside the provider.'],
            [12, 'React 19: تقدر تكتب `<ThemeContext value>` مباشرة بدل `<ThemeContext.Provider>`.', 'React 19: render `<ThemeContext value>` directly instead of `<ThemeContext.Provider>`.'],
            ['15-19', 'custom hook بيخفي الـ context ويدّي error واضح ويرجّع type من غير `null`.', 'A custom hook hides the context, gives a clear error and returns a non-null type.'],
          ],
          output: '[Current: light] → click → [Current: dark]',
        }),
        version(
          "React 19+: `<Context value={...}>` بقى يشتغل كـ provider و `<Context.Provider>` هيتعمله deprecate مستقبلاً. وكمان `use(Context)` بيقرا الـ context زي `useContext` بس ينفع تستخدمه جوه `if` أو loop.",
          "React 19+: `<Context value={...}>` works as a provider and `<Context.Provider>` will be deprecated in the future. Also, `use(Context)` reads context like `useContext` but may be called inside `if` statements or loops.",
        ),
        p(
          "إزاي بيشتغل: `useContext` بيدوّر لفوق في الشجرة على أقرب provider لنفس الـ context ويرجّع الـ `value` بتاعه. لو مفيش، بيرجّع الـ default. ولما الـ `value` يتغير (بـ `Object.is`)، **كل** component بيقرا الـ context ده بيعمل re-render — حتى لو جوه `React.memo`.",
          "How it works: `useContext` walks up the tree to the nearest provider of that context and returns its `value`, or the default if none exists. When `value` changes (by `Object.is`), **every** component reading that context re-renders — even inside `React.memo`.",
        ),
        table(
          [t('استخدام مناسب للـ Context', 'Good context use'), t('استخدام مش مناسب', 'Poor context use')],
          [t('Theme، اللغة، direction (RTL)', 'Theme, locale, direction (RTL)'), t('state بيتغير كل keystroke', 'State that changes on every keystroke')],
          [t('المستخدم الحالي والـ session', 'Current user and session'), t('server data (استخدم TanStack Query)', 'Server data (use TanStack Query)')],
          [t('Dependency injection: API client، feature flags', 'Dependency injection: API client, feature flags'), t('State عالمي كبير ومعقد بيتغير كتير', 'Large, frequently-changing global state')],
          [t('State مشترك جوه compound component (Tabs، Accordion)', 'State shared inside a compound component (Tabs, Accordion)'), t('كبديل لكل props', 'A replacement for all props')],
        ),
      ]),
      sec('use-reducer', t('الـ useReducer: state logic في مكان واحد', 'useReducer: state logic in one place'), [
        p(
          "لما الـ state يبقى فيه كذا field بيتغيروا مع بعض، وكذا event handler بيعدّل فيه بطرق مختلفة، الـ `useState` بيتفرتك في كل حتة. الـ `useReducer` بيجمع كل منطق التغيير في **pure function** واحدة: `(state, action) => newState`. الـ components بتبعت **إيه اللي حصل** (action)، والـ reducer بيقرر **الـ state يبقى إيه**. ده نفس pattern الـ Redux.",
          "When state has several fields that change together and many handlers modify it in different ways, `useState` logic scatters everywhere. `useReducer` centralizes all update logic in one **pure function**: `(state, action) => newState`. Components dispatch **what happened** (an action) and the reducer decides **what the state becomes**. This is the same pattern Redux uses.",
        ),
        code('tsx', `
          interface CartItem { id: string; name: string; price: number; qty: number }
          interface CartState { items: CartItem[]; coupon: string | null }

          type CartAction =
            | { type: 'added'; item: Omit<CartItem, 'qty'> }
            | { type: 'qty_changed'; id: string; qty: number }
            | { type: 'removed'; id: string }
            | { type: 'coupon_applied'; code: string }
            | { type: 'cleared' };

          export function cartReducer(state: CartState, action: CartAction): CartState {
            switch (action.type) {
              case 'added': {
                const existing = state.items.find((i) => i.id === action.item.id);
                return {
                  ...state,
                  items: existing
                    ? state.items.map((i) => (i.id === action.item.id ? { ...i, qty: i.qty + 1 } : i))
                    : [...state.items, { ...action.item, qty: 1 }],
                };
              }
              case 'qty_changed':
                return {
                  ...state,
                  items: state.items
                    .map((i) => (i.id === action.id ? { ...i, qty: action.qty } : i))
                    .filter((i) => i.qty > 0),
                };
              case 'removed':
                return { ...state, items: state.items.filter((i) => i.id !== action.id) };
              case 'coupon_applied':
                return { ...state, coupon: action.code.toUpperCase() };
              case 'cleared':
                return { items: [], coupon: null };
              default: {
                const _exhaustive: never = action;
                return state;
              }
            }
          }
        `, {
          title: t('reducer لسلة مشتريات', 'A shopping-cart reducer'),
          notes: [
            ['4-9', 'discriminated union: TypeScript بيعرف شكل كل action من الـ `type` (شفناها في [[typescript-narrowing]]).', 'A discriminated union: TypeScript knows each action\'s shape from `type` (see [[typescript-narrowing]]).'],
            [11, 'pure: مفيش fetch ولا `Math.random` ولا mutation — بس حساب state جديد.', 'Pure: no fetch, no `Math.random`, no mutation — only computing new state.'],
            ['36-37', 'الـ `never` بيخلي TypeScript يشتكي لو ضفت action ونسيت تتعامل معاه.', '`never` makes TypeScript complain if you add an action and forget to handle it.'],
          ],
        }),
        code('tsx', `
          import { useReducer } from 'react';

          export function Cart() {
            const [state, dispatch] = useReducer(cartReducer, { items: [], coupon: null });
            const total = state.items.reduce((s, i) => s + i.price * i.qty, 0);

            return (
              <>
                <button onClick={() => dispatch({ type: 'added', item: { id: 'k1', name: 'Koshary', price: 60 } })}>
                  Add Koshary
                </button>
                {state.items.map((i) => (
                  <div key={i.id}>
                    {i.name} × {i.qty}
                    <button onClick={() => dispatch({ type: 'qty_changed', id: i.id, qty: i.qty - 1 })}>−</button>
                  </div>
                ))}
                <p>Total: {total} EGP</p>
              </>
            );
          }
        `, {
          notes: [
            [4, '`dispatch` ثابت (نفس الـ reference) طول عمر الـ component — آمن تبعته لتحت أو تحطه في deps.', '`dispatch` is stable for the component\'s lifetime — safe to pass down or list in deps.'],
            [5, 'الـ total derived — مش جوه الـ state.', 'The total is derived — not stored in state.'],
          ],
          output: 'Add Koshary ×2 → "Koshary × 2", Total: 120 EGP',
        }),
        best(
          "سمّي الـ actions بالـ event اللي حصل (`'added'`، `'coupon_applied'`) مش بالـ setter (`'setItems'`). كده الـ reducer هو اللي بيقرر، والـ logs بتحكي قصة واضحة.",
          "Name actions after what happened (`'added'`, `'coupon_applied'`) rather than setters (`'setItems'`). The reducer then owns the decision and logs read like a story.",
        ),
        table(
          [t('', ''), 'useState', 'useReducer'],
          [t('مناسب لـ', 'Best for'), t('قيم مستقلة وبسيطة', 'Simple independent values'), t('state مترابط، transitions كتير', 'Related state with many transitions')],
          [t('مكان المنطق', 'Where logic lives'), t('في الـ handlers', 'In handlers'), t('في reducer واحد', 'In one reducer')],
          [t('الاختبار', 'Testing'), t('عن طريق الـ component', 'Through the component'), t('pure function — test من غير React', 'Pure function — test without React')],
          [t('الكود', 'Boilerplate'), t('أقل', 'Less'), t('أكتر (actions + switch)', 'More (actions + switch)')],
        ),
      ]),
      sec('context-plus-reducer', t('Context + Reducer: store صغير', 'Context + reducer: a small store'), [
        p(
          "لما تجمع الاتنين بتاخد state مشترك لشجرة كاملة من غير library. الحيلة المهمة: **افصل الـ state عن الـ dispatch في contexts مختلفة**. الـ `dispatch` ثابت، فالـ components اللي بتبعت actions بس (زي زرار \"أضف للسلة\") مش هتعمل re-render لما السلة تتغير.",
          "Combining the two gives you shared state for a whole subtree without a library. The key trick: **put state and dispatch in separate contexts**. `dispatch` is stable, so components that only send actions (like an \"Add to cart\" button) do not re-render when the cart changes.",
        ),
        code('tsx', `
          const CartStateContext = createContext<CartState | null>(null);
          const CartDispatchContext = createContext<React.Dispatch<CartAction> | null>(null);

          export function CartProvider({ children }: { children: ReactNode }) {
            const [state, dispatch] = useReducer(cartReducer, { items: [], coupon: null });
            return (
              <CartStateContext value={state}>
                <CartDispatchContext value={dispatch}>{children}</CartDispatchContext>
              </CartStateContext>
            );
          }

          export function useCart() {
            const s = useContext(CartStateContext);
            if (!s) throw new Error('useCart must be used inside <CartProvider>');
            return s;
          }
          export function useCartDispatch() {
            const d = useContext(CartDispatchContext);
            if (!d) throw new Error('useCartDispatch must be used inside <CartProvider>');
            return d;
          }

          // Re-renders only on cart changes:
          function CartBadge() {
            const { items } = useCart();
            return <span>{items.reduce((n, i) => n + i.qty, 0)}</span>;
          }
          // Never re-renders because of cart changes:
          function AddButton({ item }: { item: Omit<CartItem, 'qty'> }) {
            const dispatch = useCartDispatch();
            return <button onClick={() => dispatch({ type: 'added', item })}>Add</button>;
          }
        `, {
          notes: [
            ['1-2', 'contextين: واحد للقراية وواحد للكتابة.', 'Two contexts: one to read, one to write.'],
            ['29-32', 'بيقرا الـ dispatch context بس — اللي قيمته عمرها ما بتتغير.', 'Reads only the dispatch context — whose value never changes.'],
          ],
        }),
        mistake(
          "`<Ctx value={{ user, setUser }}>` في component بيعمل re-render كتير. الـ object literal بيتعمل جديد كل render، فكل الـ consumers بيعملوا re-render حتى لو `user` متغيرش. استخدم `useMemo` للـ value، أو افصل الـ contexts (الـ React Compiler بيعمل الـ memo ده أوتوماتيك).",
          "`<Ctx value={{ user, setUser }}>` in a frequently re-rendering component. The object literal is new every render, so all consumers re-render even if `user` did not change. Memoize the value with `useMemo` or split contexts (the React Compiler memoizes this automatically).",
        ),
        warn(
          "الـ Context مش state management library: مفيش selectors، فأي تغيير في الـ value بيعمل re-render لكل consumer. لو الـ state كبير وبيتغير كتير، شوف Zustand أو Redux Toolkit في [[react-state-management]].",
          "Context is not a state-management library: there are no selectors, so any value change re-renders every consumer. For large, frequently changing state, see Zustand or Redux Toolkit in [[react-state-management]].",
        ),
      ]),
      sec('angular-comparison', t('مقارنة بـ Angular DI', 'Comparison with Angular DI'), [
        p(
          "الـ Context في React أقرب حاجة للـ hierarchical injectors في [[angular]]: الـ provider في مكان في الشجرة بيدّي قيمة لكل اللي تحته، وأقرب provider بيكسب.",
          "React context is the closest thing to [[angular]]'s hierarchical injectors: a provider somewhere in the tree supplies a value to everything below it, and the nearest provider wins.",
        ),
        table(
          [t('', ''), 'Angular', 'React'],
          [t('مشاركة state/services', 'Sharing state/services'), t('`@Injectable` service + DI', '`@Injectable` service + DI'), t('Context + custom hook', 'Context + custom hook')],
          [t('Scope', 'Scope'), t('`providedIn: root` أو `providers` في component', '`providedIn: root` or component `providers`'), t('مكان الـ Provider في الشجرة', 'Where the Provider is placed')],
          [t('Reactivity', 'Reactivity'), t('signals أو RxJS جوه الـ service', 'Signals or RxJS inside the service'), t('تغيير الـ value بيعمل re-render للـ consumers', 'Changing value re-renders consumers')],
          [t('منطق الـ state', 'State logic'), t('methods في الـ service', 'Service methods'), t('reducer أو hooks', 'Reducer or hooks')],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('لما `value` بتاع provider يتغير، مين بيعمل re-render؟', 'When a provider\'s `value` changes, what re-renders?'),
        options: [t('الـ provider بس', 'Only the provider'), t('كل component بيقرا الـ context ده تحته، حتى لو memo', 'Every component below reading that context, even memoized ones'), t('الـ app كله', 'The entire app'), t('ولا حاجة', 'Nothing')],
        answer: 1,
        explanation: t('الـ context بيتخطى الـ memo ويوصل لكل consumer.', 'Context bypasses memo and reaches every consumer.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي **ممنوع** في الـ reducer؟', 'What is **not** allowed in a reducer?'),
        options: [t('switch على `action.type`', 'Switching on `action.type`'), t('إرجاع object جديد', 'Returning a new object'), t('fetch أو mutation للـ state', 'Fetching or mutating state'), t('حسابات', 'Calculations')],
        answer: 2,
        explanation: t('الـ reducer لازم pure — React ممكن تنده مرتين في StrictMode.', 'Reducers must be pure — React may call them twice in StrictMode.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه نفصل الـ state والـ dispatch في contexts مختلفة؟', 'Why split state and dispatch into separate contexts?'),
        options: [t('عشان TypeScript', 'For TypeScript'), t('عشان الـ components اللي بتبعت actions بس متعملش re-render مع كل تغيير', 'So components that only dispatch do not re-render on every change'), t('إجباري', 'It is mandatory'), t('عشان الـ SSR', 'For SSR')],
        answer: 1,
        explanation: t('الـ dispatch reference ثابت، فالـ context بتاعه عمره ما بيتغير.', 'The dispatch reference is stable, so its context never changes.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في React 19 إيه الطريقة الجديدة لكتابة الـ provider؟', 'In React 19, what is the new way to render a provider?'),
        options: ['`<Ctx.Provider value>`', '`<Ctx value>`', '`provide(Ctx)`', '`<Provider ctx={Ctx}>`'],
        answer: 1,
        explanation: t('الـ context نفسه بقى ينفع يتعمله render كـ provider.', 'The context object itself can now be rendered as a provider.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Auth context بـ reducer', 'Auth context with a reducer'),
        difficulty: 'intermediate',
        requirements: [
          t('الـ state يبقى `{ status: "anonymous" } | { status: "authenticated", user }` (discriminated union)', 'State: `{ status: "anonymous" } | { status: "authenticated", user }` (a discriminated union)'),
          t('actions: `logged_in` و `logged_out`', 'Actions: `logged_in` and `logged_out`'),
          t('hook `useAuth()` بيرجّع الـ state و functions `login(user)` و `logout()` ويرمي error برا الـ provider', 'A `useAuth()` hook returning state plus `login(user)` and `logout()`, throwing outside the provider'),
        ],
        hints: [t('استخدم `useMemo` للـ value عشان ميتعملش جديد كل render.', 'Wrap the value in `useMemo` so it is not recreated every render.')],
        solution: {
          lang: 'tsx',
          code: `type User = { id: string; name: string };
type AuthState = { status: 'anonymous' } | { status: 'authenticated'; user: User };
type AuthAction = { type: 'logged_in'; user: User } | { type: 'logged_out' };

function authReducer(_s: AuthState, a: AuthAction): AuthState {
  switch (a.type) {
    case 'logged_in': return { status: 'authenticated', user: a.user };
    case 'logged_out': return { status: 'anonymous' };
  }
}

interface AuthCtx { state: AuthState; login: (u: User) => void; logout: () => void }
const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, { status: 'anonymous' });
  const value = useMemo<AuthCtx>(() => ({
    state,
    login: (user) => dispatch({ type: 'logged_in', user }),
    logout: () => dispatch({ type: 'logged_out' }),
  }), [state]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

function Greeting() {
  const { state, logout } = useAuth();
  return state.status === 'authenticated'
    ? <p>Hi {state.user.name} <button onClick={logout}>Logout</button></p>
    : <p>Please sign in</p>;
}`,
        },
        explanation: t(
          "الـ discriminated union بيمنع حالات مستحيلة (مستخدم موجود و status anonymous). الـ `useMemo` بيخلي الـ value تتغير بس لما الـ state يتغير. والـ narrowing على `status` بيخلي `state.user` متاح بأمان.",
          "The discriminated union rules out impossible states (a user with an anonymous status). `useMemo` changes the value only when state changes. Narrowing on `status` makes `state.user` safely accessible.",
        ),
      },
    ],
    interview: [
      {
        q: t('Context ولا Redux/Zustand؟ إمتى كل واحد؟', 'Context or Redux/Zustand — when to use each?'),
        a: t(
          "الـ Context أداة **نقل** قيمة لشجرة (dependency injection)، مش state manager. ممتاز للقيم اللي نادراً ما بتتغير (theme، user، locale). مشكلته إن مفيش selectors، فأي تغيير بيعمل re-render لكل consumer. لما الـ state العالمي يكبر ويتغير كتير ومحتاج selectors و devtools و middleware، Zustand أو Redux Toolkit أنسب. والـ server data مكانها TanStack Query.",
          "Context is a **transport** for values down a tree (dependency injection), not a state manager. It is excellent for rarely-changing values (theme, user, locale). Its weakness is no selectors, so any change re-renders every consumer. When global state grows and changes often, needing selectors, devtools and middleware, Zustand or Redux Toolkit fit better. Server data belongs in TanStack Query.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تقلل re-renders الـ context؟', 'How do you reduce context re-renders?')],
        mistakes: [t('إنك تقول إن Context بيحل محل Redux في كل الحالات', 'Claiming Context replaces Redux in every case')],
      },
      {
        q: t('إمتى تختار `useReducer` بدل `useState`؟', 'When do you choose `useReducer` over `useState`?'),
        a: t(
          "لما الـ state فيه أجزاء مترابطة بتتغير مع بعض، أو الـ next state بيعتمد على الـ previous بمنطق معقد، أو عندك handlers كتير بتعدّل نفس الـ state. الـ reducer بيجمع المنطق في pure function سهل تختبرها، وبيدّيك `dispatch` ثابت تبعته لتحت.",
          "When state has related parts that change together, the next state depends on the previous one through complex logic, or many handlers modify the same state. A reducer centralizes logic in an easily tested pure function and provides a stable `dispatch` to pass down.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('كل الـ app بيعمل re-render لما المستخدم يكتب في search. الـ state في context عالمي. تعمل إيه؟', 'The whole app re-renders as the user types in a search box whose state lives in a global context. What do you do?'),
        a: t(
          "أنزّل الـ search state لأقرب component محتاجه (colocation). لو لازم يبقى مشترك، أفصله في context لوحده بعيد عن الـ contexts التانية، أو أنقله لـ store فيه selectors زي Zustand. وأتأكد إن الـ provider value متعمله memo.",
          "Move the search state down to the closest component that needs it (colocation). If it must be shared, put it in its own context separate from others, or move it to a store with selectors such as Zustand. Also ensure the provider value is memoized.",
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['react-state-events', 'react-custom-hooks', 'react-state-management', 'react-performance', 'typescript-narrowing', 'angular'],
    realWorld: [
      t('ThemeProvider و I18nProvider (عربي/إنجليزي و RTL) في أعلى الـ app.', 'ThemeProvider and I18nProvider (Arabic/English and RTL) at the app root.'),
      t('Compound components في UI libraries زي Radix: `Tabs` بيشارك الـ tab النشط مع `TabsTrigger` عن طريق context.', 'Compound components in UI libraries like Radix: `Tabs` shares the active tab with `TabsTrigger` via context.'),
      t('Wizard متعدد الخطوات بـ reducer لكل transitions (next، back، reset).', 'A multi-step wizard with a reducer handling transitions (next, back, reset).'),
    ],
  },
  // ───────────────────────────────────────────── 8. react-custom-hooks
  {
    id: 'react-custom-hooks',
    title: t('الـ Rules of Hooks والـ Custom Hooks', 'Rules of Hooks and Custom Hooks'),
    summary: t(
      'ليه الـ hooks ليها قواعد (ترتيب النداء)، وإزاي تستخرج logic متكرر في custom hooks زي `useDebounce` و `useLocalStorage` و `useMediaQuery`، ومقارنتها بالـ HOCs والـ render props.',
      'Why hooks have rules (call order), how to extract repeated logic into custom hooks such as `useDebounce`, `useLocalStorage` and `useMediaQuery`, and how they compare with HOCs and render props.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group,
    prerequisites: ['react-effects-refs', 'react-context-reducer'],
    objectives: [
      t('تشرح الـ Rules of Hooks وليه React معتمدة على ترتيب النداء', 'Explain the Rules of Hooks and why React relies on call order'),
      t('تستخرج logic من components لـ custom hooks typed', 'Extract component logic into typed custom hooks'),
      t('تفهم إن الـ custom hooks بتشارك **logic** مش **state**', 'Understand that custom hooks share **logic**, not **state**'),
      t('تستخدم `useSyncExternalStore` للاشتراك في مصادر خارجية', 'Use `useSyncExternalStore` to subscribe to external sources'),
    ],
    sections: [
      sec('rules', t('الـ Rules of Hooks ومن جوه', 'The Rules of Hooks, from the inside'), [
        p(
          "قاعدتين بس: (1) نادي الـ hooks في **top level** للـ component أو custom hook — مش جوه `if` أو loop أو callback أو بعد `return` مشروط. (2) نادِيها من function components أو custom hooks بس — مش من functions عادية.",
          "Just two rules: (1) call hooks at the **top level** of a component or custom hook — never inside `if`, loops, callbacks or after a conditional `return`. (2) Call them only from function components or custom hooks — not from regular functions.",
        ),
        p(
          "ليه؟ React مش بتعرف الـ hooks بالاسم. كل component عنده **list** من الـ hook slots، و React بتربط كل نداء بالـ slot بتاعه **بالترتيب**: أول `useState` = slot 0، تاني hook = slot 1... لو hook اتنده في render ومتندهش في التاني، كل الـ slots اللي بعده هتتزحزح وكل hook هياخد state غيره.",
          "Why? React does not identify hooks by name. Each component has a **list** of hook slots and React matches each call to its slot **by order**: the first `useState` is slot 0, the next hook slot 1, and so on. If a hook is called in one render but skipped in the next, every later slot shifts and each hook receives another hook's state.",
        ),
        diagram(t(`
          flowchart LR
            subgraph R1["Render 1: isAdmin = true"]
              a1["slot 0: useState name"] --> b1["slot 1: useState role - جوه if"] --> c1["slot 2: useEffect"]
            end
            subgraph R2["Render 2: isAdmin = false"]
              a2["slot 0: useState name"] --> c2["slot 1: useEffect ✗ بياخد state الـ role"]
            end
        `, `
          flowchart LR
            subgraph R1["Render 1: isAdmin = true"]
              a1["slot 0: useState name"] --> b1["slot 1: useState role - inside if"] --> c1["slot 2: useEffect"]
            end
            subgraph R2["Render 2: isAdmin = false"]
              a2["slot 0: useState name"] --> c2["slot 1: useEffect ✗ receives role state"]
            end
        `), t('hook جوه شرط بيزحزح كل الـ slots اللي بعده.', 'A conditional hook shifts every slot after it.')),
        code('tsx', `
          // ✗ Breaks the rules
          function Profile({ isAdmin }: { isAdmin: boolean }) {
            const [name, setName] = useState('');
            if (isAdmin) {
              const [role, setRole] = useState('admin'); // conditional hook
            }
            useEffect(() => { document.title = name; }, [name]);
          }

          // ✓ Always call the hook; branch on the value
          function ProfileFixed({ isAdmin }: { isAdmin: boolean }) {
            const [name, setName] = useState('');
            const [role, setRole] = useState(isAdmin ? 'admin' : 'user');
            useEffect(() => { document.title = name; }, [name]);
          }
        `),
        info(
          "الاستثناء الوحيد: `use()` في React 19 — ينفع تناديه جوه `if` أو loop لأنه مش بيحجز slot بنفس الطريقة. بس برضه مينفعش جوه try/catch.",
          "The single exception: React 19's `use()` may be called inside `if` or loops because it does not occupy a slot the same way. It still cannot be called inside try/catch.",
        ),
        best(
          "فعّل `eslint-plugin-react-hooks` (`rules-of-hooks` و `exhaustive-deps`). ده بيمسك الغلطتين دول قبل ما يوصلوا للـ runtime، وهو أساسي لو هتستخدم React Compiler.",
          "Enable `eslint-plugin-react-hooks` (`rules-of-hooks` and `exhaustive-deps`). It catches both mistakes before runtime and is essential if you adopt the React Compiler.",
        ),
      ]),
      sec('extracting', t('استخراج custom hook', 'Extracting a custom hook'), [
        p(
          "الـ custom hook مجرد function اسمها بيبدأ بـ `use` وبتنادي hooks تانية. لما تلاقي نفس الـ `useState` + `useEffect` متكررين في 3 components، استخرجهم. الاسم `use` مهم: هو اللي بيخلي الـ linter يطبّق القواعد جوه الـ function.",
          "A custom hook is simply a function whose name starts with `use` and which calls other hooks. When the same `useState` + `useEffect` pair appears in three components, extract it. The `use` prefix matters: it makes the linter enforce the rules inside the function.",
        ),
        code('tsx', `
          import { useEffect, useState } from 'react';

          export function useDebounce<T>(value: T, delay = 300): T {
            const [debounced, setDebounced] = useState(value);

            useEffect(() => {
              const id = setTimeout(() => setDebounced(value), delay);
              return () => clearTimeout(id);
            }, [value, delay]);

            return debounced;
          }

          // Usage
          function SearchPage() {
            const [query, setQuery] = useState('');
            const debouncedQuery = useDebounce(query, 400);
            const results = useProductSearch(debouncedQuery);
            return <input value={query} onChange={(e) => setQuery(e.target.value)} />;
          }
        `, {
          title: t('useDebounce generic', 'A generic useDebounce'),
          notes: [
            [3, 'generic `<T>` (من [[typescript-generics]]) بيخلي الـ hook يشتغل مع أي type.', 'A generic `<T>` (from [[typescript-generics]]) makes it work with any type.'],
            [8, 'كل تغيير في `value` بيلغي الـ timer القديم — ده الـ debounce.', 'Each change to `value` cancels the previous timer — that is the debounce.'],
            [17, 'الـ input بيتحدث فوراً، والـ search بيستنى 400ms من آخر حرف.', 'The input updates instantly; the search waits 400ms after the last keystroke.'],
          ],
        }),
        warn(
          "الـ custom hooks بتشارك **الـ logic** مش **الـ state**. لو componentين نادوا `useDebounce`، كل واحد عنده state مستقل تماماً. لو عايز state مشترك فعلاً، محتاج context أو store.",
          "Custom hooks share **logic**, not **state**. If two components call `useDebounce`, each has completely independent state. For truly shared state you need context or a store.",
        ),
        mistake(
          "تسمي function عادية `useSomething` وهي مش بتنادي أي hook — أو العكس، function بتنادي hooks واسمها `getSomething`. الأولى بتقيّد استخدامها من غير سبب، والتانية بتخبّي الـ hooks عن الـ linter.",
          "Naming a plain function `useSomething` when it calls no hooks — or the reverse, a function that calls hooks named `getSomething`. The first restricts usage for no reason; the second hides hooks from the linter.",
        ),
      ]),
      sec('examples', t('Custom hooks عملية', 'Practical custom hooks'), [
        h('useLocalStorage', 'useLocalStorage'),
        code('tsx', `
          export function useLocalStorage<T>(key: string, initial: T) {
            const [value, setValue] = useState<T>(() => {
              try {
                const raw = localStorage.getItem(key);
                return raw !== null ? (JSON.parse(raw) as T) : initial;
              } catch {
                return initial;
              }
            });

            useEffect(() => {
              try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota or private mode */ }
            }, [key, value]);

            return [value, setValue] as const;
          }

          // const [lang, setLang] = useLocalStorage<'ar' | 'en'>('lang', 'ar');
        `, {
          notes: [
            [2, 'lazy initializer: بيقرا الـ localStorage مرة واحدة بس في أول render.', 'Lazy initializer: reads localStorage only on the first render.'],
            [11, 'كل ما القيمة تتغير بنحفظها — ده تزامن مع نظام خارجي فمكانه effect.', 'Persist on every change — syncing with an external system, so an effect fits.'],
            [15, '`as const` بيخلي الـ return tuple زي `useState` بالظبط.', '`as const` makes the return a tuple, exactly like `useState`.'],
          ],
        }),
        h('useMediaQuery بـ useSyncExternalStore', 'useMediaQuery with useSyncExternalStore'),
        p(
          "لما تشترك في مصدر خارجي (media query، online status، store)، الطريقة الصح هي `useSyncExternalStore` مش `useState` + `useEffect`. بيمنع الـ \"tearing\" في الـ concurrent rendering (جزء من الـ UI يشوف قيمة وجزء يشوف قيمة تانية) وبيدعم SSR.",
          "To subscribe to an external source (media query, online status, a store), the correct tool is `useSyncExternalStore`, not `useState` + `useEffect`. It prevents \"tearing\" under concurrent rendering (parts of the UI seeing different values) and supports SSR.",
        ),
        code('tsx', `
          import { useSyncExternalStore } from 'react';

          export function useMediaQuery(query: string): boolean {
            return useSyncExternalStore(
              (onChange) => {
                const mql = window.matchMedia(query);
                mql.addEventListener('change', onChange);
                return () => mql.removeEventListener('change', onChange);
              },
              () => window.matchMedia(query).matches,
              () => false,
            );
          }

          export function useOnlineStatus(): boolean {
            return useSyncExternalStore(
              (cb) => {
                window.addEventListener('online', cb);
                window.addEventListener('offline', cb);
                return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
              },
              () => navigator.onLine,
              () => true,
            );
          }

          function Layout() {
            const isMobile = useMediaQuery('(max-width: 768px)');
            const online = useOnlineStatus();
            return <>{!online && <Banner text="You are offline" />}{isMobile ? <MobileNav /> : <SideNav />}</>;
          }
        `, {
          notes: [
            ['5-9', '`subscribe`: بيسجل listener ويرجّع function للإلغاء.', '`subscribe`: registers a listener and returns an unsubscribe function.'],
            [10, '`getSnapshot`: بيرجّع القيمة الحالية — لازم يرجّع نفس القيمة لو مفيش تغيير.', '`getSnapshot`: returns the current value — must return the same value if nothing changed.'],
            [11, '`getServerSnapshot`: القيمة وقت الـ SSR.', '`getServerSnapshot`: the value during SSR.'],
          ],
        }),
        h('hook بيرجّع actions', 'A hook returning actions'),
        code('tsx', `
          export function useToggle(initial = false) {
            const [on, setOn] = useState(initial);
            const toggle = useCallback(() => setOn((v) => !v), []);
            const setTrue = useCallback(() => setOn(true), []);
            const setFalse = useCallback(() => setOn(false), []);
            return { on, toggle, setTrue, setFalse };
          }

          // const modal = useToggle();
          // <button onClick={modal.setTrue}>Open</button>
          // {modal.on && <Dialog onClose={modal.setFalse} />}
        `, {
          notes: [[3, 'الـ `useCallback` بيخلي الـ functions ثابتة لو هتتبعت لـ memoized children — تفاصيله في [[react-performance]].', '`useCallback` keeps functions stable for memoized children — see [[react-performance]].']],
        }),
      ]),
      sec('design', t('تصميم hook كويس', 'Designing a good hook'), [
        ul(
          ["**اسم بيوصف الغرض** مش الـ implementation: `useOnlineStatus` أحسن من `useWindowEventListener`.", "**Name by purpose**, not implementation: `useOnlineStatus` beats `useWindowEventListener`."],
          ["**API صغير**: رجّع tuple لو حاجتين (زي `useState`)، و object لو أكتر.", "**Small API**: return a tuple for two things (like `useState`), an object for more."],
          ["**متخفيش effects مفاجئة**: hook اسمه `useUser` مش متوقع إنه يبعت analytics.", "**No surprising effects**: a hook named `useUser` should not send analytics."],
          ["**متعملش `useMount` / `useUpdateEffect`**: hooks بتقلّد الـ lifecycle بتشجع تكدب على الـ deps. اكتب hook بيوصف التزامن الحقيقي.", "**Avoid `useMount` / `useUpdateEffect`**: lifecycle-mimicking hooks encourage lying about deps. Write hooks that describe the real synchronization."],
          ["**قابل للاختبار**: اختبره بـ `renderHook` من Testing Library ([[react-testing]]).", "**Testable**: test it with Testing Library's `renderHook` ([[react-testing]])."],
        ),
        code('tsx', `
          import { renderHook, act } from '@testing-library/react';
          import { vi, test, expect } from 'vitest';

          test('useDebounce emits only after the delay', () => {
            vi.useFakeTimers();
            const { result, rerender } = renderHook(({ v }) => useDebounce(v, 300), {
              initialProps: { v: 'a' },
            });
            rerender({ v: 'ab' });
            expect(result.current).toBe('a');
            act(() => { vi.advanceTimersByTime(300); });
            expect(result.current).toBe('ab');
          });
        `),
      ]),
      sec('patterns-comparison', t('الـ hooks مقابل HOCs و render props', 'Hooks versus HOCs and render props'), [
        p(
          "قبل الـ hooks (React 16.8)، مشاركة الـ logic كانت بـ **Higher-Order Components** (`withAuth(Component)`) أو **render props** (`<Mouse render={(pos) => ...} />`). الاتنين لسه موجودين في libraries قديمة، بس الـ hooks حلّت مشاكلهم.",
          "Before hooks (React 16.8), logic sharing used **Higher-Order Components** (`withAuth(Component)`) or **render props** (`<Mouse render={(pos) => ...} />`). Both survive in older libraries, but hooks solved their problems.",
        ),
        table(
          [t('', ''), 'HOC', 'Render props', 'Custom hook'],
          [t('الشكل', 'Shape'), '`withX(Comp)`', '`<X>{(v) => ...}</X>`', '`const v = useX()`'],
          [t('Wrapper hell', 'Wrapper hell'), t('أيوه، طبقات كتير في DevTools', 'Yes, many layers in DevTools'), t('nesting في الـ JSX', 'JSX nesting'), t('لأ', 'No')],
          [t('تضارب أسماء الـ props', 'Prop name collisions'), t('ممكن', 'Possible'), t('لأ', 'No'), t('لأ', 'No')],
          [t('TypeScript', 'TypeScript'), t('صعب', 'Awkward'), t('معقول', 'OK'), t('سهل جداً', 'Easy')],
          [t('لسه مفيد في', 'Still useful for'), t('تغليف components من library', 'Wrapping library components'), t('components بتتحكم في الـ rendering (virtual lists)', 'Components controlling rendering (virtual lists)'), t('معظم الحالات', 'Most cases')],
        ),
        p(
          "في [[angular]]، أقرب حاجة للـ custom hook هي function بتستخدم `inject()` و signals — زي `injectQuery()` أو function بترجّع signal من `toSignal`. نفس الفكرة: logic قابل لإعادة الاستخدام مربوط بالـ context بتاع الـ component.",
          "In [[angular]] the closest equivalent is a function using `inject()` and signals — such as `injectQuery()` or a function returning a signal from `toSignal`. Same idea: reusable logic bound to the component's context.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه مينفعش تنادي `useState` جوه `if`؟', 'Why can\'t you call `useState` inside an `if`?'),
        options: [t('عشان أبطأ', 'It is slower'), t('React بتربط الـ hooks بالترتيب، والشرط بيزحزح الترتيب', 'React matches hooks by call order, and a condition shifts it'), t('TypeScript بيمنع', 'TypeScript forbids it'), t('ينفع عادي', 'It is fine')],
        answer: 1,
        explanation: t('الـ state متخزن في slots مرتبة، ولازم الترتيب يبقى ثابت في كل render.', 'State lives in ordered slots, so order must be identical every render.'),
        difficulty: 'intermediate',
      },
      {
        q: t('componentين بينادوا `useLocalStorage("cart", [])`. هل بيشاركوا نفس الـ state؟', 'Two components call `useLocalStorage("cart", [])`. Do they share state?'),
        options: [t('أيوه دايماً', 'Yes, always'), t('لأ — كل واحد عنده state مستقل', 'No — each has independent state'), t('بس لو نفس الـ key', 'Only with the same key'), t('بس في الـ production', 'Only in production')],
        answer: 1,
        explanation: t('الـ hooks بتشارك logic. الاتنين بيقروا نفس الـ storage في البداية بس الـ React state منفصل.', 'Hooks share logic. Both read the same storage initially, but their React state is separate.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه الـ hook المناسب للاشتراك في `matchMedia`؟', 'Which hook fits subscribing to `matchMedia`?'),
        options: ['`useMemo`', '`useSyncExternalStore`', '`useReducer`', '`useId`'],
        answer: 1,
        explanation: t('مصمم للاشتراك في مصادر خارجية بشكل آمن مع الـ concurrent rendering.', 'It is designed for safe external subscriptions under concurrent rendering.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('useFetch مبسّط', 'A simplified useFetch'),
        difficulty: 'intermediate',
        requirements: [
          t('`useFetch<T>(url)` بيرجّع `{ data, error, loading }`', '`useFetch<T>(url)` returns `{ data, error, loading }`'),
          t('بيلغي الـ request لما الـ url يتغير أو الـ component يتشال', 'Aborts when the url changes or the component unmounts'),
          t('لو `url` بـ `null` ميعملش fetch', 'Skips fetching when `url` is `null`'),
        ],
        hints: [t('استخدم state واحد بـ discriminated union أو 3 states.', 'Use one discriminated-union state or three states.')],
        solution: {
          lang: 'tsx',
          code: `type FetchState<T> =
  | { loading: true; data: null; error: null }
  | { loading: false; data: T; error: null }
  | { loading: false; data: null; error: Error };

export function useFetch<T>(url: string | null) {
  const [state, setState] = useState<FetchState<T> | null>(null);

  useEffect(() => {
    if (!url) { setState(null); return; }
    const controller = new AbortController();
    setState({ loading: true, data: null, error: null });

    fetch(url, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() as Promise<T>; })
      .then((data) => setState({ loading: false, data, error: null }))
      .catch((error: Error) => {
        if (error.name !== 'AbortError') setState({ loading: false, data: null, error });
      });

    return () => controller.abort();
  }, [url]);

  return state ?? { loading: false, data: null, error: null };
}`,
        },
        explanation: t(
          "الـ hook بيجمع الـ effect والـ abort والـ states في مكان واحد، فأي component يستخدمه في سطر. ده تمرين للفهم — في الـ production TanStack Query بيدّيك caching و retries و dedup فوق كل ده.",
          "The hook bundles the effect, abort handling and states in one place so any component uses it in one line. This is a learning exercise — in production TanStack Query adds caching, retries and deduplication on top.",
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ Rules of Hooks وليه موجودة.', 'Explain the Rules of Hooks and why they exist.'),
        a: t(
          "الـ hooks لازم تتنده في الـ top level ومن components أو custom hooks بس. React بتخزن state كل hook في list مربوطة بالـ fiber، وبتطابق النداءات بالترتيب. لو الترتيب اتغير بين renders (شرط أو loop)، كل hook هياخد state hook تاني. `use()` هو الاستثناء.",
          "Hooks must be called at the top level and only from components or custom hooks. React stores each hook's state in a list attached to the fiber and matches calls by order. If order changes between renders (a condition or loop), hooks receive each other's state. `use()` is the exception.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين custom hook و component؟', 'What is the difference between a custom hook and a component?'),
        a: t(
          "الـ component بيرجّع UI (JSX) وReact بتعمله mount في الشجرة. الـ custom hook بيرجّع داتا أو functions، وبيشتغل جوه الـ component اللي ناداه كأن الكود اتكتب هناك — مالوش fiber خاص بيه، وكل نداء ليه state مستقل.",
          "A component returns UI (JSX) and React mounts it in the tree. A custom hook returns data or functions and runs inside its calling component as if the code were inlined — it has no fiber of its own, and each call has independent state.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه `useSyncExternalStore` أحسن من `useState` + `useEffect` للاشتراك في store خارجي؟', 'Why is `useSyncExternalStore` better than `useState` + `useEffect` for external stores?'),
        a: t(
          "مع الـ concurrent rendering، React ممكن تقطع الـ render، والـ store يتغير في النص، فأجزاء من الـ UI تعرض قيم مختلفة (tearing). `useSyncExternalStore` بيضمن snapshot متسق ويجبر render متزامن لو الـ store اتغير، وبيدعم server snapshot للـ SSR. وكمان مفيش render أول بقيمة قديمة.",
          "Under concurrent rendering React may pause a render while the store changes, so parts of the UI show different values (tearing). `useSyncExternalStore` guarantees a consistent snapshot, forces a synchronous re-render if the store changes, and supports a server snapshot for SSR. It also avoids an initial render with a stale value.",
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['react-effects-refs', 'react-context-reducer', 'react-performance', 'react-testing', 'typescript-generics', 'angular'],
    realWorld: [
      t('`useAuth`، `usePermissions`، `useFeatureFlag` في أي SaaS dashboard.', '`useAuth`, `usePermissions` and `useFeatureFlag` in any SaaS dashboard.'),
      t('Libraries كاملة مبنية كـ hooks: TanStack Query (`useQuery`)، React Hook Form (`useForm`)، React Router (`useNavigate`).', 'Whole libraries are hooks: TanStack Query (`useQuery`), React Hook Form (`useForm`), React Router (`useNavigate`).'),
      t('`useMediaQuery` لتبديل الـ navigation بين موبايل وديسكتوب.', '`useMediaQuery` to switch navigation between mobile and desktop.'),
    ],
  },
];
export default lessons;
