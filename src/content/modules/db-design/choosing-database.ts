import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: how to choose a database (relational, document, key-value,
 * wide-column, graph, search, time-series) and polyglot persistence.
 */
const lesson: Lesson = {
  id: 'db-design-choosing-database',
  title: t('إزاي تختار الداتابيز المناسبة', 'Choosing the Right Database'),
  summary: t(
    'إطار عملي لاختيار الداتابيز: شكل الداتا، الـ access patterns، الـ consistency، الـ scale، والفريق. مقارنة بين relational و document و key-value و wide-column و graph و search و time-series، وإمتى تستخدم أكتر من داتابيز (polyglot persistence).',
    'A practical framework for choosing a database: data shape, access patterns, consistency, scale and team. Compares relational, document, key-value, wide-column, graph, search and time-series stores, and when to use more than one (polyglot persistence).',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('التصميم', 'Design'),
  prerequisites: ['db-basics', 'sql', 'mongodb'],
  objectives: [
    t('تعرف العائلات الأساسية للداتابيز ونقط قوة وضعف كل واحدة', 'Know the main database families and the strengths and weaknesses of each'),
    t('تستخدم أسئلة محددة (شكل الداتا، الـ queries، الـ consistency، الـ scale) عشان تختار', 'Use concrete questions (data shape, queries, consistency, scale) to decide'),
    t('تفرق بين الحاجات الحقيقية وخرافات زي "الـ SQL مش بيعمل scale"', 'Separate real requirements from myths such as "SQL does not scale"'),
    t('تفهم الـ polyglot persistence وتكلفته التشغيلية', 'Understand polyglot persistence and its operational cost'),
  ],
  sections: [
    sec('why', t('ليه الاختيار ده مهم؟', 'Why does this choice matter?'), [
      p(
        "بص، الداتابيز هي أصعب حاجة تغيّرها في السيستم. تقدر ترمي الـ frontend وتكتبه تاني في شهر، لكن الداتا عايشة سنين، وكل الكود والـ reports والـ integrations متعلقين بشكلها. عشان كده الاختيار الغلط بيدفع تمنه الفريق كل يوم: queries معقدة، consistency bugs، أو migration مؤلمة بعد سنتين.",
        "The database is the hardest part of a system to change. You can rewrite a frontend in a month, but data lives for years, and all code, reports and integrations depend on its shape. A wrong choice costs the team every day: convoluted queries, consistency bugs, or a painful migration two years later.",
      ),
      p(
        "الخبر الحلو: في أغلب المشاريع الإجابة الافتراضية الكويسة هي **relational database** (غالباً PostgreSQL). السؤال الحقيقي مش \"SQL ولا NoSQL؟\" لكن \"إيه الحاجة المحددة اللي الـ default مش هيعرف يعملها كويس؟\". لو مفيش، خليك على الـ default.",
        "The good news: for most projects a solid default is a **relational database** (often PostgreSQL). The real question is not \"SQL or NoSQL?\" but \"what specific need will the default handle poorly?\". If there is none, stay with the default.",
      ),
      info(
        "الـ fundamentals (يعني إيه table و key و relationship) موجودة في [[db-basics]]، والـ SQL نفسه في [[sql]]، والـ MongoDB في [[mongodb]]. الدرس ده عن **القرار** نفسه.",
        "The fundamentals (tables, keys, relationships) are in [[db-basics]], SQL itself is in [[sql]], and MongoDB in [[mongodb]]. This lesson is about the **decision** itself.",
      ),
    ]),
    sec('families', t('عائلات الداتابيز', 'Database families'), [
      table(
        [t('العائلة', 'Family'), t('أمثلة', 'Examples'), t('شكل الداتا', 'Data shape'), t('ممتازة في', 'Excellent at'), t('ضعيفة في', 'Weak at')],
        [t('Relational', 'Relational'), 'PostgreSQL, MySQL, SQL Server', t('جداول وعلاقات وschema صارمة', 'Tables, relations, strict schema'), t('joins، transactions، constraints، ad-hoc queries', 'Joins, transactions, constraints, ad-hoc queries'), t('الـ write scale الأفقي من غير شغل إضافي', 'Horizontal write scaling without extra work')],
        [t('Document', 'Document'), 'MongoDB, Couchbase, Firestore', t('JSON/BSON documents متداخلة', 'Nested JSON/BSON documents'), t('aggregates بتتقرا مع بعض، schema مرنة، sharding مدمج', 'Aggregates read together, flexible schema, built-in sharding'), t('العلاقات الكتير بين الكيانات والـ joins المعقدة', 'Many cross-entity relations and complex joins')],
        [t('Key-Value', 'Key-Value'), 'Redis, Valkey, DynamoDB, Memcached', t('key → value', 'key → value'), t('latency تحت الميلي ثانية، caching، sessions، counters', 'Sub-millisecond latency, caching, sessions, counters'), t('أي query غير بالـ key', 'Any query other than by key')],
        [t('Wide-column', 'Wide-column'), 'Cassandra, ScyllaDB, Bigtable', t('partitions → rows مترتبة', 'Partitions → sorted rows'), t('كتابة ضخمة جداً، multi-region، time-ordered data', 'Massive writes, multi-region, time-ordered data'), t('queries مش متخططة مسبقاً، joins، transactions', 'Unplanned queries, joins, transactions')],
        [t('Graph', 'Graph'), 'Neo4j, Amazon Neptune', t('nodes و edges', 'Nodes and edges'), t('علاقات متعددة المستويات (أصحاب أصحابك، fraud rings)', 'Multi-hop relationships (friends of friends, fraud rings)'), t('الـ aggregations الكبيرة والـ bulk analytics', 'Large aggregations and bulk analytics')],
        [t('Search engine', 'Search engine'), 'Elasticsearch, OpenSearch, Meilisearch', t('inverted index', 'Inverted index'), t('full-text، relevance، facets، typo tolerance', 'Full-text, relevance, facets, typo tolerance'), t('إنها تبقى source of truth', 'Being the source of truth')],
        [t('Time-series', 'Time-series'), 'TimescaleDB, InfluxDB, ClickHouse', t('نقط بتوقيت', 'Timestamped points'), t('metrics، IoT، downsampling، retention', 'Metrics, IoT, downsampling, retention'), t('الـ updates العشوائية على الصفوف', 'Random row updates')],
      ),
      tip(
        "PostgreSQL لوحده بيغطي جزء كبير من دول: `JSONB` للـ documents، `tsvector` للـ full-text البسيط، extensions زي TimescaleDB للـ time-series و pgvector للـ embeddings. ابدأ بيه، واطلع منه لما تقيس حاجة فعلاً مش كفاية.",
        "PostgreSQL alone covers a lot of these: `JSONB` for documents, `tsvector` for basic full-text, extensions such as TimescaleDB for time-series and pgvector for embeddings. Start there, and move out only when you measure something that is genuinely not enough.",
      ),
    ]),
    sec('questions', t('الأسئلة اللي بتحدد القرار', 'The questions that decide'), [
      ol(
        ["**شكل الداتا:** هل هي كيانات مترابطة كتير (عملاء، طلبات، منتجات، فواتير)؟ ولا aggregates مستقلة بتتقرا كوحدة (كتالوج منتج بمواصفات مختلفة)؟ ولا شبكة علاقات؟", "**Data shape:** is it many interrelated entities (customers, orders, products, invoices)? Self-contained aggregates read as a unit (a product catalog with varying attributes)? Or a network of relationships?"],
        ["**الـ access patterns:** إيه أهم 5 queries؟ معروفة مسبقاً ولا الـ business هيسأل أسئلة جديدة كل شهر (reports)؟ الـ ad-hoc queries بتحب SQL.", "**Access patterns:** what are the top 5 queries? Known in advance, or will the business ask new questions every month (reports)? Ad-hoc queries favor SQL."],
        ["**الـ consistency:** فلوس، مخزون، حجوزات؟ يبقى محتاج transactions و constraints قوية. like counter أو view count؟ eventual consistency كفاية.", "**Consistency:** money, inventory, bookings? You need strong transactions and constraints. A like counter or view count? Eventual consistency is fine."],
        ["**الـ scale الحقيقي:** كام write/sec و كام GB دلوقتي وبعد سنتين؟ (اعمل الحسبة، متخمنش). Postgres واحد كويس بيشيل آلاف الـ writes/sec و TBs.", "**Real scale:** how many writes/sec and GB now and in two years? (Do the math, do not guess.) A single well-tuned Postgres handles thousands of writes/sec and terabytes."],
        ["**الـ latency:** محتاج أقل من 1ms (cache، rate limiting)؟ ده key-value in-memory.", "**Latency:** need sub-millisecond (cache, rate limiting)? That is an in-memory key-value store."],
        ["**الفريق والتشغيل:** الفريق يعرف إيه؟ مين هيعمل backup و upgrades و monitoring؟ managed service متاح؟", "**Team and operations:** what does the team know? Who handles backups, upgrades and monitoring? Is a managed service available?"],
      ),
      diagram(t(`
        flowchart TD
          A["داتا جديدة"] --> B{"فلوس / مخزون / علاقات كتير؟"}
          B -- "أيوه" --> R["Relational - PostgreSQL"]
          B -- "لأ" --> C{"aggregates مستقلة وschema متغيرة؟"}
          C -- "أيوه" --> D["Document - MongoDB أو JSONB"]
          C -- "لأ" --> E{"lookup بالـ key بس وlatency قليلة جداً؟"}
          E -- "أيوه" --> K["Key-Value - Redis"]
          E -- "لأ" --> F{"علاقات متعددة المستويات؟"}
          F -- "أيوه" --> G["Graph - Neo4j"]
          F -- "لأ" --> H{"full-text وrelevance؟"}
          H -- "أيوه" --> S["Search - OpenSearch جنب الـ primary"]
          H -- "لأ" --> R
      `, `
        flowchart TD
          A["New data"] --> B{"Money / inventory / many relations?"}
          B -- "yes" --> R["Relational - PostgreSQL"]
          B -- "no" --> C{"Self-contained aggregates, changing schema?"}
          C -- "yes" --> D["Document - MongoDB or JSONB"]
          C -- "no" --> E{"Key-only lookups, ultra-low latency?"}
          E -- "yes" --> K["Key-Value - Redis"]
          E -- "no" --> F{"Multi-hop relationships?"}
          F -- "yes" --> G["Graph - Neo4j"]
          F -- "no" --> H{"Full-text and relevance?"}
          H -- "yes" --> S["Search - OpenSearch beside the primary"]
          H -- "no" --> R
      `), t('شجرة قرار مبسطة؛ لاحظ إن كل الطرق المش واضحة بترجع للـ relational', 'A simplified decision tree; note that every unclear path falls back to relational')),
    ]),
    sec('same-data', t('نفس الداتا في 3 داتابيزات', 'The same data in three databases'), [
      p(
        "خلينا ناخد \"طلب أكل\" من مطعم ونشوف شكله في كل نوع. ده بيوضح إن الاختيار بيتحدد بإزاي هتقرا الداتا، مش بإزاي شكلها حلو.",
        "Let us take a food-delivery \"order\" and see it in each model. This shows the choice is driven by how you will read the data, not by how pretty it looks.",
      ),
      code('sql', `
        CREATE TABLE orders (
          id           bigserial PRIMARY KEY,
          customer_id  bigint NOT NULL REFERENCES customers(id),
          restaurant_id bigint NOT NULL REFERENCES restaurants(id),
          status       text NOT NULL CHECK (status IN ('placed','cooking','delivered','cancelled')),
          total_cents  integer NOT NULL CHECK (total_cents >= 0),
          created_at   timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE order_items (
          order_id   bigint REFERENCES orders(id) ON DELETE CASCADE,
          dish_id    bigint REFERENCES dishes(id),
          qty        integer NOT NULL CHECK (qty > 0),
          price_cents integer NOT NULL,
          PRIMARY KEY (order_id, dish_id)
        );
        -- "Revenue per restaurant last month" is one ad-hoc query away:
        SELECT restaurant_id, sum(total_cents) FROM orders
        WHERE created_at >= date_trunc('month', now()) - interval '1 month'
        GROUP BY restaurant_id;
      `, {
        title: t('Relational: الـ constraints بتحمي الداتا', 'Relational: constraints protect the data'),
        notes: [
          [3, 'الـ foreign key بيمنع طلب لعميل مش موجود، حتى لو الكود فيه bug.', 'The foreign key prevents an order for a non-existent customer, even if the code has a bug.'],
          [5, 'الـ CHECK بيخلي الداتابيز ترفض status غلط. القاعدة عايشة جنب الداتا.', 'The CHECK makes the database reject an invalid status. The rule lives next to the data.'],
          [17, 'أي سؤال جديد من الـ business بيتجاوب بـ query، من غير ما تغير الـ schema.', 'Any new business question is answered with a query, without changing the schema.'],
        ],
      }),
      code('javascript', `
        // Document: the order is one aggregate, read and written as a unit
        db.orders.insertOne({
          customer: { _id: ObjectId("..."), name: "Mona", phone: "+2010..." },
          restaurant: { _id: ObjectId("..."), name: "Koshary El Tahrir" },
          status: "placed",
          items: [
            { dishId: ObjectId("..."), name: "Koshary large", qty: 2, price: 6500 },
            { dishId: ObjectId("..."), name: "Rice pudding", qty: 1, price: 3000 }
          ],
          total: 16000,
          createdAt: new Date()
        })
      `, {
        title: t('Document: الطلب كله في قراية واحدة', 'Document: the whole order in one read'),
        notes: [
          [3, 'نسخة (snapshot) من اسم العميل وقت الطلب. ده مقصود: الفاتورة لازم تفضل زي ما هي.', 'A snapshot of the customer name at order time. Intentional: the receipt must stay as it was.'],
          [6, 'الـ items جوه الطلب، فشاشة تفاصيل الطلب = `findOne` واحد من غير joins.', 'Items live inside the order, so the order-details screen is a single `findOne` without joins.'],
        ],
      }),
      code('bash', `
        # Key-Value: live tracking state, overwritten every few seconds, expires on its own
        SET order:98123:driver_location '{"lat":30.0444,"lng":31.2357}' EX 60
        GET order:98123:driver_location
        INCR restaurant:55:orders_today
      `, {
        title: t('Key-Value: حالة مؤقتة وسريعة', 'Key-Value: fast, ephemeral state'),
        output: `
          OK
          "{\\"lat\\":30.0444,\\"lng\\":31.2357}"
          (integer) 318
        `,
      }),
      p(
        "في السيستم الحقيقي غالباً هتلاقي الطلبات في Postgres (فلوس وreports)، ومكان السواق في Redis (بيتغير كل ثانيتين ومش مهم بعد التوصيل). كل داتا في المكان اللي يناسب الـ access pattern بتاعها.",
        "In a real system you would likely keep orders in Postgres (money and reports) and the driver location in Redis (changes every two seconds, irrelevant after delivery). Each piece of data lives where its access pattern fits.",
      ),
    ]),
    sec('polyglot', t('الـ Polyglot persistence', 'Polyglot persistence'), [
      p(
        "**Polyglot persistence** يعني تستخدم أكتر من داتابيز في نفس السيستم، كل واحدة للشغلانة اللي بتتقنها. لازم تبقى فيه داتابيز واحدة هي الـ **source of truth** لكل نوع داتا، والباقي **derived** (cache أو search index) بيتبني منها ويتعمل له rebuild لو باظ.",
        "**Polyglot persistence** means using several databases in one system, each for the job it does best. Each kind of data must have exactly one **source of truth**, and the others are **derived** (caches or search indexes) built from it and rebuildable if corrupted.",
      ),
      diagram(`
        flowchart LR
          API["API service"] -->|"writes"| PG[("PostgreSQL - source of truth")]
          API -->|"cache-aside reads"| RD[("Redis - cache, sessions")]
          PG -->|"CDC / outbox events"| Q["Kafka / queue"]
          Q --> ES[("OpenSearch - product search")]
          Q --> CH[("ClickHouse - analytics")]
          API -->|"search queries"| ES
      `, t('الـ writes بتروح لمكان واحد، والباقي بيتغذى منه بالـ events', 'Writes go to one place; the rest is fed from it through events')),
      warn(
        "كل داتابيز زيادة = backups و monitoring و upgrades و security patches و on-call و مشاكل sync. فريق من 4 أشخاص مع 5 داتابيزات هيقضي وقته في التشغيل مش في الـ features. ضيف داتابيز لما المكسب يكون واضح ومقاس.",
        "Every extra database means backups, monitoring, upgrades, security patches, on-call and sync problems. A four-person team running five databases will spend its time on operations instead of features. Add a store only when the gain is clear and measured.",
      ),
      p(
        "أخطر حاجة في الـ polyglot هي **dual write**: الكود يكتب في Postgres وبعدين في OpenSearch. لو التانية فشلت، الاتنين مش متطابقين للأبد. الحل الصح: **transactional outbox** أو **CDC** (Change Data Capture زي Debezium) بحيث الـ event يطلع من الـ commit نفسه. التفاصيل في [[backend-arch]] و [[caching-messaging]].",
        "The biggest polyglot danger is the **dual write**: code writes to Postgres and then to OpenSearch. If the second write fails, the two stay out of sync forever. The correct fix is a **transactional outbox** or **CDC** (Change Data Capture, e.g. Debezium) so the event is derived from the commit itself. Details in [[backend-arch]] and [[caching-messaging]].",
      ),
    ]),
    sec('jsonb', t('الحل الوسط: JSONB في Postgres', 'The middle ground: JSONB in Postgres'), [
      p(
        "كتير بيختاروا MongoDB عشان \"المنتجات ليها attributes مختلفة\" (موبايل ليه RAM، تيشيرت ليه مقاس). ده ممكن يتحل جوه Postgres: الأعمدة الثابتة columns عادية، والمتغير في عمود `JSONB` عليه index.",
        "Many teams choose MongoDB because \"products have different attributes\" (a phone has RAM, a T-shirt has a size). This can be solved inside Postgres: stable fields as normal columns, the variable part in an indexed `JSONB` column.",
      ),
      code('sql', `
        CREATE TABLE products (
          id          bigserial PRIMARY KEY,
          sku         text UNIQUE NOT NULL,
          name        text NOT NULL,
          price_cents integer NOT NULL,
          category_id bigint NOT NULL REFERENCES categories(id),
          attributes  jsonb NOT NULL DEFAULT '{}'
        );
        CREATE INDEX products_attrs_gin ON products USING gin (attributes jsonb_path_ops);

        INSERT INTO products (sku, name, price_cents, category_id, attributes)
        VALUES ('PH-001', 'Phone X', 1899900, 3, '{"ram_gb": 8, "color": "black"}');

        SELECT id, name FROM products WHERE attributes @> '{"color": "black"}';
      `, {
        notes: [
          [7, 'الـ attributes المتغيرة في JSONB، لكن السعر والقسم columns عادية عليها constraints.', 'Variable attributes in JSONB, while price and category stay normal constrained columns.'],
          [9, 'GIN index بـ `jsonb_path_ops` بيسرّع الـ containment queries (`@>`).', 'A GIN index with `jsonb_path_ops` speeds up containment queries (`@>`).'],
          [14, '`@>` يعني \"الـ JSON ده يحتوي على\". بيستخدم الـ GIN index.', '`@>` means \"this JSON contains\". It uses the GIN index.'],
        ],
        output: `
           id |  name
          ----+---------
            1 | Phone X
        `,
      }),
      table(
        [t('المعيار', 'Criterion'), t('Postgres + JSONB', 'Postgres + JSONB'), 'MongoDB'],
        [t('Transactions بين entities كتير', 'Transactions across many entities'), t('ممتاز ومن زمان', 'Excellent, long established'), t('موجود (4.0+) بس أغلى ومش الـ default', 'Available (4.0+) but costlier, not the default')],
        [t('Schema مرنة', 'Flexible schema'), t('جزئياً (العمود JSONB)', 'Partly (the JSONB column)'), t('كاملة، مع schema validation اختياري', 'Full, with optional schema validation')],
        [t('Sharding أفقي', 'Horizontal sharding'), t('محتاج Citus أو تصميم يدوي', 'Needs Citus or manual design'), t('مدمج', 'Built in')],
        [t('Ad-hoc reporting و joins', 'Ad-hoc reporting and joins'), t('ممتاز', 'Excellent'), t('ممكن بالـ aggregation، أصعب', 'Possible via aggregation, harder')],
      ),
    ]),
    sec('mistakes', t('خرافات وأخطاء شائعة', 'Myths and common mistakes'), [
      mistake(
        "\"الـ NoSQL بيعمل scale والـ SQL لأ\". الـ scale بيجي من التصميم: indexes و caching و read replicas و partitioning. Postgres/MySQL شغالين في شركات بمليارات الصفوف. والـ NoSQL برضه بيقع لو الـ shard key غلط.",
        "\"NoSQL scales and SQL does not\". Scale comes from design: indexes, caching, read replicas and partitioning. Postgres/MySQL run at companies with billions of rows. NoSQL also falls over with a bad shard key.",
      ),
      mistake(
        "\"MongoDB مفيهاش schema\". فيه دايماً schema، السؤال هو هل الداتابيز بتفرضها ولا الكود. لو مفيش validation، الـ schema بتبقى \"كل الأشكال اللي اتكتبت في أي وقت\"، وكل reader لازم يتعامل معاهم.",
        "\"MongoDB has no schema\". There is always a schema; the question is whether the database or the code enforces it. Without validation the schema becomes \"every shape ever written\", and every reader must handle all of them.",
      ),
      mistake(
        "تختار عشان الـ hype أو عشان \"الشركة الكبيرة الفلانية بتستخدمه\". مشاكلهم (ملايين الـ writes/sec في 20 region) مش مشاكلك.",
        "Choosing because of hype or because \"Big Company X uses it\". Their problems (millions of writes/sec across 20 regions) are not yours.",
      ),
      mistake(
        "تستخدم Redis أو OpenSearch كـ source of truth للداتا المهمة. دول مبنيين على إنك تقدر تبنيهم تاني من مكان تاني.",
        "Using Redis or OpenSearch as the source of truth for critical data. They are designed to be rebuildable from somewhere else.",
      ),
      best(
        "اكتب قرار اختيار الداتابيز في **ADR** (Architecture Decision Record): السياق، الخيارات، المعايير، القرار، والعواقب. بعد سنة حد هيسأل \"ليه اخترنا ده؟\" وهتلاقي الإجابة مكتوبة.",
        "Record the database decision in an **ADR** (Architecture Decision Record): context, options, criteria, decision and consequences. A year later someone will ask \"why did we pick this?\" and the answer will be written down.",
      ),
      best(
        "اعمل prototype صغير للـ 3 queries الأهم بداتا بحجم واقعي (مثلاً 10 مليون صف بـ `generate_series`) قبل ما تلتزم. القياس أحسن من أي blog post.",
        "Prototype the three most important queries on realistically sized data (e.g. 10 million rows via `generate_series`) before committing. Measurement beats any blog post.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('سيستم حجوزات فنادق فيه فلوس، غرف، ومنع الحجز المزدوج. أنسب primary database؟', 'A hotel booking system with payments, rooms and double-booking prevention. Best primary database?'),
      options: [t('Redis', 'Redis'), t('PostgreSQL', 'PostgreSQL'), t('Elasticsearch', 'Elasticsearch'), t('Cassandra', 'Cassandra')],
      answer: 1,
      explanation: t('محتاج transactions قوية و constraints (زي exclusion constraint على فترات الحجز) و reports. ده ملعب الـ relational.', 'It needs strong transactions and constraints (such as an exclusion constraint on booking ranges) plus reporting. That is relational territory.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه المشكلة في إن الكود يكتب في Postgres وبعدين يكتب في OpenSearch مباشرة؟', 'What is wrong with code writing to Postgres and then directly to OpenSearch?'),
      options: [t('OpenSearch مش بيقبل writes', 'OpenSearch does not accept writes'), t('لو الكتابة التانية فشلت الاتنين يفضلوا مش متطابقين (dual write)', 'If the second write fails the two stay inconsistent (dual write)'), t('ده بيبطّأ Postgres', 'It slows Postgres down'), t('مفيش مشكلة', 'Nothing is wrong')],
      answer: 1,
      explanation: t('مفيش transaction بين نظامين مختلفين. الحل outbox أو CDC عشان الـ event يطلع من الـ commit.', 'There is no transaction spanning two systems. Use an outbox or CDC so the event is derived from the commit.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إمتى الـ wide-column store زي Cassandra يبقى اختيار منطقي؟', 'When is a wide-column store like Cassandra a sensible choice?'),
      options: [t('لما محتاج joins كتير', 'When you need many joins'), t('لما محتاج reports ad-hoc', 'When you need ad-hoc reports'), t('كتابة ضخمة جداً و multi-region والـ queries معروفة مسبقاً', 'Massive writes, multi-region, and queries known in advance'), t('لما الفريق صغير وجديد', 'When the team is small and new')],
      answer: 2,
      explanation: t('الـ wide-column بيتصمم حوالين الـ queries (query-first modeling) وبيستحمل writes رهيبة، لكن مش مرن للأسئلة الجديدة.', 'Wide-column stores are modeled around queries (query-first) and absorb enormous writes, but are inflexible for new questions.'),
      difficulty: 'intermediate',
    },
    {
      q: t('محتاج تخزن attributes مختلفة لكل نوع منتج، وباقي السيستم كله relational. أبسط حل؟', 'You need varying attributes per product type, and the rest of the system is relational. Simplest solution?'),
      options: [t('تضيف MongoDB للمنتجات بس', 'Add MongoDB just for products'), t('عمود JSONB عليه GIN index', 'A JSONB column with a GIN index'), t('EAV table (entity, attribute, value)', 'An EAV table (entity, attribute, value)'), t('عمود لكل attribute ممكن', 'One column for every possible attribute')],
      answer: 1,
      explanation: t('JSONB بيدي مرونة من غير داتابيز تانية. الـ EAV بيخلي الـ queries والـ constraints صعبة جداً.', 'JSONB gives flexibility without another database. EAV makes queries and constraints very painful.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اختار داتابيزات لتطبيق توصيل', 'Pick databases for a delivery app'),
      difficulty: 'intermediate',
      requirements: [
        t('التطبيق فيه: حسابات، طلبات ودفع، تتبع السواق لايف، بحث في المطاعم والأكلات بالاسم مع أخطاء إملائية، و dashboard للمبيعات.', 'The app has: accounts, orders and payments, live driver tracking, searching restaurants and dishes by name with typo tolerance, and a sales dashboard.'),
        t('لكل نوع داتا: حدد الداتابيز، هل هي source of truth ولا derived، وليه.', 'For each data type: choose the store, state whether it is the source of truth or derived, and why.'),
        t('اشرح الداتا بتتنقل إزاي بين الداتابيزات من غير dual write.', 'Explain how data moves between stores without dual writes.'),
      ],
      hints: [t('ابدأ بالسؤال: إيه الداتا اللي لو ضاعت الشركة تخسر فلوس؟', 'Start with: which data, if lost, costs the company money?')],
      expected: t('جدول قصير + diagram للـ data flow.', 'A short table plus a data-flow diagram.'),
      solution: {
        lang: 'text',
        code: `Data                 Store                 Role             Why
-------------------  --------------------  ---------------  ---------------------------------------------
Accounts, orders,    PostgreSQL            source of truth  transactions, FKs, CHECKs, ad-hoc reporting
payments
Driver location      Redis (EX 60)         source (ephemeral) overwritten every 2s, worthless after delivery
Sessions, hot menus  Redis                 derived cache    sub-ms reads; rebuildable from Postgres
Restaurant search    OpenSearch            derived          fuzzy matching, relevance, facets
Sales dashboard      Postgres read replica derived          start simple; move to ClickHouse only if slow
                     (later ClickHouse)

Flow: API writes orders + an outbox row in ONE Postgres transaction.
A relay (or Debezium CDC) publishes events -> consumers update OpenSearch
and invalidate Redis keys. Search index can be rebuilt by replaying from Postgres.`,
      },
      explanation: t(
        'الفلوس والطلبات في مكان واحد بـ ACID. كل حاجة تانية إما مؤقتة أو بتتبني من Postgres، فلو باظت تتبني تاني. الـ outbox بيضمن إن الـ event بيطلع بس لو الـ commit نجح.',
        'Money and orders live in one ACID store. Everything else is either ephemeral or derived from Postgres, so it can be rebuilt if corrupted. The outbox guarantees an event is emitted only if the commit succeeded.',
      ),
    },
  ],
  interview: [
    {
      q: t('هتختار SQL ولا NoSQL لمشروع جديد؟', 'Would you pick SQL or NoSQL for a new project?'),
      a: t(
        'مش بختار بالـ label. بسأل عن شكل الداتا، أهم الـ queries، الـ consistency المطلوبة، الـ scale المتوقع بالأرقام، وخبرة الفريق. لو الداتا مترابطة وفيها فلوس أو reporting، بختار Postgres كـ default. لو aggregates مستقلة بـ schema متغيرة جداً و sharding مطلوب من الأول، MongoDB منطقية. وبحط cache أو search جنبه بس لو فيه احتياج مقاس.',
        'I do not choose by label. I ask about data shape, the top queries, required consistency, expected scale in numbers, and team experience. If the data is relational with money or reporting, Postgres is my default. If it is self-contained aggregates with a highly variable schema and sharding needed from day one, MongoDB makes sense. I add a cache or search engine beside it only for a measured need.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إمتى هتندم على اختيار MongoDB؟', 'When would you regret choosing MongoDB?'), t('إيه هو الـ ADR؟', 'What is an ADR?')],
      mistakes: [t('تقول "NoSQL أسرع" من غير سياق.', 'Saying "NoSQL is faster" without context.')],
    },
    {
      q: t('إيه هو الـ polyglot persistence وإيه مخاطره؟', 'What is polyglot persistence and what are its risks?'),
      a: t(
        'استخدام أكتر من نوع داتابيز، كل واحد لشغلانته. المخاطر: تكلفة تشغيل (backup، monitoring، upgrades)، و inconsistency بسبب الـ dual writes. بقلل المخاطر بـ source of truth واحد لكل داتا، وباقي الـ stores derived بتتغذى بـ outbox/CDC وتقدر تتبني من الصفر.',
        'Using several database types, each for its job. Risks: operational cost (backups, monitoring, upgrades) and inconsistency from dual writes. I mitigate with a single source of truth per data type, with the other stores derived via outbox/CDC and rebuildable from scratch.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('الـ product manager عايز "فيسبوك للمطاعم": متابعة، اقتراحات أصحاب أصحابك. هتستخدم graph database؟', 'The PM wants "Facebook for restaurants": follows, friends-of-friends suggestions. Would you use a graph database?'),
      a: t(
        'مش من أول يوم. الـ follows في Postgres جدول `follows(follower_id, followee_id)` بـ index، و friends-of-friends (مستويين) بـ recursive CTE أو join مزدوج شغالين كويس لملايين الصفوف. لو الاقتراحات بقت 3-4 مستويات و latency مهمة، أضيف graph store كـ derived index بيتغذى من الـ events.',
        'Not on day one. Follows fit a Postgres table `follows(follower_id, followee_id)` with indexes, and two-hop suggestions via a double join or recursive CTE work well for millions of rows. If suggestions grow to 3-4 hops with tight latency, I add a graph store as a derived index fed by events.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['db-design-relational-modeling', 'db-design-document-modeling', 'db-basics', 'sql', 'mongodb', 'caching-messaging'],
  realWorld: [
    t('متجر إلكتروني: Postgres للطلبات والفلوس، Redis للـ cart والـ sessions، OpenSearch للبحث في المنتجات.', 'E-commerce: Postgres for orders and money, Redis for carts and sessions, OpenSearch for product search.'),
    t('منصة IoT: TimescaleDB أو InfluxDB للقراءات، Postgres للأجهزة والعملاء.', 'IoT platform: TimescaleDB or InfluxDB for readings, Postgres for devices and customers.'),
    t('نظام كشف احتيال: graph database لاكتشاف حلقات حسابات مترابطة.', 'Fraud detection: a graph database to find rings of linked accounts.'),
  ],
};

export default [lesson];
