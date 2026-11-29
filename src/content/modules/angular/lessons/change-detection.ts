import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-change-detection',
  title: t('Change Detection: zone.js و OnPush و Zoneless و afterNextRender', 'Change Detection: zone.js, OnPush, Zoneless and afterNextRender'),
  summary: t(
    'Angular بيعرف امتى يحدث الشاشة إزاي، الفرق بين Default و OnPush، ليه Angular 20 بيروح لـ zoneless، وإزاي تشتغل مع الـ DOM بأمان بـ `afterNextRender` و `afterEveryRender`.',
    'How Angular decides when to update the screen, Default versus OnPush, why Angular 20 moves to zoneless, and how to touch the DOM safely with `afterNextRender` and `afterEveryRender`.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('Angular الحديث', 'Modern Angular'),
  prerequisites: ['angular-signals', 'angular-lifecycle-hooks'],
  objectives: [
    t('تشرح change detection بيتعمل trigger إزاي مع zone.js', 'Explain how change detection is triggered with zone.js'),
    t('تعرف الحالات اللي بتعمل mark لـ OnPush component', 'Know exactly what marks an OnPush component for check'),
    t('تفعل zoneless وتعرف إيه اللي بيتكسر', 'Enable zoneless and know what breaks'),
    t('تستخدم `afterNextRender`/`afterEveryRender` بالـ phases الصح', 'Use `afterNextRender`/`afterEveryRender` with the right phases'),
  ],
  sections: [
    sec('what', t('يعني إيه change detection؟', 'What is change detection?'), [
      p(
        "الـ change detection (CD) هو العملية اللي Angular بيقارن فيها قيم الـ bindings في الـ templates بالقيم السابقة، ولو فيه فرق يحدث الـ DOM. السؤال الحقيقي مش \"إزاي\" — ده سهل — السؤال \"**امتى**\": إزاي Angular يعرف إن حاجة اتغيرت عشان يبدأ الـ check؟",
        "Change detection (CD) is the process in which Angular compares template binding values with their previous values and updates the DOM where they differ. The real question is not \"how\" — that is easy — but \"**when**\": how does Angular know something changed so it should start checking?",
      ),
      diagram(
        t(
          `
          flowchart TD
            E["Event: click / HTTP / setTimeout"] --> Z["zone.js بيلقط الـ async task"]
            Z --> T["ApplicationRef.tick()"]
            T --> R["Root component"]
            R --> A["Component A - Default: يتعمله check"]
            R --> B["Component B - OnPush مش dirty: يتعمله skip هو وأولاده"]
            A --> A1["Child A1"]
            B --> B1["Child B1 - skipped"]
          `,
          `
          flowchart TD
            E["Event: click / HTTP / setTimeout"] --> Z["zone.js intercepts the async task"]
            Z --> T["ApplicationRef.tick()"]
            T --> R["Root component"]
            R --> A["Component A - Default: checked"]
            R --> B["Component B - OnPush not dirty: skipped with its subtree"]
            A --> A1["Child A1"]
            B --> B1["Child B1 - skipped"]
          `,
        ),
        t('الـ CD بيمشي من فوق لتحت. الـ OnPush بيقص فروع كاملة.', 'CD runs top-down. OnPush prunes whole branches.'),
      ),
    ]),
    sec('zone', t('zone.js: الطريقة الكلاسيكية', 'zone.js: the classic approach'), [
      p(
        "الـ **zone.js** بيعمل monkey-patch لكل async API في الـ browser: `addEventListener`، `setTimeout`، `Promise.then`، `XMLHttpRequest`. لما أي callback يخلص، zone بيقول لـ Angular \"حاجة ممكن تكون اتغيرت\"، فـ Angular يعمل `tick()` ويـ check الشجرة كلها. مريح جدًا — بتعمل `this.name = 'x'` في أي حتة والشاشة تتحدث — بس له تمن:",
        "**zone.js** monkey-patches every async browser API: `addEventListener`, `setTimeout`, `Promise.then`, `XMLHttpRequest`. When any callback finishes, the zone tells Angular \"something may have changed\", so Angular runs `tick()` and checks the whole tree. Very convenient — assign `this.name = 'x'` anywhere and the screen updates — but it has costs:",
      ),
      ul(
        ["**Over-checking**: `mousemove` listener واحد = CD على الشجرة كلها مع كل حركة.", "**Over-checking**: a single `mousemove` listener means full-tree CD on every movement."],
        ["**Bundle size**: zone.js حوالي 30KB+ وبيتحمل قبل التطبيق.", "**Bundle size**: zone.js is ~30KB+ and loads before the app."],
        ["**Debugging**: الـ stack traces طويلة ومليانة zone frames.", "**Debugging**: stack traces are long and full of zone frames."],
        ["**Compatibility**: native `async/await` مش ممكن يتعمله patch، فالـ CLI كان بيعمل downlevel لـ ES2017.", "**Compatibility**: native `async/await` cannot be patched, so the CLI had to downlevel to ES2017."],
      ),
      code('typescript', `
        // Escape hatch in zone-based apps: run noisy work outside Angular
        export class MapView {
          private readonly zone = inject(NgZone);
          constructor() {
            afterNextRender(() => {
              this.zone.runOutsideAngular(() => {
                window.addEventListener('mousemove', (e) => this.drawCursor(e)); // no CD per move
              });
            });
          }
        }
      `),
    ]),
    sec('onpush', t('OnPush: قول لـ Angular يتجاهلك', 'OnPush: tell Angular to skip you'), [
      p(
        "الـ `ChangeDetectionStrategy.OnPush` بيقول: \"ماتعملش check للـ component ده غير لو اتعمله **mark dirty**\". ده بيخلي Angular يقص فروع كاملة من الشجرة. الـ component بيتعمله mark في 4 حالات بس:",
        "`ChangeDetectionStrategy.OnPush` says: \"do not check this component unless it is **marked dirty**\". This lets Angular prune whole branches. A component is marked in only four cases:",
      ),
      ul(
        ["**input reference اتغير** (`!==`) — mutation جوه object مش بيحسب.", "**An input reference changed** (`!==`) — mutation inside an object does not count."],
        ["**event جوه الـ template بتاعه** (أو أولاده) — `(click)` إلخ.", "**An event bound in its template** (or its children's) fires — `(click)` etc."],
        ["**signal مقروء في الـ template اتغير** — أو `async` pipe بعت قيمة.", "**A signal read in its template changed** — or the `async` pipe emitted."],
        ["**`markForCheck()` يدويًا** عن طريق `ChangeDetectorRef`.", "**Manual `markForCheck()`** via `ChangeDetectorRef`."],
      ),
      code('typescript', `
        @Component({
          selector: 'app-order-row',
          changeDetection: ChangeDetectionStrategy.OnPush,
          template: \`{{ order().id }} — {{ order().status }} — {{ elapsed() }}s\`,
        })
        export class OrderRow {
          readonly order = input.required<Order>();
          protected readonly elapsed = signal(0);

          constructor() {
            // signal update -> this component (only) is marked for check
            setInterval(() => this.elapsed.update((s) => s + 1), 1000);
          }
        }

        // parent — WRONG: mutation, OnPush child never updates
        // this.orders[0].status = 'shipped';
        // parent — RIGHT: new reference
        // this.orders.update(list => list.map(o => o.id === id ? { ...o, status: 'shipped' } : o));
      `, {
        notes: [
          [3, 'الـ CLI ممكن يخلي OnPush default للـ components الجديدة عن طريق `angular.json` schematics.', 'The CLI can make OnPush the default for new components via `angular.json` schematics.'],
          [12, 'مع signals، Angular بيعمل mark للـ component اللي قرا الـ signal بس (وأجداده عشان يوصله).', 'With signals, Angular marks only the component that read the signal (and its ancestors so CD can reach it).'],
          [16, 'الـ mutation مش بتغير الـ reference فـ OnPush مايعرفش.', 'Mutation keeps the same reference so OnPush never learns.'],
        ],
      }),
      table(
        ['', 'Default', 'OnPush'],
        [t('امتى بيتعمله check', 'When checked'), t('كل tick', 'Every tick'), t('لما يتعمله mark بس', 'Only when marked')],
        [t('mutation للـ inputs', 'Input mutation'), t('بيظهر', 'Visible'), t('مش بيظهر', 'Not visible')],
        [t('الأداء', 'Performance'), t('أبطأ في الشجر الكبيرة', 'Slower on large trees'), t('أسرع', 'Faster')],
        [t('مع signals', 'With signals'), t('شغال', 'Works'), t('مثالي', 'Ideal')],
      ),
      mistake(
        "تعمل subscribe لـ Observable في OnPush component وتحط النتيجة في field عادي: `this.data = x`. الشاشة مش هتتحدث (مفيش event ولا input اتغير). الحل: `async` pipe، أو `toSignal`، أو signal.",
        "Subscribing to an Observable in an OnPush component and storing into a plain field: `this.data = x`. The screen does not update (no event, no input change). Fix: the `async` pipe, `toSignal`, or a signal.",
      ),
    ]),
    sec('zoneless', t('Zoneless: الـ signals بتقول لـ Angular', 'Zoneless: signals notify Angular'), [
      p(
        "في **zoneless** مفيش zone.js خالص. Angular بيعمل schedule لـ CD بس لما حاجة **تبلغه صراحة**: signal مقروء في template اتغير، `markForCheck()` (اللي الـ `async` pipe بيعمله)، event listener في الـ template، أو component اتعمله attach/inputs اتغيرت. يعني نفس قواعد OnPush بالظبط — عشان كده تطبيق OnPush + signals بيتحول لـ zoneless بسهولة.",
        "In **zoneless** mode there is no zone.js at all. Angular schedules CD only when **explicitly notified**: a signal read in a template changed, `markForCheck()` (which the `async` pipe calls), a template event listener fired, or a component was attached / had inputs set. These are exactly OnPush's rules — which is why OnPush + signals apps migrate to zoneless easily.",
      ),
      code('typescript', `
        // app.config.ts
        export const appConfig: ApplicationConfig = {
          providers: [provideZonelessChangeDetection(), provideRouter(routes)],
        };

        // angular.json: remove "zone.js" from "polyfills" (build and test)
      `),
      version(
        "zoneless: experimental في v18، developer preview في v20.0 (`provideZonelessChangeDetection`)، stable في v20.2. ومن Angular 21 المشاريع الجديدة zoneless by default.",
        "Zoneless: experimental in v18, developer preview in v20.0 (`provideZonelessChangeDetection`), stable in v20.2. From Angular 21, new projects are zoneless by default.",
      ),
      code('typescript', `
        export class LegacyWidget {
          message = '';
          constructor() {
            // BREAKS in zoneless: nothing tells Angular to refresh
            setTimeout(() => (this.message = 'Loaded'), 1000);
          }
        }

        export class ModernWidget {
          protected readonly message = signal('');
          constructor() {
            // WORKS: signal write schedules change detection
            setTimeout(() => this.message.set('Loaded'), 1000);
          }
        }
      `, {
        notes: [[5, 'من غير zone، `setTimeout` مابقاش بيعمل trigger لـ CD.', 'Without zones `setTimeout` no longer triggers CD.']],
      }),
      warn(
        "`NgZone.onStable` و `onMicrotaskEmpty` مش بيشتغلوا في zoneless. أي library أو كود بيعتمد عليهم (مثلًا عشان يستنى الـ render) لازم يتحول لـ `afterNextRender`.",
        "`NgZone.onStable` and `onMicrotaskEmpty` do not fire in zoneless. Any library or code relying on them (e.g. to wait for rendering) must switch to `afterNextRender`.",
      ),
    ]),
    sec('render-hooks', t('afterNextRender و afterEveryRender', 'afterNextRender and afterEveryRender'), [
      p(
        "لما تحتاج تقرا أو تكتب في الـ DOM بعد ما Angular يخلص render (قياس ارتفاع، focus، تشغيل library)، استخدم الـ render hooks. ميزتين على `ngAfterViewInit`: (1) **مش بيشتغلوا على السيرفر** في SSR، فمش هتاخد `window is not defined`. (2) بيدعموا **phases** عشان تمنع الـ layout thrashing.",
        "When you must read or write the DOM after Angular finishes rendering (measure height, focus, start a library), use the render hooks. Two advantages over `ngAfterViewInit`: (1) they **never run on the server** during SSR, so no `window is not defined`; (2) they support **phases** to avoid layout thrashing.",
      ),
      code('typescript', `
        import { Component, ElementRef, afterNextRender, afterEveryRender, viewChild, signal } from '@angular/core';

        @Component({ selector: 'app-chat', template: \`<div #log class="log">...</div>\` })
        export class Chat {
          private readonly log = viewChild.required<ElementRef<HTMLDivElement>>('log');
          protected readonly messages = signal<string[]>([]);

          constructor() {
            // once, after first render (browser only)
            afterNextRender(() => this.log().nativeElement.focus());

            // after every render: read then write in separate phases
            afterEveryRender({
              read: () => this.log().nativeElement.scrollHeight,
              write: (height) => { this.log().nativeElement.scrollTop = height; },
            });
          }
        }
      `, {
        notes: [
          [10, 'مرة واحدة — مكان مثالي لـ `new Chart()` أو `focus()`.', 'Once — ideal for `new Chart()` or `focus()`.'],
          [13, 'كل الـ reads في كل الـ components بتتعمل الأول، بعدين كل الـ writes — مفيش forced reflow.', 'All reads across components run first, then all writes — no forced reflows.'],
        ],
      }),
      table(
        ['Phase', t('استخدمه لـ', 'Use for')],
        ['earlyRead', t('قراءة layout قبل أي كتابة (نادر)', 'Reading layout before any writes (rare)')],
        ['write', t('كتابة في الـ DOM', 'Writing to the DOM')],
        ['mixedReadWrite', t('default — لو مش قادر تفصل (تجنبه)', 'Default — when you cannot separate (avoid)')],
        ['read', t('قراءة بعد الكتابات', 'Reading after writes')],
      ),
      version(
        "`afterRender` اتضاف في v16/17 واتغير اسمه لـ `afterEveryRender` في Angular 20. الـ phases بقت object بدل option.",
        "`afterRender` arrived in v16/17 and was renamed `afterEveryRender` in Angular 20. Phases are now an object rather than an option.",
      ),
      mistake(
        "إنك تعمل `set` لـ signal جوه `afterEveryRender` بشكل دايم — كل set بيعمل render جديد، فبتعمل infinite loop. استخدمه للـ DOM بس.",
        "Setting a signal inside `afterEveryRender` unconditionally — each set schedules another render, causing an infinite loop. Use it for DOM work only.",
      ),
    ]),
    sec('practices', t('أفضل ممارسات', 'Best practices'), [
      best(
        "كل component جديد: `OnPush` + signals للـ state + `async` pipe أو `toSignal` للـ Observables. ده بيخليك جاهز لـ zoneless.",
        "Every new component: `OnPush` + signals for state + the `async` pipe or `toSignal` for Observables. This makes you zoneless-ready.",
      ),
      best(
        "استخدم Angular DevTools → Profiler عشان تشوف أنهي components بتتعمل check كتير وبتاخد وقت قد إيه.",
        "Use Angular DevTools → Profiler to see which components are checked often and how long they take.",
      ),
      tip(
        "`provideCheckNoChangesConfig({ exhaustive: true, interval: 1000 })` في dev بيساعدك تلاقي الأماكن اللي بتغير state من غير ما تبلغ Angular — مفيد قبل التحويل لـ zoneless.",
        "`provideCheckNoChangesConfig({ exhaustive: true, interval: 1000 })` in dev helps find places that change state without notifying Angular — useful before switching to zoneless.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('OnPush component والأب عمل `order.status = \"shipped\"` على نفس الـ object. هيتحدث؟', 'An OnPush component; the parent does `order.status = \"shipped\"` on the same object. Will it update?'),
      options: [t('أيوه', 'Yes'), t('لأ', 'No')],
      answer: 1,
      explanation: t('الـ input reference ما اتغيرش.', 'The input reference did not change.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في zoneless، `setTimeout(() => this.x = 1)` على field عادي — الشاشة تتحدث؟', 'In zoneless, `setTimeout(() => this.x = 1)` on a plain field — does the screen update?'),
      options: [t('أيوه', 'Yes'), t('لأ، مفيش حاجة بلغت Angular', 'No, nothing notified Angular')],
      answer: 1,
      explanation: t('استخدم signal.', 'Use a signal.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `afterNextRender` أفضل من `ngAfterViewInit` لكود الـ DOM في SSR app؟', 'Why is `afterNextRender` better than `ngAfterViewInit` for DOM code in an SSR app?'),
      options: [t('أسرع', 'It is faster'), t('مش بيشتغل على السيرفر', 'It never runs on the server'), t('بيشتغل قبل الـ render', 'It runs before rendering')],
      answer: 1,
      explanation: t('مفيش `window`/`document` حقيقي على السيرفر.', 'There is no real `window`/`document` on the server.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي واحدة مش بتعمل mark لـ OnPush component؟', 'Which does NOT mark an OnPush component for check?'),
      options: [t('click في الـ template بتاعه', 'A click in its template'), t('signal في الـ template اتغير', 'A signal in its template changed'), t('`setInterval` بيغير field عادي', '`setInterval` changing a plain field')],
      answer: 2,
      explanation: t('الـ timer بيعمل tick في zone apps بس الـ OnPush component نفسه مش dirty.', 'The timer triggers a tick in zone apps, but the OnPush component itself is not dirty.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('حوّل component لـ OnPush/zoneless-ready', 'Make a component OnPush/zoneless-ready'),
      difficulty: 'advanced',
      requirements: [
        t('component بيعمل subscribe لـ `interval` ويحط النتيجة في field، وبيعمل HTTP في `ngOnInit` ويحط النتيجة في field', 'A component subscribes to `interval` into a field and does HTTP in `ngOnInit` into a field'),
        t('حوله لـ OnPush ويشتغل من غير zone.js', 'Convert it to OnPush and make it work without zone.js'),
        t('مفيش memory leaks', 'No memory leaks'),
      ],
      solution: {
        lang: 'typescript',
        code: `import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { interval, map } from 'rxjs';

@Component({
  selector: 'app-live-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`
    <p>Uptime: {{ seconds() }}s</p>
    @if (stats(); as s) { <p>Orders today: {{ s.orders }}</p> } @else { <p>Loading…</p> }
  \`,
})
export class LiveStats {
  private readonly http = inject(HttpClient);
  protected readonly seconds = toSignal(interval(1000).pipe(map((n) => n + 1)), { initialValue: 0 });
  protected readonly stats = toSignal(this.http.get<{ orders: number }>('/api/stats/today'));
}`,
      },
      explanation: t(
        '`toSignal` بيعمل subscribe ويعمل unsubscribe أوتوماتيك مع الـ destroy، وكل قيمة جديدة بتتكتب في signal فـ Angular بيعرف يحدث الـ component بس — من غير zone.',
        '`toSignal` subscribes and auto-unsubscribes on destroy, and each emission is written to a signal, so Angular knows to refresh just this component — no zone needed.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح change detection في Angular من الأول للآخر.', 'Explain Angular change detection end to end.'),
      a: t(
        "في zone-based apps: zone.js بيعمل patch للـ async APIs، ولما task تخلص بيعمل `ApplicationRef.tick()`. الـ tick بيمشي من الـ root لتحت ويقارن كل binding بقيمته القديمة ويحدث الـ DOM. الـ Default components بتتعمل check دايمًا؛ الـ OnPush بتتعمل skip هي وأولادها إلا لو dirty (input reference اتغير، template event، signal/async pipe، `markForCheck`). في dev mode فيه check تاني عشان `ExpressionChanged...`. في zoneless، مفيش patching — الـ signals و `markForCheck` والـ template events هي اللي بتعمل schedule للـ tick.",
        "In zone-based apps, zone.js patches async APIs; when a task completes it calls `ApplicationRef.tick()`. The tick walks from the root down, comparing each binding to its previous value and updating the DOM. Default components are always checked; OnPush ones (and their subtree) are skipped unless dirty (input reference change, template event, signal/async pipe, `markForCheck`). Dev mode runs a second pass for `ExpressionChanged...`. In zoneless there is no patching — signals, `markForCheck` and template events schedule the tick.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('`detectChanges` vs `markForCheck`؟', '`detectChanges` vs `markForCheck`?')],
      mistakes: [t('إنك تقول OnPush بيمنع الـ CD تمامًا.', 'Claiming OnPush disables CD entirely.')],
    },
    {
      q: t('إيه الفرق بين `markForCheck()` و `detectChanges()`؟', 'What is the difference between `markForCheck()` and `detectChanges()`?'),
      a: t(
        "`markForCheck` بيعلم الـ component وأجداده dirty عشان يتعمله check في الـ tick الجاي (async، آمن). `detectChanges` بيشغل CD على الـ component ده وأولاده **فورًا** synchronously — مفيد في حالات نادرة (testing، component برا الشجرة) بس ممكن يسبب أداء سيئ لو اتنده كتير.",
        "`markForCheck` marks the component and its ancestors dirty so they are checked in the next tick (async, safe). `detectChanges` runs CD on this component and its children **immediately**, synchronously — useful in rare cases (testing, detached components) but harmful to performance if called frequently.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Dashboard فيه chart بيتحدث مع كل mousemove والصفحة كلها بطيئة. تحلها إزاي؟', 'A dashboard chart updates on every mousemove and the whole page is slow. How do you fix it?'),
      a: t(
        "كل mousemove بيعمل CD على الشجرة كلها في zone app. الحلول: سجل الـ listener جوه `NgZone.runOutsideAngular` وحدث الـ chart مباشرة؛ خلي الـ components `OnPush`؛ استخدم signals عشان الـ component المعني بس يتحدث؛ وعلى المدى البعيد zoneless. وقيس بـ DevTools Profiler قبل وبعد.",
        "In a zone app every mousemove runs full-tree CD. Fixes: register the listener inside `NgZone.runOutsideAngular` and update the chart directly; make components `OnPush`; use signals so only the relevant component refreshes; long-term, go zoneless. Measure with the DevTools Profiler before and after.",
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['angular-signals', 'angular-performance', 'angular-rxjs-interop', 'angular-ssr', 'react'],
  realWorld: [
    t('Trading/dashboard screens بـ OnPush وsignals عشان مئات الـ rows تتحدث بسرعة.', 'Trading and dashboard screens using OnPush and signals so hundreds of rows update quickly.'),
    t('تطبيقات جديدة بتشيل zone.js وتوفر ~30KB وتبسط الـ debugging.', 'New apps dropping zone.js, saving ~30KB and simplifying debugging.'),
    t('Chat بيعمل auto-scroll بـ `afterEveryRender` بالـ read/write phases.', 'A chat auto-scrolling via `afterEveryRender` read/write phases.'),
  ],
};

export default lesson;
