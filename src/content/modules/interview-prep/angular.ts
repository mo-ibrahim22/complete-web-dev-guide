import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-angular',
    title: t('أسئلة إنترفيو: Angular', 'Interview Questions: Angular'),
    summary: t(
      'الـ DI، الـ change detection و OnPush، الـ signals، الـ standalone APIs، الـ routing والـ guards، الـ forms، والأداء.',
      'DI, change detection and OnPush, signals, standalone APIs, routing and guards, forms, and performance.',
    ),
    difficulty: 'intermediate',
    minutes: 30,
    group: t('الفريموركات', 'Frameworks'),
    prerequisites: ['angular'],
    objectives: [
      t('تشرح الـ change detection (Zone.js و zoneless) والـ signals', 'Explain change detection (Zone.js and zoneless) and signals'),
      t('تجاوب على أسئلة الـ DI hierarchy والـ providers', 'Answer DI hierarchy and provider questions'),
      t('تعمل debugging لمشاكل الأداء والـ memory في Angular', 'Debug Angular performance and memory issues'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'إنترفيوهات Angular الحديثة بتركز على اللي اتغير من Angular 16 لـ 19+: الـ standalone components، الـ signals، الـ control flow (`@if`/`@for`)، الـ `inject()`، والـ zoneless. ولسه بيسألوا في الأساسيات: DI و change detection و RxJS. راجع [[angular]]، وفيه بنك منفصل لـ [[interview-prep-rxjs|RxJS]].',
          'Modern Angular interviews focus on what changed from Angular 16 to 19+: standalone components, signals, control flow (`@if`/`@for`), `inject()`, and zoneless. Fundamentals are still asked: DI, change detection and RxJS. Review [[angular]]; there is a separate [[interview-prep-rxjs|RxJS]] bank.',
        ),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['Change detection', t('OnPush بيعمل re-render إمتى؟', 'When does OnPush re-render?')],
          ['Signals', t('`computed` vs `effect`، interop مع RxJS', '`computed` vs `effect`, RxJS interop')],
          ['DI', t('`providedIn: "root"` vs providers في component', '`providedIn: "root"` vs component providers')],
          ['Routing', t('lazy loading، functional guards، resolvers', 'Lazy loading, functional guards, resolvers')],
          ['Forms', t('Reactive vs Template-driven، custom validators', 'Reactive vs template-driven, custom validators')],
        ),
        tip(
          'قول رقم الإصدار وانت بتجاوب: "من Angular 17 بقى فيه `@for` بـ `track` إجباري". ده بيبين إنك شغال على كود حديث.',
          'Mention versions as you answer: "Since Angular 17, `@for` requires `track`". It shows you work with modern code.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('إيه الفرق بين component و directive و pipe؟', 'What is the difference between a component, a directive and a pipe?'),
        a: t('الـ component هو directive ليه template وبيعمل view. الـ attribute directive بيغير سلوك أو شكل element موجود (`[appHighlight]`). الـ structural directive بيضيف/يشيل DOM (القديمة `*ngIf`، والحديث بقى built-in control flow). الـ pipe بيحول قيمة في الـ template؛ الـ pure pipe بيتحسب تاني بس لما الـ input reference يتغير.', 'A component is a directive with a template that renders a view. An attribute directive changes behavior or appearance of an existing element (`[appHighlight]`). A structural directive adds/removes DOM (legacy `*ngIf`; now built-in control flow). A pipe transforms a value in the template; a pure pipe recomputes only when the input reference changes.'),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('اشرح الـ Dependency Injection في Angular والـ injector hierarchy.', 'Explain Angular dependency injection and the injector hierarchy.'),
        a: t('Angular بيدور على الـ provider من الـ element injector (الـ component وآبائه) لحد الـ environment injectors (route ← root ← platform). `providedIn: "root"` بيعمل singleton وبيبقى tree-shakable. لو حطيته في `providers` بتاع component كل instance من الـ component ليه نسخة خاصة (مفيد لـ state محلي لكل form مثلًا). الـ lazy route بـ `providers` بيعمل injector خاص بالـ feature. `inject()` هو الطريقة الحديثة بدل الـ constructor injection.', 'Angular resolves a provider from the element injector (the component and its ancestors) up to environment injectors (route → root → platform). `providedIn: "root"` creates a tree-shakable singleton. Putting it in a component\'s `providers` gives each component instance its own copy (useful for local state per form). A lazy route with `providers` creates a feature-scoped injector. `inject()` is the modern alternative to constructor injection.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `@Injectable({ providedIn: 'root' })
export class CartService {}

@Component({
  selector: 'app-wizard',
  providers: [WizardState], // one instance per <app-wizard>
  template: '...',
})
export class WizardComponent {
  private state = inject(WizardState);
  private cart = inject(CartService); // app-wide singleton
}` },
        followUps: [t('إيه هي `InjectionToken` وإمتى تستخدمها؟', 'What is an `InjectionToken` and when do you use it?'), t('`@Optional`، `@Self`، `@SkipSelf`؟', '`@Optional`, `@Self`, `@SkipSelf`?')],
      },
      {
        q: t('إزاي الـ change detection بيشتغل؟ وإيه اللي بيتغير مع `OnPush`؟', 'How does change detection work, and what changes with `OnPush`?'),
        a: t('تقليديًا Zone.js بيعمل patch للـ async APIs (events، timers، XHR) وبعد كل واحدة Angular بيلف على شجرة الـ components من فوق لتحت ويقارن الـ bindings. مع `OnPush` الـ component بيتشيك بس لو: `@Input` reference اتغير، event حصل جواه، `async` pipe عمل emit، signal مستخدم في الـ template اتغير، أو `markForCheck()`. ده بيقلل الشغل جدًا بس بيتطلب immutable data.', 'Traditionally Zone.js patches async APIs (events, timers, XHR) and after each one Angular walks the component tree top-down comparing bindings. With `OnPush` a component is checked only when: an `@Input` reference changes, an event fires inside it, an `async` pipe emits, a signal read in the template changes, or `markForCheck()` is called. It greatly reduces work but requires immutable data.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('يعني إيه zoneless وإزاي تفعله؟', 'What is zoneless and how do you enable it?')],
        mistakes: [t('تعديل array بـ `push` مع OnPush ومتوقع الـ UI يتحدث', 'Mutating an array with `push` under OnPush and expecting the UI to update')],
      },
      {
        q: t('Component بـ OnPush مابيتحدثش لما الداتا تتغير. اديني الأسباب والحلول.', 'An OnPush component does not update when data changes. Give causes and fixes.'),
        a: t('1) الـ parent عمل mutation للـ object/array فالـ reference متغيرش ← استخدم immutable updates (`[...items, x]`). 2) الداتا جاية من subscribe يدوي وبتتحط في field عادي ← استخدم `async` pipe أو `toSignal` أو signal. 3) callback من مكتبة برا الـ zone ← `markForCheck()` أو signal. الحل الحديث الأنضف: state في signals فالـ template يتعلم لوحده.', '1) The parent mutated the object/array so the reference did not change → use immutable updates (`[...items, x]`). 2) Data arrives via manual subscribe into a plain field → use the `async` pipe, `toSignal`, or a signal. 3) A callback from a library outside the zone → `markForCheck()` or a signal. The cleanest modern fix: keep state in signals so the template is notified automatically.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'typescript', code: `// Bug
this.items.push(newItem); // same reference -> OnPush child is skipped
// Fix 1
this.items = [...this.items, newItem];
// Fix 2 (signals)
items = signal<Item[]>([]);
add(i: Item) { this.items.update((list) => [...list, i]); }` },
      },
      {
        q: t('`signal` و `computed` و `effect` — إمتى تستخدم كل واحد؟', '`signal`, `computed` and `effect` — when to use each?'),
        a: t('`signal`: state قابل للكتابة. `computed`: قيمة مشتقة، lazy و memoized، read-only — استخدمه لأي حاجة ممكن تتحسب. `effect`: side effects بس (logging، sync مع localStorage، DOM APIs خارجية) — مش لنسخ state من signal لـ signal (استخدم `computed` أو `linkedSignal`). الـ signals بتعرف dependencies لوحدها وبتسمح بـ fine-grained updates.', '`signal`: writable state. `computed`: derived value, lazy and memoized, read-only — use it for anything computable. `effect`: side effects only (logging, syncing to localStorage, external DOM APIs) — not for copying state between signals (use `computed` or `linkedSignal`). Signals track dependencies automatically and enable fine-grained updates.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `qty = signal(1);
price = input.required<number>();
total = computed(() => this.qty() * this.price());
constructor() {
  effect(() => localStorage.setItem('qty', String(this.qty())));
}` },
        mistakes: [t('استخدام `effect` عشان تعمل `set` لـ signal تاني', 'Using `effect` to `set` another signal')],
      },
      {
        q: t('Standalone components: إيه اللي اتغير عن NgModules؟', 'Standalone components: what changed from NgModules?'),
        a: t('الـ component بيعمل `imports` للي محتاجه مباشرة، والتطبيق بيعمل bootstrap بـ `bootstrapApplication` مع `provideRouter` و `provideHttpClient`. الـ lazy loading بقى `loadComponent` أو `loadChildren` لملف routes. النتيجة: boilerplate أقل، dependencies واضحة لكل component، و tree-shaking أحسن. من Angular 19 الـ standalone هو الـ default.', 'Components `import` what they need directly, and the app bootstraps with `bootstrapApplication` plus `provideRouter` and `provideHttpClient`. Lazy loading uses `loadComponent` or `loadChildren` for a routes file. Result: less boilerplate, explicit per-component dependencies, better tree-shaking. Since Angular 19 standalone is the default.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('اكتب functional guard بيمنع غير المسجلين من `/admin` ويحوّلهم للـ login.', 'Write a functional guard that blocks unauthenticated users from `/admin` and redirects to login.'),
        a: t('الـ functional guards (Angular 15+) مجرد functions بتستخدم `inject()`. بترجع `true` أو `UrlTree` للتحويل (أحسن من `router.navigate` جوا الـ guard). افتكر إن الـ guard ده UX بس؛ الحماية الحقيقية في الـ API.', 'Functional guards (Angular 15+) are plain functions using `inject()`. Return `true` or a `UrlTree` to redirect (better than `router.navigate` inside the guard). Remember the guard is UX only; real protection lives in the API.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const routes: Routes = [
  { path: 'admin', canActivate: [authGuard], loadChildren: () => import('./admin/routes') },
];` },
      },
      {
        q: t('Reactive forms ولا template-driven؟', 'Reactive forms or template-driven?'),
        a: t('Template-driven: الـ model في الـ template بـ `ngModel`، مناسب للفورمز البسيطة. Reactive: الـ model في الـ TypeScript (`FormGroup`، `FormControl`)، typed (Angular 14+)، synchronous وسهل الاختبار، وبيدعم dynamic fields (`FormArray`) و cross-field validators و `valueChanges` كـ Observable. لأي فورم حقيقي معقد: Reactive.', 'Template-driven: the model lives in the template via `ngModel`, fine for simple forms. Reactive: the model lives in TypeScript (`FormGroup`, `FormControl`), typed (Angular 14+), synchronous and easy to test, supporting dynamic fields (`FormArray`), cross-field validators and `valueChanges` as an Observable. For any real complex form: reactive.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليست فيها 5000 عنصر بتعمل lag لما تعمل scroll أو update. هتحسنها إزاي؟', 'A list of 5000 items lags on scroll and updates. How do you improve it?'),
        a: t('1) `@for` بـ `track item.id` عشان Angular يعيد استخدام الـ DOM بدل ما يبنيه من الأول. 2) `OnPush` أو signals للـ row component. 3) virtual scrolling (`cdk-virtual-scroll-viewport`) عشان ترسم اللي ظاهر بس. 4) شيل الـ function calls من الـ template (استخدم `computed` أو pure pipe). 5) pagination أو infinite loading من السيرفر. قيس بـ Angular DevTools profiler قبل وبعد.', '1) `@for` with `track item.id` so Angular reuses DOM instead of rebuilding. 2) `OnPush` or signals for the row component. 3) Virtual scrolling (`cdk-virtual-scroll-viewport`) to render only visible rows. 4) Remove function calls from the template (use `computed` or a pure pipe). 5) Server-side pagination or infinite loading. Measure with the Angular DevTools profiler before and after.'),
        level: 'advanced',
        kind: 'scenario',
      },
      {
        q: t('إيه أسباب الـ memory leaks في Angular وإزاي تمنعها؟', 'What causes memory leaks in Angular and how do you prevent them?'),
        a: t('أشهر سبب: subscriptions لـ Observables طويلة العمر (store، `interval`، websocket، `valueChanges`) من غير unsubscribe. الحلول: `async` pipe، `takeUntilDestroyed()` (Angular 16+)، `toSignal` اللي بيعمل cleanup لوحده، و `DestroyRef.onDestroy` للـ listeners اليدوية. الـ HttpClient بيعمل complete لوحده فمش leak عادة، بس ممكن يحتاج cancel لو الـ component اتقفل.', 'The most common cause: subscriptions to long-lived Observables (store, `interval`, websockets, `valueChanges`) without unsubscribing. Fixes: the `async` pipe, `takeUntilDestroyed()` (Angular 16+), `toSignal` which cleans up automatically, and `DestroyRef.onDestroy` for manual listeners. HttpClient completes on its own so it is rarely a leak, though it may need cancelling when the component closes.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'typescript', code: `export class LiveComponent {
  constructor() {
    inject(PriceSocket).prices$
      .pipe(takeUntilDestroyed())
      .subscribe((p) => this.price.set(p));
  }
  price = signal(0);
}` },
      },
      {
        q: t('هتصمم architecture لتطبيق Angular enterprise فيه 6 فرق إزاي؟', 'How would you architect an enterprise Angular app with six teams?'),
        a: t('feature-based structure: كل domain (orders، billing...) فيه routes و components و services و state خاصين بيه، lazy loaded. shared libraries للـ UI kit والـ utils والـ data-access، بحدود واضحة (Nx مع module boundary lint rules). state: signals/services للمحلي و NgRx SignalStore أو NgRx للـ state المعقد المشترك. API layer typed مولد من OpenAPI. لو الفرق محتاجة deploy مستقل فعلًا: micro-frontends بـ Native Federation، بس ده بيتدفع تمنه complexity.', 'Feature-based structure: each domain (orders, billing...) owns its routes, components, services and state, lazy loaded. Shared libraries for UI kit, utils and data-access, with enforced boundaries (Nx module boundary lint rules). State: signals/services locally, and NgRx SignalStore or NgRx for complex shared state. A typed API layer generated from OpenAPI. If teams truly need independent deploys: micro-frontends with Native Federation, at a real complexity cost.'),
        level: 'advanced',
        kind: 'system-design',
        followUps: [t('إمتى micro-frontends تبقى غلطة؟', 'When are micro-frontends a mistake?')],
      },
    ],
    related: ['angular', 'interview-prep-rxjs', 'interview-prep-typescript', 'interview-prep-react'],
    realWorld: [
      t('أغلب الشركات اللي شغالة Angular في المنطقة (بنوك، حكومة، enterprise) بتسأل جامد في الـ change detection والـ RxJS.', 'Most companies using Angular in the region (banks, government, enterprise) ask heavily about change detection and RxJS.'),
    ],
  },
];
export default lessons;
