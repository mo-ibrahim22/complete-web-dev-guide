import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-angular-express-nestjs',
  title: t('مشروع كامل: Angular مع Express أو NestJS', 'End-to-End: Angular with Express or NestJS'),
  summary: t(
    'نربط Angular بـ backend Node من الأول للآخر: شكل الـ monorepo، الـ dev proxy و CORS، shared DTOs، feature كامل (list + create + validation errors)، الـ interceptors، والـ deployment.',
    'Wire Angular to a Node backend end to end: monorepo layout, dev proxy and CORS, shared DTOs, a full feature (list + create + validation errors), interceptors, and deployment.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('مشاريع تكامل كاملة', 'Full Integration Projects'),
  prerequisites: ['api-design-interceptors-auth-flow', 'api-design-validation-errors', 'api-design-pagination-filtering'],
  objectives: [
    t('تنظم repo فيه Angular و API بـ types مشتركة', 'Organise a repo with Angular and an API sharing types'),
    t('تشغل الاتنين محلياً بـ proxy من غير مشاكل CORS', 'Run both locally behind a proxy with no CORS pain'),
    t('تبني feature كامل: صفحة products بـ pagination وفورم create بيعرض أخطاء الحقول من الـ API', 'Build a full feature: a paginated products page and a create form showing API field errors'),
    t('تعرف الفرق بين Express و NestJS في نفس الـ endpoint', 'See how Express and NestJS differ for the same endpoint'),
  ],
  sections: [
    sec('layout', t('شكل المشروع', 'Project layout'), [
      code('text', `
        shop/
        ├── apps/
        │   ├── web/                 # Angular 19 (standalone, signals)
        │   │   ├── proxy.conf.json
        │   │   └── src/app/products/{products.api.ts, products.page.ts, product-form.ts}
        │   └── api/                 # Express 5 or NestJS 11
        │       └── src/products/{products.routes.ts | products.controller.ts, products.service.ts}
        ├── packages/
        │   └── contracts/           # zod schemas + inferred types, used by BOTH sides
        │       └── src/products.ts
        └── package.json             # npm workspaces
      `),
      p(
        "الفكرة المهمة هي `packages/contracts`: الـ validation schema مكتوبة مرة واحدة بـ zod، الـ backend بيستخدمها يعمل validate، والـ frontend بيستخدم الـ types المستنتجة منها (وكمان ممكن يعمل validate للفورم بيها). تغيير في العقد = compile error في الناحيتين.",
        "The key piece is `packages/contracts`: the validation schema is written once in zod, the backend validates with it, and the frontend uses its inferred types (and can validate forms with it too). A contract change = a compile error on both sides.",
      ),
      code('typescript', `
        // packages/contracts/src/products.ts
        import { z } from 'zod';

        export const CreateProduct = z.object({
          name: z.string().trim().min(2).max(120),
          priceCents: z.number().int().positive(),
          categoryId: z.string().uuid(),
          tags: z.array(z.string()).max(10).default([]),
        });
        export type CreateProductDto = z.infer<typeof CreateProduct>;

        export const ProductQuery = z.object({
          page: z.coerce.number().int().min(1).default(1),
          limit: z.coerce.number().int().min(1).max(100).default(20),
          q: z.string().optional(),
          sort: z.enum(['name', '-name', 'priceCents', '-priceCents', '-createdAt']).default('-createdAt'),
        });
        export type ProductQueryDto = z.infer<typeof ProductQuery>;

        export interface ProductDto { id: string; name: string; priceCents: number; categoryId: string; createdAt: string }
        export interface Page<T> { data: T[]; meta: { page: number; limit: number; total: number } }
      `, {
        notes: [
          ['5', '`.trim()` بيعمل transform — الـ backend هيستلم الاسم متنضف.', '`.trim()` transforms — the backend receives a cleaned name.'],
          ['13', '`z.coerce` لأن الـ query string دايماً strings.', '`z.coerce` because query strings are always strings.'],
          ['20', '`createdAt: string` — الـ JSON مافيهوش Date؛ الـ frontend يحولها لو محتاج.', '`createdAt: string` — JSON has no Date; the frontend converts if needed.'],
        ],
      }),
      info(
        "مع NestJS ممكن تستخدم `nestjs-zod` عشان نفس الـ schemas تبقى DTOs، أو تفضل على class-validator وتولد types للـ frontend من OpenAPI ([[api-design-versioning-contracts]]).",
        "With NestJS you can use `nestjs-zod` so the same schemas become DTOs, or stay with class-validator and generate frontend types from OpenAPI ([[api-design-versioning-contracts]]).",
      ),
    ]),
    sec('dev', t('التشغيل المحلي: proxy بدل CORS', 'Local dev: a proxy instead of CORS'), [
      p(
        "Angular على `localhost:4200` والـ API على `localhost:3000` = origins مختلفة = CORS. في الـ development أسهل حل هو **proxy**: الـ Angular dev server يستقبل `/api/*` ويحوله للـ API، فالمتصفح شايف origin واحد. وفي الـ production نعمل نفس الحكاية بـ Nginx أو نفتح CORS للـ domain بتاعنا بس.",
        "Angular on `localhost:4200` and the API on `localhost:3000` = different origins = CORS. In development the easiest fix is a **proxy**: the Angular dev server receives `/api/*` and forwards it to the API, so the browser sees a single origin. In production we do the same with Nginx or open CORS for our own domain only.",
      ),
      code('json', `
        {
          "/api": {
            "target": "http://localhost:3000",
            "secure": false,
            "changeOrigin": true,
            "pathRewrite": { "^/api": "" }
          }
        }
      `, { title: t('apps/web/proxy.conf.json (`ng serve --proxy-config proxy.conf.json`)', 'apps/web/proxy.conf.json (`ng serve --proxy-config proxy.conf.json`)') }),
      code('typescript', `
        // Express: only when web and API are on different origins in prod
        import cors from 'cors';
        app.use(cors({
          origin: (process.env.CORS_ORIGINS ?? '').split(','),   // e.g. https://shop.example
          credentials: true,
          methods: ['GET', 'POST', 'PATCH', 'DELETE'],
          maxAge: 600,
        }));

        // NestJS equivalent in main.ts
        app.enableCors({ origin: config.get('CORS_ORIGINS').split(','), credentials: true, maxAge: 600 });
      `, {
        notes: [
          ['4', 'allowlist من env — عمرك ما تستخدم `origin: true` أو `*` مع `credentials`.', 'Allowlist from env — never `origin: true` or `*` with `credentials`.'],
          ['7', '`maxAge` بيخلي المتصفح يعمل cache للـ preflight 10 دقايق.', '`maxAge` lets the browser cache the preflight for 10 minutes.'],
        ],
      }),
    ]),
    sec('backend', t('الـ backend: نفس الـ endpoint بطريقتين', 'Backend: the same endpoint two ways'), [
      code('typescript', `
        // Express 5 — apps/api/src/products/products.routes.ts
        import { Router } from 'express';
        import { CreateProduct, ProductQuery } from '@shop/contracts';

        export const products = Router();

        products.get('/', async (req, res) => {
          const query = ProductQuery.parse(req.query);          // ZodError -> 422 by error middleware
          res.json(await productsService.list(query));
        });

        products.post('/', requireAuth, requireRole('admin'), async (req, res) => {
          const dto = CreateProduct.parse(req.body);
          const product = await productsService.create(dto);
          res.status(201).location('/products/' + product.id).json(product);
        });

        // error middleware (last) — Problem Details
        app.use((err, req, res, _next) => {
          if (err instanceof ZodError) {
            return res.status(422).type('application/problem+json').json({
              type: 'https://shop.example/problems/validation', title: 'Validation failed', status: 422,
              errors: err.flatten().fieldErrors,
            });
          }
          req.log.error(err);
          res.status(500).type('application/problem+json').json({ title: 'Internal Server Error', status: 500 });
        });
      `, {
        title: t('Express 5', 'Express 5'),
        notes: [
          ['8', 'في Express 5 الـ async errors بتوصل للـ error middleware لوحدها — مفيش `try/catch` ولا `next(err)`.', 'In Express 5 async errors reach the error middleware automatically — no `try/catch` or `next(err)`.'],
          ['23', '`flatten().fieldErrors` بيدي `{ name: [\'...\'] }` — نفس الشكل اللي الفورم هيقراه.', '`flatten().fieldErrors` yields `{ name: [\'...\'] }` — the exact shape the form will read.'],
        ],
      }),
      code('typescript', `
        // NestJS 11 — apps/api/src/products/products.controller.ts
        @Controller('products')
        export class ProductsController {
          constructor(private readonly products: ProductsService) {}

          @Get()
          list(@Query(new ZodValidationPipe(ProductQuery)) query: ProductQueryDto): Promise<Page<ProductDto>> {
            return this.products.list(query);
          }

          @Post()
          @UseGuards(JwtAuthGuard, RolesGuard)
          @Roles('admin')
          @HttpCode(201)
          create(@Body(new ZodValidationPipe(CreateProduct)) dto: CreateProductDto): Promise<ProductDto> {
            return this.products.create(dto);
          }
        }
      `, {
        title: t('NestJS 11', 'NestJS 11'),
        notes: [
          ['7', 'الـ pipe بيعمل validate وبيرمي exception، والـ global exception filter بيحولها لـ Problem Details.', 'The pipe validates and throws; a global exception filter turns it into Problem Details.'],
          ['12-13', 'الـ guards بيحلوا محل `requireAuth` و `requireRole` بتوع Express.', 'Guards replace Express `requireAuth` and `requireRole`.'],
        ],
      }),
      table(
        ['', 'Express', 'NestJS'],
        [t('الـ wiring', 'Wiring'), t('يدوي (imports و `app.use`)', 'Manual (imports and `app.use`)'), t('DI container + modules', 'DI container + modules')],
        ['Auth / roles', t('middleware functions', 'Middleware functions'), t('Guards + decorators', 'Guards + decorators')],
        ['Validation', t('`schema.parse` في الـ handler', '`schema.parse` in the handler'), t('Pipes', 'Pipes')],
        [t('الأنسب لـ', 'Best for'), t('APIs صغيرة/متوسطة، فريق صغير', 'Small/medium APIs, small teams'), t('فرق كبيرة، domain معقد، شبه Angular', 'Large teams, complex domains, Angular-like')],
      ),
    ]),
    sec('frontend', t('الـ frontend: الصفحة والفورم', 'Frontend: the page and the form'), [
      code('typescript', `
        // products.api.ts
        @Injectable({ providedIn: 'root' })
        export class ProductsApi {
          private http = inject(HttpClient);
          list(q: Partial<ProductQueryDto>) {
            return this.http.get<Page<ProductDto>>('/api/products', { params: q as Record<string, string | number> });
          }
          create(dto: CreateProductDto) {
            return this.http.post<ProductDto>('/api/products', dto);
          }
        }

        // products.page.ts
        @Component({
          selector: 'app-products-page',
          template: \`
            <input placeholder="Search" [value]="q()" (input)="q.set($any($event.target).value); page.set(1)" />
            @if (products.isLoading()) { <app-skeleton rows="10" /> }
            @else if (products.error()) { <app-error [error]="products.error()" (retry)="products.reload()" /> }
            @else if (products.value()?.data?.length === 0) { <p>No products found.</p> }
            @else {
              @for (p of products.value()!.data; track p.id) { <app-product-row [product]="p" /> }
              <app-pager [page]="page()" [total]="products.value()!.meta.total" (change)="page.set($event)" />
            }
          \`,
        })
        export class ProductsPage {
          private api = inject(ProductsApi);
          q = signal('');
          page = signal(1);
          private debouncedQ = toSignal(toObservable(this.q).pipe(debounceTime(300)), { initialValue: '' });
          products = rxResource({
            request: () => ({ q: this.debouncedQ(), page: this.page() }),
            loader: ({ request }) => this.api.list(request),
          });
        }
      `, {
        notes: [
          ['6', '`/api/...` نسبي — الـ proxy محلياً و Nginx في الـ production.', 'Relative `/api/...` — the proxy locally and Nginx in production.'],
          ['17-21', 'الـ control flow الجديد (`@if`/`@for`) بيغطي الحالات الأربعة: loading، error، empty، data.', 'The new control flow (`@if`/`@for`) covers all four states: loading, error, empty, data.'],
          ['32-35', '`rxResource` بيعيد الطلب لما الـ request signal يتغير وبيلغي القديم (switchMap).', '`rxResource` reloads when the request signal changes and cancels the previous call (switchMap).'],
        ],
      }),
      code('typescript', `
        // product-form.ts — mapping 422 field errors onto the form
        export class ProductForm {
          private api = inject(ProductsApi);
          private router = inject(Router);
          form = inject(NonNullableFormBuilder).group({
            name: ['', [Validators.required, Validators.minLength(2)]],
            priceCents: [0, [Validators.required, Validators.min(1)]],
            categoryId: ['', Validators.required],
          });
          saving = signal(false);
          formError = signal<string | null>(null);

          submit() {
            if (this.form.invalid) return this.form.markAllAsTouched();
            this.saving.set(true);
            this.api.create(this.form.getRawValue() as CreateProductDto)
              .pipe(finalize(() => this.saving.set(false)))
              .subscribe({
                next: (p) => this.router.navigate(['/products', p.id]),
                error: (e: HttpErrorResponse) => {
                  if (e.status === 422 && e.error?.errors) {
                    for (const [field, msgs] of Object.entries<string[]>(e.error.errors)) {
                      this.form.get(field)?.setErrors({ server: msgs[0] });
                    }
                  } else this.formError.set(e.error?.detail ?? 'Could not save the product');
                },
              });
          }
        }
      `, {
        notes: [
          ['4', 'الـ `Router` بيتعمله `inject` كـ field. خلي بالك: لو كتبت `inject(Router)` جوه الـ `subscribe` callback هيضرب error، لإن الـ callback بيشتغل برة الـ injection context.', '`Router` is injected as a field. Pitfall: calling `inject(Router)` inside the `subscribe` callback throws, because the callback runs outside the injection context.'],
          ['14', 'الـ client validation للـ UX؛ السيرفر هو الحكم النهائي.', 'Client validation is for UX; the server has the final say.'],
          ['22-24', 'كل خطأ من الـ API بيتحط على الـ control بتاعه، والـ template يعرض `errors.server`.', 'Each API error is attached to its control, and the template shows `errors.server`.'],
        ],
      }),
    ]),
    sec('deploy', t('الـ production', 'Production'), [
      diagram(`
        flowchart LR
          U["Browser"] --> N["Nginx :443 shop.example"]
          N -- "/ static files" --> S["Angular dist/browser"]
          N -- "/api/* proxy_pass" --> A1["API instance 1"]
          N -- "/api/*" --> A2["API instance 2"]
          A1 --> DB[("PostgreSQL / MongoDB")]
          A2 --> DB
      `, t('Same-origin في الـ production: مفيش CORS خالص.', 'Same origin in production: no CORS at all.')),
      ol(
        ["`ng build` بيطلع static files؛ Nginx يقدمها مع `try_files $uri /index.html` للـ client-side routing.", "`ng build` emits static files; Nginx serves them with `try_files $uri /index.html` for client-side routing."],
        ["`location /api/ { proxy_pass http://api_upstream/; }` — نفس الـ path اللي الـ proxy المحلي بيعمله.", "`location /api/ { proxy_pass http://api_upstream/; }` — the same path the local proxy uses."],
        ["الـ API بيقرا الـ config من env vars ويعمل validate ليها وقت الـ startup.", "The API reads config from env vars and validates them at startup."],
        ["Cache headers: ملفات Angular اللي فيها hash `immutable` لسنة، و `index.html` `no-cache`.", "Cache headers: hashed Angular files `immutable` for a year, `index.html` `no-cache`."],
      ),
      best(
        "الـ same-origin deployment (Nginx أو CDN قدام الاتنين) بيلغي CORS والـ preflight ويخلي الـ cookies `SameSite=Strict` تشتغل من غير تعقيد.",
        "A same-origin deployment (Nginx or a CDN in front of both) removes CORS and preflights and lets `SameSite=Strict` cookies just work.",
      ),
      mistake(
        "إنك تحط `http://localhost:3000` hard-coded في الـ services. أول deploy هيكلم localhost بتاع المستخدم. استخدم paths نسبية أو `environment.apiUrl`.",
        "Hard-coding `http://localhost:3000` in services. The first deploy will call the user's own localhost. Use relative paths or `environment.apiUrl`.",
      ),
      warn(
        "الـ `packages/contracts` لازم مايبقاش فيه أي كود server-only (DB، secrets) — هيتعمله bundle في الـ frontend.",
        "`packages/contracts` must not contain server-only code (DB, secrets) — it gets bundled into the frontend.",
      ),
      tip(
        "التفاصيل الكاملة لكل جزء: [[angular]]، [[express]]، [[nestjs]].",
        "Full details of each piece: [[angular]], [[express]], [[nestjs]].",
      ),
      h('Checklist', 'Checklist'),
      ul(
        ["الـ Interceptors: auth + request id + تحويل الأخطاء ([[api-design-interceptors-auth-flow]]).", "Interceptors: auth + request id + error mapping ([[api-design-interceptors-auth-flow]])."],
        ["كل list فيها loading/empty/error.", "Every list has loading/empty/error states."],
        ["كل فورم بتعرض 422 field errors وبتمنع double submit.", "Every form shows 422 field errors and prevents double submits."],
        ["E2E test واحد على الأقل بيلف على الـ flow كله (Playwright).", "At least one E2E test covering the whole flow (Playwright)."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('فايدة `packages/contracts` المشتركة؟', 'Benefit of a shared `packages/contracts`?'),
      options: [t('أسرع في الـ runtime', 'Faster runtime'), t('أي تغيير في العقد بيكسر الـ compile في الناحيتين بدل الـ production', 'Any contract change breaks compilation on both sides instead of production'), t('بيلغي الحاجة للـ validation', 'It removes the need for validation'), t('بيحل CORS', 'It solves CORS')],
      answer: 1,
      explanation: t('Schema واحدة = validation في السيرفر و types في الـ client.', 'One schema = server validation and client types.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Angular على 4200 والـ API على 3000. أبسط حل في الـ dev؟', 'Angular on 4200 and the API on 3000. Simplest dev fix?'),
      options: [t('`origin: \'*\'`', '`origin: \'*\'`'), t('dev proxy في `ng serve`', 'A dev proxy in `ng serve`'), t('تعطيل CORS في المتصفح', 'Disable CORS in the browser'), t('JSONP', 'JSONP')],
      answer: 1,
      explanation: t('المتصفح بيشوف origin واحد، ونفس الـ paths بتشتغل في الـ production ورا Nginx.', 'The browser sees one origin, and the same paths work in production behind Nginx.'),
      difficulty: 'beginner',
    },
    {
      q: t('في Express 5، async handler رمى error. محتاج تعمل إيه؟', 'In Express 5 an async handler throws. What must you do?'),
      options: [t('`try/catch` و `next(err)`', '`try/catch` and `next(err)`'), t('ولا حاجة — بيوصل للـ error middleware لوحده', 'Nothing — it reaches the error middleware automatically'), t('`express-async-errors`', '`express-async-errors`'), t('`process.on(\'unhandledRejection\')`', '`process.on(\'unhandledRejection\')`')],
      answer: 1,
      explanation: t('Express 5 بيمسك الـ rejected promises من الـ handlers.', 'Express 5 catches rejected promises from handlers.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('كمّل الـ feature: edit و delete', 'Complete the feature: edit and delete'),
      difficulty: 'advanced',
      requirements: [
        t('أضف `UpdateProduct = CreateProduct.partial()` في الـ contracts', 'Add `UpdateProduct = CreateProduct.partial()` to contracts'),
        t('Express: `PATCH /products/:id` و `DELETE /products/:id` (204) مع 404 لو مش موجود', 'Express: `PATCH /products/:id` and `DELETE /products/:id` (204) with 404 when missing'),
        t('Angular: زرار delete بـ confirm ويحدث الـ list', 'Angular: a delete button with confirm that refreshes the list'),
      ],
      hints: [t('`rxResource` فيه `reload()`.', '`rxResource` has `reload()`.')],
      solution: {
        lang: 'typescript',
        code: `// contracts
export const UpdateProduct = CreateProduct.partial();
export type UpdateProductDto = z.infer<typeof UpdateProduct>;

// Express
products.patch('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const dto = UpdateProduct.parse(req.body);
  const product = await productsService.update(req.params.id, dto);
  if (!product) return res.status(404).type('application/problem+json').json({ title: 'Product not found', status: 404 });
  res.json(product);
});
products.delete('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const deleted = await productsService.remove(req.params.id);
  res.sendStatus(deleted ? 204 : 404);
});

// Angular
remove(p: ProductDto) {
  if (!confirm('Delete ' + p.name + '?')) return;
  this.api.remove(p.id).subscribe({
    next: () => this.products.reload(),
    error: (e: HttpErrorResponse) => this.toast.error(e.error?.title ?? 'Delete failed'),
  });
}`,
      },
      explanation: t('`partial()` بيخلي كل الحقول اختيارية للـ PATCH مع نفس قواعد الـ validation، و `reload()` بيعيد تحميل الصفحة الحالية.', '`partial()` makes every field optional for PATCH with the same validation rules, and `reload()` refetches the current page.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تمنع إن الـ frontend والـ backend يخرجوا عن التزامن في شكل الداتا؟', 'How do you stop frontend and backend from drifting apart on data shapes?'),
      a: t(
        "مصدر حقيقة واحد للعقد: إما zod schemas مشتركة في monorepo، أو OpenAPI spec بيتولد منه types للـ frontend. أضيف ده للـ CI، ومعاه contract/E2E tests. أي تغيير يكسر الـ build مش المستخدم.",
        "A single source of truth for the contract: either shared zod schemas in a monorepo or an OpenAPI spec that generates frontend types. Enforce it in CI along with contract/E2E tests, so any change breaks the build rather than users.",
      ),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('Express ولا NestJS لـ backend Angular app؟', 'Express or NestJS for an Angular app backend?'),
      a: t(
        "NestJS لو الفريق كبير أو الـ domain هيكبر: الـ modules و DI و decorators شبه Angular فالفريق يتنقل بسهولة، وفيه guards/pipes/interceptors جاهزة. Express لو API صغير أو محتاج مرونة كاملة وتحكم في كل dependency.",
        "NestJS for larger teams or growing domains: its modules, DI and decorators mirror Angular so the team moves easily, with ready-made guards/pipes/interceptors. Express for a small API or when you want full flexibility and control over every dependency.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['api-design-interceptors-auth-flow', 'api-design-validation-errors', 'api-design-pagination-filtering', 'api-design-versioning-contracts', 'angular', 'express', 'nestjs'],
  realWorld: [
    t('Nx monorepos بتستخدم النمط ده كتير: Angular + NestJS + shared libs.', 'Nx monorepos use this pattern often: Angular + NestJS + shared libs.'),
    t('شركات كتير بتقدم الـ SPA والـ API من نفس الـ domain ورا CloudFront أو Nginx عشان تتجنب CORS.', 'Many companies serve the SPA and API from one domain behind CloudFront or Nginx to avoid CORS.'),
  ],
};
export default lesson;
