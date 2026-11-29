import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-services-di',
  title: t('الـ Services و Dependency Injection والـ Hierarchical Injectors', 'Services, Dependency Injection and Hierarchical Injectors'),
  summary: t(
    'إزاي Angular بيدي كل class الـ dependencies بتاعتها: `inject()`، الـ providers بأنواعها، `InjectionToken`، وشجرة الـ injectors.',
    'How Angular hands every class its dependencies: `inject()`, provider types, `InjectionToken`, and the injector tree.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الأساسيات', 'Fundamentals'),
  prerequisites: ['angular-components-templates'],
  objectives: [
    t('تفهم مشكلة الـ tight coupling اللي الـ DI بيحلها', 'Understand the tight-coupling problem DI solves'),
    t('تكتب service بـ `providedIn: \'root\'` وتستخدمها بـ `inject()`', 'Write a `providedIn: \'root\'` service and consume it with `inject()`'),
    t('تستخدم `useClass` و `useValue` و `useFactory` و `useExisting` و `InjectionToken`', 'Use `useClass`, `useValue`, `useFactory`, `useExisting` and `InjectionToken`'),
    t('ترسم شجرة الـ injectors (environment vs element) وتعرف الـ resolution بيمشي إزاي', 'Draw the injector tree (environment vs element) and explain how resolution walks it'),
    t('تستخدم resolution modifiers: `optional`, `self`, `skipSelf`, `host`', 'Use resolution modifiers: `optional`, `self`, `skipSelf`, `host`'),
  ],
  sections: [
    sec('why', t('ليه DI أصلًا؟', 'Why DI at all?'), [
      p(
        "تخيل إن كل component بيعمل `new HttpClient()` و `new AuthService()` بنفسه. هيحصل 3 مشاكل: (1) كل component عنده نسخة منفصلة فالـ state مش متشارك، (2) لو الـ constructor بتاع الـ service اتغير لازم تعدل في 50 مكان، (3) مستحيل تعمل test وتبدل الـ service بـ fake. الـ **Dependency Injection** بيقلب الموضوع: الـ class بتقول \"أنا محتاج `AuthService`\"، والـ **injector** هو اللي بيعمله ويسلمهولها.",
        "Imagine every component doing `new HttpClient()` and `new AuthService()` itself. Three problems follow: (1) each gets a separate copy, so state is not shared; (2) if a service constructor changes you edit 50 places; (3) you cannot swap the service for a fake in tests. **Dependency Injection** inverts this: the class declares \"I need `AuthService`\", and the **injector** creates and hands it over.",
      ),
      p(
        "زي ما الكاشير في السوبرماركت مش بيروح يجيب الفكة من البنك بنفسه — المدير بيسلمه درج فيه فكة. الكاشير محتاج \"فكة\"، مش مهتم جاية منين.",
        "Like a supermarket cashier who does not fetch change from the bank personally — the manager hands over a till with change. The cashier needs \"change\"; where it came from is not their concern.",
      ),
    ]),
    sec('service', t('أول service و `inject()`', 'A first service and `inject()`'), [
      code('typescript', `
        // core/cart.service.ts
        import { Injectable, computed, signal } from '@angular/core';

        export interface CartItem { productId: number; name: string; price: number; qty: number; }

        @Injectable({ providedIn: 'root' })
        export class CartService {
          private readonly _items = signal<CartItem[]>([]);
          readonly items = this._items.asReadonly();
          readonly count = computed(() => this._items().reduce((n, i) => n + i.qty, 0));
          readonly total = computed(() => this._items().reduce((s, i) => s + i.price * i.qty, 0));

          add(item: Omit<CartItem, 'qty'>) {
            this._items.update((items) => {
              const existing = items.find((i) => i.productId === item.productId);
              return existing
                ? items.map((i) => (i === existing ? { ...i, qty: i.qty + 1 } : i))
                : [...items, { ...item, qty: 1 }];
            });
          }
          clear() { this._items.set([]); }
        }
      `, {
        notes: [
          [6, '`providedIn: root` = singleton واحد للتطبيق كله، و **tree-shakable**: لو محدش استخدمه مش هيدخل الـ bundle.', '`providedIn: root` = one app-wide singleton, and **tree-shakable**: if unused it is dropped from the bundle.'],
          [8, 'الـ state الحقيقي private writable.', 'The real state is a private writable signal.'],
          [9, 'بنعرض نسخة read-only — محدش برا يقدر يعمل `set`.', 'Expose a read-only view — no one outside can call `set`.'],
          [14, 'immutable update عشان الـ signal يعرف إن فيه تغيير.', 'Immutable update so the signal detects the change.'],
        ],
      }),
      code('typescript', `
        // header.ts
        import { Component, inject } from '@angular/core';
        import { CartService } from '../core/cart.service';

        @Component({
          selector: 'app-header',
          template: \`<a routerLink="/cart">🛒 {{ cart.count() }}</a>\`,
        })
        export class Header {
          protected readonly cart = inject(CartService);
        }

        // legacy equivalent (still valid, but no longer the default style)
        export class HeaderLegacy {
          constructor(private cart: CartService) {}
        }
      `, {
        notes: [
          [10, '`inject()` بيشتغل في **injection context**: field initializers أو الـ constructor أو factory functions.', '`inject()` works inside an **injection context**: field initializers, the constructor, or factory functions.'],
          [15, 'constructor injection — شغال وهتلاقيه في كود كتير، بس `inject()` بقى الأسلوب المفضل.', 'Constructor injection — still works and is common in older code, but `inject()` is now preferred.'],
        ],
      }),
      version(
        "`inject()` موجود من v14. ليه بقى المفضل؟ بيشتغل مع inheritance من غير ما تعدي `super(...)` arguments، بيشتغل في functions (guards، interceptors)، وبيدي type inference أحسن. والـ CLI عنده migration: `ng g @angular/core:inject`.",
        "`inject()` exists since v14. Why is it preferred? It works with inheritance without forwarding `super(...)` arguments, works in plain functions (guards, interceptors), and infers types better. The CLI has a migration: `ng g @angular/core:inject`.",
      ),
      warn(
        "`inject()` برا injection context (زي جوه `setTimeout` أو method بتتنادى بعدين) بيرمي `NG0203: inject() must be called from an injection context`. لو محتاجه بعدين استخدم `runInInjectionContext(injector, fn)`.",
        "Calling `inject()` outside an injection context (inside `setTimeout`, or a method called later) throws `NG0203: inject() must be called from an injection context`. If you must, use `runInInjectionContext(injector, fn)`.",
      ),
    ]),
    sec('providers', t('أنواع الـ providers و InjectionToken', 'Provider types and InjectionToken'), [
      p(
        "الـ provider هو \"وصفة\": لما حد يطلب **token** معين، اعمل إيه؟ الـ token غالبًا class، بس ممكن يكون `InjectionToken` لما القيمة مش class (config object، string، function).",
        "A provider is a \"recipe\": when someone asks for a given **token**, what should be produced? The token is usually a class, but it can be an `InjectionToken` when the value is not a class (a config object, a string, a function).",
      ),
      code('typescript', `
        import { InjectionToken, inject, isDevMode } from '@angular/core';

        export interface AppConfig { apiUrl: string; pageSize: number; }
        export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

        export abstract class Logger { abstract log(msg: string): void; }
        export class ConsoleLogger extends Logger { log(m: string) { console.log('[app]', m); } }
        export class NoopLogger extends Logger { log() {} }

        export const appConfig: ApplicationConfig = {
          providers: [
            { provide: APP_CONFIG, useValue: { apiUrl: 'https://api.shop.eg', pageSize: 20 } },
            { provide: Logger, useFactory: () => (isDevMode() ? new ConsoleLogger() : new NoopLogger()) },
            { provide: PaymentGateway, useClass: environment.useFake ? FakeGateway : PaymobGateway },
            { provide: OldAnalytics, useExisting: Analytics },
          ],
        };

        // anywhere:
        const config = inject(APP_CONFIG);   // typed as AppConfig
        const logger = inject(Logger);
      `, {
        notes: [
          [4, 'token typed: `inject(APP_CONFIG)` بيرجع `AppConfig` من غير cast.', 'A typed token: `inject(APP_CONFIG)` returns `AppConfig` without casting.'],
          [6, 'abstract class كـ token: الكود بيعتمد على abstraction مش implementation (Dependency Inversion).', 'An abstract class as token: code depends on the abstraction, not the implementation (Dependency Inversion).'],
          [12, '`useValue`: قيمة جاهزة.', '`useValue`: a ready-made value.'],
          [13, '`useFactory`: function بتحسب القيمة (وممكن تعمل `inject()` جواها).', '`useFactory`: a function that computes the value (and may call `inject()`).'],
          [14, '`useClass`: اعمل instance من class تانية.', '`useClass`: instantiate a different class.'],
          [15, '`useExisting`: alias — الاتنين tokens بيشاوروا على نفس الـ instance.', '`useExisting`: an alias — both tokens resolve to the same instance.'],
        ],
      }),
      table(
        [t('الـ provider', 'Provider'), t('امتى تستخدمه', 'When to use')],
        ['useClass', t('تبدل implementation (fake في الـ tests، gateway مختلف)', 'Swap an implementation (fakes in tests, another gateway)')],
        ['useValue', t('config ثابت، constants، mocks', 'Static config, constants, mocks')],
        ['useFactory', t('القيمة محتاجة logic أو dependencies تانية', 'The value needs logic or other dependencies')],
        ['useExisting', t('alias لـ service موجودة (migration، interface narrowing)', 'Alias an existing service (migration, interface narrowing)')],
        ['multi: true', t('كذا قيمة لنفس الـ token (زي `HTTP_INTERCEPTORS` القديم)', 'Multiple values for one token (like the old `HTTP_INTERCEPTORS`)')],
      ),
      tip(
        "ممكن تدي الـ InjectionToken factory: `new InjectionToken('WINDOW', { providedIn: 'root', factory: () => window })` — كده مش محتاج تسجله في providers خالص.",
        "You can give an InjectionToken a factory: `new InjectionToken('WINDOW', { providedIn: 'root', factory: () => window })` — then no provider registration is needed.",
      ),
    ]),
    sec('hierarchy', t('شجرة الـ Injectors', 'The injector hierarchy'), [
      p(
        "Angular مش عنده injector واحد — عنده **شجرتين**. (1) **Environment injectors**: الـ root (من `providedIn: 'root'` و `app.config.ts`)، وفوقه platform injector، وتحته injectors لكل lazy-loaded route فيها `providers`. (2) **Element (node) injectors**: كل component أو directive عنده `providers` أو `viewProviders` بيعمل injector على مستوى الـ DOM element بتاعه.",
        "Angular has not one injector but **two trees**. (1) **Environment injectors**: root (from `providedIn: 'root'` and `app.config.ts`), the platform injector above it, and child injectors for every lazily loaded route that declares `providers`. (2) **Element (node) injectors**: every component or directive with `providers` or `viewProviders` creates an injector at its DOM element.",
      ),
      diagram(
        t(
          `
          flowchart BT
            subgraph Element["Element injectors - شجرة الـ DOM"]
              Card["ProductCard"] --> List["ProductList - providers: SelectionService"]
              List --> Page["ProductsPage"]
              Page --> AppC["App"]
            end
            subgraph Env["Environment injectors"]
              Lazy["Route injector: /admin providers"] --> Root["Root: providedIn root + app.config"]
              Root --> Platform["Platform injector"]
              Platform --> Null["NullInjector: يرمي NG0201"]
            end
            AppC -- "مالقاش؟ اطلع للـ environment" --> Root
          `,
          `
          flowchart BT
            subgraph Element["Element injectors - DOM tree"]
              Card["ProductCard"] --> List["ProductList - providers: SelectionService"]
              List --> Page["ProductsPage"]
              Page --> AppC["App"]
            end
            subgraph Env["Environment injectors"]
              Lazy["Route injector: /admin providers"] --> Root["Root: providedIn root + app.config"]
              Root --> Platform["Platform injector"]
              Platform --> Null["NullInjector: throws NG0201"]
            end
            AppC -- "not found? continue in environment" --> Root
          `,
        ),
        t('الـ resolution بيبدأ من الـ element ويطلع لفوق، وبعدين يكمل في الـ environment tree', 'Resolution starts at the element, walks up the element tree, then continues in the environment tree'),
      ),
      ol_like(),
      code('typescript', `
        @Injectable()
        export class SelectionService {
          readonly selectedIds = signal(new Set<number>());
          toggle(id: number) {
            this.selectedIds.update((s) => {
              const next = new Set(s);
              next.has(id) ? next.delete(id) : next.add(id);
              return next;
            });
          }
        }

        @Component({
          selector: 'app-product-list',
          providers: [SelectionService],
          imports: [ProductRow],
          template: \`@for (p of products(); track p.id) { <app-product-row [product]="p" /> }\`,
        })
        export class ProductList { readonly products = input.required<Product[]>(); }

        @Component({ selector: 'app-product-row', template: '...' })
        export class ProductRow {
          readonly product = input.required<Product>();
          private readonly selection = inject(SelectionService);
        }
      `, {
        notes: [
          [1, 'مفيش `providedIn` — لازم حد يعمله provide صراحة.', 'No `providedIn` — someone must provide it explicitly.'],
          [15, 'كل instance من `ProductList` بياخد `SelectionService` خاص بيه. لو فيه list-ين في الصفحة كل واحدة ليها selection منفصل.', 'Every `ProductList` instance gets its own `SelectionService`. Two lists on one page have independent selections.'],
          [25, 'الـ row بيلاقي أقرب instance فوقه في الشجرة — بتاع الـ list الأب.', 'The row finds the nearest instance up the tree — its parent list\'s.'],
        ],
      }),
      table(
        [t('مكان الـ provider', 'Where provided'), t('الـ lifetime', 'Lifetime'), t('مين بيشوفه', 'Visible to')],
        [t('`providedIn: \'root\'`', '`providedIn: \'root\'`'), t('عمر التطبيق (singleton)', 'App lifetime (singleton)'), t('الكل', 'Everyone')],
        [t('route `providers`', 'Route `providers`'), t('من أول ما الـ route يتحمل', 'From when the route loads'), t('الـ route وأولاده', 'That route and its children')],
        [t('component `providers`', 'Component `providers`'), t('عمر الـ component', 'Component lifetime'), t('الـ component وأولاده (view + projected content)', 'Component and descendants (view + projected content)')],
        [t('component `viewProviders`', 'Component `viewProviders`'), t('عمر الـ component', 'Component lifetime'), t('الـ view بتاعه بس، مش الـ projected content', 'Its own view only, not projected content')],
      ),
    ]),
    sec('modifiers', t('Resolution modifiers', 'Resolution modifiers'), [
      code('typescript', `
        export class ProductRow {
          // null instead of throwing when nothing provides it
          private readonly analytics = inject(Analytics, { optional: true });
          // only look at this element's own injector
          private readonly ownCtrl = inject(NgControl, { self: true, optional: true });
          // start searching from the parent (e.g. nested menus finding the outer menu)
          private readonly parentMenu = inject(MenuComponent, { skipSelf: true, optional: true });
          // stop at the host component boundary
          private readonly form = inject(FormGroupDirective, { host: true, optional: true });

          track() { this.analytics?.event('row_viewed'); }
        }
      `, {
        notes: [
          [3, '`optional`: لو مالقاش بيرجع `null` بدل `NullInjectorError`.', '`optional`: returns `null` instead of a `NullInjectorError`.'],
          [5, '`self`: متطلعش لفوق خالص.', '`self`: never walk upwards.'],
          [7, '`skipSelf`: ابدأ من الأب — مفيد في components recursive.', '`skipSelf`: start at the parent — handy for recursive components.'],
          [9, '`host`: متعديش الـ host component.', '`host`: do not go past the host component.'],
        ],
      }),
      mistake(
        "إنك تحط `CartService` في `providers` بتاع component وهو أصلًا `providedIn: 'root'`. كده عملت نسخة **تانية** خاصة بالـ component ده — والـ header مش هيشوف المنتجات اللي اتضافت. ده من أشهر bugs الـ DI.",
        "Adding `CartService` to a component's `providers` while it is already `providedIn: 'root'`. You just created a **second** instance scoped to that component — the header will not see items added there. One of the most common DI bugs.",
      ),
      mistake(
        "Circular dependency: `AuthService` بيعمل inject لـ `ApiService` واللي بيعمل inject لـ `AuthService` → `NG0200`. الحل: اكسر الدورة بـ service تالتة أو اعكس الاعتماد.",
        "Circular dependency: `AuthService` injects `ApiService` which injects `AuthService` → `NG0200`. Break the cycle with a third service or invert the dependency.",
      ),
    ]),
    sec('practices', t('أفضل ممارسات', 'Best practices'), [
      best(
        "الـ default: `@Injectable({ providedIn: 'root' })` للـ singletons. استخدم component `providers` بس لما تكون عايز **state لكل instance** (wizard، selection، form state).",
        "Default to `@Injectable({ providedIn: 'root' })` for singletons. Use component `providers` only when you want **per-instance state** (a wizard, a selection, form state).",
      ),
      best(
        "استخدم `InjectionToken` للـ config بدل ما تعمل import لـ `environment.ts` في كل مكان — كده تقدر تبدل الـ config في الـ tests بسهولة.",
        "Use an `InjectionToken` for configuration instead of importing `environment.ts` everywhere — tests can swap config trivially.",
      ),
      best(
        "خلي الـ services مسؤولة عن domain واحد (`ProductsApi`، `CartStore`، `AuthService`)، وعرض الـ state كـ read-only signals.",
        "Keep services focused on one domain (`ProductsApi`, `CartStore`, `AuthService`) and expose state as read-only signals.",
      ),
      info(
        "الـ `@NgModule({ providers })` كان طريقة التسجيل القديمة؛ النهارده بتستخدم `app.config.ts` أو route `providers`. شوف [[angular-standalone]].",
        "`@NgModule({ providers })` was the old registration method; today you use `app.config.ts` or route `providers`. See [[angular-standalone]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Service عليها `providedIn: \'root\'` ومحدش استخدمها. إيه اللي بيحصل في الـ build؟', 'A `providedIn: \'root\'` service is never injected. What happens in the build?'),
      options: [t('بتدخل الـ bundle عادي', 'It is still bundled'), t('بتتشال بالـ tree-shaking', 'It is tree-shaken away'), t('error', 'Build error')],
      answer: 1,
      explanation: t('ده الفرق الأساسي بينها وبين التسجيل في providers array.', 'This is the key difference from listing it in a providers array.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Component عنده `providers: [CartService]` وCartService عليها `providedIn: root`. الـ child components هتاخد أنهي instance؟', 'A component has `providers: [CartService]` while CartService is `providedIn: root`. Which instance do its children get?'),
      options: [t('الـ root singleton', 'The root singleton'), t('instance جديد خاص بالـ component ده', 'A new instance scoped to that component'), t('error', 'An error')],
      answer: 1,
      explanation: t('الـ resolution بيقف عند أقرب injector فيه provider.', 'Resolution stops at the nearest injector that has a provider.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه الـ provider المناسب لتسجيل object config؟', 'Which provider suits registering a config object?'),
      options: [t('`useClass`', '`useClass`'), t('`InjectionToken` + `useValue`', '`InjectionToken` + `useValue`'), t('`useExisting`', '`useExisting`')],
      answer: 1,
      explanation: t('الـ interfaces مش موجودة وقت الـ runtime فمحتاج token حقيقي.', 'Interfaces do not exist at runtime, so you need a real token.'),
      difficulty: 'beginner',
    },
    {
      q: t('الفرق بين `providers` و `viewProviders`؟', 'The difference between `providers` and `viewProviders`?'),
      options: [
        t('`viewProviders` مش بيوصل للـ content اللي اتعمله projection بـ `ng-content`', '`viewProviders` is not visible to content projected via `ng-content`'),
        t('مفيش فرق', 'No difference'),
        t('`viewProviders` singleton', '`viewProviders` is a singleton'),
      ],
      answer: 0,
      explanation: t('مفيد لما عايز تخبي service عن الـ content اللي جاي من برا.', 'Useful for hiding a service from externally projected content.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Logger قابل للتبديل بـ InjectionToken', 'A swappable logger via InjectionToken'),
      difficulty: 'intermediate',
      requirements: [
        t('اعمل `LOG_LEVEL` token نوعه `\'debug\' | \'warn\' | \'off\'`', 'Create a `LOG_LEVEL` token typed `\'debug\' | \'warn\' | \'off\'`'),
        t('اعمل `LoggerService` بيقرا الـ level بـ `inject()` ويتجاهل الرسائل الأقل', 'Create a `LoggerService` reading the level via `inject()` and ignoring lower messages'),
        t('سجل `LOG_LEVEL` في `app.config.ts` بـ `useFactory` حسب `isDevMode()`', 'Register `LOG_LEVEL` in `app.config.ts` with `useFactory` based on `isDevMode()`'),
      ],
      hints: [t('ادي الـ token default factory عشان الـ tests متحتاجش تسجله.', 'Give the token a default factory so tests need not register it.')],
      expected: t('في dev بيطبع debug و warn، وفي production مبيطبعش حاجة.', 'In dev both debug and warn print; in production nothing prints.'),
      solution: {
        lang: 'typescript',
        code: `import { Injectable, InjectionToken, inject, isDevMode } from '@angular/core';

export type LogLevel = 'debug' | 'warn' | 'off';
export const LOG_LEVEL = new InjectionToken<LogLevel>('LOG_LEVEL', {
  providedIn: 'root',
  factory: () => 'warn',
});

const rank: Record<LogLevel, number> = { debug: 0, warn: 1, off: 2 };

@Injectable({ providedIn: 'root' })
export class LoggerService {
  private readonly level = inject(LOG_LEVEL);
  debug(msg: string) { if (rank[this.level] <= 0) console.debug(msg); }
  warn(msg: string) { if (rank[this.level] <= 1) console.warn(msg); }
}

// app.config.ts
export const appConfig = {
  providers: [{ provide: LOG_LEVEL, useFactory: (): LogLevel => (isDevMode() ? 'debug' : 'off') }],
};`,
      },
      explanation: t(
        'الـ provider في `app.config.ts` بيغلب الـ default factory بتاع الـ token لأنه في نفس الـ root injector ومتسجل صراحة.',
        'The provider in `app.config.ts` overrides the token\'s default factory because it is explicitly registered in the root injector.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ hierarchical injectors في Angular وإزاي الـ resolution بيحصل.', 'Explain Angular\'s hierarchical injectors and how resolution works.'),
      a: t(
        "فيه شجرة element injectors ماشية مع الـ DOM (من `providers`/`viewProviders` على components و directives) وشجرة environment injectors (root، lazy routes، platform). لما حد يعمل `inject(X)` Angular يبدأ من الـ element injector بتاعه ويطلع لفوق لحد الـ root component، ولو مالقاش يكمل في الـ environment injector المناسب لحد الـ root والـ platform، وأخيرًا `NullInjector` بيرمي `NG0201` إلا لو `optional`. ده بيخليك تعمل scoping: singleton للتطبيق، أو instance لكل component.",
        "There is an element-injector tree following the DOM (from `providers`/`viewProviders` on components and directives) and an environment-injector tree (root, lazy routes, platform). When something calls `inject(X)`, Angular starts at its element injector, walks up to the root component, then continues through the relevant environment injector up to root and platform; finally the `NullInjector` throws `NG0201` unless `optional`. This enables scoping: an app-wide singleton or an instance per component.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إمتى تستخدم `skipSelf`؟', 'When would you use `skipSelf`?'), t('إيه الفرق بين route providers و `providedIn: root`؟', 'How do route providers differ from `providedIn: root`?')],
      mistakes: [t('إنك تقول فيه injector واحد global.', 'Claiming there is one global injector.')],
    },
    {
      q: t('ليه `inject()` بقى مفضل عن constructor injection؟', 'Why is `inject()` preferred over constructor injection?'),
      a: t(
        "بيشتغل في functional APIs (guards, interceptors, resolvers)، بيسهل الـ inheritance (مش محتاج تعدي dependencies لـ `super`)، بيسمح تعمل reusable `injectX()` helper functions، والـ types واضحة. الـ constructor injection لسه شغال وصح بس verbose.",
        "It works in functional APIs (guards, interceptors, resolvers), simplifies inheritance (no forwarding to `super`), enables reusable `injectX()` helper functions, and types are clear. Constructor injection still works but is more verbose.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('المستخدم بيضيف منتج للـ cart والـ badge في الـ header مش بيتحدث. ممكن يكون إيه السبب؟', 'Users add products to the cart but the header badge never updates. What could be wrong?'),
      a: t(
        "أشهر سبب: الـ `CartService` متسجل في `providers` بتاع component أو route تاني، فبقى فيه instance-ين. اتأكد إنه `providedIn: 'root'` بس ومش متكرر. أسباب تانية: الـ state مش signal/Observable (قيمة عادية فالـ OnPush header مش بيعرف)، أو mutation للـ array من غير reference جديدة.",
        "Most likely `CartService` is also listed in some component or route `providers`, creating two instances. Ensure it is only `providedIn: 'root'`. Other causes: state is a plain field rather than a signal/Observable (so an OnPush header never learns), or the array is mutated without a new reference.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['angular-component-communication', 'angular-standalone', 'angular-state-management', 'angular-testing', 'patterns'],
  realWorld: [
    t('`AuthService` و `CartService` كـ singletons في أي متجر.', '`AuthService` and `CartService` as singletons in any store.'),
    t('Payment gateway abstract class ومعاه Paymob أو Stripe implementation بتتبدل بـ `useClass`.', 'An abstract payment gateway with Paymob or Stripe implementations swapped via `useClass`.'),
    t('Wizard متعدد الخطوات بيعمل `providers: [WizardState]` على الـ container عشان كل wizard ليه state منفصل.', 'Multi-step wizards provide `WizardState` on the container so each wizard has isolated state.'),
  ],
};

function ol_like() {
  return p(
    "يعني لو `ProductRow` طلب `SelectionService`: Angular يدور في injector الـ row → الـ list (لقاه!) ويقف. لو طلب `CartService`: يطلع لحد `App` مايلاقيش، يروح للـ root environment injector ويلاقيه هناك.",
    "So if `ProductRow` asks for `SelectionService`: Angular checks the row's injector → the list's (found!) and stops. If it asks for `CartService`: it walks up to `App`, finds nothing, moves to the root environment injector and finds it there.",
  );
}

export default lesson;
