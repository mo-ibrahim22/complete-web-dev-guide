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
];
export default lessons;
