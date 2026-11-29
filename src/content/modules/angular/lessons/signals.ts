import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-signals',
  title: t('الـ Signals: signal و computed و effect و linkedSignal', 'Signals: signal, computed, effect and linkedSignal'),
  summary: t(
    'الـ reactivity primitive الجديد في Angular: إزاي الـ signals بتتتبع الـ dependencies، امتى تستخدم `computed` ضد `effect`، و`linkedSignal` و `resource` للـ state المعتمد على حاجة تانية.',
    'Angular\'s new reactivity primitive: how signals track dependencies, when to use `computed` versus `effect`, and `linkedSignal` and `resource` for dependent state.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('Angular الحديث', 'Modern Angular'),
  prerequisites: ['angular-standalone'],
  objectives: [
    t('تعمل signals وتقراها وتعدلها بـ `set` و `update`', 'Create, read and modify signals with `set` and `update`'),
    t('تشتق state بـ `computed` وتفهم الـ lazy evaluation والـ memoization', 'Derive state with `computed` and understand lazy evaluation and memoization'),
    t('تستخدم `effect` للـ side effects بس وتعرف امتى ما تستخدمهوش', 'Use `effect` only for side effects and know when not to'),
    t('تستخدم `linkedSignal` للـ state القابل للتعديل اللي بيتعمله reset', 'Use `linkedSignal` for writable state that resets from a source'),
    t('تفهم الـ reactive graph من جوه (producers/consumers، push-pull)', 'Understand the reactive graph internally (producers/consumers, push-pull)'),
  ],
  sections: [
    sec('what', t('يعني إيه signal ونحتاجه ليه؟', 'What is a signal and why do we need it?'), [
      p(
        "الـ **signal** هو wrapper حوالين قيمة، بيبلغ أي حد قراه لما القيمة تتغير. زي شاشة الطابور في البنك: كل اللي مستنيين بيبصوا عليها، ولما الرقم يتغير كلهم بيعرفوا فورًا من غير ما كل واحد يسأل الموظف كل ثانية.",
        "A **signal** is a wrapper around a value that notifies whoever read it when the value changes. Like the queue display in a bank: everyone waiting watches it, and when the number changes they all know at once, without each person asking the clerk every second.",
      ),
      p(
        "قبل الـ signals، Angular كان بيعتمد على **zone.js**: بيعمل patch لكل async API (clicks، timers، HTTP) ولما أي حاجة تحصل يعمل check للـ component tree كله لأنه مش عارف إيه اللي اتغير. الـ signals بتقول لـ Angular **بالظبط** أنهي قيمة اتغيرت وأنهي template بيستخدمها — ده اللي بيخلي **zoneless** و fine-grained updates ممكنين.",
        "Before signals, Angular relied on **zone.js**: it patched every async API (clicks, timers, HTTP) and, whenever anything happened, checked the whole component tree because it did not know what changed. Signals tell Angular **exactly** which value changed and which templates use it — enabling **zoneless** apps and fine-grained updates.",
      ),
      code('typescript', `
        import { signal } from '@angular/core';

        const count = signal(0);          // WritableSignal<number>
        console.log(count());             // read: call it like a function

        count.set(5);                     // replace
        count.update((c) => c + 1);       // derive from previous
        console.log(count());

        const readonlyCount = count.asReadonly(); // Signal<number>: no set/update
      `, {
        notes: [
          [4, 'القراءة بالـ `()` هي اللي بتسجل الـ dependency.', 'Reading via `()` is what registers the dependency.'],
          [7, '`update` أأمن من `set(count() + 1)` لأنه بياخد آخر قيمة.', '`update` is safer than `set(count() + 1)` because it receives the latest value.'],
          [10, 'اعرض read-only للبرا واحتفظ بالـ writable private.', 'Expose read-only externally and keep the writable one private.'],
        ],
        output: `
          0
          6
        `,
      }),
      version(
        "Signals: developer preview في v16، stable في v17 (`signal`/`computed`)، `effect` و `linkedSignal` و signal inputs/queries stable في v20. `resource`/`httpResource` لسه experimental في v20.",
        "Signals: developer preview in v16, stable in v17 (`signal`/`computed`); `effect`, `linkedSignal` and signal inputs/queries stable in v20. `resource`/`httpResource` are still experimental in v20.",
      ),
    ]),
    sec('computed', t('computed: state مشتق', 'computed: derived state'), [
      code('typescript', `
        @Component({
          selector: 'app-cart-summary',
          template: \`
            <p>Items: {{ count() }}</p>
            <p>Subtotal: {{ subtotal() | currency: 'EGP' }}</p>
            <p>Shipping: {{ shipping() | currency: 'EGP' }}</p>
            <strong>Total: {{ total() | currency: 'EGP' }}</strong>
          \`,
          imports: [CurrencyPipe],
        })
        export class CartSummary {
          readonly items = signal<{ price: number; qty: number }[]>([]);

          readonly count = computed(() => this.items().reduce((n, i) => n + i.qty, 0));
          readonly subtotal = computed(() => this.items().reduce((s, i) => s + i.price * i.qty, 0));
          readonly shipping = computed(() => (this.subtotal() >= 1000 ? 0 : 50));
          readonly total = computed(() => this.subtotal() + this.shipping());
        }
      `, {
        notes: [
          [15, '`computed` read-only — مفيش `set`.', '`computed` is read-only — there is no `set`.'],
          [17, 'ممكن computed يعتمد على computed تاني — بيتعمل graph.', 'A computed can depend on another computed — forming a graph.'],
        ],
      }),
      ul(
        ["**Lazy**: الـ computed مش بيتحسب غير لما حد يقراه.", "**Lazy**: a computed is not evaluated until someone reads it."],
        ["**Memoized**: بيحتفظ بالنتيجة ومش بيعيد الحساب غير لما dependency تتغير.", "**Memoized**: it caches the result and recomputes only when a dependency changes."],
        ["**Dynamic dependencies**: الـ dependencies هي اللي اتقرت فعلًا في آخر run. لو فيه `if`، الفرع اللي ماتنفذش مش dependency.", "**Dynamic dependencies**: dependencies are whatever was actually read in the last run. With an `if`, the branch not executed is not a dependency."],
      ),
      diagram(
        `
        flowchart LR
          items(["items - signal"]) --> count["count - computed"]
          items --> subtotal["subtotal - computed"]
          subtotal --> shipping["shipping - computed"]
          subtotal --> total["total - computed"]
          shipping --> total
          count --> T1["template"]
          total --> T1
        `,
        t('الـ reactive graph: لما `items` يتغير، الـ consumers بيتعلموا dirty، وبيتحسبوا تاني لما يتقروا بس.', 'The reactive graph: when `items` changes its consumers are marked dirty and recompute only when read.'),
      ),
      info(
        "من جوه: لما signal يتغير، Angular بيعمل **push** لـ notification \"أنا dirty\" لكل الـ consumers (من غير حساب). لما الـ template يقرا `total()`، بيحصل **pull**: بيتأكد هل الـ dependencies اتغيرت فعلًا (بالـ version numbers) وبيحسب لو لازم. ده اسمه push-pull reactivity وبيمنع الحسابات الزيادة والـ glitches.",
        "Internally: when a signal changes Angular **pushes** a \"dirty\" notification to all consumers (no computation). When the template reads `total()`, a **pull** happens: it verifies whether dependencies really changed (via version numbers) and recomputes only if needed. This push-pull model avoids wasted work and glitches.",
      ),
      tip(
        "الـ signals بتقارن بـ `Object.is` by default. لو عملت `set` بنفس الـ reference مفيش notification. ممكن تدي `equal` function: `signal(user, { equal: (a, b) => a.id === b.id })`.",
        "Signals compare with `Object.is` by default. Setting the same reference does not notify. You can pass an `equal` function: `signal(user, { equal: (a, b) => a.id === b.id })`.",
      ),
      mistake(
        "إنك تعمل mutation: `this.items().push(x)`. الـ reference ما اتغيرش فمحدش هيعرف. لازم `this.items.update(l => [...l, x])`.",
        "Mutating: `this.items().push(x)`. The reference is unchanged so nobody is notified. Use `this.items.update(l => [...l, x])`.",
      ),
    ]),
    sec('effect', t('effect: للـ side effects بس', 'effect: for side effects only'), [
      p(
        "الـ `effect` بيشغل function كل ما أي signal قراها يتغير. استخدامه الصح: مزامنة مع حاجة **برا** نظام الـ signals — localStorage، logging، analytics، canvas، third-party library.",
        "`effect` runs a function whenever any signal it read changes. Correct use: synchronizing with something **outside** the signal system — localStorage, logging, analytics, a canvas, a third-party library.",
      ),
      code('typescript', `
        @Injectable({ providedIn: 'root' })
        export class ThemeStore {
          readonly theme = signal<'light' | 'dark'>(
            (localStorage.getItem('theme') as 'light' | 'dark') ?? 'light',
          );

          constructor() {
            effect(() => {
              const t = this.theme();
              localStorage.setItem('theme', t);
              document.documentElement.dataset['theme'] = t;
            });
          }
          toggle() { this.theme.update((t) => (t === 'light' ? 'dark' : 'light')); }
        }
      `, {
        notes: [
          [8, 'الـ effect لازم يتعمل في injection context (constructor/field) — وبيتشال لوحده مع الـ destroy.', 'An effect must be created in an injection context (constructor/field) and is cleaned up automatically on destroy.'],
          [9, 'قرا `theme()` → بقى dependency.', 'Reading `theme()` makes it a dependency.'],
        ],
      }),
      ul(
        ["الـ effects بتشتغل **async** (مش فورًا بعد `set`) ومرة واحدة على الأقل.", "Effects run **asynchronously** (not synchronously after `set`) and at least once."],
        ["لو عملت `set` لـ 3 signals ورا بعض، الـ effect بيشتغل مرة واحدة بالقيم الأخيرة (batching).", "If you `set` three signals in a row the effect runs once with the final values (batching)."],
        ["`onCleanup` بيتنادى قبل الـ run الجاي — مفيد لإلغاء timers أو requests.", "`onCleanup` runs before the next execution — handy to cancel timers or requests."],
        ["`untracked(() => x())` بيقرا signal من غير ما يبقى dependency.", "`untracked(() => x())` reads a signal without making it a dependency."],
      ),
      code('typescript', `
        effect((onCleanup) => {
          const q = this.query();                       // tracked
          const user = untracked(() => this.user());    // NOT tracked
          const id = setTimeout(() => this.analytics.track('search', { q, userId: user.id }), 500);
          onCleanup(() => clearTimeout(id));
        });
      `),
      mistake(
        "أكبر غلطة: تستخدم `effect` عشان تحدث signal تاني: `effect(() => this.total.set(this.a() + this.b()))`. ده بيعمل update loops ودورة render زيادة. استخدم `computed` بدلها. القاعدة: لو النتيجة قيمة → computed. لو النتيجة حاجة بتحصل برا → effect.",
        "The biggest mistake: using `effect` to update another signal: `effect(() => this.total.set(this.a() + this.b()))`. It causes update loops and extra render passes. Use `computed`. Rule: if the result is a value → computed; if the result is something happening outside → effect.",
      ),
    ]),
    sec('linked', t('linkedSignal: writable وبيتعمله reset', 'linkedSignal: writable and resettable'), [
      p(
        "مشكلة شائعة: dropdown بيختار shipping method، والقائمة نفسها بتتغير حسب الدولة. لما الدولة تتغير، الاختيار لازم يرجع لأول method متاحة — بس المستخدم برضه لازم يقدر يغيره. `computed` مش writable، و `signal` + `effect` معقد. ده بالظبط شغل `linkedSignal`.",
        "A common problem: a dropdown selects a shipping method, and the list itself depends on the country. When the country changes the selection must reset to the first available method — yet the user must also be able to change it. `computed` is not writable, and `signal` + `effect` is clumsy. This is exactly what `linkedSignal` is for.",
      ),
      code('typescript', `
        import { linkedSignal, signal, computed } from '@angular/core';

        const country = signal<'EG' | 'SA'>('EG');
        const methods = computed(() => (country() === 'EG' ? ['Aramex', 'Bosta'] : ['SMSA', 'DHL']));

        // short form: recompute from the source
        const selected = linkedSignal(() => methods()[0]);

        selected.set('Bosta');          // user picks
        console.log(selected());
        country.set('SA');              // source changes -> resets
        console.log(selected());

        // long form: keep the previous choice if still valid
        const selectedSmart = linkedSignal<string[], string>({
          source: methods,
          computation: (list, previous) =>
            previous && list.includes(previous.value) ? previous.value : list[0],
        });
      `, {
        notes: [
          [7, 'زي computed، بس بيقبل `set`/`update`.', 'Like computed, but accepts `set`/`update`.'],
          [11, 'لما الـ source يتغير، القيمة بتتحسب تاني وبتلغي اختيار المستخدم.', 'When the source changes the value is recomputed, discarding the user\'s choice.'],
          [15, '`previous` فيه القيمة والـ source القديمين.', '`previous` holds the old value and source.'],
        ],
        output: `
          Bosta
          SMSA
        `,
      }),
      version(
        "`linkedSignal` اتضاف في Angular 19 وبقى stable في 20.",
        "`linkedSignal` was added in Angular 19 and became stable in 20.",
      ),
    ]),
    sec('resource', t('resource و httpResource: async state', 'resource and httpResource: async state'), [
      p(
        "الـ signals synchronous. لو الـ state جاي من API بيعتمد على signal (زي `productId`)، Angular بيقدم `resource` (أي Promise) و `httpResource` (فوق `HttpClient`). بيدولك `value()` و `isLoading()` و `error()` كـ signals، وبيلغوا الـ request القديم لو الـ param اتغير.",
        "Signals are synchronous. When state comes from an API depending on a signal (like `productId`), Angular offers `resource` (any Promise) and `httpResource` (on top of `HttpClient`). They expose `value()`, `isLoading()` and `error()` as signals and cancel stale requests when params change.",
      ),
      code('typescript', `
        import { httpResource } from '@angular/common/http';

        export class ProductPage {
          readonly id = input.required<number>();
          readonly product = httpResource<Product>(() => \`/api/products/\${this.id()}\`);
        }
      `, {
        notes: [[5, 'كل ما `id` يتغير، request جديد. الـ template يقرا `product.value()` و `product.isLoading()`.', 'Whenever `id` changes, a new request fires. The template reads `product.value()` and `product.isLoading()`.']],
      }),
      code('html', `
        @if (product.isLoading()) { <app-spinner /> }
        @else if (product.error()) { <p>Could not load product</p> }
        @else if (product.hasValue()) { <h1>{{ product.value().name }}</h1> }
      `),
      warn(
        "`resource` و `httpResource` experimental في v20 — الـ API ممكن يتغير. للـ mutations (POST/PUT) استخدم `HttpClient` عادي. التفاصيل في [[angular-http]].",
        "`resource` and `httpResource` are experimental in v20 — the API may change. For mutations (POST/PUT) use plain `HttpClient`. Details in [[angular-http]].",
      ),
    ]),
    sec('practices', t('مقارنة وأفضل ممارسات', 'Comparison and best practices'), [
      table(
        ['API', t('Writable؟', 'Writable?'), t('استخدمه لـ', 'Use for')],
        ['signal()', '✅', t('state محلي أو في service', 'Local or service state')],
        ['computed()', '❌', t('أي قيمة مشتقة', 'Any derived value')],
        ['linkedSignal()', '✅', t('اختيار بيتعمله reset لما المصدر يتغير', 'A selection that resets when its source changes')],
        ['effect()', '—', t('side effects برا الـ signals', 'Side effects outside signals')],
        ['resource()/httpResource()', '❌', t('async data معتمد على signals', 'Async data depending on signals')],
      ),
      best(
        "خلي الـ writable signals private واعرض `asReadonly()` و computeds. كل التعديلات عن طريق methods بأسماء واضحة (`addItem`، `clear`).",
        "Keep writable signals private and expose `asReadonly()` and computeds. All changes go through clearly named methods (`addItem`, `clear`).",
      ),
      best(
        "الـ signals مش بديل كامل لـ RxJS: للـ events المتتالية في الوقت (typing، websockets، retries) RxJS لسه الأقوى. شوف المقارنة في [[angular-rxjs-interop]].",
        "Signals do not fully replace RxJS: for streams of events over time (typing, websockets, retries) RxJS remains stronger. See the comparison in [[angular-rxjs-interop]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('عايز `fullName` من `first` و `last`. تستخدم إيه؟', 'You need `fullName` from `first` and `last`. What do you use?'),
      options: [t('`effect` بيعمل set', 'An `effect` that sets it'), t('`computed`', '`computed`'), t('`linkedSignal`', '`linkedSignal`')],
      answer: 1,
      explanation: t('قيمة مشتقة read-only = computed.', 'A read-only derived value = computed.'),
      difficulty: 'beginner',
    },
    {
      q: t('`items().push(x)` على signal — إيه اللي بيحصل؟', 'What happens with `items().push(x)` on a signal?'),
      options: [t('الـ template بيتحدث', 'The template updates'), t('محدش بيتبلغ لأن الـ reference ما اتغيرش', 'Nobody is notified because the reference did not change')],
      answer: 1,
      explanation: t('المقارنة بـ `Object.is`.', 'Comparison uses `Object.is`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('امتى الـ `computed` بيتحسب؟', 'When is a `computed` evaluated?'),
      options: [t('فورًا مع كل تغيير', 'Immediately on every change'), t('لما حد يقراه وفيه dependency اتغيرت', 'When read and a dependency changed'), t('كل ثانية', 'Every second')],
      answer: 1,
      explanation: t('lazy + memoized.', 'Lazy and memoized.'),
      difficulty: 'intermediate',
    },
    {
      q: t('اختيار مستخدم لازم يرجع default لما category تتغير بس يفضل قابل للتعديل. الأنسب؟', 'A user selection must reset when the category changes yet remain editable. Best fit?'),
      options: [t('`linkedSignal`', '`linkedSignal`'), t('`computed`', '`computed`'), t('`effect`', '`effect`')],
      answer: 0,
      explanation: t('writable + derived من source.', 'Writable and derived from a source.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Todo store بالـ signals', 'A signals-based todo store'),
      difficulty: 'intermediate',
      requirements: [
        t('service فيها `todos` signal و `filter` signal (`all|active|done`)', 'A service with a `todos` signal and a `filter` signal (`all|active|done`)'),
        t('`visible` و `remaining` كـ computed', '`visible` and `remaining` as computeds'),
        t('effect بيحفظ الـ todos في localStorage', 'An effect persisting todos to localStorage'),
        t('methods: `add` و `toggle` و `remove` immutable', 'Immutable methods: `add`, `toggle`, `remove`'),
      ],
      solution: {
        lang: 'typescript',
        code: `import { Injectable, computed, effect, signal } from '@angular/core';

export interface Todo { id: number; title: string; done: boolean; }
type Filter = 'all' | 'active' | 'done';

@Injectable({ providedIn: 'root' })
export class TodoStore {
  private readonly _todos = signal<Todo[]>(JSON.parse(localStorage.getItem('todos') ?? '[]'));
  readonly filter = signal<Filter>('all');
  readonly todos = this._todos.asReadonly();

  readonly visible = computed(() => {
    const f = this.filter();
    return this._todos().filter((t) => (f === 'all' ? true : f === 'done' ? t.done : !t.done));
  });
  readonly remaining = computed(() => this._todos().filter((t) => !t.done).length);

  constructor() {
    effect(() => localStorage.setItem('todos', JSON.stringify(this._todos())));
  }

  add(title: string) {
    this._todos.update((l) => [...l, { id: Date.now(), title, done: false }]);
  }
  toggle(id: number) {
    this._todos.update((l) => l.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }
  remove(id: number) {
    this._todos.update((l) => l.filter((t) => t.id !== id));
  }
}`,
      },
      explanation: t('الـ computed للقيم المشتقة، والـ effect الوحيد بيزامن مع localStorage (برا الـ signals). كل التعديلات immutable.', 'Computeds for derived values; the single effect syncs with localStorage (outside signals). All updates are immutable.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين `computed` و `effect`؟ وليه مش المفروض تعمل set جوه effect؟', 'What is the difference between `computed` and `effect`, and why avoid setting signals inside an effect?'),
      a: t(
        "`computed` بيرجع قيمة مشتقة، lazy و memoized و read-only. `effect` بيشغل side effect ومش بيرجع حاجة. لو عملت set لـ signal جوه effect بتعمل propagation زيادة: الـ effect يشتغل async بعد التغيير، يعمل set، فيحصل change detection تاني، وممكن infinite loops. وكمان القيمة بتبقى stale للحظة. الـ computed بيدي القيمة الصح synchronously.",
        "`computed` returns a derived value — lazy, memoized, read-only. `effect` runs a side effect and returns nothing. Setting a signal inside an effect adds an extra propagation round: the effect runs asynchronously after the change, sets a value, triggers another change detection pass, and risks infinite loops; the value is also briefly stale. A computed yields the right value synchronously.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('الـ signals بتعرف الـ dependencies بتاعتها إزاي؟', 'How do signals know their dependencies?'),
      a: t(
        "فيه global \"active consumer\". لما `computed` أو `effect` أو template بيشتغل، بيحط نفسه active consumer. أي signal بيتقري وقتها بيسجل نفسه كـ producer للـ consumer ده. بعد الـ run، الـ dependencies هي اللي اتقرت فعلًا (dynamic). لما producer يتغير، بيعمل version جديد ويبلغ الـ consumers إنهم dirty.",
        "There is a global \"active consumer\". When a `computed`, `effect` or template runs, it sets itself as the active consumer; any signal read meanwhile registers as a producer of that consumer. After the run, dependencies are exactly what was read (dynamic). When a producer changes, it bumps its version and marks consumers dirty.",
      ),
      level: 'advanced',
      kind: 'concept',
      followUps: [t('يعني إيه `untracked`؟', 'What does `untracked` do?')],
    },
    {
      q: t('امتى تستخدم signal وامتى BehaviorSubject في service؟', 'When do you use a signal versus a BehaviorSubject in a service?'),
      a: t(
        "signal للـ state اللي الـ UI بيعرضه (synchronous current value، بيشتغل مع zoneless و OnPush من غير `async` pipe). BehaviorSubject/RxJS لو الـ state ده مصدر لـ stream بيتعمله operators زمنية (debounce، switchMap) أو code قديم مبني على Observables. والاتنين بيتحولوا لبعض بـ `toSignal`/`toObservable`.",
        "Use a signal for state the UI renders (synchronous current value, works with zoneless and OnPush without the `async` pipe). Use BehaviorSubject/RxJS when that state feeds a stream needing time-based operators (debounce, switchMap) or for existing Observable-based code. They convert via `toSignal`/`toObservable`.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['angular-signal-components', 'angular-change-detection', 'angular-rxjs-interop', 'angular-state-management', 'react'],
  realWorld: [
    t('Cart totals و shipping و discounts كـ computed chain.', 'Cart totals, shipping and discounts as a computed chain.'),
    t('Theme/language preference متزامنة مع localStorage بـ effect.', 'Theme/language preferences synced to localStorage via an effect.'),
    t('Dropdowns مترابطة (محافظة → مدينة) بـ linkedSignal.', 'Dependent dropdowns (governorate → city) via linkedSignal.'),
  ],
};

export default lesson;
