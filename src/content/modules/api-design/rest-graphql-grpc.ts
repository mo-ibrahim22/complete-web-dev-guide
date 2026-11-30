import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-rest-graphql-grpc',
  title: t('REST vs GraphQL vs gRPC', 'REST vs GraphQL vs gRPC'),
  summary: t(
    'أساسيات GraphQL (schema, queries, mutations, resolvers, N+1 و DataLoader) و gRPC (Protocol Buffers, HTTP/2, streaming)، وجدول مقارنة عملي يقولك تستخدم إيه وإمتى.',
    'GraphQL fundamentals (schema, queries, mutations, resolvers, N+1 and DataLoader) and gRPC fundamentals (Protocol Buffers, HTTP/2, streaming), with a practical comparison table telling you which to use when.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('تصميم الـ API', 'API Design'),
  prerequisites: ['api-design-rest-fundamentals'],
  objectives: [
    t('تفهم over-fetching و under-fetching وإزاي GraphQL بيحلهم', 'Understand over-fetching and under-fetching and how GraphQL solves them'),
    t('تكتب GraphQL schema و resolvers وتحل مشكلة الـ N+1 بـ DataLoader', 'Write a GraphQL schema and resolvers and fix N+1 with DataLoader'),
    t('تكتب ملف `.proto` وتفهم أنواع الـ RPC الأربعة في gRPC', 'Write a `.proto` file and understand the four gRPC RPC types'),
    t('تختار بين REST و GraphQL و gRPC حسب العميل والفريق والأداء', 'Choose between REST, GraphQL and gRPC by client, team and performance needs'),
  ],
  sections: [
    sec('problem', t('المشكلة: شاشة واحدة ومية request', 'The problem: one screen, many requests'), [
      p(
        "تخيل صفحة بروفايل في تطبيق موبايل: بيانات المستخدم، آخر 5 posts، وعدد الـ followers. في REST كلاسيك ده ممكن يبقى 3 requests (**under-fetching**)، وكل واحد بيرجع حقول كتير مش محتاجها (**over-fetching**). على شبكة 3G في الصعيد ده فرق محسوس.",
        "Imagine a mobile profile screen: user details, the last 5 posts and the follower count. In classic REST that can be 3 requests (**under-fetching**), each returning many fields you do not need (**over-fetching**). On a slow mobile network that difference is very noticeable.",
      ),
      p(
        "فيه حلول في REST نفسه: `?fields=id,name` (sparse fieldsets)، `?include=posts` (compound documents)، أو endpoint مخصوص للشاشة (BFF). GraphQL جه يحل ده بشكل عام: العميل **بيوصف شكل الداتا اللي عايزها** والسيرفر بيرجعها بالظبط.",
        "REST has its own answers: `?fields=id,name` (sparse fieldsets), `?include=posts` (compound documents), or a screen-specific endpoint (BFF). GraphQL solves it generically: the client **describes the shape of the data it wants** and the server returns exactly that.",
      ),
    ]),
    sec('graphql', t('أساسيات GraphQL', 'GraphQL fundamentals'), [
      p(
        "GraphQL عبارة عن **query language + type system**. فيه endpoint واحد (عادة `POST /graphql`)، و schema مكتوبة بـ SDL بتعرف الـ types. فيه 3 أنواع عمليات: `query` (قراءة)، `mutation` (كتابة)، `subscription` (real-time عادة فوق WebSocket).",
        "GraphQL is a **query language plus a type system**. There is a single endpoint (usually `POST /graphql`) and a schema written in SDL that defines the types. There are three operation types: `query` (read), `mutation` (write) and `subscription` (real-time, usually over WebSocket).",
      ),
      code('graphql', `
        type User {
          id: ID!
          name: String!
          avatarUrl: String
          followersCount: Int!
          posts(first: Int = 10): [Post!]!
        }

        type Post {
          id: ID!
          title: String!
          author: User!
        }

        type Query {
          user(id: ID!): User
        }

        input CreatePostInput { title: String!, body: String! }

        type Mutation {
          createPost(input: CreatePostInput!): Post!
        }
      `, {
        title: t('الـ Schema (SDL)', 'The schema (SDL)'),
        notes: [
          ['2', '`!` يعني non-null — العقد بيضمن إن القيمة دي موجودة.', '`!` means non-null — the contract guarantees the value exists.'],
          ['6', 'الحقول ممكن تاخد arguments؛ ده بيخلي الـ pagination جزء من الـ schema.', 'Fields can take arguments; pagination becomes part of the schema.'],
          ['19', 'الـ `input` types للـ mutations — مش ممكن تستخدم output type كـ input.', '`input` types are for mutations — output types cannot be used as inputs.'],
        ],
      }),
      code('graphql', `
        query Profile($id: ID!) {
          user(id: $id) {
            name
            avatarUrl
            followersCount
            posts(first: 5) { id title }
          }
        }
      `, {
        title: t('الـ Query من العميل', 'The client query'),
        output: `
          {
            "data": {
              "user": {
                "name": "Mona",
                "avatarUrl": "https://cdn.example.com/u/7.webp",
                "followersCount": 1203,
                "posts": [{ "id": "p1", "title": "Hello" }]
              }
            }
          }
        `,
      }),
      h('الـ Resolvers ومشكلة الـ N+1', 'Resolvers and the N+1 problem'),
      p(
        "كل حقل في الـ schema ليه **resolver** — function بترجع قيمته. لو طلبت 50 post ولكل واحد `author`، الـ resolver بتاع `author` هيتنادى 50 مرة = 50 query للـ DB. ده الـ **N+1**. الحل: **DataLoader** بيجمع كل الـ ids اللي اتطلبت في نفس الـ tick ويعمل query واحدة `WHERE id IN (...)`.",
        "Every schema field has a **resolver** — a function that returns its value. If you request 50 posts each with `author`, the `author` resolver runs 50 times = 50 DB queries. That is **N+1**. The fix: **DataLoader** collects all ids requested in the same tick and issues one `WHERE id IN (...)` query.",
      ),
      code('typescript', `
        import DataLoader from 'dataloader';

        // one loader instance PER REQUEST (it caches)
        export function createLoaders(db: Db) {
          return {
            userById: new DataLoader<string, User>(async (ids) => {
              const rows = await db.user.findMany({ where: { id: { in: [...ids] } } });
              const byId = new Map(rows.map((u) => [u.id, u]));
              return ids.map((id) => byId.get(id) ?? new Error('User ' + id + ' not found'));
            }),
          };
        }

        export const resolvers = {
          Query: {
            user: (_: unknown, args: { id: string }, ctx: Ctx) => ctx.loaders.userById.load(args.id),
          },
          User: {
            posts: (user: User, args: { first: number }, ctx: Ctx) =>
              ctx.db.post.findMany({ where: { authorId: user.id }, take: Math.min(args.first, 50) }),
          },
          Post: {
            author: (post: Post, _: unknown, ctx: Ctx) => ctx.loaders.userById.load(post.authorId),
          },
          Mutation: {
            createPost: (_: unknown, { input }: { input: { title: string; body: string } }, ctx: Ctx) => {
              if (!ctx.user) throw new GraphQLError('Unauthenticated', { extensions: { code: 'UNAUTHENTICATED' } });
              return ctx.db.post.create({ data: { ...input, authorId: ctx.user.id } });
            },
          },
        };
      `, {
        notes: [
          ['3', 'الـ loader لازم يتعمل لكل request، وإلا الـ cache هيسرب داتا بين المستخدمين.', 'The loader must be created per request, otherwise its cache leaks data between users.'],
          ['9', 'DataLoader بيشترط إن الـ results ترجع بنفس ترتيب الـ ids.', 'DataLoader requires results in the same order as the ids.'],
          ['20', 'حد أقصى للـ `first` — حماية من queries ضخمة.', 'Cap `first` — protection against huge queries.'],
          ['28', 'الأخطاء في GraphQL بترجع في `errors[]` مع `extensions.code`، وغالباً الـ HTTP status بيفضل 200.', 'GraphQL errors are returned in `errors[]` with `extensions.code`, and the HTTP status usually stays 200.'],
        ],
      }),
      warn(
        "GraphQL بيدي العميل قوة كبيرة: query متداخلة 10 مستويات ممكن توقع السيرفر. لازم **depth limit** و **query complexity/cost limits**، وفي الـ production **persisted queries** (العميل يبعت hash لـ query متسجلة مسبقاً بدل نص حر).",
        "GraphQL hands clients a lot of power: a query nested 10 levels deep can take the server down. You need **depth limits** and **complexity/cost limits**, and in production **persisted queries** (the client sends a hash of a pre-registered query instead of free text).",
      ),
      info(
        "الـ HTTP caching أصعب في GraphQL لأن كل حاجة `POST /graphql`. الحل: GET مع persisted queries عشان الـ CDN يعمل cache، أو normalized client cache (Apollo Client, urql).",
        "HTTP caching is harder in GraphQL because everything is `POST /graphql`. Remedies: GET with persisted queries so a CDN can cache, or a normalised client cache (Apollo Client, urql).",
      ),
    ]),
    sec('grpc', t('أساسيات gRPC', 'gRPC fundamentals'), [
      p(
        "gRPC هو framework من Google للـ **Remote Procedure Calls**: بتنادي function على سيرفر تاني كأنها local. العقد مكتوب في ملف `.proto` بـ **Protocol Buffers**، ومنه بيتولد كود client و server لأي لغة. الداتا بتتنقل **binary** (أصغر وأسرع من JSON) فوق **HTTP/2** (multiplexing و streaming).",
        "gRPC is Google's framework for **Remote Procedure Calls**: you call a function on another server as if it were local. The contract is a `.proto` file in **Protocol Buffers**, from which client and server code is generated for any language. Data travels as **binary** (smaller and faster than JSON) over **HTTP/2** (multiplexing and streaming).",
      ),
      code('text', `
        syntax = "proto3";
        package inventory.v1;

        service InventoryService {
          rpc GetStock (GetStockRequest) returns (StockReply);                    // unary
          rpc WatchStock (GetStockRequest) returns (stream StockReply);           // server streaming
          rpc UploadCounts (stream CountRecord) returns (UploadSummary);          // client streaming
          rpc Sync (stream CountRecord) returns (stream StockReply);              // bidirectional
        }

        message GetStockRequest { string sku = 1; string warehouse_id = 2; }
        message StockReply      { string sku = 1; int32 available = 2; int64 updated_at_unix = 3; }
        message CountRecord     { string sku = 1; int32 counted = 2; }
        message UploadSummary   { int32 records = 1; }
      `, {
        title: t('inventory.proto', 'inventory.proto'),
        notes: [
          ['2', 'الـ package فيه version (`v1`) — الـ versioning جزء من اسم الـ service.', 'The package carries a version (`v1`) — versioning is part of the service name.'],
          ['5-8', 'أنواع الـ RPC الأربعة: unary، server streaming، client streaming، bidirectional.', 'The four RPC kinds: unary, server streaming, client streaming, bidirectional.'],
          ['11', 'الأرقام (`= 1`) هي الـ field tags على السلك؛ متغيرهاش أبداً بعد النشر — ضيف حقول جديدة بأرقام جديدة.', 'The numbers (`= 1`) are on-the-wire field tags; never change them after release — add new fields with new numbers.'],
        ],
      }),
      code('typescript', `
        import * as grpc from '@grpc/grpc-js';
        import * as loader from '@grpc/proto-loader';

        const def = loader.loadSync('inventory.proto', { keepCase: false, longs: String });
        const proto = grpc.loadPackageDefinition(def) as any;

        // Server
        const server = new grpc.Server();
        server.addService(proto.inventory.v1.InventoryService.service, {
          GetStock: (call: any, cb: grpc.sendUnaryData<any>) => {
            if (!call.request.sku) return cb({ code: grpc.status.INVALID_ARGUMENT, details: 'sku is required' });
            cb(null, { sku: call.request.sku, available: 42, updatedAtUnix: String(Date.now() / 1000 | 0) });
          },
        });
        server.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), () => {});

        // Client (another microservice)
        const client = new proto.inventory.v1.InventoryService('inventory:50051', grpc.credentials.createInsecure());
        client.GetStock({ sku: 'SKU-1' }, { deadline: Date.now() + 500 }, (err: grpc.ServiceError | null, res: any) => {
          if (err) return console.error(grpc.status[err.code], err.details);
          console.log(res);
        });
      `, {
        notes: [
          ['11', 'gRPC ليه status codes خاصة بيه (`INVALID_ARGUMENT`, `NOT_FOUND`, `UNAVAILABLE`...) مش HTTP codes.', 'gRPC has its own status codes (`INVALID_ARGUMENT`, `NOT_FOUND`, `UNAVAILABLE`...), not HTTP codes.'],
          ['16', '`createInsecure` للتجربة بس؛ في الـ production استخدم TLS/mTLS.', '`createInsecure` is for demos only; use TLS/mTLS in production.'],
          ['20', 'الـ **deadline** إجباري عملياً: من غيره ممكن request يفضل معلق للأبد ويسحب الـ service كلها.', 'A **deadline** is practically mandatory: without it a call can hang forever and drag the whole service down.'],
        ],
        output: `{ sku: 'SKU-1', available: 42, updatedAtUnix: '1795997700' }`,
      }),
      warn(
        "المتصفحات مش بتقدر تكلم gRPC مباشرة (مش بتتحكم في HTTP/2 trailers). عشان كده gRPC بيتستخدم بين الـ services (east-west)، وللمتصفح بتحتاج **gRPC-Web** أو **Connect** مع proxy، أو gateway بيحول REST/JSON لـ gRPC.",
        "Browsers cannot speak native gRPC (they cannot control HTTP/2 trailers). So gRPC is used between services (east-west); for browsers you need **gRPC-Web** or **Connect** with a proxy, or a gateway that transcodes REST/JSON to gRPC.",
      ),
    ]),
    sec('compare', t('جدول المقارنة', 'The comparison table'), [
      table(
        ['', 'REST', 'GraphQL', 'gRPC'],
        [t('النموذج', 'Model'), t('Resources + HTTP methods', 'Resources + HTTP methods'), t('Query language + typed schema', 'Query language + typed schema'), t('Procedures (functions) + contract', 'Procedures (functions) + contract')],
        [t('النقل', 'Transport'), 'HTTP/1.1, HTTP/2, HTTP/3', t('HTTP (POST/GET) + WebSocket للـ subscriptions', 'HTTP (POST/GET) + WebSocket for subscriptions'), 'HTTP/2'],
        [t('شكل الداتا', 'Payload'), t('JSON غالباً (نص)', 'Usually JSON (text)'), 'JSON', t('Protobuf (binary)', 'Protobuf (binary)')],
        [t('العقد', 'Contract'), t('OpenAPI (اختياري)', 'OpenAPI (optional)'), t('Schema إجباري', 'Schema is mandatory'), t('`.proto` إجباري + code generation', '`.proto` mandatory + code generation')],
        [t('شكل الرد', 'Response shape'), t('السيرفر بيحدده', 'Server decides'), t('العميل بيحدده', 'Client decides'), t('ثابت حسب الـ message', 'Fixed by the message')],
        ['HTTP caching', t('ممتاز (GET + ETag + CDN)', 'Excellent (GET + ETag + CDN)'), t('صعب؛ client cache أو persisted GET', 'Hard; client cache or persisted GET'), t('مفيش built-in', 'None built in')],
        [t('الأخطاء', 'Errors'), t('HTTP status + Problem Details', 'HTTP status + Problem Details'), t('`errors[]` مع 200 غالباً', '`errors[]` usually with 200'), t('gRPC status codes', 'gRPC status codes')],
        ['Streaming', t('SSE / WebSocket منفصل', 'Separate SSE / WebSocket'), 'Subscriptions', t('Native، 4 أنواع', 'Native, 4 kinds')],
        [t('المتصفح', 'Browser support'), t('كامل', 'Full'), t('كامل', 'Full'), t('محتاج gRPC-Web/Connect', 'Needs gRPC-Web/Connect')],
        [t('الأداء', 'Performance'), t('كويس', 'Good'), t('كويس؛ خطر queries تقيلة', 'Good; risk of heavy queries'), t('الأعلى (binary + HTTP/2)', 'Highest (binary + HTTP/2)')],
        [t('منحنى التعلم', 'Learning curve'), t('الأسهل', 'Easiest'), t('متوسط (resolvers، N+1، security)', 'Medium (resolvers, N+1, security)'), t('متوسط (tooling، proto)', 'Medium (tooling, proto)')],
        [t('أفضل استخدام', 'Best fit'), t('Public APIs، CRUD، أغلب الـ web apps', 'Public APIs, CRUD, most web apps'), t('عملاء كتير بشاشات مختلفة، aggregation لكذا service', 'Many clients with different screens, aggregating many services'), t('Microservices داخلية، low latency، streaming', 'Internal microservices, low latency, streaming')],
      ),
      diagram(`
        flowchart LR
          Web["Browser SPA"] -->|"REST / GraphQL"| GW["API Gateway / BFF"]
          Mobile["Mobile app"] -->|"GraphQL"| GW
          Partner["3rd-party partner"] -->|"Public REST + OpenAPI"| GW
          GW -->|"gRPC"| Orders["Orders service"]
          GW -->|"gRPC"| Inventory["Inventory service"]
          Orders -->|"gRPC"| Inventory
      `, t('نمط شائع: REST/GraphQL للعملاء الخارجيين، و gRPC بين الـ services جوه.', 'A common pattern: REST/GraphQL for external clients, gRPC between internal services.')),
    ]),
    sec('choosing', t('تختار إزاي؟', 'How to choose'), [
      ul(
        ["**REST** هو الـ default: سهل، كل الأدوات بتفهمه، الـ caching بتاعه ممتاز، ومناسب للـ public APIs اللي ناس متعرفهاش هتستخدمها.", "**REST** is the default: simple, universally understood by tools, excellent caching, and ideal for public APIs consumed by people you do not know."],
        ["**GraphQL** لما يكون عندك عملاء كتير (web، iOS، Android) كل واحد عايز شكل داتا مختلف، أو بتجمع داتا من services كتير في gateway واحد، والفريق مستعد يدفع تمن الـ security والـ performance tuning.", "**GraphQL** when you have many clients (web, iOS, Android) each needing different data shapes, or you aggregate many services behind one gateway, and the team is ready to pay for security and performance tuning."],
        ["**gRPC** للاتصال الداخلي بين microservices، خصوصاً لو polyglot (Go و Node و Java) ومحتاج latency قليلة أو streaming.", "**gRPC** for internal service-to-service communication, especially polyglot stacks (Go, Node, Java) that need low latency or streaming."],
      ),
      tip(
        "مش لازم تختار واحد بس. أغلب الأنظمة الكبيرة: REST public + GraphQL BFF للتطبيقات + gRPC داخلي. التفاصيل على مستوى الـ scale في [[scalability]].",
        "You do not have to pick only one. Most large systems run public REST + a GraphQL BFF for apps + internal gRPC. Scale-level details are in [[scalability]].",
      ),
      mistake(
        "اختيار GraphQL عشان \"هو الأحدث\" لتطبيق CRUD بسيط ليه عميل واحد. هتدفع تمن الـ complexity (N+1، caching، rate limiting بالـ cost) من غير فايدة حقيقية.",
        "Choosing GraphQL because it is \"newer\" for a simple CRUD app with a single client. You pay for the complexity (N+1, caching, cost-based rate limiting) with no real benefit.",
      ),
      best(
        "أياً كان اختيارك، خلي العقد (OpenAPI / GraphQL schema / proto) هو مصدر الحقيقة، وولد منه الـ types للـ frontend — شوف [[api-design-versioning-contracts]].",
        "Whatever you choose, make the contract (OpenAPI / GraphQL schema / proto) the source of truth and generate frontend types from it — see [[api-design-versioning-contracts]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('مشكلة الـ N+1 في GraphQL بتتحل عادةً بـ...', 'The N+1 problem in GraphQL is usually solved with...'),
      options: ['Persisted queries', 'DataLoader batching', 'Depth limiting', 'HTTP/2'],
      answer: 1,
      explanation: t('DataLoader بيجمع الـ keys في نفس الـ tick ويعمل batch query واحدة.', 'DataLoader collects keys in the same tick and issues a single batched query.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه gRPC مش بيشتغل مباشرة من المتصفح؟', 'Why does gRPC not run directly in the browser?'),
      options: [
        t('عشان بيستخدم XML', 'Because it uses XML'),
        t('عشان المتصفح مش بيدي تحكم كافي في HTTP/2 framing و trailers', 'Because browsers do not expose enough control over HTTP/2 framing and trailers'),
        t('عشان مش بيدعم TLS', 'Because it does not support TLS'),
        t('عشان Protobuf مش بيتعمله parse في JavaScript', 'Because Protobuf cannot be parsed in JavaScript'),
      ],
      answer: 1,
      explanation: t('الـ browser APIs (fetch/XHR) مش بتسمح بقراءة الـ HTTP/2 trailers اللي gRPC بيحط فيها الـ status، فبنستخدم gRPC-Web أو Connect.', 'Browser APIs (fetch/XHR) do not expose HTTP/2 trailers where gRPC puts its status, so we use gRPC-Web or Connect.'),
      difficulty: 'advanced',
    },
    {
      q: t('في ملف `.proto`، إيه اللي عمرك ما تغيره بعد النشر؟', 'In a `.proto` file, what must you never change after release?'),
      options: [t('اسم الـ service', 'The service name'), t('أرقام الـ field tags', 'Field tag numbers'), t('الـ comments', 'Comments'), t('ترتيب الـ messages في الملف', 'Order of messages in the file')],
      answer: 1,
      explanation: t('الـ tags هي اللي بتتبعت على السلك؛ تغييرها بيكسر كل العملاء القدام.', 'Tags are what is sent on the wire; changing them breaks every existing client.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Public API لشركاء خارجيين محتاج caching على CDN. الأنسب؟', 'A public API for external partners that needs CDN caching. Best fit?'),
      options: ['REST', 'GraphQL', 'gRPC', 'SOAP'],
      answer: 0,
      explanation: t('REST بـ GET و ETag و Cache-Control بيشتغل مع أي CDN، وكل الشركاء يعرفوه.', 'REST with GET, ETag and Cache-Control works with any CDN and every partner understands it.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صمم نفس الـ feature بالتلاتة', 'Design the same feature three ways'),
      difficulty: 'intermediate',
      requirements: [
        t('الـ feature: عرض منتج مع أول 3 reviews واسم كاتب كل review', 'Feature: show a product with its first 3 reviews and each reviewer\'s name'),
        t('اكتب REST endpoint (مع include)، و GraphQL query، و proto service', 'Write a REST endpoint (with include), a GraphQL query and a proto service'),
        t('اذكر عدد الـ round-trips في كل حالة', 'State the number of round-trips in each case'),
      ],
      hints: [t('في REST استخدم `?include=reviews.author&reviewsLimit=3`.', 'In REST use `?include=reviews.author&reviewsLimit=3`.')],
      solution: {
        lang: 'text',
        code: `REST (1 round-trip with include, 3+ without):
GET /products/p1?include=reviews.author&reviewsLimit=3

GraphQL (1 round-trip):
query { product(id: "p1") { name priceCents reviews(first: 3) { rating text author { name } } } }

gRPC (1 round-trip, internal use):
service CatalogService { rpc GetProductPage (GetProductPageRequest) returns (ProductPage); }
message GetProductPageRequest { string product_id = 1; int32 reviews_limit = 2; }
message Review { int32 rating = 1; string text = 2; string author_name = 3; }
message ProductPage { string name = 1; int64 price_cents = 2; repeated Review reviews = 3; }`,
      },
      explanation: t(
        "التلاتة يقدروا يوصلوا لـ round-trip واحد. الفرق مين بيحدد الشكل: في REST السيرفر (مع flags)، في GraphQL العميل، وفي gRPC العقد الثابت. وفي GraphQL لازم DataLoader للـ `author` عشان ميبقاش N+1.",
        "All three can reach one round-trip. The difference is who decides the shape: the server (with flags) in REST, the client in GraphQL, and a fixed contract in gRPC. In GraphQL `author` needs a DataLoader to avoid N+1.",
      ),
    },
  ],
  interview: [
    {
      q: t('امتى تختار GraphQL بدل REST؟ وإيه التكاليف المخفية؟', 'When would you choose GraphQL over REST, and what are the hidden costs?'),
      a: t(
        "لما يكون عندي عملاء متعددين بشاشات مختلفة، أو gateway بيجمع من services كتير، أو الـ frontend بيتطور أسرع من الـ backend. التكاليف: N+1 ومحتاج DataLoader، HTTP caching أصعب، rate limiting لازم يبقى بالـ query cost مش بعدد الـ requests، الـ security (depth/complexity limits، introspection في الـ production)، والـ monitoring أصعب لأن كل حاجة على endpoint واحد.",
        "When I have multiple clients with different screens, a gateway aggregating many services, or a frontend evolving faster than the backend. Costs: N+1 requiring DataLoader, harder HTTP caching, rate limiting by query cost rather than request count, security (depth/complexity limits, introspection in production), and harder monitoring since everything hits one endpoint.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تعمل rate limiting في GraphQL؟', 'How do you rate-limit GraphQL?')],
    },
    {
      q: t('ليه gRPC أسرع من REST/JSON؟', 'Why is gRPC faster than REST/JSON?'),
      a: t(
        "Protobuf binary وأصغر من JSON ومش محتاج parsing نصي، الـ schema معروفة مسبقاً فمفيش أسماء حقول على السلك (أرقام بس)، و HTTP/2 بيعمل multiplexing لطلبات كتير على connection واحدة مع header compression. كمان الـ code generation بيلغي طبقة الـ mapping اليدوي.",
        "Protobuf is binary and smaller than JSON with no text parsing, the schema is known ahead of time so field names are not sent (only numbers), and HTTP/2 multiplexes many calls over one connection with header compression. Code generation also removes manual mapping.",
      ),
      level: 'mid',
      kind: 'concept',
      mistakes: [t('نسيان إن REST ممكن يشتغل على HTTP/2 كمان — الفرق الأساسي في الـ encoding والعقد.', 'Forgetting REST can also run over HTTP/2 — the main difference is encoding and the contract.')],
    },
    {
      q: t('إزاي GraphQL بيرجع الأخطاء؟ وده بيأثر إزاي على الـ monitoring؟', 'How does GraphQL report errors, and how does that affect monitoring?'),
      a: t(
        "غالباً بيرجع 200 مع `errors[]` جنب `data` (ممكن يبقى نجاح جزئي). يعني الـ dashboards اللي بتعد 5xx مش هتشوف الأخطاء؛ لازم تعمل instrumentation على مستوى الـ resolver وتسجل `extensions.code`.",
        "Usually 200 with `errors[]` alongside `data` (partial success is possible). Dashboards counting 5xx will miss them; you must instrument at resolver level and record `extensions.code`.",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['api-design-rest-fundamentals', 'api-design-versioning-contracts', 'api-design-websockets-realtime', 'scalability', 'nestjs'],
  realWorld: [
    t('GitHub عنده REST API و GraphQL API (v4) جنب بعض لنفس الداتا.', 'GitHub offers both a REST API and a GraphQL API (v4) over the same data.'),
    t('شركات زي Netflix و Uber بتستخدم gRPC بكثافة بين الـ microservices.', 'Companies such as Netflix and Uber use gRPC heavily between microservices.'),
    t('Shopify Storefront API مبني على GraphQL عشان كل متجر بيعرض داتا بشكل مختلف.', 'The Shopify Storefront API is GraphQL because every storefront renders data differently.'),
  ],
};

export default lesson;
