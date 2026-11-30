import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-versioning-contracts',
  title: t('الـ Versioning والـ API Contracts و OpenAPI', 'Versioning, API Contracts and OpenAPI'),
  summary: t(
    'إزاي تطور الـ API من غير ما تكسر العملاء: breaking vs non-breaking changes، استراتيجيات الـ versioning، والـ deprecation، وإزاي OpenAPI يبقى العقد اللي بيولد docs و types و mocks و tests.',
    'How to evolve an API without breaking clients: breaking vs non-breaking changes, versioning strategies, deprecation, and how OpenAPI becomes the contract that generates docs, types, mocks and tests.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('تصميم الـ API', 'API Design'),
  prerequisites: ['api-design-rest-fundamentals', 'api-design-validation-errors'],
  objectives: [
    t('تفرق بين التغيير اللي بيكسر العملاء والتغيير الآمن', 'Distinguish breaking from non-breaking changes'),
    t('تقارن URL versioning و header versioning و date-based versioning', 'Compare URL, header and date-based versioning'),
    t('تكتب OpenAPI 3.1 spec وتولد منه TypeScript types للـ frontend', 'Write an OpenAPI 3.1 spec and generate frontend TypeScript types from it'),
    t('تعمل deprecation محترم بـ `Deprecation` و `Sunset` headers', 'Run a polite deprecation using `Deprecation` and `Sunset` headers'),
  ],
  sections: [
    sec('why', t('ليه محتاجين عقد و versioning؟', 'Why contracts and versioning?'), [
      p(
        "بص، الـ API بتاعك أول ما حد يستخدمه بقى **وعد**. تطبيق موبايل نزل على Play Store من 6 شهور لسه بيكلم الـ endpoint القديم، ومش هتقدر تجبر كل الناس يعملوا update. لو غيرت اسم حقل من `price` لـ `priceCents` النهارده، التطبيق ده هيقع عند آلاف المستخدمين. عشان كده بنتعامل مع الـ API كـ **contract**: شكل الـ request والـ response والـ status codes والأخطاء متفق عليهم ومكتوبين.",
        "Once anyone consumes your API it becomes a **promise**. A mobile app shipped six months ago still calls the old endpoint and you cannot force every user to update. Rename `price` to `priceCents` today and that app crashes for thousands of users. So we treat the API as a **contract**: request and response shapes, status codes and errors are agreed and written down.",
      ),
      h('Breaking vs non-breaking', 'Breaking vs non-breaking'),
      table(
        [t('التغيير', 'Change'), t('بيكسر؟', 'Breaking?'), t('ليه', 'Why')],
        [t('إضافة حقل جديد في الـ response', 'Adding a response field'), t('لأ', 'No'), t('العملاء الكويسين بيتجاهلوا الحقول اللي ميعرفوهاش', 'Well-behaved clients ignore unknown fields')],
        [t('إضافة endpoint جديد', 'Adding an endpoint'), t('لأ', 'No'), t('محدش بيستخدمه لسه', 'Nobody depends on it yet')],
        [t('إضافة query param اختياري', 'Adding an optional query param'), t('لأ', 'No'), t('الـ default بيحافظ على السلوك القديم', 'The default preserves old behaviour')],
        [t('شيل أو تغيير اسم حقل', 'Removing or renaming a field'), t('أيوه', 'Yes'), t('العميل بيقرا `undefined`', 'The client reads `undefined`')],
        [t('تغيير نوع حقل (string → number)', 'Changing a field type (string → number)'), t('أيوه', 'Yes'), t('الـ parsing والحسابات بتبوظ', 'Parsing and arithmetic break')],
        [t('حقل اختياري في الـ request بقى إجباري', 'Optional request field becomes required'), t('أيوه', 'Yes'), t('الطلبات القديمة هترجع 422', 'Old requests now get 422')],
        [t('إضافة قيمة جديدة لـ enum في الـ response', 'Adding a new enum value to a response'), t('غالباً أيوه', 'Often yes'), t('`switch` في العميل ملوش case ليها', 'A client `switch` has no case for it')],
        [t('تغيير status code (200 → 201)', 'Changing a status code (200 → 201)'), t('ممكن', 'Possibly'), t('عملاء بيقارنوا بـ `=== 200`', 'Clients comparing `=== 200`')],
      ),
      tip(
        "القاعدة الذهبية: **Be conservative in what you send, liberal in what you accept** (Postel's law). وعلّم الـ frontend إنه يتجاهل الحقول المجهولة ويتعامل مع enum values جديدة بـ default case.",
        "Golden rule: **be conservative in what you send, liberal in what you accept** (Postel's law). Teach frontends to ignore unknown fields and handle unknown enum values with a default case.",
      ),
    ]),
    sec('strategies', t('استراتيجيات الـ versioning', 'Versioning strategies'), [
      table(
        [t('الاستراتيجية', 'Strategy'), t('مثال', 'Example'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
        ['URL path', '`GET /v2/orders`', t('واضح، سهل في الـ logs والـ caching والـ routing', 'Obvious, easy in logs, caching and routing'), t('الـ URI المفروض يمثل resource مش version', 'A URI should identify a resource, not a version')],
        ['Custom header', '`Api-Version: 2`', t('URLs نضيفة', 'Clean URLs'), t('مخفي؛ لازم `Vary: Api-Version` للـ cache', 'Hidden; needs `Vary: Api-Version` for caches')],
        ['Media type', '`Accept: application/vnd.shop.v2+json`', t('"RESTful" جداً، version لكل representation', 'Very "RESTful", per-representation version'), t('صعب في التجربة والـ tooling', 'Awkward to test and tool')],
        [t('Date-based', 'Date-based'), '`Stripe-Version: 2024-06-20`', t('تغييرات صغيرة متكررة، كل account متثبت على تاريخ', 'Small frequent changes, each account pinned to a date'), t('محتاج طبقة transformations في السيرفر', 'Needs a server-side transformation layer')],
      ),
      p(
        "للأغلبية: **URL major version** (`/v1`) + تغييرات non-breaking جوه نفس الـ version. متعملش `v2` إلا لما تكون مجبر. كل version عايشة = كود لازم تعمله maintain وتختبره.",
        "For most teams: **URL major version** (`/v1`) plus non-breaking changes inside the same version. Do not create `v2` unless forced. Every live version is code you must maintain and test.",
      ),
      code('typescript', `
        import express from 'express';
        import { ordersV1 } from './v1/orders.routes';
        import { ordersV2 } from './v2/orders.routes';

        const app = express();
        app.use('/v1/orders', deprecate('2027-06-30'), ordersV1);
        app.use('/v2/orders', ordersV2);

        function deprecate(sunsetIso: string): express.RequestHandler {
          return (_req, res, next) => {
            res.set('Deprecation', '@1767225600');            // RFC 9745: when it was deprecated
            res.set('Sunset', new Date(sunsetIso).toUTCString()); // RFC 8594: when it stops working
            res.set('Link', '</docs/migrate-v2>; rel="deprecation"; type="text/html"');
            next();
          };
        }
      `, {
        title: t('Express: نسختين جنب بعض مع deprecation headers', 'Express: two versions side by side with deprecation headers'),
        notes: [
          ['6-7', 'كل version ليها router منفصل، والـ services تحتهم ممكن تبقى مشتركة.', 'Each version has its own router; the services underneath can be shared.'],
          ['11', '`Deprecation` بقيمة Unix timestamp مسبوق بـ `@` (RFC 9745).', '`Deprecation` carries a Unix timestamp prefixed with `@` (RFC 9745).'],
          ['12', '`Sunset` بيقول للعميل امتى الـ endpoint هيبطل يشتغل خالص.', '`Sunset` tells the client when the endpoint stops working entirely.'],
        ],
      }),
      info(
        "في [[nestjs]] فيه `app.enableVersioning({ type: VersioningType.URI })` و `@Version('2')`، وفي [[laravel]] بتعمل route groups بـ `prefix('v2')`. الفكرة واحدة.",
        "[[nestjs]] has `app.enableVersioning({ type: VersioningType.URI })` and `@Version('2')`; in [[laravel]] you use route groups with `prefix('v2')`. Same idea.",
      ),
      ol(
        ["أعلن الـ deprecation في الـ docs والـ changelog وابعت `Deprecation`/`Sunset` headers.", "Announce the deprecation in docs and changelog and send `Deprecation`/`Sunset` headers."],
        ["راقب مين لسه بيستخدم v1 (logs بالـ API key أو الـ User-Agent).", "Monitor who still calls v1 (logs by API key or User-Agent)."],
        ["كلم أكبر العملاء مباشرة، واعمل brownouts (اقفل v1 ساعة) قبل الموعد.", "Contact the biggest consumers directly and run brownouts (disable v1 for an hour) before the date."],
        ["بعد الـ Sunset رجّع `410 Gone` مع لينك الـ migration guide.", "After sunset return `410 Gone` with a link to the migration guide."],
      ),
    ]),
    sec('openapi', t('OpenAPI: العقد المكتوب', 'OpenAPI: the written contract'), [
      p(
        "**OpenAPI** (اسمها القديم Swagger) هي specification بـ YAML أو JSON بتوصف كل endpoint: الـ path، الـ params، الـ body، الـ responses، والـ auth. النسخة الحالية 3.1 متوافقة بالكامل مع JSON Schema. من الملف ده بتطلع: docs تفاعلية (Swagger UI / Redoc / Scalar)، TypeScript types، client SDKs، mock server، و contract tests.",
        "**OpenAPI** (formerly Swagger) is a YAML or JSON specification describing every endpoint: path, params, body, responses and auth. The current 3.1 version is fully aligned with JSON Schema. From that one file you get interactive docs (Swagger UI / Redoc / Scalar), TypeScript types, client SDKs, a mock server and contract tests.",
      ),
      code('yaml', `
        openapi: 3.1.0
        info: { title: Shop API, version: 1.4.0 }
        servers: [{ url: https://api.shop.example/v1 }]
        paths:
          /orders/{id}:
            get:
              operationId: getOrder
              parameters:
                - { name: id, in: path, required: true, schema: { type: string } }
              security: [{ bearerAuth: [] }]
              responses:
                '200':
                  description: The order
                  content:
                    application/json:
                      schema: { $ref: '#/components/schemas/Order' }
                '404':
                  description: Not found
                  content:
                    application/problem+json:
                      schema: { $ref: '#/components/schemas/Problem' }
        components:
          securitySchemes:
            bearerAuth: { type: http, scheme: bearer, bearerFormat: JWT }
          schemas:
            Order:
              type: object
              required: [id, status, totalCents]
              properties:
                id: { type: string }
                status: { type: string, enum: [pending, paid, shipped] }
                totalCents: { type: integer, minimum: 0 }
            Problem:
              type: object
              properties:
                type: { type: string }
                title: { type: string }
                status: { type: integer }
                detail: { type: string }
      `, {
        title: t('openapi.yaml', 'openapi.yaml'),
        notes: [
          ['2', 'الـ `info.version` هو version الـ document (semver)، مش لازم يساوي `/v1`.', '`info.version` is the document version (semver), not necessarily equal to `/v1`.'],
          ['7', '`operationId` بيبقى اسم الـ function في الـ SDK المتولد — اختاره بعناية.', '`operationId` becomes the function name in generated SDKs — choose it carefully.'],
          ['20', 'الأخطاء بـ `application/problem+json` زي ما شفنا في [[api-design-validation-errors]].', 'Errors use `application/problem+json`, as in [[api-design-validation-errors]].'],
        ],
      }),
      h('Design-first ولا code-first؟', 'Design-first vs code-first'),
      ul(
        ["**Design-first**: تكتب الـ YAML الأول، الـ frontend والـ backend يتفقوا عليه في PR، والـ frontend يشتغل على mock server (Prism) قبل ما الـ backend يخلص.", "**Design-first**: write the YAML first, frontend and backend agree on it in a PR, and the frontend works against a mock server (Prism) before the backend is done."],
        ["**Code-first**: الـ spec بتتولد من الكود — `@nestjs/swagger` decorators، أو `zod-to-openapi` في Express، أو Scramble في Laravel. أسرع، بس خطر إن الـ API يتصمم بالصدفة.", "**Code-first**: the spec is generated from code — `@nestjs/swagger` decorators, `zod-to-openapi` in Express, or Scramble in Laravel. Faster, but the API risks being designed by accident."],
      ),
    ]),
    sec('codegen', t('من العقد للـ frontend: types متولدة', 'From contract to frontend: generated types'), [
      code('bash', `
        npm i -D openapi-typescript
        npm i openapi-fetch
        npx openapi-typescript ./openapi.yaml -o src/api/schema.d.ts
      `),
      code('typescript', `
        import createClient from 'openapi-fetch';
        import type { paths } from './schema';

        export const api = createClient<paths>({ baseUrl: import.meta.env.VITE_API_URL });

        const { data, error } = await api.GET('/orders/{id}', {
          params: { path: { id: 'o_123' } },
        });
        if (error) console.error(error.detail);   // typed as Problem
        else console.log(data.totalCents);        // typed as number
      `, {
        notes: [
          ['4', 'الـ base URL جاي من env variable — مختلف بين dev و staging و prod.', 'The base URL comes from an env variable — different for dev, staging and prod.'],
          ['6', 'لو كتبت path غلط أو نسيت `id`، الـ TypeScript compiler هيرفض.', 'A wrong path or a missing `id` is rejected by the TypeScript compiler.'],
          ['10', 'لو الـ backend غير اسم الحقل في الـ spec، الـ build بتاع الـ frontend هيفشل بدل ما المستخدم يكتشف.', 'If the backend renames the field in the spec, the frontend build fails instead of users finding out.'],
        ],
      }),
      diagram(`
        flowchart LR
          Spec["openapi.yaml (source of truth)"] --> Docs["Swagger UI / Redoc"]
          Spec --> Types["openapi-typescript -> FE types"]
          Spec --> Mock["Prism mock server"]
          Spec --> Lint["Spectral lint + oasdiff breaking check in CI"]
          Spec --> Tests["Contract tests vs real backend"]
      `, t('العقد واحد والمخرجات كتير.', 'One contract, many outputs.')),
      best(
        "حط `oasdiff breaking old.yaml new.yaml` في الـ CI: أي PR بيعمل breaking change في نفس الـ major version يفشل أوتوماتيك.",
        "Put `oasdiff breaking old.yaml new.yaml` in CI: any PR that introduces a breaking change inside the same major version fails automatically.",
      ),
      version(
        "OpenAPI 3.1 (2021) بقى superset من JSON Schema 2020-12؛ `nullable: true` بتاعة 3.0 اتشالت واتستبدلت بـ `type: [string, 'null']`.",
        "OpenAPI 3.1 (2021) is a superset of JSON Schema 2020-12; 3.0's `nullable: true` was removed in favour of `type: [string, 'null']`.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "إنك تعمل `v2` لكل تغيير صغير. بعد سنة هيبقى عندك 6 versions محدش عارف يمسح أي واحدة.",
        "Bumping to `v2` for every small change. A year later you have six versions and nobody dares delete any.",
      ),
      mistake(
        "Docs مكتوبة بإيد في Notion ومش متربطة بالكود. بعد شهرين بتبقى كدابة. خلي الـ spec في الـ repo وتتعمل validate في الـ CI.",
        "Hand-written docs in Notion that are not tied to the code. Within two months they lie. Keep the spec in the repo and validate it in CI.",
      ),
      warn(
        "متطلعش الـ Swagger UI في الـ production لو الـ API داخلي — بتدي المهاجم خريطة كاملة. ولو public، اتأكد إن الـ endpoints الإدارية مش فيها.",
        "Do not expose Swagger UI in production for an internal API — it hands attackers a full map. If it is public, make sure admin endpoints are excluded.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي تغيير من دول non-breaking؟', 'Which change is non-breaking?'),
      options: [
        t('تغيير `price` من string لـ number', 'Changing `price` from string to number'),
        t('إضافة حقل `currency` جديد في الـ response', 'Adding a new `currency` field to the response'),
        t('جعل `phone` إجباري في الـ request', 'Making `phone` required in the request'),
        t('شيل حقل `legacyId`', 'Removing the `legacyId` field'),
      ],
      answer: 1,
      explanation: t('إضافة حقل في الـ response آمنة لأن العملاء بيتجاهلوا الحقول المجهولة.', 'Adding a response field is safe because clients ignore unknown fields.'),
      difficulty: 'beginner',
    },
    {
      q: t('لو بتعمل header versioning وفيه CDN، لازم تضيف إيه؟', 'With header versioning behind a CDN, what must you add?'),
      options: ['`Vary: Api-Version`', '`Cache-Control: no-store`', '`ETag`', '`Retry-After`'],
      answer: 0,
      explanation: t('من غير `Vary` الـ CDN ممكن يرجّع response الـ v1 لعميل طالب v2.', 'Without `Vary` the CDN may serve a v1 response to a client asking for v2.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ header اللي بيقول امتى الـ endpoint هيبطل يشتغل؟', 'Which header says when an endpoint will stop working?'),
      options: ['`Deprecation`', '`Sunset`', '`Expires`', '`Retry-After`'],
      answer: 1,
      explanation: t('`Sunset` (RFC 8594) هو تاريخ الإيقاف؛ `Deprecation` بيقول إنه اتعمله deprecate من امتى.', '`Sunset` (RFC 8594) is the shutdown date; `Deprecation` says since when it is deprecated.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ميزة الـ design-first الأساسية؟', 'The main benefit of design-first?'),
      options: [
        t('مش محتاج تكتب كود', 'You do not write code'),
        t('الـ frontend والـ backend يشتغلوا بالتوازي على عقد متفق عليه', 'Frontend and backend work in parallel against an agreed contract'),
        t('أسرع في الـ runtime', 'Faster at runtime'),
        t('مش محتاج versioning', 'No need for versioning'),
      ],
      answer: 1,
      explanation: t('الـ spec بيتراجع قبل الكود، والـ frontend بيشتغل على mock.', 'The spec is reviewed before code exists and the frontend works against a mock.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('خطط migration من v1 لـ v2', 'Plan a v1 → v2 migration'),
      difficulty: 'intermediate',
      requirements: [
        t('في v1 الـ `GET /v1/products` بيرجع `price: "199.99"` كـ string', 'In v1 `GET /v1/products` returns `price: "199.99"` as a string'),
        t('عايز v2 يرجع `price: { amountCents: 19999, currency: "EGP" }`', 'v2 should return `price: { amountCents: 19999, currency: "EGP" }`'),
        t('اكتب الـ Express routers، الـ deprecation middleware، والـ OpenAPI schema للـ Price', 'Write the Express routers, the deprecation middleware and the OpenAPI Price schema'),
      ],
      hints: [t('الاتنين يستخدموا نفس الـ service ويفرقوا في الـ mapper بس.', 'Both versions use the same service and differ only in the mapper.')],
      solution: {
        lang: 'typescript',
        code: `// shared service returns { id, name, priceCents, currency }
const toV1 = (p: Product) => ({ id: p.id, name: p.name, price: (p.priceCents / 100).toFixed(2) });
const toV2 = (p: Product) => ({ id: p.id, name: p.name, price: { amountCents: p.priceCents, currency: p.currency } });

v1.get('/', async (_req, res) => res.json((await products.list()).map(toV1)));
v2.get('/', async (_req, res) => res.json((await products.list()).map(toV2)));
app.use('/v1/products', deprecate('2027-06-30'), v1);
app.use('/v2/products', v2);

/* OpenAPI
Price:
  type: object
  required: [amountCents, currency]
  properties:
    amountCents: { type: integer, minimum: 0 }
    currency: { type: string, pattern: '^[A-Z]{3}$' }
*/`,
      },
      explanation: t(
        "الـ business logic واحد، والفرق في طبقة الـ presentation بس. ده بيخلي تكلفة الإبقاء على v1 قليلة لحد الـ sunset.",
        "Business logic is shared; only the presentation layer differs. That keeps the cost of keeping v1 alive low until sunset.",
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي بتطور API عام من غير ما تكسر العملاء؟', 'How do you evolve a public API without breaking clients?'),
      a: t(
        "أفضل additive changes جوه نفس الـ major version، أعامل أي rename كـ add-new + deprecate-old، أحط breaking-change detection (oasdiff) في الـ CI، ولما لازم أكسر أعمل major version جديدة مع deprecation headers وفترة sunset معلنة ومراقبة الاستخدام قبل الإيقاف.",
        "Prefer additive changes inside the same major version, treat any rename as add-new + deprecate-old, run breaking-change detection (oasdiff) in CI, and when I must break, ship a new major version with deprecation headers, an announced sunset period and usage monitoring before shutdown.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('Stripe بيعمل versioning إزاي؟', 'How does Stripe do versioning?')],
    },
    {
      q: t('URL versioning ولا header versioning؟', 'URL versioning or header versioning?'),
      a: t(
        "URL أوضح وأسهل في الـ debugging والـ caching والـ gateways، وده سبب إن أغلب الـ public APIs بتستخدمه. الـ header بيحافظ على URLs ثابتة بس مخفي ومحتاج `Vary`. الأهم من الاختيار إنك تقلل عدد الـ major versions.",
        "URL is more visible and easier for debugging, caching and gateways, which is why most public APIs use it. Headers keep URLs stable but are hidden and need `Vary`. More important than the choice is minimising the number of major versions.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ frontend اتكسر في الـ production عشان الـ backend غير حقل. إزاي تمنع ده يتكرر؟', 'The frontend broke in production because the backend renamed a field. How do you prevent a repeat?'),
      a: t(
        "أخلي الـ OpenAPI spec في الـ repo كـ source of truth، أولد منه types للـ frontend (openapi-typescript) فأي تغيير يكسر الـ build، أضيف oasdiff في الـ CI بتاع الـ backend، وأضيف contract tests بتشغل الـ spec ضد الـ backend الحقيقي.",
        "Keep the OpenAPI spec in the repo as the source of truth, generate frontend types from it (openapi-typescript) so any change breaks the build, add oasdiff to backend CI, and add contract tests that run the spec against the real backend.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['api-design-rest-fundamentals', 'api-design-validation-errors', 'api-design-fetch-axios-httpclient', 'scalability', 'nestjs'],
  realWorld: [
    t('Stripe بيثبت كل account على API version بالتاريخ، وبيطبق transformations للـ responses القديمة.', 'Stripe pins every account to a dated API version and applies transformations for older responses.'),
    t('GitHub REST API بيستخدم `X-GitHub-Api-Version: 2022-11-28` header.', 'The GitHub REST API uses the `X-GitHub-Api-Version: 2022-11-28` header.'),
    t('فرق كتير بتشغل Prism mock من الـ OpenAPI عشان الـ frontend يبدأ قبل الـ backend بأسابيع.', 'Many teams run a Prism mock from the OpenAPI spec so the frontend starts weeks before the backend.'),
  ],
};
export default lesson;
