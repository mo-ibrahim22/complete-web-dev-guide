import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-ssr',
  title: t('الـ SSR والـ Hydration والـ SEO في Angular', 'SSR, Hydration and SEO in Angular'),
  summary: t(
    'إزاي Angular بيعمل render على السيرفر، الـ full و incremental hydration، الـ render modes لكل route (SSR/SSG/CSR)، نقل البيانات بالـ transfer cache، كتابة كود browser-safe، و Meta/Title للـ SEO.',
    'How Angular renders on the server, full and incremental hydration, per-route render modes (SSR/SSG/CSR), transferring data via the transfer cache, writing browser-safe code, and Meta/Title for SEO.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-control-flow', 'angular-http', 'angular-routing'],
  objectives: [
    t('تفهم الفرق بين CSR و SSR و SSG وتأثيرهم على LCP و SEO', 'Understand CSR vs SSR vs SSG and their effect on LCP and SEO'),
    t('تفعّل SSR و hydration وتظبط `RenderMode` لكل route', 'Enable SSR and hydration and configure a `RenderMode` per route'),
    t('تستخدم incremental hydration مع `@defer (hydrate on ...)`', 'Use incremental hydration with `@defer (hydrate on ...)`'),
    t('تتجنب أخطاء `window is not defined` و hydration mismatch', 'Avoid `window is not defined` errors and hydration mismatches'),
  ],
  sections: [
    sec('why', t('ليه SSR؟', 'Why SSR?'), [
      p(
        "في الـ CSR العادي، السيرفر بيبعت `index.html` فاضي فيه `<app-root></app-root>`، والمتصفح لازم ينزل الـ JS ويشغله قبل ما المستخدم يشوف أي حاجة. على موبايل ضعيف ده ممكن ياخد ثواني، والـ crawlers والـ link previews (WhatsApp، LinkedIn) ممكن ما يشوفوش المحتوى. الـ SSR بيعمل render للـ HTML على السيرفر فالمستخدم يشوف الصفحة فورًا، وبعدين Angular \"يصحّي\" الـ HTML ده (hydration).",
        "In plain CSR the server sends an empty `index.html` with `<app-root></app-root>`, and the browser must download and run the JS before showing anything. On a weak phone that can take seconds, and crawlers and link previews (WhatsApp, LinkedIn) may not see the content. SSR renders HTML on the server so the user sees the page immediately, then Angular \"wakes up\" that HTML (hydration).",
      ),
      diagram(`
        sequenceDiagram
          participant B as Browser
          participant N as Node server
          participant A as API
          B->>N: GET /products/42
          N->>A: fetch product
          A-->>N: JSON
          N-->>B: Full HTML + serialized state
          Note over B: First paint, content visible
          B->>B: Download and run JS
          Note over B: Hydration reuses DOM, attaches listeners
      `),
      table(
        ['', 'CSR', 'SSR', 'SSG (prerender)'],
        [t('الـ HTML بيتعمل فين', 'HTML generated'), t('المتصفح', 'Browser'), t('السيرفر في كل request', 'Server per request'), t('وقت الـ build', 'Build time')],
        ['LCP', t('أبطأ', 'Slowest'), t('سريع', 'Fast'), t('الأسرع (CDN)', 'Fastest (CDN)')],
        ['SEO', t('ضعيف/متأخر', 'Weak/delayed'), t('ممتاز', 'Excellent'), t('ممتاز', 'Excellent')],
        [t('محتاج سيرفر Node', 'Needs Node server'), t('لأ', 'No'), t('أيوه', 'Yes'), t('لأ', 'No')],
        [t('مناسب لـ', 'Good for'), t('Dashboards ورا login', 'Dashboards behind login'), t('صفحات ديناميكية عامة', 'Dynamic public pages'), t('Marketing، docs، blog', 'Marketing, docs, blog')],
      ),
    ]),
    sec('setup', t('التفعيل و الـ Render Modes', 'Setup and render modes'), [
      code('bash', `
        ng new shop --ssr
        # or on an existing app
        ng add @angular/ssr
      `),
      version(
        "من Angular 19 (stable في 20) فيه **server routing**: تحدد لكل route يتعمل render إزاي بـ `RenderMode`. وفي Angular 17+ الـ SSR بقى جزء من الـ CLI (`@angular/ssr`) بدل Angular Universal.",
        "Since Angular 19 (stable in 20) there is **server routing**: choose per route how it renders with `RenderMode`. Since Angular 17, SSR ships in the CLI (`@angular/ssr`) replacing Angular Universal.",
      ),
      code('typescript', `
        // app.routes.server.ts
        import { RenderMode, ServerRoute } from '@angular/ssr';

        export const serverRoutes: ServerRoute[] = [
          { path: '', renderMode: RenderMode.Prerender },
          { path: 'about', renderMode: RenderMode.Prerender },
          {
            path: 'blog/:slug',
            renderMode: RenderMode.Prerender,
            async getPrerenderParams() {
              const slugs = await inject(BlogApi).allSlugs();
              return slugs.map(slug => ({ slug }));
            },
          },
          { path: 'products/:id', renderMode: RenderMode.Server },
          { path: 'account/**', renderMode: RenderMode.Client },
          { path: '**', renderMode: RenderMode.Server },
        ];

        // app.config.ts
        export const appConfig: ApplicationConfig = {
          providers: [
            provideRouter(routes),
            provideClientHydration(withEventReplay(), withIncrementalHydration()),
            provideHttpClient(withFetch()),
          ],
        };
      `, {
        notes: [
          [5, '`Prerender` = SSG: HTML ثابت وقت الـ build.', '`Prerender` = SSG: static HTML at build time.'],
          [9, '`getPrerenderParams` بيقول للـ build يعمل prerender لأنهي slugs.', '`getPrerenderParams` tells the build which slugs to prerender.'],
          [15, 'صفحات المنتج بتتغير كتير (سعر، مخزون) فـ SSR لكل request.', 'Product pages change often (price, stock) so they use per-request SSR.'],
          [16, 'الصفحات ورا login مفيهاش SEO — CSR يوفر حمل على السيرفر.', 'Pages behind login need no SEO — CSR saves server load.'],
          [24, '`withEventReplay` بيسجل الـ clicks اللي حصلت قبل الـ hydration ويعيد تشغيلها.', '`withEventReplay` records clicks before hydration and replays them.'],
        ],
      }),
    ]),
    sec('hydration', t('الـ Hydration: Full و Incremental', 'Hydration: full and incremental'), [
      p(
        "قبل Angular 16 كان الـ client بيرمي الـ DOM اللي جه من السيرفر ويعمل render من الأول (flicker). الـ **non-destructive hydration** بيعيد استخدام نفس الـ DOM nodes وبيربط الـ listeners بس. الـ **incremental hydration** بيروح أبعد: أجزاء الصفحة جوه `@defer` بتفضل HTML \"ميت\" (ومن غير JS خالص) لحد trigger معين.",
        "Before Angular 16 the client threw away the server DOM and re-rendered (flicker). **Non-destructive hydration** reuses the same DOM nodes and only attaches listeners. **Incremental hydration** goes further: parts inside `@defer` stay as \"dormant\" HTML (with no JS downloaded) until a trigger fires.",
      ),
      code('html', `
        <app-product-hero [product]="product()" />

        @defer (on viewport; hydrate on viewport) {
          <app-reviews [productId]="product().id" />
        } @placeholder {
          <div class="h-64"></div>
        }

        @defer (hydrate on interaction) {
          <app-size-picker [sizes]="product().sizes" />
        }

        @defer (hydrate never) {
          <app-static-footer />
        }
      `, {
        notes: [
          [3, 'على السيرفر الـ reviews بتترندر كـ HTML كامل؛ الـ JS بتاعها بيتحمل لما توصل الـ viewport.', 'On the server reviews render as full HTML; their JS loads when they reach the viewport.'],
          [10, 'الـ picker ظاهر من الأول، والـ JS بيتحمل أول ما المستخدم يلمسه — والـ click بيتعمله replay.', 'The picker is visible immediately; its JS loads on first touch — and the click is replayed.'],
          [14, '`hydrate never` لمحتوى ثابت مالوش أي تفاعل.', '`hydrate never` for static content with no interactivity.'],
        ],
      }),
      version("الـ incremental hydration stable من Angular 20 (developer preview في 19).", "Incremental hydration is stable since Angular 20 (developer preview in 19)."),
      warn(
        "الـ **hydration mismatch**: لو الـ DOM على الـ client مختلف عن اللي السيرفر عمله (مثلًا `Date.now()` أو `Math.random()` في الـ template، أو HTML مش valid زي `<div>` جوه `<p>`)، Angular هيطلع error NG0500 في dev. خلي الـ render deterministic.",
        "**Hydration mismatch**: if the client DOM differs from what the server produced (e.g. `Date.now()` or `Math.random()` in templates, or invalid HTML like `<div>` inside `<p>`), Angular raises NG0500 in dev. Keep rendering deterministic.",
      ),
    ]),
    sec('browser-safe', t('كود يشتغل على السيرفر والمتصفح', 'Code that runs on server and browser'), [
      p(
        "السيرفر مفيهوش `window` ولا `document` حقيقي ولا `localStorage`. أي وصول مباشر ليهم في constructor أو `ngOnInit` هيعمل crash.",
        "The server has no `window`, no real `document`, and no `localStorage`. Touching them in a constructor or `ngOnInit` crashes the render.",
      ),
      code('typescript', `
        @Component({ selector: 'app-chart', template: '<canvas #c></canvas>' })
        export class ChartComponent {
          private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('c');
          data = input.required<number[]>();

          constructor() {
            afterNextRender(() => {
              // browser only: safe to touch DOM and third-party libs
              import('chart.js/auto').then(({ default: Chart }) => {
                new Chart(this.canvas().nativeElement, { type: 'line', data: toChart(this.data()) });
              });
            });
          }
        }

        // for services
        @Injectable({ providedIn: 'root' })
        export class Storage {
          private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
          get(key: string) { return this.isBrowser ? localStorage.getItem(key) : null; }
        }
      `, {
        notes: [
          [7, '`afterNextRender` مش بيتنفذ على السيرفر أبدًا — المكان الطبيعي لكود الـ DOM.', '`afterNextRender` never runs on the server — the natural place for DOM code.'],
          [9, 'dynamic import بيخلي المكتبة التقيلة ما تدخلش في الـ server bundle ولا الـ initial bundle.', 'Dynamic import keeps the heavy library out of the server and initial bundles.'],
          [19, 'للـ services: `isPlatformBrowser` كـ guard.', 'For services: `isPlatformBrowser` as a guard.'],
        ],
      }),
      p(
        "**الـ HTTP transfer cache**: لما السيرفر يعمل `GET` بـ `HttpClient`، الرد بيتحط في الـ HTML كـ JSON، والـ client لما يعمل نفس الطلب وقت الـ hydration بياخده من الـ cache من غير ما يكلم الـ API تاني. ده شغال تلقائي مع `provideClientHydration()` لطلبات `GET`/`HEAD` اللي مفيهاش `Authorization` header.",
        "**HTTP transfer cache**: when the server performs a `GET` via `HttpClient`, the response is embedded in the HTML as JSON; during hydration the client reuses it instead of calling the API again. This is automatic with `provideClientHydration()` for `GET`/`HEAD` requests without an `Authorization` header.",
      ),
      mistake(
        "إنك تعمل `fetch()` عادي أو تستخدم مكتبة HTTP تانية — الـ transfer cache بيشتغل مع `HttpClient` بس، فالطلب هيتكرر مرتين.",
        "Using raw `fetch()` or another HTTP library — the transfer cache only works with `HttpClient`, so the request runs twice.",
      ),
    ]),
    sec('seo', t('الـ SEO: Title و Meta', 'SEO: Title and Meta'), [
      code('typescript', `
        export class ProductPage {
          private title = inject(Title);
          private meta = inject(Meta);
          product = input.required<Product>(); // from a resolver + withComponentInputBinding

          constructor() {
            effect(() => {
              const p = this.product();
              this.title.setTitle(\`\${p.name} | Shop\`);
              this.meta.updateTag({ name: 'description', content: p.summary });
              this.meta.updateTag({ property: 'og:title', content: p.name });
              this.meta.updateTag({ property: 'og:image', content: p.imageUrl });
            });
          }
        }

        // static titles: { path: 'about', component: About, title: 'About us' }
      `, {
        notes: [
          [4, 'الـ resolver بيضمن إن البيانات جاهزة قبل الـ render على السيرفر.', 'A resolver ensures data is ready before the server render.'],
          [11, 'Open Graph tags مهمة لـ previews في WhatsApp و Facebook — ودول مش بيشغلوا JS.', 'Open Graph tags drive previews in WhatsApp and Facebook — which do not run JS.'],
        ],
      }),
      ul(
        ["اعمل canonical URL و `hreflang` لو عندك أكتر من لغة.", "Add a canonical URL and `hreflang` for multilingual sites."],
        ["متعملش SSR لصفحات خاصة بالمستخدم وبعدين تعملها cache على CDN — هتسرّب بيانات مستخدم لمستخدم تاني.", "Never SSR user-specific pages and cache them on a CDN — you will leak one user's data to another."],
      ),
      best(
        "اختار الـ render mode لكل route حسب: هل محتاج SEO؟ هل البيانات بتتغير لكل request؟ هل خاصة بالمستخدم؟ عام وثابت → Prerender، عام وديناميكي → Server، خاص → Client.",
        "Choose a render mode per route by asking: does it need SEO? Does data change per request? Is it user-specific? Public and static → Prerender, public and dynamic → Server, private → Client.",
      ),
      tip(
        "اقرا [[nextjs]] لمقارنة مع نموذج Next.js — الأفكار (SSR/SSG/hydration) واحدة والـ APIs مختلفة.",
        "See [[nextjs]] for comparison with the Next.js model — the ideas (SSR/SSG/hydration) are the same while the APIs differ.",
      ),
      info(
        "الـ server بيستخدم `AngularNodeAppEngine` في `server.ts` (Express). تقدر تضيف API routes أو headers أو caching قبل ما الطلب يوصل لـ Angular.",
        "The server uses `AngularNodeAppEngine` in `server.ts` (Express). You can add API routes, headers or caching before a request reaches Angular.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي render mode مناسب لصفحة "حسابي"؟', 'Which render mode suits a "My account" page?'),
      options: ['`RenderMode.Client`', '`RenderMode.Prerender`', '`RenderMode.Server` + CDN cache'],
      answer: 0,
      explanation: t('خاصة بالمستخدم ومش محتاجة SEO.', 'It is user-specific and needs no SEO.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه اللي بيعمله `hydrate on interaction`؟', 'What does `hydrate on interaction` do?'),
      options: [
        t('الـ HTML ظاهر من السيرفر والـ JS بيتحمل أول تفاعل', 'HTML is shown from the server; JS loads on first interaction'),
        t('الـ block مش بيترندر على السيرفر', 'The block is not server-rendered'),
        t('بيعمل hydrate للصفحة كلها عند أول click', 'Hydrates the whole page on first click'),
      ],
      answer: 0,
      explanation: t('incremental hydration بيأجل الـ JS لكن الـ HTML موجود.', 'Incremental hydration defers JS while the HTML is present.'),
      difficulty: 'advanced',
    },
    {
      q: t('فين تكتب كود بيستخدم `window` بأمان؟', 'Where do you safely write code that uses `window`?'),
      options: ['`afterNextRender`', '`constructor`', '`ngOnInit`'],
      answer: 0,
      explanation: t('`afterNextRender` بيتنفذ في المتصفح بس.', '`afterNextRender` only runs in the browser.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('خطة render لموقع e-commerce', 'A render plan for an e-commerce site'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب `serverRoutes` لـ: الرئيسية، `/category/:slug` (20 قسم)، `/product/:id`، `/cart`، `/checkout`', 'Write `serverRoutes` for: home, `/category/:slug` (20 categories), `/product/:id`, `/cart`, `/checkout`'),
        t('برر كل اختيار', 'Justify each choice'),
      ],
      solution: {
        lang: 'typescript',
        code: `export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },             // static-ish, best LCP, rebuilt on deploy
  {
    path: 'category/:slug',
    renderMode: RenderMode.Prerender,                          // small known set, SEO-critical
    getPrerenderParams: async () => (await inject(CatalogApi).categories()).map(c => ({ slug: c.slug })),
  },
  { path: 'product/:id', renderMode: RenderMode.Server },     // price/stock change, too many ids to prerender
  { path: 'cart', renderMode: RenderMode.Client },            // per-user, no SEO
  { path: 'checkout', renderMode: RenderMode.Client },        // per-user, sensitive, never cache
  { path: '**', renderMode: RenderMode.Server },
];`,
      },
      explanation: t(
        'المعيار: SEO + هل البيانات ثابتة + هل خاصة بالمستخدم. المنتجات كتير ومتغيرة فـ SSR؛ السلة والدفع خاصين فـ CSR.',
        'The criteria: SEO + data volatility + user specificity. Products are many and volatile so SSR; cart and checkout are private so CSR.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ hydration في Angular وإيه الجديد في incremental hydration.', 'Explain hydration in Angular and what incremental hydration adds.'),
      a: t(
        "الـ hydration بيعيد استخدام الـ DOM اللي السيرفر عمله ويربط الـ listeners والـ state بدل ما يعمل render من الأول. الـ incremental بيخلي blocks جوه `@defer` تفضل dehydrated ومن غير JS لحد trigger (`viewport`، `interaction`، `idle`، `timer`، `never`)، ومع event replay التفاعلات اللي حصلت قبل كده مش بتضيع. النتيجة JS أقل وINP و TTI أحسن.",
        "Hydration reuses the server-rendered DOM, attaching listeners and state instead of re-rendering. Incremental hydration keeps `@defer` blocks dehydrated with no JS until a trigger (`viewport`, `interaction`, `idle`, `timer`, `never`), and event replay ensures earlier interactions are not lost. The result is less JS and better INP/TTI.",
      ),
      level: 'advanced',
      kind: 'concept',
    },
    {
      q: t('الصفحة بتعمل نفس طلب الـ API مرتين مع SSR. ليه؟', 'The page makes the same API request twice with SSR. Why?'),
      a: t(
        "غالبًا الـ transfer cache مش شغال: إما مش مستخدم `HttpClient`، أو `provideClientHydration` مش موجود، أو الطلب فيه `Authorization` header أو POST (مستثنيين افتراضيًا)، أو الـ URL مختلف بين السيرفر والـ client (relative vs absolute).",
        "Most likely the transfer cache is not in effect: not using `HttpClient`, missing `provideClientHydration`, the request has an `Authorization` header or is a POST (excluded by default), or the URL differs between server and client (relative vs absolute).",
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['angular-performance', 'angular-control-flow', 'angular-http', 'nextjs', 'fe-arch'],
  realWorld: [
    t('مواقع e-commerce بتعتمد على SSR عشان SEO وسرعة أول صفحة.', 'E-commerce sites rely on SSR for SEO and first-page speed.'),
    t('Blogs و docs بـ prerender كامل على CDN.', 'Blogs and docs fully prerendered on a CDN.'),
    t('Link previews في WhatsApp بتعتمد على OG tags من الـ SSR.', 'WhatsApp link previews depend on OG tags from SSR.'),
  ],
};

export default lesson;
