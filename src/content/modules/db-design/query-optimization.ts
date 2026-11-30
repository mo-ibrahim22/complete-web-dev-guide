import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: reading EXPLAIN ANALYZE and fixing slow queries
 * (N+1, pagination, rewriting, statistics).
 */
const lesson: Lesson = {
  id: 'db-design-query-optimization',
  title: t('تحسين الـ Queries و EXPLAIN ANALYZE', 'Query Optimization and EXPLAIN ANALYZE'),
  summary: t(
    'إزاي تلاقي الـ query البطيئة، تقرا الـ execution plan بـ EXPLAIN ANALYZE، تفهم أنواع الـ scans والـ joins، وتصلح المشاكل الشائعة: N+1، الـ OFFSET pagination، SELECT *، والـ statistics القديمة.',
    'How to find slow queries, read the execution plan with EXPLAIN ANALYZE, understand scan and join types, and fix common problems: N+1, OFFSET pagination, SELECT *, and stale statistics.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('الأداء', 'Performance'),
  prerequisites: ['db-design-indexing-strategies'],
  objectives: [
    t('تلاقي أكتر queries بتستهلك وقت بـ pg_stat_statements', 'Find the most time-consuming queries with pg_stat_statements'),
    t('تقرا EXPLAIN ANALYZE وتقارن estimated بـ actual rows', 'Read EXPLAIN ANALYZE and compare estimated with actual rows'),
    t('تفرق بين Seq Scan و Index Scan و Bitmap و Index Only Scan', 'Distinguish Seq Scan, Index Scan, Bitmap and Index Only Scan'),
    t('تفهم Nested Loop و Hash Join و Merge Join', 'Understand Nested Loop, Hash Join and Merge Join'),
    t('تصلح N+1 و الـ OFFSET pagination', 'Fix N+1 and OFFSET pagination'),
  ],
  sections: [
    sec('find', t('الأول: لاقي الـ query الصح', 'First: find the right query'), [
      p(
        "متبدأش تحسن بالتخمين. أكتر query مأثرة مش لازم تكون الأبطأ؛ ممكن تكون query بتاخد 3ms بس بتتنفذ 20 ألف مرة في الدقيقة. المقياس الحقيقي هو **إجمالي الوقت** = متوسط الوقت × عدد المرات.",
        "Do not optimize by guessing. The most impactful query is not necessarily the slowest; it may take 3ms but run 20,000 times a minute. The real metric is **total time** = mean time × calls.",
      ),
      code('sql', `
        -- requires the pg_stat_statements extension
        SELECT calls,
               round(mean_exec_time::numeric, 2)  AS mean_ms,
               round(total_exec_time::numeric)    AS total_ms,
               rows,
               left(query, 80)                    AS query
        FROM pg_stat_statements
        ORDER BY total_exec_time DESC
        LIMIT 10;
      `, {
        notes: [
          [9, 'الترتيب بالإجمالي مش بالمتوسط: ده اللي بيقولك فين الـ CPU والـ I/O رايحين.', 'Sort by total, not mean: that tells you where CPU and I/O actually go.'],
        ],
      }),
      tip(
        "فعّل `log_min_duration_statement = 500ms` عشان أي query أبطأ من نص ثانية تتسجل، وفعّل `auto_explain` في staging عشان الـ plan نفسه يتسجل.",
        "Set `log_min_duration_statement = 500ms` so any query slower than half a second is logged, and enable `auto_explain` in staging so the plan itself is logged.",
      ),
    ]),
    sec('explain', t('قراءة EXPLAIN ANALYZE', 'Reading EXPLAIN ANALYZE'), [
      p(
        "`EXPLAIN` بيوريك الـ plan اللي الـ planner ناوي عليه بالتقديرات. `EXPLAIN ANALYZE` بينفذ الـ query فعلاً ويوريك الأرقام الحقيقية. `BUFFERS` بتوريك قريت كام page من الـ cache وكام من الـ disk.",
        "`EXPLAIN` shows the plan the planner intends, with estimates. `EXPLAIN ANALYZE` actually runs the query and shows real numbers. `BUFFERS` shows how many pages came from cache versus disk.",
      ),
      code('sql', `
        EXPLAIN (ANALYZE, BUFFERS)
        SELECT o.id, o.total
        FROM orders o
        WHERE o.customer_id = 42 AND o.status = 'paid'
        ORDER BY o.created_at DESC
        LIMIT 20;
      `, {
        output: `
          Limit  (cost=0.00..18734.20 rows=20 width=16) (actual time=412.551..412.560 rows=20 loops=1)
            ->  Sort  (cost=...)  (actual time=412.549..412.553 rows=20 loops=1)
                  Sort Key: created_at DESC
                  Sort Method: top-N heapsort  Memory: 26kB
                  ->  Seq Scan on orders o  (cost=0.00..18730.00 rows=95 width=24) (actual time=0.03..411.9 rows=1830 loops=1)
                        Filter: ((customer_id = 42) AND (status = 'paid'))
                        Rows Removed by Filter: 999170
                        Buffers: shared hit=2100 read=6400
          Planning Time: 0.2 ms
          Execution Time: 412.6 ms`,
      }),
      ol(
        ["**اقرا من جوه لبره (من تحت لفوق):** أعمق node بتتنفذ الأول.", "**Read inside-out (bottom-up):** the deepest node runs first."],
        ["**`Seq Scan` + `Rows Removed by Filter: 999170`:** قرينا مليون صف عشان نرجع 1830. ده الـ smell الأساسي.", "**`Seq Scan` + `Rows Removed by Filter: 999170`:** we read a million rows to return 1,830. That is the main smell."],
        ["**`rows=95` estimated vs `rows=1830` actual:** التقدير غلط 20 مرة؛ لو الفرق كبير جداً شغّل `ANALYZE orders` أو زود الـ statistics target.", "**`rows=95` estimated vs `rows=1830` actual:** a 20x misestimate; if the gap is huge, run `ANALYZE orders` or raise the statistics target."],
        ["**`Buffers: read=6400`:** 6400 page اتقروا من الـ disk، يعني الجدول مش في الـ cache.", "**`Buffers: read=6400`:** 6,400 pages came from disk, so the table is not cached."],
        ["**`Sort`:** الـ ORDER BY محتاج sort لأن مفيش index بنفس الترتيب.", "**`Sort`:** ORDER BY needs a sort because no index provides that order."],
      ),
      code('sql', `
        CREATE INDEX CONCURRENTLY orders_cust_status_created
          ON orders (customer_id, status, created_at DESC);
      `, {
        output: `
          Limit  (actual time=0.041..0.067 rows=20 loops=1)
            ->  Index Scan using orders_cust_status_created on orders o  (actual time=0.040..0.063 rows=20 loops=1)
                  Index Cond: ((customer_id = 42) AND (status = 'paid'))
                  Buffers: shared hit=24
          Execution Time: 0.09 ms`,
      }),
      info(
        "من 412ms لـ 0.09ms. مفيش `Sort` لأن الـ index بيرجع الصفوف مترتبة، والـ `Limit` وقف بعد 20 صف بس. ده تطبيق مباشر لقاعدة ESR من [[db-design-indexing-strategies]].",
        "From 412ms to 0.09ms. There is no `Sort` because the index returns rows in order, and `Limit` stopped after 20 rows. This applies the ESR rule from [[db-design-indexing-strategies]] directly.",
      ),
      warn(
        "`EXPLAIN ANALYZE` بينفذ الـ query بجد. على `UPDATE` أو `DELETE` لفّها في `BEGIN; ... ROLLBACK;`.",
        "`EXPLAIN ANALYZE` really executes the query. For `UPDATE` or `DELETE`, wrap it in `BEGIN; ... ROLLBACK;`.",
      ),
    ]),
    sec('nodes', t('أنواع الـ nodes المهمة', 'Important plan nodes'), [
      table(
        [t('الـ Node', 'Node'), t('معناه', 'Meaning'), t('كويس لما', 'Good when')],
        ['Seq Scan', t('قراءة الجدول كله', 'Reads the whole table'), t('جدول صغير أو بترجع نسبة كبيرة', 'Small table or a large fraction returned')],
        ['Index Scan', t('يمشي في الـ index وبعدين يجيب كل صف من الجدول', 'Walks the index, fetching each row from the table'), t('صفوف قليلة أو مطلوب ترتيب', 'Few rows or ordering required')],
        ['Index Only Scan', t('كل الداتا من الـ index', 'All data from the index'), t('covering index والجدول vacuumed', 'Covering index and a vacuumed table')],
        ['Bitmap Heap Scan', t('يجمع مواقع الصفوف من index أو أكتر ويقراها بالترتيب', 'Collects row locations from one or more indexes, then reads them in order'), t('عدد متوسط من الصفوف أو OR بين indexes', 'Moderate row counts or OR across indexes')],
        ['Nested Loop', t('لكل صف بره، دور جوه', 'For each outer row, probe the inner side'), t('الجانب البراني صغير والجواني عليه index', 'Small outer side and an indexed inner side')],
        ['Hash Join', t('يبني hash table من جدول ويعدي على التاني', 'Builds a hash table from one side and probes with the other'), t('جداول كبيرة بـ equality join', 'Large tables with an equality join')],
        ['Merge Join', t('يدمج جدولين مترتبين', 'Merges two sorted inputs'), t('الاتنين مترتبين أصلاً بالـ index', 'Both already sorted by an index')],
      ),
      diagram(`
        flowchart TB
          L["Limit"] --> HJ["Hash Join: o.customer_id = c.id"]
          HJ --> S1["Seq Scan on orders"]
          HJ --> H["Hash"]
          H --> S2["Index Scan on customers: country = 'EG'"]
      `, t('الـ plan شجرة: كل node بتاخد rows من الـ children بتوعها', 'A plan is a tree: each node pulls rows from its children')),
      mistake(
        "Nested Loop بـ `loops=50000` على جانب من غير index. الوقت الفعلي = الوقت لكل loop × عدد الـ loops. دايماً اضرب.",
        "A Nested Loop with `loops=50000` over an unindexed inner side. Actual time = time per loop × number of loops. Always multiply.",
      ),
    ]),
    sec('n-plus-one', t('مشكلة الـ N+1', 'The N+1 problem'), [
      p(
        "الـ ORM بيجيب 50 order، وبعدين جوه loop بيجيب الـ customer بتاع كل order: 1 + 50 = 51 query. كل query سريعة لوحدها (1ms) بس الـ round trips بتتجمع، ومع 500 order تبقى كارثة. في الـ slow log مش هتبان لأن ولا query بطيئة.",
        "The ORM fetches 50 orders, then inside a loop fetches each order's customer: 1 + 50 = 51 queries. Each is fast on its own (1ms), but the round trips add up, and with 500 orders it becomes a disaster. It never shows up in the slow log because no single query is slow.",
      ),
      code('javascript', `
        // N+1
        const orders = await db.query('SELECT * FROM orders WHERE status = $1 LIMIT 50', ['paid']);
        for (const o of orders) {
          o.customer = await db.query('SELECT * FROM customers WHERE id = $1', [o.customer_id]);
        }

        // fix 1: one JOIN
        const rows = await db.query(\`
          SELECT o.id, o.total, c.name AS customer_name
          FROM orders o JOIN customers c ON c.id = o.customer_id
          WHERE o.status = $1 LIMIT 50\`, ['paid']);

        // fix 2: batch load (what ORMs do with eager loading / DataLoader)
        const ids = [...new Set(orders.map((o) => o.customer_id))];
        const customers = await db.query('SELECT id, name FROM customers WHERE id = ANY($1)', [ids]);
      `, {
        notes: [
          [4, 'ده query لكل order. 50 order = 50 round trip للداتابيز.', 'One query per order. 50 orders means 50 database round trips.'],
          [16, '`= ANY($1)` بيجيب كل العملاء في query واحدة. إجمالي 2 queries بدل 51.', '`= ANY($1)` fetches every customer in one query. 2 queries total instead of 51.'],
        ],
      }),
      tip(
        "في Laravel استخدم `with('customer')` و `Model::preventLazyLoading()` في development. في Prisma/TypeORM استخدم `include`/`relations`. وفي GraphQL استخدم DataLoader.",
        "In Laravel use `with('customer')` and `Model::preventLazyLoading()` in development. In Prisma/TypeORM use `include`/`relations`. In GraphQL use DataLoader.",
      ),
    ]),
    sec('pagination', t('الـ Pagination: OFFSET ولا Keyset', 'Pagination: OFFSET versus keyset'), [
      p(
        "`OFFSET 100000 LIMIT 20` معناها: الداتابيز تقرا 100020 صف وترمي أول 100000. الصفحة رقم 5000 أبطأ من الأولى بكتير. كمان لو اتضاف صف جديد أثناء التصفح، المستخدم هيشوف صف متكرر.",
        "`OFFSET 100000 LIMIT 20` means the database reads 100,020 rows and discards the first 100,000. Page 5,000 is far slower than page 1. If a row is inserted while browsing, users also see duplicates.",
      ),
      code('sql', `
        -- keyset (seek) pagination: remember the last row of the previous page
        SELECT id, created_at, total
        FROM orders
        WHERE customer_id = 42
          AND (created_at, id) < ('2026-11-20 10:00:00+00', 98123)
        ORDER BY created_at DESC, id DESC
        LIMIT 20;
        -- index: (customer_id, created_at DESC, id DESC)
      `, {
        notes: [
          [5, 'row comparison: بنكمل من بعد آخر صف شفناه. الـ `id` بيكسر التعادل لو فيه نفس الـ timestamp.', 'Row comparison continues right after the last seen row. `id` breaks ties when timestamps are equal.'],
        ],
      }),
      table(
        [t('المقارنة', 'Aspect'), 'OFFSET', 'Keyset / cursor'],
        [t('السرعة في الصفحات البعيدة', 'Speed on deep pages'), t('بتبطأ خطياً', 'Degrades linearly'), t('ثابتة', 'Constant')],
        [t('القفز لصفحة رقم 50', 'Jump to page 50'), t('سهل', 'Easy'), t('مش مدعوم', 'Not supported')],
        [t('ثبات مع الـ inserts', 'Stable with inserts'), t('لأ', 'No'), t('أيوه', 'Yes')],
        [t('مناسب لـ', 'Fits'), t('admin tables صغيرة', 'Small admin tables'), t('feeds، infinite scroll، APIs', 'Feeds, infinite scroll, APIs')],
      ),
    ]),
    sec('checklist', t('Checklist للتحسين', 'Optimization checklist'), [
      ul(
        ["**اختار الأعمدة:** `SELECT *` بيمنع index-only scans ويسحب أعمدة `text`/`jsonb` ضخمة على الشبكة.", "**Select columns explicitly:** `SELECT *` blocks index-only scans and drags large `text`/`jsonb` columns over the network."],
        ["**Sargable predicates:** خلي العمود لوحده في ناحية من المقارنة (`created_at >= x` مش `date(created_at) = x`).", "**Sargable predicates:** keep the column alone on one side (`created_at >= x`, not `date(created_at) = x`)."],
        ["**`EXISTS` بدل `COUNT(*) > 0`:** الـ EXISTS بيقف عند أول صف.", "**`EXISTS` instead of `COUNT(*) > 0`:** EXISTS stops at the first row."],
        ["**Statistics:** `ANALYZE` بعد bulk loads؛ و `CREATE STATISTICS` للأعمدة المرتبطة ببعض (city و zip).", "**Statistics:** run `ANALYZE` after bulk loads; use `CREATE STATISTICS` for correlated columns (city and zip)."],
        ["**Batch writes:** insert متعدد الصفوف أو `COPY` بدل آلاف الـ inserts المنفصلة.", "**Batch writes:** multi-row inserts or `COPY` instead of thousands of single inserts."],
        ["**Aggregations تقيلة:** materialized view أو summary table بدل حسابها مع كل request.", "**Heavy aggregations:** a materialized view or summary table instead of recomputing per request."],
        ["**الـ VACUUM:** جداول update-heavy محتاجة autovacuum مضبوط وإلا الـ bloat هيبطّأ كل حاجة.", "**VACUUM:** update-heavy tables need tuned autovacuum or bloat will slow everything down."],
      ),
      best(
        "اعمل كل تحسين كتجربة: قيس قبل (EXPLAIN ANALYZE + latency في الـ APM)، غيّر حاجة واحدة، قيس بعد على داتا بحجم production. الـ plan على جدول فيه 100 صف في الـ local ملوش أي قيمة.",
        "Treat every optimization as an experiment: measure before (EXPLAIN ANALYZE plus APM latency), change one thing, measure after on production-sized data. A plan from a 100-row local table is worthless.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`Rows Removed by Filter: 990000` تحت Seq Scan معناها إيه غالباً؟', 'What does `Rows Removed by Filter: 990000` under a Seq Scan usually indicate?'),
      options: [t('الـ query سليمة', 'The query is fine'), t('ناقص index مناسب للشرط', 'A suitable index for the predicate is missing'), t('الجدول فاضي', 'The table is empty'), t('الـ LIMIT غلط', 'The LIMIT is wrong')],
      answer: 1,
      explanation: t('قرينا ملايين الصفوف ورمينا أغلبها؛ index على أعمدة الشرط يحل ده.', 'We read many rows and discarded most; an index on the predicate columns fixes this.'),
      difficulty: 'intermediate',
    },
    {
      q: t('estimated rows=10 و actual rows=500000. أول حاجة تعملها؟', 'estimated rows=10 and actual rows=500000. First thing to do?'),
      options: [t('تعمل restart للداتابيز', 'Restart the database'), t('`ANALYZE` للجدول وتراجع الـ statistics', 'Run `ANALYZE` and review statistics'), t('تزود الـ RAM', 'Add RAM'), t('تمسح الـ indexes', 'Drop indexes')],
      answer: 1,
      explanation: t('التقدير الغلط بيخلي الـ planner يختار plan غلط (زي Nested Loop).', 'Misestimates lead the planner to bad plans (such as a Nested Loop).'),
      difficulty: 'advanced',
    },
    {
      q: t('ليه الـ N+1 مش بيظهر في الـ slow query log؟', 'Why does N+1 not appear in the slow query log?'),
      options: [t('لأن كل query لوحدها سريعة', 'Because each individual query is fast'), t('لأنه بيتنفذ في الـ cache', 'Because it runs in the cache'), t('لأن الـ ORM بيخفيه', 'Because the ORM hides it'), t('لأنه بيحصل في الـ frontend', 'Because it happens in the frontend')],
      answer: 0,
      explanation: t('المشكلة في عدد الـ round trips مش في query واحدة.', 'The problem is the number of round trips, not one query.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنسب pagination لـ infinite scroll على ملايين الصفوف؟', 'Best pagination for infinite scroll over millions of rows?'),
      options: ['OFFSET/LIMIT', t('Keyset (cursor)', 'Keyset (cursor)'), t('تحميل كل حاجة', 'Load everything'), 'ORDER BY random()'],
      answer: 1,
      explanation: t('الـ keyset بيبدأ من آخر صف مباشرة عن طريق الـ index فوقته ثابت.', 'Keyset seeks directly past the last row via the index, so its cost is constant.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('شخّص plan بطيء', 'Diagnose a slow plan'),
      difficulty: 'advanced',
      requirements: [
        t('الـ query: `SELECT * FROM events WHERE date(created_at) = current_date AND user_id = $1 ORDER BY created_at DESC OFFSET 2000 LIMIT 50`.', 'Query: `SELECT * FROM events WHERE date(created_at) = current_date AND user_id = $1 ORDER BY created_at DESC OFFSET 2000 LIMIT 50`.'),
        t('الـ plan بيوري Seq Scan و Sort رغم وجود index على (created_at).', 'The plan shows Seq Scan and Sort despite an index on (created_at).'),
        t('اكتب 3 مشاكل وأعد كتابة الـ query والـ index.', 'List 3 problems and rewrite the query and the index.'),
      ],
      hints: [t('فكر في sargability والـ ESR والـ OFFSET.', 'Think about sargability, ESR and OFFSET.')],
      solution: {
        lang: 'sql',
        code: `-- problems: date() on column (not sargable), index lacks user_id (equality first),
-- OFFSET 2000 scans and discards rows, SELECT * prevents narrow reads.
CREATE INDEX CONCURRENTLY events_user_created ON events (user_id, created_at DESC, id DESC);

SELECT id, type, created_at
FROM events
WHERE user_id = $1
  AND created_at >= current_date
  AND created_at <  current_date + 1
  AND (created_at, id) < ($2, $3)      -- cursor from the previous page
ORDER BY created_at DESC, id DESC
LIMIT 50;`,
      },
      explanation: t(
        'الشرط بقى range على العمود نفسه فالـ index يشتغل، و `user_id` بقى أول عمود (equality)، والـ cursor بدل OFFSET، وأعمدة محددة بدل *.',
        'The predicate is now a range on the raw column so the index applies, `user_id` leads the index (equality), a cursor replaces OFFSET, and explicit columns replace *.',
      ),
    },
  ],
  interview: [
    {
      q: t('endpoint بقى بطيء فجأة في production. هتعمل إيه خطوة بخطوة؟', 'An endpoint suddenly became slow in production. What do you do step by step?'),
      a: t(
        'أشوف الـ APM/traces أحدد هل الوقت في الداتابيز ولا في الكود. لو داتابيز: pg_stat_statements أو slow log ألاقي الـ query، EXPLAIN (ANALYZE, BUFFERS) على replica بنفس الـ parameters، أقارن estimated بـ actual، أدور على seq scans و sorts و nested loops كتير. وأسأل إيه اللي اتغير: deploy جديد، حجم الداتا، statistics، lock contention. أصلح (index CONCURRENTLY، rewrite، ANALYZE) وأقيس تاني.',
        'Check APM/traces to see whether time is spent in the database or code. If the database: find the query in pg_stat_statements or the slow log, run EXPLAIN (ANALYZE, BUFFERS) on a replica with the same parameters, compare estimates with actuals, look for seq scans, sorts and many nested loops. Ask what changed: a deploy, data volume, statistics, lock contention. Fix (index CONCURRENTLY, rewrite, ANALYZE) and measure again.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('إمتى Hash Join أحسن من Nested Loop؟', 'When is a Hash Join better than a Nested Loop?'),
      a: t(
        'لما الجانبين كبار والـ join بالـ equality: بنبني hash table من الأصغر مرة واحدة ونعدي على الأكبر. الـ Nested Loop ممتاز لما الجانب البراني صغير والجواني عليه index. الكارثة لما الـ planner يقدّر غلط إن البراني صغير فيختار Nested Loop على آلاف الصفوف.',
        'When both sides are large and the join is on equality: build a hash table from the smaller side once and probe with the larger. A Nested Loop is excellent when the outer side is small and the inner side is indexed. The disaster is when the planner wrongly estimates a small outer side and picks a Nested Loop over thousands of rows.',
      ),
      level: 'advanced',
      kind: 'concept',
    },
    {
      q: t('إيه هي مشكلة N+1 وإزاي تكتشفها؟', 'What is the N+1 problem and how do you detect it?'),
      a: t(
        'query واحدة تجيب N عنصر، وبعدين query لكل عنصر عشان علاقة. بكتشفها بعدد الـ queries لكل request في الـ APM أو الـ query log، أو بأدوات زي Laravel Debugbar و preventLazyLoading. الحل eager loading أو JOIN أو batch loading.',
        'One query fetches N items, then one query per item for a relation. I detect it via queries-per-request in APM or the query log, or tools like Laravel Debugbar and preventLazyLoading. The fix is eager loading, a JOIN, or batch loading.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['db-design-indexing-strategies', 'db-design-pooling-caching', 'sql', 'laravel'],
  realWorld: [
    t('فرق الـ backend بتراجع pg_stat_statements أسبوعياً وبتحسن أعلى 5 queries في الإجمالي.', 'Backend teams review pg_stat_statements weekly and optimize the top 5 by total time.'),
    t('APIs زي GitHub و Stripe بتستخدم cursor pagination للـ lists الكبيرة.', 'APIs like GitHub and Stripe use cursor pagination for large lists.'),
    t('الـ N+1 من أشهر أسباب بطء تطبيقات الـ ORM في production.', 'N+1 is one of the most common causes of slow ORM-based apps in production.'),
  ],
};

export default [lesson];
