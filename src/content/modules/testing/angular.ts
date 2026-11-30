import { t, p, ul, code, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-angular',
  title: t('اختبار Angular: TestBed و Vitest و HttpTestingController', 'Testing Angular: TestBed, Vitest and HttpTestingController'),
  summary: t(
    'اختبار Angular الحديث: Vitest كـ default runner في Angular 21، الـ TestBed للـ standalone components، الـ signals والـ inputs، اختبار الـ services بالـ HttpTestingController، الـ zoneless change detection، الـ router والـ guards، و Angular Testing Library.',
    'Modern Angular testing: Vitest as the default runner in Angular 21, TestBed for standalone components, signals and inputs, testing services with HttpTestingController, zoneless change detection, the router and guards, and Angular Testing Library.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('اختبار الـ Frontend', 'Frontend Testing'),
  prerequisites: ['testing-unit-vitest', 'testing-test-doubles'],
  objectives: [
    t('تعرف وضع الـ test runners في Angular 20+ (Karma deprecated و Vitest)', 'Know the state of test runners in Angular 20+ (Karma deprecated, Vitest)'),
    t('تختبر standalone component بالـ TestBed وتتعامل مع الـ signal inputs', 'Test a standalone component with TestBed, including signal inputs'),
    t('تختبر service بيستخدم `HttpClient` بالـ `HttpTestingController`', 'Test an `HttpClient` service with `HttpTestingController`'),
    t('تختبر functional guards والـ router', 'Test functional guards and the router'),
    t('تكتب tests مستقرة في zoneless apps', 'Write stable tests in zoneless apps'),
  ],
  sections: [
    sec('runners', t('الـ Runners في Angular الحديث', 'Runners in modern Angular'), [
      table(
        [t('الإصدار', 'Version'), t('الوضع', 'State')],
        ['Angular ≤ 19', t('Karma + Jasmine هو الـ default في `ng new`', 'Karma + Jasmine is the `ng new` default')],
        ['Angular 20', t('Karma رسمياً deprecated؛ Vitest و Jest experimental builders', 'Karma officially deprecated; experimental Vitest and Jest builders')],
        ['Angular 21', t('**Vitest هو الـ default** للمشاريع الجديدة بالـ builder `@angular/build:unit-test`', '**Vitest is the default** for new projects via the `@angular/build:unit-test` builder')],
      ),
      version(
        "Angular 21+: `ng test` بيشغل Vitest في jsdom by default، وتقدر تفعّل browser mode بـ Playwright. الـ `TestBed` نفسه ماتغيرش — الـ tests بتاعتك بتستخدم `describe/it/expect` و `vi.fn()` بدل `jasmine.createSpy`. للمشاريع القديمة في schematic: `ng g @schematics/angular:refactor-jasmine-vitest`.",
        "Angular 21+: `ng test` runs Vitest in jsdom by default, with optional browser mode via Playwright. `TestBed` itself is unchanged — your tests use `describe/it/expect` and `vi.fn()` instead of `jasmine.createSpy`. For older projects there is a schematic: `ng g @schematics/angular:refactor-jasmine-vitest`.",
      ),
      code('json', `
        // angular.json (Angular 21)
        "test": {
          "builder": "@angular/build:unit-test",
          "options": { "runner": "vitest", "tsConfig": "tsconfig.spec.json", "coverage": true }
        }
      `),
    ]),
    sec('component', t('اختبار Standalone Component', 'Testing a standalone component'), [
      code('typescript', `
        @Component({
          selector: 'app-product-card',
          template: \`
            <h3>{{ product().name }}</h3>
            <p class="price">{{ product().price | currency: 'EGP' }}</p>
            @if (product().stock === 0) { <span role="status">Out of stock</span> }
            <button (click)="added.emit(product().id)" [disabled]="product().stock === 0">Add to cart</button>
          \`,
          imports: [CurrencyPipe],
        })
        export class ProductCard {
          product = input.required<Product>();
          added = output<number>();
        }
      `),
      code('typescript', `
        import { ComponentFixture, TestBed } from '@angular/core/testing';

        describe('ProductCard', () => {
          let fixture: ComponentFixture<ProductCard>;
          let el: HTMLElement;

          beforeEach(async () => {
            await TestBed.configureTestingModule({ imports: [ProductCard] }).compileComponents();
            fixture = TestBed.createComponent(ProductCard);
            el = fixture.nativeElement;
          });

          it('renders the product and emits on click', async () => {
            fixture.componentRef.setInput('product', { id: 7, name: 'Ful Medames', price: 25, stock: 3 });
            await fixture.whenStable();

            expect(el.querySelector('h3')?.textContent).toContain('Ful Medames');
            const spy = vi.fn();
            fixture.componentInstance.added.subscribe(spy);
            el.querySelector('button')!.click();
            expect(spy).toHaveBeenCalledWith(7);
          });

          it('disables the button when out of stock', async () => {
            fixture.componentRef.setInput('product', { id: 8, name: 'Taameya', price: 5, stock: 0 });
            await fixture.whenStable();
            expect(el.querySelector('button')!.disabled).toBe(true);
            expect(el.querySelector('[role=status]')?.textContent).toContain('Out of stock');
          });
        });
      `, {
        notes: [
          [8, 'الـ standalone component بيتحط في `imports` مش `declarations`.', 'A standalone component goes in `imports`, not `declarations`.'],
          [14, '`setInput` هي الطريقة الصح لـ signal inputs (`input()`) — ماتقدرش تعمل assign مباشرة.', '`setInput` is the correct way to set signal inputs (`input()`) — you cannot assign them directly.'],
          [15, '`whenStable()` بدل `detectChanges()` — بيشتغل صح في الـ zoneless apps وبيستنى الـ change detection المجدول.', '`whenStable()` rather than `detectChanges()` — it works correctly in zoneless apps and awaits scheduled change detection.'],
        ],
      }),
      tip(
        "**Angular Testing Library** (`@testing-library/angular`) بيديك نفس الـ API بتاع React: `await render(ProductCard, { inputs: { product } })` و `screen.getByRole('button', { name: /add to cart/i })`. بيقلل الـ boilerplate ويشجع تختبر زي اليوزر (شوف [[testing-react]]).",
        "**Angular Testing Library** (`@testing-library/angular`) offers the same API as React: `await render(ProductCard, { inputs: { product } })` and `screen.getByRole('button', { name: /add to cart/i })`. Less boilerplate, and it encourages user-centric tests (see [[testing-react]]).",
      ),
    ]),
    sec('zoneless', t('الـ Zoneless والـ Signals', 'Zoneless and signals'), [
      p(
        "في Angular 20+ الـ zoneless change detection بقى stable، وفي Angular 21 بقى الـ default للمشاريع الجديدة. في الـ tests ده معناه: مفيش Zone.js بيعمل change detection أوتوماتيك بعد كل event. الـ signals بتعمل schedule لـ change detection، فالطريقة الصح دايماً `await fixture.whenStable()` بعد أي تغيير.",
        "In Angular 20+ zoneless change detection is stable, and in Angular 21 it is the default for new projects. In tests this means no Zone.js triggering change detection after every event. Signals schedule change detection, so the correct approach is always `await fixture.whenStable()` after any change.",
      ),
      code('typescript', `
        // For an older zone-based app, opt into zoneless in tests to match production later
        TestBed.configureTestingModule({
          imports: [Counter],
          providers: [provideZonelessChangeDetection()],
        });

        it('increments', async () => {
          const fixture = TestBed.createComponent(Counter);
          await fixture.whenStable();
          fixture.nativeElement.querySelector('button').click();
          await fixture.whenStable();
          expect(fixture.nativeElement.querySelector('output').textContent).toBe('1');
        });
      `),
      warn(
        "`fakeAsync` و `tick` معتمدين على Zone.js. في zoneless + Vitest استخدم `vi.useFakeTimers()` و `await vi.advanceTimersByTimeAsync(ms)` بدلهم.",
        "`fakeAsync` and `tick` depend on Zone.js. In zoneless + Vitest use `vi.useFakeTimers()` and `await vi.advanceTimersByTimeAsync(ms)` instead.",
      ),
    ]),
    sec('http', t('اختبار الـ Services بـ HttpTestingController', 'Testing services with HttpTestingController'), [
      code('typescript', `
        @Injectable({ providedIn: 'root' })
        export class OrdersApi {
          private http = inject(HttpClient);
          list(page = 1) {
            return this.http.get<Page<Order>>('/api/orders', { params: { page } });
          }
        }

        // orders-api.spec.ts
        import { provideHttpClient } from '@angular/common/http';
        import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
        import { firstValueFrom } from 'rxjs';

        describe('OrdersApi', () => {
          let api: OrdersApi;
          let http: HttpTestingController;

          beforeEach(() => {
            TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
            api = TestBed.inject(OrdersApi);
            http = TestBed.inject(HttpTestingController);
          });
          afterEach(() => http.verify());

          it('requests the right page', async () => {
            const promise = firstValueFrom(api.list(2));
            const req = http.expectOne((r) => r.url === '/api/orders' && r.params.get('page') === '2');
            expect(req.request.method).toBe('GET');
            req.flush({ data: [{ id: 1 }], meta: { page: 2 } });
            expect((await promise).meta.page).toBe(2);
          });

          it('surfaces 500 errors', async () => {
            const promise = firstValueFrom(api.list());
            http.expectOne('/api/orders?page=1').flush({ title: 'Boom' }, { status: 500, statusText: 'Server Error' });
            await expect(promise).rejects.toMatchObject({ status: 500 });
          });
        });
      `, {
        notes: [
          [19, 'الترتيب مهم: `provideHttpClient()` الأول وبعده `provideHttpClientTesting()`. الـ `HttpClientTestingModule` القديم deprecated.', 'Order matters: `provideHttpClient()` first, then `provideHttpClientTesting()`. The old `HttpClientTestingModule` is deprecated.'],
          [23, '`verify()` بيفشل الـ test لو في request ماتوقعتوش أو request لسه معلق.', '`verify()` fails the test if there is an unexpected or still-pending request.'],
          [29, '`flush` بيرد على الـ request بالـ body ده بشكل synchronous.', '`flush` answers the request synchronously with that body.'],
        ],
      }),
      tip(
        "عندك interceptors (auth token، error handling)؟ اختبرهم بنفس الطريقة: `provideHttpClient(withInterceptors([authInterceptor]))` و `expectOne(...).request.headers.get('Authorization')`.",
        "Have interceptors (auth token, error handling)? Test them the same way: `provideHttpClient(withInterceptors([authInterceptor]))` and `expectOne(...).request.headers.get('Authorization')`.",
      ),
    ]),
    sec('di-router', t('الـ DI Mocks والـ Router والـ Guards', 'DI mocks, the router and guards'), [
      code('typescript', `
        // Replace a dependency with a fake via DI
        const auth = { isLoggedIn: signal(false), permissions: signal<string[]>([]) };
        TestBed.configureTestingModule({ providers: [{ provide: AuthStore, useValue: auth }] });

        // Functional guard: run it inside the injection context
        it('redirects anonymous users to /login', () => {
          const result = TestBed.runInInjectionContext(() => authGuard({} as any, { url: '/orders' } as any));
          expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Forders');
        });

        // Full routing with RouterTestingHarness
        it('navigates to the order details page', async () => {
          TestBed.configureTestingModule({ providers: [provideRouter(routes), { provide: AuthStore, useValue: { ...auth, isLoggedIn: signal(true) } }] });
          const harness = await RouterTestingHarness.create();
          const page = await harness.navigateByUrl('/orders/42', OrderDetailsPage);
          expect(page.id()).toBe('42');
        });
      `, {
        notes: [
          [7, 'الـ functional guards بتستخدم `inject()`، فلازم تتنادى جوه injection context.', 'Functional guards use `inject()`, so they must run inside an injection context.'],
          [15, '`RouterTestingHarness` بيغني عن `RouterTestingModule` (deprecated).', '`RouterTestingHarness` replaces the deprecated `RouterTestingModule`.'],
        ],
      }),
      ul(
        ["**Component harnesses** (`@angular/cdk/testing`) لـ Angular Material: `loader.getHarness(MatButtonHarness.with({ text: 'Save' }))` بدل ما تدور على CSS classes داخلية.", "**Component harnesses** (`@angular/cdk/testing`) for Angular Material: `loader.getHarness(MatButtonHarness.with({ text: 'Save' }))` instead of chasing internal CSS classes."],
        ["الـ pure services والـ pipes والـ utility functions مش محتاجين TestBed خالص — `new PricePipe().transform(...)` أسرع وأبسط.", "Pure services, pipes and utility functions need no TestBed at all — `new PricePipe().transform(...)` is faster and simpler."],
      ),
      mistake(
        "تعمل `NO_ERRORS_SCHEMA` عشان تسكّت errors الـ child components. كده لو template فيه typo في اسم input أو component مش هتعرف. الأحسن تعمل override للـ imports بـ stub component.",
        "Using `NO_ERRORS_SCHEMA` to silence child-component errors. Now typos in input or component names go unnoticed. Prefer overriding imports with a stub component.",
      ),
      best(
        "اختبر الـ components من الـ DOM (الـ text، الـ buttons، الـ roles) مش من `componentInstance.someProperty`. وخلي الـ business logic في services أو functions عشان تتختبر من غير TestBed.",
        "Test components through the DOM (text, buttons, roles), not via `componentInstance.someProperty`. Keep business logic in services or functions so it can be tested without TestBed.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إزاي تدي قيمة لـ signal input (`input.required()`) في الـ test؟', 'How do you set a signal input (`input.required()`) in a test?'),
      options: [
        t('`component.product = x`', '`component.product = x`'),
        t('`fixture.componentRef.setInput(\'product\', x)`', '`fixture.componentRef.setInput(\'product\', x)`'),
        t('`component.product.set(x)`', '`component.product.set(x)`'),
        t('مستحيل', 'Impossible'),
      ],
      answer: 1,
      explanation: t('الـ input signals read-only من جوه الـ component.', 'Input signals are read-only from inside the component.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ default test runner في مشروع Angular 21 جديد؟', 'The default test runner in a new Angular 21 project?'),
      options: ['Karma', 'Jest', 'Vitest', 'Protractor'],
      answer: 2,
      explanation: t('Karma بقى deprecated في 20 و Vitest بقى default في 21.', 'Karma was deprecated in 20 and Vitest became the default in 21.'),
      difficulty: 'beginner',
    },
    {
      q: t('`http.verify()` في `afterEach` بيعمل إيه؟', 'What does `http.verify()` in `afterEach` do?'),
      options: [
        t('بيبعت الـ requests', 'Sends the requests'),
        t('بيفشل لو في requests مش متوقعة أو لسه معلقة', 'Fails if there are unexpected or pending requests'),
        t('بيعمل reset للـ cache', 'Resets the cache'),
        t('بيتأكد من الـ SSL', 'Checks SSL'),
      ],
      answer: 1,
      explanation: t('بيضمن إن الـ service مابيعملش calls زيادة.', 'It ensures the service makes no extra calls.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اختبر auth interceptor', 'Test an auth interceptor'),
      difficulty: 'intermediate',
      requirements: [
        t('functional interceptor بيضيف `Authorization: Bearer <token>` للـ requests اللي رايحة لـ `/api` بس.', 'A functional interceptor adding `Authorization: Bearer <token>` only to requests going to `/api`.'),
        t('لو الـ response 401 بيعمل `auth.logout()`.', 'On a 401 response it calls `auth.logout()`.'),
        t('اكتب 3 tests.', 'Write 3 tests.'),
      ],
      hints: [t('`provideHttpClient(withInterceptors([authInterceptor]))`.', '`provideHttpClient(withInterceptors([authInterceptor]))`.')],
      solution: {
        lang: 'typescript',
        code: `describe('authInterceptor', () => {
  let http: HttpClient, ctrl: HttpTestingController;
  const auth = { token: signal('abc'), logout: vi.fn() };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthStore, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    auth.logout.mockReset();
  });
  afterEach(() => ctrl.verify());

  it('adds the bearer token for /api', () => {
    http.get('/api/me').subscribe();
    expect(ctrl.expectOne('/api/me').request.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('does not leak the token to other hosts', () => {
    http.get('https://cdn.example.com/a.json').subscribe();
    expect(ctrl.expectOne('https://cdn.example.com/a.json').request.headers.has('Authorization')).toBe(false);
  });

  it('logs out on 401', () => {
    http.get('/api/me').subscribe({ error: () => {} });
    ctrl.expectOne('/api/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.logout).toHaveBeenCalledOnce();
  });
});`,
      },
      explanation: t('التاني أهم test أمنياً: الـ token مايروحش لـ third-party hosts.', 'The second test matters most for security: the token never goes to third-party hosts.'),
    },
  ],
  interview: [
    {
      q: t('إيه اللي اتغير في الـ testing في Angular الحديث؟', 'What changed in testing with modern Angular?'),
      a: t(
        "Karma اتعمله deprecate و Vitest بقى الـ default في Angular 21. الـ standalone components بتتحط في `imports`. الـ signal inputs بتتظبط بـ `setInput`. الـ zoneless بيخلي `whenStable()` هو الطريقة الصح بدل `detectChanges` و `fakeAsync`. الـ HTTP بـ `provideHttpClientTesting()`، والـ router بـ `RouterTestingHarness`، والـ guards الـ functional بـ `runInInjectionContext`.",
        "Karma is deprecated and Vitest is the default in Angular 21. Standalone components go in `imports`. Signal inputs are set with `setInput`. Zoneless makes `whenStable()` the right approach instead of `detectChanges` and `fakeAsync`. HTTP uses `provideHttpClientTesting()`, the router uses `RouterTestingHarness`, and functional guards run via `runInInjectionContext`.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['testing-unit-vitest', 'testing-react', 'testing-e2e-playwright', 'angular', 'api-design-angular-express-nestjs'],
  realWorld: [
    t('فريق Angular نقل الـ test suites الداخلية بتاعته لـ Vitest قبل ما يخليه default.', 'The Angular team migrated internal suites to Vitest before making it the default.'),
    t('الـ Angular Material نفسه بيستخدم component harnesses في الـ tests بتاعته.', 'Angular Material itself uses component harnesses in its own tests.'),
  ],
};
export default lesson;
