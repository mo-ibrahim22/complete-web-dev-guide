import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-http',
  title: t('الـ HttpClient و httpResource والتعامل مع الـ API', 'HttpClient, httpResource and Talking to APIs'),
  summary: t(
    'إزاي تكلم الـ backend من Angular: إعداد `provideHttpClient`، طلبات typed، params و headers، الـ errors، رفع الملفات بالـ progress، `httpResource` للقراءة، وطبقة API service نضيفة.',
    'How to talk to the backend from Angular: configuring `provideHttpClient`, typed requests, params and headers, errors, file upload with progress, `httpResource` for reads, and a clean API service layer.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-services-di', 'angular-rxjs-flattening', 'angular-rxjs-errors'],
  objectives: [
    t('تجهّز `HttpClient` بـ `provideHttpClient(withFetch())`', 'Configure `HttpClient` with `provideHttpClient(withFetch())`'),
    t('تبعت GET/POST/PUT/DELETE typed مع `HttpParams` و headers', 'Send typed GET/POST/PUT/DELETE requests with `HttpParams` and headers'),
    t('تتعامل مع `HttpErrorResponse` وتفرّق بين أنواع الـ errors', 'Handle `HttpErrorResponse` and distinguish error types'),
    t('تستخدم `httpResource` للقراءة المعتمدة على signals', 'Use `httpResource` for signal-driven reads'),
    t('تنظّم الطلبات في API services وتختار الـ flattening operator الصح للـ mutations', 'Organize requests into API services and pick the right flattening operator for mutations'),
  ],
  sections: [
    sec('setup', t('الإعداد: provideHttpClient', 'Setup: provideHttpClient'), [
      p(
        "`HttpClient` هو الـ service الرسمي للـ HTTP في Angular. بيرجّع **Observables باردة (cold)**: الطلب مش بيتبعت غير لما حد يعمل subscribe، وكل subscribe = طلب جديد. وبيعمل parse للـ JSON أوتوماتيك، وبيدعم interceptors، والـ testing بتاعه سهل.",
        "`HttpClient` is Angular's official HTTP service. It returns **cold Observables**: the request is not sent until someone subscribes, and every subscription is a new request. It parses JSON automatically, supports interceptors, and is easy to test.",
      ),
      code('typescript', `
        // app.config.ts
        import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';

        export const appConfig: ApplicationConfig = {
          providers: [
            provideHttpClient(
              withFetch(),                                  // use fetch() instead of XMLHttpRequest
              withInterceptors([authInterceptor, errorInterceptor]),
            ),
          ],
        };
      `, {
        notes: [
          [7, '`withFetch` مستحسن جدًا مع SSR، وفي Angular الحديث هو الـ default الموصى بيه.', '`withFetch` is strongly recommended with SSR and is the recommended default in modern Angular.'],
          [8, 'الـ interceptors هنشرحها بالتفصيل في [[angular-http-interceptors]].', 'Interceptors are covered in detail in [[angular-http-interceptors]].'],
        ],
      }),
      version(
        "`HttpClientModule` بقى deprecated من Angular 18 لصالح `provideHttpClient()`. ولو بتستخدم `withFetch()` خلي بالك إن الـ upload progress events مش مدعومة مع fetch (لسه محتاج XHR للـ upload progress).",
        "`HttpClientModule` is deprecated since Angular 18 in favor of `provideHttpClient()`. With `withFetch()`, note that upload progress events are not supported by fetch (you still need XHR for upload progress).",
      ),
      diagram(
        t(
          `
          flowchart LR
            C["Component"] --> S["ProductsApi service"]
            S --> H["HttpClient"]
            H --> I1["Interceptor: auth"]
            I1 --> I2["Interceptor: errors"]
            I2 --> B["HttpBackend: fetch أو XHR"]
            B --> API["الـ Backend API"]
          `,
          `
          flowchart LR
            C["Component"] --> S["ProductsApi service"]
            S --> H["HttpClient"]
            H --> I1["Interceptor: auth"]
            I1 --> I2["Interceptor: errors"]
            I2 --> B["HttpBackend: fetch or XHR"]
            B --> API["Backend API"]
          `,
        ),
        t('رحلة الطلب من الـ component للسيرفر', 'A request\'s journey from component to server'),
      ),
    ]),
    sec('requests', t('طلبات typed و API service', 'Typed requests and an API service'), [
      p(
        "القاعدة الذهبية: الـ components ما تكلمش `HttpClient` مباشرة. اعمل service لكل resource (`ProductsApi`) فيه الـ URLs والـ types، والـ component يتكلم معاه. كده لو الـ endpoint اتغير بتعدّل في مكان واحد، والـ testing أسهل.",
        "Golden rule: components do not call `HttpClient` directly. Create one service per resource (`ProductsApi`) holding the URLs and types, and let components talk to it. When an endpoint changes you edit one place, and testing gets easier.",
      ),
      code('typescript', `
        export interface Product { id: string; name: string; price: number; categoryId: string }
        export interface Page<T> { items: T[]; total: number; page: number }
        export interface ProductQuery { q?: string; category?: string; page?: number; sort?: 'price' | 'name' }

        @Injectable({ providedIn: 'root' })
        export class ProductsApi {
          private readonly http = inject(HttpClient);
          private readonly base = \`\${inject(API_URL)}/products\`;

          list(query: ProductQuery): Observable<Page<Product>> {
            let params = new HttpParams();
            for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== '') params = params.set(k, v);
            return this.http.get<Page<Product>>(this.base, { params });
          }

          getById(id: string) { return this.http.get<Product>(\`\${this.base}/\${id}\`); }
          create(body: Omit<Product, 'id'>) { return this.http.post<Product>(this.base, body); }
          update(id: string, body: Partial<Product>) { return this.http.patch<Product>(\`\${this.base}/\${id}\`, body); }
          remove(id: string) { return this.http.delete<void>(\`\${this.base}/\${id}\`); }

          exportCsv() {
            return this.http.get(\`\${this.base}/export\`, { responseType: 'blob', observe: 'response' });
          }
        }
      `, {
        notes: [
          [8, '`API_URL` هنا `InjectionToken<string>` — ما تحطش الـ URL hardcoded.', '`API_URL` is an `InjectionToken<string>` — never hardcode the base URL.'],
          [12, '`HttpParams` immutable: `set` بيرجع object جديد، لازم تعيد الـ assignment.', '`HttpParams` is immutable: `set` returns a new object, so reassign it.'],
          [13, 'الـ generic `<Page<Product>>` ده **type assertion** مش validation — السيرفر ممكن يرجّع أي حاجة.', 'The `<Page<Product>>` generic is a **type assertion**, not validation — the server can return anything.'],
          [22, '`observe: \'response\'` بيرجعلك `HttpResponse` كامل بالـ headers (مثلًا اسم الملف من Content-Disposition).', '`observe: \'response\'` returns the full `HttpResponse` with headers (e.g. the filename from Content-Disposition).'],
        ],
      }),
      warn(
        "الـ generic في `http.get<User>()` مش بيعمل أي check وقت الـ runtime. لو الـ API بيرجّع `user_name` بدل `name` الـ TypeScript مش هيعرف. لو الـ API مش تحت سيطرتك، اعمل validation بـ zod أو mapper function.",
        "The generic in `http.get<User>()` performs no runtime check. If the API returns `user_name` instead of `name`, TypeScript will not know. If you do not control the API, validate with zod or a mapper function.",
      ),
      table(
        [t('الخيار', 'Option'), t('القيم', 'Values'), t('الفايدة', 'Purpose')],
        ['observe', "'body' | 'response' | 'events'", t('الـ body بس، الـ response كامل، أو كل الأحداث (progress)', 'Body only, full response, or all events (progress)')],
        ['responseType', "'json' | 'text' | 'blob' | 'arraybuffer'", t('نوع الـ parsing', 'How the body is parsed')],
        ['params', 'HttpParams | Record', t('query string', 'Query string')],
        ['headers', 'HttpHeaders | Record', t('headers إضافية للطلب ده', 'Extra headers for this request')],
        ['context', 'HttpContext', t('metadata للـ interceptors (مثلًا skip auth)', 'Metadata for interceptors (e.g. skip auth)')],
      ),
    ]),
    sec('consume', t('استهلاك الطلبات في الـ component', 'Consuming requests in a component'), [
      p(
        "فيه 3 طرق حسب الحالة: **القراءة** المعتمدة على state → `httpResource` أو `rxResource`. **Streams** معقدة (search) → RxJS ثم `toSignal`. **الـ mutations** (save/delete) → subscribe مع الـ flattening operator المناسب.",
        "There are 3 approaches depending on the case: **reads** driven by state → `httpResource` or `rxResource`. Complex **streams** (search) → RxJS then `toSignal`. **Mutations** (save/delete) → subscribe with the right flattening operator.",
      ),
      version(
        "`httpResource` اتضاف في Angular 19.2 كـ experimental وبقى أنضج في Angular 20. بيبني فوق `HttpClient` فالـ interceptors بتشتغل معاه عادي.",
        "`httpResource` was added in Angular 19.2 as experimental and matured in Angular 20. It is built on `HttpClient`, so interceptors apply as usual.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-product-list',
          template: \`
            <input [value]="q()" (input)="q.set($any($event.target).value)" placeholder="Search" />
            @if (products.isLoading()) { <app-skeleton-list /> }
            @if (products.error()) { <app-error (retry)="products.reload()" /> }
            @for (p of products.value()?.items ?? []; track p.id) {
              <app-product-card [product]="p" (delete)="remove(p.id)" />
            }
          \`,
        })
        export class ProductListPage {
          readonly q = signal('');
          readonly page = signal(1);

          readonly products = httpResource<Page<Product>>(() => ({
            url: '/api/products',
            params: { q: this.q(), page: this.page() },
          }));

          private readonly api = inject(ProductsApi);
          private readonly toast = inject(ToastService);

          remove(id: string) {
            this.api.remove(id).subscribe({
              next: () => this.products.reload(),
              error: () => this.toast.error('Could not delete the product'),
            });
          }
        }
      `, {
        notes: [
          [17, 'الـ function بتتقرا كـ computed: لما `q` أو `page` يتغيروا بيتبعت طلب جديد ويتلغى القديم.', 'The function is tracked like a computed: when `q` or `page` change a new request is sent and the old one cancelled.'],
          [26, 'الـ HTTP Observable بيعمل complete بعد response واحد، فالـ subscribe هنا مش هيعمل memory leak.', 'An HTTP Observable completes after one response, so this subscribe does not leak.'],
        ],
      }),
      info(
        "`httpResource` مناسب للـ **قراءة** بس. ما تستخدمهوش في POST/DELETE لأنه بيتبعت أوتوماتيك كل ما الـ params تتغير — الـ mutation لازم تتبعت بقرار صريح من المستخدم.",
        "`httpResource` is meant for **reads** only. Do not use it for POST/DELETE because it fires automatically whenever params change — a mutation must be an explicit user action.",
      ),
      table(
        [t('السيناريو', 'Scenario'), t('الأداة', 'Tool'), t('ليه', 'Why')],
        [t('تفاصيل منتج حسب الـ id', 'Product details by id'), 'httpResource / rxResource', t('بيعيد الطلب ويلغي القديم لوحده', 'Refetches and cancels stale requests itself')],
        [t('Typeahead بـ debounce', 'Debounced typeahead'), 'toObservable + debounceTime + switchMap', t('محتاج وقت و cancellation', 'Needs time and cancellation')],
        [t('زرار Save', 'Save button'), 'exhaustMap / subscribe', t('تمنع الضغط المكرر', 'Prevents double submits')],
        [t('حفظ تلقائي لكل تعديل', 'Autosave on each change'), 'concatMap', t('ترتيب الحفظ مهم', 'Save order matters')],
        [t('رفع ملفات متعددة', 'Uploading many files'), 'mergeMap(fn, 3)', t('توازي محدود', 'Bounded parallelism')],
      ),
      tip(
        "راجع [[angular-rxjs-flattening]] عشان تفهم الفرق بين switchMap و exhaustMap و concatMap — اختيار الغلط هنا بيعمل bugs زي ترتيب حفظ خاطئ أو طلبات مكررة.",
        "Review [[angular-rxjs-flattening]] to understand switchMap vs exhaustMap vs concatMap — picking the wrong one causes bugs like out-of-order saves or duplicate requests.",
      ),
    ]),
    sec('errors', t('التعامل مع الـ errors', 'Handling errors'), [
      p(
        "أي response برّه 2xx أو مشكلة network بتوصلك كـ `HttpErrorResponse`. الـ `status` بيقولك النوع: `0` يعني الطلب ما وصلش أصلًا (offline، CORS، DNS)، `4xx` غلطة من العميل، `5xx` السيرفر وقع.",
        "Any non-2xx response or network failure arrives as an `HttpErrorResponse`. Its `status` tells you the kind: `0` means the request never reached the server (offline, CORS, DNS), `4xx` is a client error, `5xx` means the server failed.",
      ),
      code('typescript', `
        save(form: ProductForm) {
          return this.api.create(form).pipe(
            retry({ count: 2, delay: (err: HttpErrorResponse, i) =>
              err.status === 0 || err.status >= 500 ? timer(500 * 2 ** i) : throwError(() => err) }),
            catchError((err: HttpErrorResponse) => {
              if (err.status === 422) {
                // Laravel/Nest-style validation errors -> show on the form
                return throwError(() => new ValidationError(err.error.errors));
              }
              if (err.status === 409) return throwError(() => new ConflictError('Name already exists'));
              return throwError(() => err);
            }),
          );
        }
      `, {
        notes: [
          [3, 'بنعيد المحاولة بس للـ network و 5xx، بـ exponential backoff. ما تعيدش 4xx أبدًا.', 'Retry only network and 5xx errors with exponential backoff. Never retry 4xx.'],
          [4, 'خلي بالك: retry لطلب POST ممكن ينشئ نسختين لو السيرفر مش idempotent — استخدم Idempotency-Key.', 'Careful: retrying a POST can create duplicates if the server is not idempotent — use an Idempotency-Key.'],
          [8, '`err.error` فيه الـ body اللي السيرفر رجّعه (مثلًا `{ errors: { name: [...] } }`).', '`err.error` holds the body the server returned (e.g. `{ errors: { name: [...] } }`).'],
        ],
      }),
      table(
        ['status', t('المعنى', 'Meaning'), t('رد الفعل في الـ UI', 'UI reaction')],
        ['0', t('مفيش اتصال / CORS', 'No connection / CORS'), t('"تأكد من الإنترنت" + retry', '"Check your connection" + retry')],
        ['401', t('مش مسجل أو التوكن انتهى', 'Not authenticated or token expired'), t('refresh token أو redirect للـ login (interceptor)', 'Refresh token or redirect to login (interceptor)')],
        ['403', t('مالكش صلاحية', 'Forbidden'), t('رسالة واضحة، من غير retry', 'Clear message, no retry')],
        ['404', t('مش موجود', 'Not found'), t('صفحة not found', 'Not-found page')],
        ['422 / 400', t('validation', 'Validation'), t('اعرض الأخطاء جنب الحقول', 'Show errors next to the fields')],
        ['5xx', t('السيرفر وقع', 'Server failure'), t('retry محدود + toast عام', 'Limited retry + generic toast')],
      ),
      best(
        "قسّم المسؤولية: الـ interceptor يتعامل مع الحاجات العامة (401، logging، toast للـ 5xx)، والـ component يتعامل مع الحاجات الخاصة بيه (422 على الفورم، 409 conflict).",
        "Split responsibility: the interceptor handles global concerns (401, logging, a toast for 5xx), and the component handles its specific cases (422 on the form, 409 conflict).",
      ),
    ]),
    sec('upload', t('رفع الملفات والـ progress', 'File upload and progress'), [
      code('typescript', `
        upload(file: File): Observable<number | 'done'> {
          const body = new FormData();
          body.append('file', file);
          return this.http.post('/api/files', body, { reportProgress: true, observe: 'events' }).pipe(
            map((event) => {
              if (event.type === HttpEventType.UploadProgress && event.total) {
                return Math.round((100 * event.loaded) / event.total);
              }
              return event.type === HttpEventType.Response ? 'done' as const : 0;
            }),
          );
        }
      `, {
        notes: [
          [3, 'ما تحطش `Content-Type` بإيدك مع FormData — المتصفح بيحط الـ boundary لوحده.', 'Never set `Content-Type` manually with FormData — the browser adds the boundary itself.'],
          [4, '`observe: \'events\'` + `reportProgress` بيطلّع progress events (محتاج XHR backend مش `withFetch`).', '`observe: \'events\'` + `reportProgress` emit progress events (requires the XHR backend, not `withFetch`).'],
        ],
      }),
      p(
        "ولإلغاء الرفع: لأن الطلب Observable، مجرد `unsubscribe()` (أو `switchMap` لملف جديد، أو `takeUntilDestroyed`) بيعمل abort للطلب فعلًا على مستوى الـ network.",
        "To cancel an upload: because the request is an Observable, simply `unsubscribe()` (or `switchMap` to a new file, or `takeUntilDestroyed`) actually aborts the request at the network level.",
      ),
    ]),
    sec('mistakes', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "تعمل `this.http.get(url)` ومش بتعمل subscribe وتستغرب إن مفيش طلب في Network tab. الـ HttpClient Observable بارد — مفيش subscribe يعني مفيش طلب.",
        "Calling `this.http.get(url)` without subscribing and wondering why nothing appears in the Network tab. HttpClient Observables are cold — no subscription means no request.",
      ),
      mistake(
        "تستخدم `obs$ | async` مرتين في نفس الـ template لنفس الـ HTTP Observable — كده بيتبعت طلبين. اعمل `toSignal` مرة أو `@let data = obs$ | async`.",
        "Using `obs$ | async` twice in the same template for the same HTTP Observable — that sends two requests. Use `toSignal` once or `@let data = obs$ | async`.",
      ),
      mistake(
        "تعمل subscribe جوه subscribe (طلب يعتمد على طلب). استخدم `switchMap`/`concatMap`، أو `forkJoin` لو الطلبات مستقلة.",
        "Nesting subscribe inside subscribe (a request depending on another). Use `switchMap`/`concatMap`, or `forkJoin` when the requests are independent.",
      ),
      ul(
        ["**كل base URL في InjectionToken** أو environment، مش في الكود.", "**Put every base URL in an InjectionToken** or environment, not in code."],
        ["**DTOs منفصلة عن الـ UI models** لو الـ API شكله غريب، واعمل map في الـ service.", "**Keep DTOs separate from UI models** when the API shape is awkward, mapping in the service."],
        ["**ما تعرضش `err.message` الخام** للمستخدم.", "**Never show raw `err.message`** to the user."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('كتبت `this.http.get(\'/api/users\')` من غير subscribe. إيه اللي هيحصل؟', 'You wrote `this.http.get(\'/api/users\')` without subscribing. What happens?'),
      options: [t('الطلب يتبعت والنتيجة تضيع', 'The request is sent and the result is lost'), t('مفيش طلب خالص', 'No request at all'), t('Error', 'An error')],
      answer: 1,
      explanation: t('Cold Observable: الطلب بيتبعت مع كل subscribe.', 'Cold Observable: the request is sent per subscription.'),
      difficulty: 'beginner',
    },
    {
      q: t('`HttpErrorResponse` بـ `status: 0` معناه غالبًا إيه؟', 'An `HttpErrorResponse` with `status: 0` usually means?'),
      options: [t('السيرفر رجّع 500', 'The server returned 500'), t('الطلب ما وصلش (offline/CORS)', 'The request never got through (offline/CORS)'), t('Validation error', 'A validation error')],
      answer: 1,
      explanation: t('مفيش HTTP response أصلًا.', 'There was no HTTP response at all.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `httpResource` مش مناسب لـ DELETE؟', 'Why is `httpResource` unsuitable for DELETE?'),
      options: [t('مش بيدعم DELETE', 'It does not support DELETE'), t('بيتبعت أوتوماتيك لما الـ params تتغير', 'It fires automatically when params change'), t('مش بيمر على الـ interceptors', 'It bypasses interceptors')],
      answer: 1,
      explanation: t('الـ mutations لازم تبقى action صريح.', 'Mutations must be explicit actions.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`http.get<User>()` — الـ `<User>` بيعمل إيه وقت الـ runtime؟', '`http.get<User>()` — what does `<User>` do at runtime?'),
      options: [t('Validation للـ JSON', 'Validates the JSON'), t('ولا حاجة — type assertion بس', 'Nothing — it is only a type assertion'), t('بيحوّل الـ keys', 'Converts keys')],
      answer: 1,
      explanation: t('الـ types بتتمسح بعد الـ compile.', 'Types are erased after compilation.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صفحة Orders بـ pagination وحذف', 'An Orders page with pagination and delete'),
      difficulty: 'intermediate',
      requirements: [
        t('`OrdersApi` service فيه `list(page, status)` و `cancel(id)`', 'An `OrdersApi` service with `list(page, status)` and `cancel(id)`'),
        t('الصفحة تستخدم `httpResource` أو `rxResource` بـ signals للـ page والـ status', 'The page uses `httpResource` or `rxResource` with signals for page and status'),
        t('الـ cancel يعيد تحميل القائمة ويعرض toast لو 409', 'Cancel reloads the list and shows a toast on 409'),
      ],
      hints: [t('`resource.reload()` بعد نجاح الـ mutation.', 'Call `resource.reload()` after a successful mutation.')],
      solution: {
        lang: 'typescript',
        code: `@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);
  list(page: number, status: OrderStatus | 'all') {
    const params = status === 'all' ? { page } : { page, status };
    return this.http.get<Page<Order>>('/api/orders', { params });
  }
  cancel(id: string) { return this.http.post<void>(\`/api/orders/\${id}/cancel\`, {}); }
}

@Component({ /* template uses orders.value(), orders.isLoading() */ })
export class OrdersPage {
  private readonly api = inject(OrdersApi);
  private readonly toast = inject(ToastService);
  readonly page = signal(1);
  readonly status = signal<OrderStatus | 'all'>('all');

  readonly orders = rxResource({
    params: () => ({ page: this.page(), status: this.status() }),
    stream: ({ params }) => this.api.list(params.page, params.status),
  });

  cancel(id: string) {
    this.api.cancel(id).subscribe({
      next: () => this.orders.reload(),
      error: (e: HttpErrorResponse) =>
        this.toast.error(e.status === 409 ? 'Order already shipped' : 'Could not cancel the order'),
    });
  }
}`,
      },
      explanation: t('الـ service فيه الـ HTTP، والـ resource بيعيد الطلب لما الـ page/status يتغيروا، والـ mutation صريحة وبعدها reload.', 'The service owns HTTP, the resource refetches when page/status change, and the mutation is explicit followed by a reload.'),
    },
  ],
  interview: [
    {
      q: t('ليه HttpClient بيرجّع Observable مش Promise؟', 'Why does HttpClient return an Observable rather than a Promise?'),
      a: t(
        "عشان الـ Observable lazy وقابل للإلغاء: الـ unsubscribe بيعمل abort للطلب، وده بيخلي `switchMap` يلغي الطلبات القديمة في الـ search. كمان بيدّي operators (retry، timeout، catchError)، وبيقدر يطلّع أكتر من event (upload progress)، والـ interceptors متبنية كـ pipeline من Observables. لو عايز Promise تقدر تعمل `firstValueFrom`.",
        "Because Observables are lazy and cancellable: unsubscribing aborts the request, which lets `switchMap` cancel stale search requests. They also offer operators (retry, timeout, catchError), can emit multiple events (upload progress), and interceptors are built as an Observable pipeline. If you need a Promise, use `firstValueFrom`.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('إزاي تمنع إن زرار Save يبعت طلبين لو المستخدم داس مرتين؟', 'How do you prevent the Save button from sending two requests on a double click?'),
      a: t(
        "في الـ UI: اعمل disable للزرار وقت الـ pending (signal `saving`). في الـ stream: لو الضغطات Observable استخدم `exhaustMap` اللي بيتجاهل الضغطات طول ما الطلب شغال. وعلى السيرفر: Idempotency-Key عشان لو حصل retry ما يتكررش الإنشاء.",
        "In the UI: disable the button while pending (a `saving` signal). In the stream: if clicks are an Observable use `exhaustMap`, which ignores clicks while a request is in flight. On the server: an Idempotency-Key so a retry never creates duplicates.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('امتى تستخدم `httpResource` وامتى `HttpClient` مباشرة؟', 'When do you use `httpResource` versus `HttpClient` directly?'),
      a: t(
        "`httpResource` للقراءة اللي بتعتمد على signals: بيدّيك `value`/`isLoading`/`error` جاهزين ويلغي الطلبات القديمة. `HttpClient` للـ mutations، وللـ streams المعقدة اللي محتاجة operators زمنية، وفي الـ services اللي بترجّع Observables لأماكن تانية.",
        "`httpResource` for signal-driven reads: it provides `value`/`isLoading`/`error` and cancels stale requests. `HttpClient` for mutations, complex streams needing time-based operators, and services returning Observables to other consumers.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-http-interceptors', 'angular-rxjs-flattening', 'angular-rxjs-errors', 'angular-rxjs-interop', 'api-design'],
  realWorld: [
    t('طبقة `*Api` services في كل feature بتلف الـ endpoints و الـ DTO mapping.', 'A `*Api` service layer per feature wrapping endpoints and DTO mapping.'),
    t('رفع صور المنتجات مع progress bar وإلغاء.', 'Uploading product images with a progress bar and cancel.'),
    t('تصدير تقارير CSV بـ `responseType: blob`.', 'Exporting CSV reports with `responseType: blob`.'),
  ],
};

export default lesson;
