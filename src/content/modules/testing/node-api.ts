import { t, p, ul, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-node-api',
  title: t('اختبار الـ APIs في Node: Integration Tests بـ Supertest و node:test', 'Testing Node APIs: Integration Tests with Supertest and node:test'),
  summary: t(
    'إزاي تختبر Express API من بره زي الـ client: الـ test runner المدمج `node:test` و Vitest، supertest، قاعدة بيانات حقيقية بـ Testcontainers، عزل الـ tests بالـ transactions، اختبار الـ auth والـ errors، وعمل mock للـ APIs الخارجية بـ MSW.',
    'How to test an Express API from the outside like a client: the built-in `node:test` runner and Vitest, supertest, a real database with Testcontainers, isolating tests with transactions, testing auth and errors, and mocking external APIs with MSW.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('اختبار الـ Backend', 'Backend Testing'),
  prerequisites: ['testing-unit-vitest', 'testing-test-doubles'],
  objectives: [
    t('تفصل الـ app عن الـ server عشان تختبره من غير port', 'Separate the app from the server to test without a port'),
    t('تكتب integration tests بـ supertest على `node:test` و Vitest', 'Write integration tests with supertest on `node:test` and Vitest'),
    t('تستخدم database حقيقية معزولة لكل test', 'Use a real, isolated database per test'),
    t('تختبر الـ authentication والـ authorization والـ validation errors', 'Test authentication, authorization and validation errors'),
    t('تعمل mock للـ HTTP calls الخارجية على مستوى الـ network بـ MSW', 'Mock outbound HTTP at the network level with MSW'),
  ],
  sections: [
    sec('why', t('ليه integration tests للـ API؟', 'Why integration tests for APIs?'), [
      p(
        "زي ما شفنا في [[testing-intro]]، الـ unit tests بتختبر function لوحدها. لكن في الـ API، أغلب الـ bugs بتحصل في **الوصلات**: middleware مترتب غلط، validation ناقص، query بترجع حاجة غلط، status code مش مظبوط، authz ناسي. الـ integration test بيبعت HTTP request حقيقي للـ app (من غير network فعلي) ويتأكد من الـ response والـ DB — يعني بيختبر الـ **contract** اللي الـ frontend بيعتمد عليه.",
        "As we saw in [[testing-intro]], unit tests check a function in isolation. In an API, though, most bugs live in the **seams**: misordered middleware, missing validation, a wrong query, an incorrect status code, a forgotten authz check. An integration test sends a real HTTP request to the app (without an actual network) and asserts on the response and the DB — it tests the **contract** the frontend relies on.",
      ),
      diagram(`
        flowchart LR
          T["Test: supertest request"] --> APP["Express app in-process"]
          APP --> MW["middleware: auth, validation"]
          MW --> H["route handler"]
          H --> DB[("real Postgres in Docker")]
          H --> EXT["external API"]
          EXT -. "intercepted by MSW" .-> FAKE["fake response"]
      `, t('الـ DB حقيقية، والـ services الخارجية بس هي اللي بتتعمل mock.', 'The DB is real; only external services are mocked.')),
    ]),
    sec('app-server', t('افصل الـ app عن الـ listen', 'Separate the app from listen()'), [
      code('typescript', `
        // src/app.ts — builds the app, no side effects
        import express from 'express';
        export function createApp(deps: { db: Db; payments: PaymentsClient }) {
          const app = express();
          app.use(express.json());
          app.use('/api/orders', ordersRouter(deps));
          app.use(errorHandler);
          return app;
        }

        // src/server.ts — the only file that opens a port
        import { createApp } from './app';
        createApp({ db: createDb(process.env.DATABASE_URL!), payments: new PaymentsClient() }).listen(3000);
      `, {
        notes: [
          [3, 'الـ dependencies بتتحقن، فالـ test يقدر يدي DB تانية أو payments client مختلف.', 'Dependencies are injected, so tests can supply a different DB or payments client.'],
          [13, 'الـ tests عمرها ما بتستورد `server.ts`، فمفيش port conflicts لما الـ tests تشتغل parallel.', 'Tests never import `server.ts`, so there are no port conflicts in parallel runs.'],
        ],
      }),
    ]),
    sec('node-test', t('الـ runner المدمج: node:test', 'The built-in runner: node:test'), [
      p(
        "من Node 20، في test runner مدمج stable: `node:test` و `node:assert`. مفيش dependencies، سريع، وكفاية جداً للـ backend. لو المشروع TypeScript، Node 22.18+ / 23.6+ بيشغل `.ts` مباشرة (type stripping).",
        "Since Node 20 there is a stable built-in runner: `node:test` with `node:assert`. Zero dependencies, fast, and perfectly adequate for backends. For TypeScript, Node 22.18+ / 23.6+ runs `.ts` directly (type stripping).",
      ),
      code('typescript', `
        // test/orders.test.ts
        import { describe, it, before, after, beforeEach } from 'node:test';
        import assert from 'node:assert/strict';
        import request from 'supertest';
        import { createApp } from '../src/app.ts';
        import { setupTestDb } from './helpers/db.ts';

        describe('POST /api/orders', () => {
          let app, db, teardown;
          before(async () => { ({ db, teardown } = await setupTestDb()); app = createApp({ db, payments: fakePayments() }); });
          after(() => teardown());
          beforeEach(() => db.truncate(['orders', 'users']));

          it('creates an order for the authenticated user', async () => {
            const user = await db.users.insert({ email: 'mona@test.io' });
            const res = await request(app)
              .post('/api/orders')
              .set('Authorization', \`Bearer \${tokenFor(user)}\`)
              .send({ items: [{ sku: 'TEA-01', qty: 2 }] })
              .expect('Content-Type', /json/)
              .expect(201);

            assert.equal(res.body.status, 'pending');
            assert.match(res.headers.location, /^\\/api\\/orders\\/\\d+$/);
            const rows = await db.query('SELECT user_id, total_cents FROM orders');
            assert.deepEqual(rows, [{ user_id: user.id, total_cents: 9000 }]);
          });

          it('returns 401 without a token', async () => {
            await request(app).post('/api/orders').send({ items: [] }).expect(401);
          });

          it('returns 422 problem details for invalid input', async () => {
            const res = await request(app).post('/api/orders')
              .set('Authorization', \`Bearer \${tokenFor(await db.users.insert({ email: 'a@b.c' }))}\`)
              .send({ items: [{ sku: '', qty: 0 }] })
              .expect(422);
            assert.equal(res.headers['content-type'], 'application/problem+json; charset=utf-8');
            assert.deepEqual(Object.keys(res.body.errors).sort(), ['items.0.qty', 'items.0.sku']);
          });
        });
      `, {
        notes: [
          [16, '`request(app)` بيشغل الـ app على port مؤقت داخلياً ويقفله بعد الـ request.', '`request(app)` binds the app to an ephemeral port internally and closes it after the request.'],
          [25, 'مش بنكتفي بالـ response: بنتأكد إن الـ DB اتغيرت صح (الـ side effect).', 'We do not stop at the response: we assert the DB changed correctly (the side effect).'],
        ],
      }),
      code('bash', `
        node --test --test-concurrency=1 'test/**/*.test.ts'
        node --test --experimental-test-coverage test/
      `, {
        output: `
          ▶ POST /api/orders
            ✔ creates an order for the authenticated user (48ms)
            ✔ returns 401 without a token (4ms)
            ✔ returns 422 problem details for invalid input (9ms)
          ▶ POST /api/orders (63ms)
          ℹ tests 3  pass 3  fail 0
        `,
      }),
      version(
        "Node 22+: `node --test` بيدعم glob patterns، `--watch`، `mock.timers`، و snapshot testing (`t.assert.snapshot`). لو عندك Vitest في الـ frontend، تقدر تستخدمه في الـ backend بنفس الـ API بالظبط (`describe/it/expect`) — الاختيار ذوق وتوحيد أدوات.",
        "Node 22+: `node --test` supports glob patterns, `--watch`, `mock.timers` and snapshot testing (`t.assert.snapshot`). If your frontend uses Vitest you can use it on the backend with the identical API (`describe/it/expect`) — the choice is taste and tool consistency.",
      ),
    ]),
    sec('database', t('قاعدة بيانات حقيقية ومعزولة', 'A real, isolated database'), [
      p(
        "SQLite in-memory بدل Postgres؟ مغري بس خطر: الـ SQL dialect مختلف (JSONB، `ON CONFLICT`، `ILIKE`)، والـ constraints والـ transactions بتتصرف مختلف. الـ bugs اللي هتلاقيها في production مش هتظهر. الأحسن: نفس الـ engine بـ **Testcontainers** أو docker-compose.",
        "SQLite in-memory instead of Postgres? Tempting but risky: the SQL dialect differs (JSONB, `ON CONFLICT`, `ILIKE`) and constraints and transactions behave differently. Production bugs will not show up. Better: the same engine via **Testcontainers** or docker-compose.",
      ),
      code('typescript', `
        // test/helpers/db.ts
        import { PostgreSqlContainer } from '@testcontainers/postgresql';
        import { migrate } from '../../src/db/migrate';

        export async function setupTestDb() {
          const container = await new PostgreSqlContainer('postgres:17-alpine').start();
          const db = createDb(container.getConnectionUri());
          await migrate(db);                                   // run the REAL migrations
          return { db, teardown: async () => { await db.close(); await container.stop(); } };
        }
      `),
      table(
        [t('استراتيجية العزل', 'Isolation strategy'), t('إزاي', 'How'), t('ملاحظات', 'Notes')],
        [t('Truncate قبل كل test', 'Truncate before each test'), '`TRUNCATE ... RESTART IDENTITY CASCADE`', t('بسيط وموثوق', 'Simple and reliable')],
        [t('Transaction + rollback', 'Transaction + rollback'), t('كل test جوه transaction بتترجع في الآخر', 'Each test runs in a transaction rolled back afterwards'), t('الأسرع، بس صعب لو الكود نفسه بيفتح transactions', 'Fastest, but awkward when code opens its own transactions')],
        [t('Schema/DB لكل worker', 'Schema/DB per worker'), t('`test_db_1`، `test_db_2` حسب الـ worker id', '`test_db_1`, `test_db_2` by worker id'), t('بيسمح بالـ parallelism', 'Enables parallelism')],
      ),
      tip(
        "اعمل **factories** للبيانات: `await createUser({ role: 'admin' })` بدل ما كل test يكتب insert كامل. لما الـ schema يتغير بتعدل في مكان واحد.",
        "Write data **factories**: `await createUser({ role: 'admin' })` rather than a full insert in each test. When the schema changes you update one place.",
      ),
    ]),
    sec('external', t('الـ APIs الخارجية بـ MSW', 'External APIs with MSW'), [
      p(
        "الـ app بتاعك بيكلم Stripe أو API شحن؟ ماينفعش الـ tests تكلم الحقيقي (بطيء، بفلوس، flaky). بدل ما تعمل `vi.mock` للـ module (كده بتختبر الـ mock مش الكود)، **MSW** بيعترض الـ `fetch` على مستوى الـ network، فالكود بتاعك بيشتغل زي ما هو بالظبط بما فيه الـ serialization والـ headers والـ error handling.",
        "Your app calls Stripe or a shipping API? Tests must not hit the real one (slow, costly, flaky). Instead of `vi.mock`-ing the module (then you test the mock, not the code), **MSW** intercepts `fetch` at the network level, so your code runs exactly as written, including serialization, headers and error handling.",
      ),
      code('typescript', `
        import { setupServer } from 'msw/node';
        import { http, HttpResponse } from 'msw';

        const server = setupServer(
          http.post('https://api.shipper.example/v1/quotes', async ({ request }) => {
            const body = await request.json();
            return HttpResponse.json({ price_cents: body.weight_kg * 1500, eta_days: 2 });
          }),
        );
        before(() => server.listen({ onUnhandledRequest: 'error' }));
        afterEach(() => server.resetHandlers());
        after(() => server.close());

        it('returns 502 when the shipper is down', async () => {
          server.use(http.post('https://api.shipper.example/v1/quotes', () => HttpResponse.error()));
          const res = await request(app).post('/api/shipping/quote').send({ weight_kg: 2 }).expect(502);
          assert.equal(res.body.title, 'Shipping provider unavailable');
        });
      `, {
        notes: [
          [10, '`onUnhandledRequest: \'error\'` بيفشل الـ test لو الكود كلم URL مانعملهوش handler — مفيش network calls بالغلط.', '`onUnhandledRequest: \'error\'` fails tests that call an unhandled URL — no accidental network calls.'],
          [15, 'override لـ test واحد عشان نختبر الـ failure path.', 'A per-test override to exercise the failure path.'],
        ],
      }),
      warn(
        "اختبر الـ **unhappy paths**: 401، 403 (يوزر تاني)، 404، 409 (duplicate)، 422، timeout من الـ external API. أغلب الـ production incidents بتيجي من هنا، مش من الـ happy path.",
        "Test the **unhappy paths**: 401, 403 (another user), 404, 409 (duplicate), 422, external API timeouts. Most production incidents come from here, not the happy path.",
      ),
      mistake(
        "Tests بتعتمد على ترتيب بعض (test 2 بيستخدم الأوردر اللي test 1 عمله). أول ما تشغلهم parallel أو `--test-only` كل حاجة تبوظ. كل test يجهز بياناته بنفسه.",
        "Tests depending on each other's order (test 2 uses the order test 1 created). Run them in parallel or with `--test-only` and everything breaks. Each test sets up its own data.",
      ),
      best(
        "لكل endpoint على الأقل: happy path + no auth (401) + wrong user (403/404) + invalid input (422). ده بيغطي أهم بنود الـ [[security|OWASP API Top 10]] أوتوماتيك.",
        "For every endpoint at least: happy path + no auth (401) + wrong user (403/404) + invalid input (422). That automatically covers the key [[security|OWASP API Top 10]] items.",
      ),
      ul(
        ["شغّل الـ integration tests في CI بـ service container لـ Postgres (GitHub Actions `services:`).", "Run integration tests in CI with a Postgres service container (GitHub Actions `services:`)."],
        ["في NestJS نفس الفكرة: `Test.createTestingModule(...).compile()` ثم `app.getHttpServer()` مع supertest ([[nestjs]]).", "NestJS follows the same idea: `Test.createTestingModule(...).compile()` then `app.getHttpServer()` with supertest ([[nestjs]])."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه نفصل `createApp()` عن `listen()`؟', 'Why separate `createApp()` from `listen()`?'),
      options: [
        t('عشان الأداء', 'For performance'),
        t('عشان الـ tests تستخدم الـ app من غير port ثابت وتحقن dependencies', 'So tests can use the app without a fixed port and inject dependencies'),
        t('Express بيطلب كده', 'Express requires it'),
        t('عشان الـ TypeScript', 'For TypeScript'),
      ],
      answer: 1,
      explanation: t('supertest بيشغل الـ app على port مؤقت لكل request.', 'supertest binds the app to an ephemeral port per request.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه عيب SQLite in-memory بدل Postgres في الـ tests؟', 'What is the drawback of SQLite in-memory instead of Postgres in tests?'),
      options: [t('بطيء', 'It is slow'), t('الـ dialect والـ behavior مختلفين فـ bugs حقيقية مش هتظهر', 'Dialect and behavior differ, so real bugs stay hidden'), t('مش بيدعم tables', 'No table support'), t('مفيش عيب', 'None')],
      answer: 1,
      explanation: t('اختبر على نفس الـ engine اللي في production.', 'Test against the same engine as production.'),
      difficulty: 'intermediate',
    },
    {
      q: t('MSW أحسن من `vi.mock(\'./shipperClient\')` ليه؟', 'Why is MSW better than `vi.mock(\'./shipperClient\')`?'),
      options: [
        t('أسرع', 'Faster'),
        t('بيعترض على مستوى الـ network فالكود الحقيقي (serialization و error handling) بيتختبر', 'It intercepts at the network level, so the real code (serialization, error handling) is exercised'),
        t('مش محتاج setup', 'No setup needed'),
        t('بيكلم الـ API الحقيقي', 'It calls the real API'),
      ],
      answer: 1,
      explanation: t('الـ module mock بيستبدل الكود اللي عايز تختبره.', 'A module mock replaces the very code you want to test.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اختبر BOLA في endpoint', 'Test for BOLA on an endpoint'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك `GET /api/orders/:id`. اكتب tests تتأكد إن صاحب الأوردر ياخد 200، ويوزر تاني ياخد 404، ومن غير token 401.', 'Given `GET /api/orders/:id`, write tests asserting the owner gets 200, another user gets 404, and no token gets 401.'),
      ],
      hints: [t('اعمل يوزرين بـ factory وأوردر لواحد منهم.', 'Create two users with a factory and an order for one of them.')],
      solution: {
        lang: 'typescript',
        code: `describe('GET /api/orders/:id', () => {
  let owner, stranger, order;
  beforeEach(async () => {
    await db.truncate(['orders', 'users']);
    owner = await createUser();
    stranger = await createUser();
    order = await createOrder({ userId: owner.id });
  });

  it('200 for the owner', async () => {
    const res = await request(app).get('/api/orders/' + order.id)
      .set('Authorization', 'Bearer ' + tokenFor(owner)).expect(200);
    assert.equal(res.body.id, order.id);
  });

  it('404 for another user (no existence leak)', async () => {
    await request(app).get('/api/orders/' + order.id)
      .set('Authorization', 'Bearer ' + tokenFor(stranger)).expect(404);
  });

  it('401 without a token', async () => {
    await request(app).get('/api/orders/' + order.id).expect(401);
  });
});`,
      },
      explanation: t('الـ tests دي بتمنع رجوع أخطر ثغرة في الـ APIs بعد أي refactor.', 'These tests prevent the most serious API vulnerability from regressing after any refactor.'),
    },
  ],
  interview: [
    {
      q: t('إزاي بتكتب integration tests لـ REST API في Node؟', 'How do you write integration tests for a REST API in Node?'),
      a: t(
        "بفصل الـ app factory عن الـ server، وبستخدم supertest يبعت requests للـ app in-process. الـ DB حقيقية (Postgres في Testcontainers) بالـ migrations الحقيقية، والعزل بـ truncate أو transaction rollback، والبيانات بـ factories. الـ external APIs بـ MSW مع `onUnhandledRequest: error`. بختبر الـ status والـ headers والـ body والـ DB side effects، والـ unhappy paths (401/403/404/422/5xx).",
        "I separate the app factory from the server and use supertest to send requests to the in-process app. The DB is real (Postgres via Testcontainers) with real migrations, isolated by truncate or transaction rollback, with data from factories. External APIs are mocked with MSW using `onUnhandledRequest: error`. I assert status, headers, body and DB side effects, plus the unhappy paths (401/403/404/422/5xx).",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('الـ integration tests بقت بطيئة (10 دقايق). هتعمل إيه؟', 'Integration tests now take 10 minutes. What do you do?'),
      a: t(
        "أقيس الأول: إيه أبطأ tests؟ بعدين: container واحد لكل الـ run مش لكل file، transaction rollback بدل truncate، DB لكل worker عشان أشغل parallel، factories أقل (مش لازم أعمل 50 row)، أنقل منطق البيزنس التفصيلي لـ unit tests وأخلي الـ integration للـ contract، و sharding في الـ CI.",
        "Measure first: which tests are slowest? Then: one container per run instead of per file, transaction rollback instead of truncate, a DB per worker to run in parallel, leaner factories (no need for 50 rows), move detailed business logic into unit tests and keep integration tests for the contract, and shard in CI.",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['testing-intro', 'testing-unit-vitest', 'testing-test-doubles', 'testing-laravel', 'testing-e2e-playwright', 'express', 'node', 'nestjs'],
  realWorld: [
    t('Testcontainers بقى الـ standard في Java و Node و .NET لاختبار الـ DB و Redis و Kafka الحقيقيين.', 'Testcontainers became the standard in Java, Node and .NET for testing against real DB, Redis and Kafka.'),
    t('فرق كتير بتشغل نفس الـ MSW handlers في الـ backend tests وفي الـ frontend tests وفي الـ Storybook.', 'Many teams reuse the same MSW handlers across backend tests, frontend tests and Storybook.'),
  ],
};
export default lesson;
