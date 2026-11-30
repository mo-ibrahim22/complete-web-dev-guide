import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-url-shortener',
    title: t('تصميم URL Shortener (زي bit.ly)', 'Designing a URL Shortener (like bit.ly)'),
    summary: t(
      'تصميم كامل لخدمة تقصير لينكات: توليد الـ short codes، الـ redirect بسرعة أقل من 10ms، الـ caching، الـ analytics، والـ scaling لـ 100 ألف request في الثانية.',
      'A complete design of a link-shortening service: short-code generation, sub-10ms redirects, caching, analytics and scaling to 100K requests per second.',
    ),
    difficulty: 'advanced',
    minutes: 30,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['sd-basics', 'caching-messaging'],
    objectives: [
      t('تحسب الـ capacity (QPS، storage، عدد الـ IDs) لخدمة read-heavy', 'Estimate capacity (QPS, storage, ID space) for a read-heavy service'),
      t('تختار استراتيجية توليد الـ short code وتبرر الاختيار', 'Choose and justify a short-code generation strategy'),
      t('تصمم مسار redirect سريع بـ cache متعدد الطبقات', 'Design a fast redirect path with multi-layer caching'),
      t('تفصل الـ analytics عن الـ hot path باستخدام queue', 'Decouple analytics from the hot path using a queue'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          'بص، اللينكات الطويلة زي `https://shop.example.com/products/12345?utm_source=facebook&utm_campaign=ramadan_2026` شكلها وحش في SMS وتويتر، وكمان مش بتديك أي معلومات عن مين داس عليها. الـ URL shortener بياخد اللينك الطويل ويديك حاجة زي `https://sho.rt/aZ3kP9q`، ولما حد يفتحها بنعمله redirect للأصلي ونسجل click.',
          'Long links such as `https://shop.example.com/products/12345?utm_source=facebook&utm_campaign=ramadan_2026` look bad in SMS and social posts and tell you nothing about who clicked them. A URL shortener takes the long link and returns something like `https://sho.rt/aZ3kP9q`; when someone opens it we redirect to the original and record a click.',
        ),
        p(
          'المشكلة شكلها بسيط بس هي سؤال interview كلاسيكي لأنها بتختبر: توليد IDs unique في نظام distributed، تصميم read-heavy system، الـ caching، والفصل بين الـ hot path والـ analytics.',
          'It looks simple, but it is a classic interview problem because it tests unique ID generation in a distributed system, read-heavy design, caching, and separating the hot path from analytics.',
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ['المستخدم يبعت long URL وياخد short URL (طوله 7 حروف).', 'A user submits a long URL and receives a short URL (7 characters).'],
          ['فتح الـ short URL يعمل redirect للـ long URL.', 'Opening the short URL redirects to the long URL.'],
          ['Custom alias اختياري (`sho.rt/ramadan-sale`) للمستخدمين المسجلين.', 'Optional custom alias (`sho.rt/ramadan-sale`) for registered users.'],
          ['تاريخ انتهاء اختياري (expiry).', 'Optional expiration date.'],
          ['Analytics: عدد الكليكات، الدولة، الجهاز، الـ referrer لكل لينك.', 'Analytics: clicks, country, device and referrer per link.'],
          ['المستخدم يقدر يعطّل أو يمسح لينك بتاعه.', 'Users can disable or delete their own links.'],
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          [t('لينكات جديدة', 'New links'), '100M / month', t('افتراض لخدمة متوسطة الحجم', 'Assumption for a mid-size service')],
          [t('نسبة read:write', 'Read:write ratio'), '100 : 1', t('اللينك بيتعمل مرة ويتفتح كتير', 'A link is created once and opened many times')],
          [t('Latency للـ redirect', 'Redirect latency'), 'p99 < 20ms (server side)', t('الـ redirect بيأخر فتح الصفحة كلها', 'The redirect delays the whole page load')],
          [t('Availability', 'Availability'), '99.99% for redirects', t('لينك مكسور في حملة إعلانية = فلوس ضايعة', 'A broken link in an ad campaign is lost money')],
          [t('الاحتفاظ', 'Retention'), t('5 سنين', '5 years'), t('اللينكات بتفضل مطبوعة على منتجات', 'Links stay printed on products')],
          [t('Analytics freshness', 'Analytics freshness'), '< 1 min', t('مقبول يتأخر شوية — eventual consistency', 'A small delay is acceptable — eventual consistency')],
        ),
        info(
          'خلي بالك: الـ redirect لازم يكون strongly available، لكن الـ analytics مسموحلها تكون eventually consistent. الفصل ده هو مفتاح التصميم كله.',
          'Note: redirects must be highly available, while analytics can be eventually consistent. That split drives the entire design.',
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Writes: 100M links / month  ≈ 100M / (30 * 86,400) ≈ 40 writes/s   (peak x5 ≈ 200/s)
          Reads : 100 * 40            ≈ 4,000 redirects/s                (peak x10 ≈ 40,000/s, viral link spikes)
          Storage per link: code 7B + long URL ~200B + user/metadata ~100B ≈ 500B with index overhead
          5 years: 100M * 12 * 5 = 6B links * 500B ≈ 3 TB  (fits a sharded Postgres or a single DynamoDB/Cassandra table)
          Clicks (analytics): 4,000/s * 86,400 ≈ 350M events/day * ~100B ≈ 35 GB/day raw → columnar store, compressed ~5 GB/day
          ID space: base62^7 = 62^7 ≈ 3.5 trillion codes  → 6B used = 0.17% → 7 chars is plenty
          Cache: 20% of links get 80% of traffic. Hot set ≈ 20% of last month's 100M = 20M * 500B = 10 GB → fits in Redis
        `),
        tip(
          'في الـ interview قول الأرقام بصوت عالي وقرّبها (86,400 ≈ 10^5). المهم مش الدقة، المهم إنك توصل لقرار: "3TB يعني مش محتاج sharding من أول يوم، بس هصمم الـ key بحيث أقدر أعمل shard بعدين."',
          'In an interview, say the numbers out loud and round them (86,400 ≈ 10^5). Precision is not the point; reaching a decision is: "3 TB means I do not need sharding on day one, but I will design the key so I can shard later."',
        ),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart LR
            U["Client / Browser"] --> CDN["CDN edge - caches 301s"]
            CDN --> LB["Load Balancer"]
            LB --> RS["Redirect Service - stateless"]
            LB --> WS["Write API Service"]
            RS --> RC[("Redis cluster - code to URL")]
            RS --> DB[("Links DB - Postgres, sharded by code")]
            WS --> IDG["ID Generator - Snowflake"]
            WS --> DB
            RS -- "click event async" --> K[["Kafka topic: clicks"]]
            K --> AGG["Analytics consumers"]
            AGG --> CH[("ClickHouse")]
            DASH["Dashboard API"] --> CH
        `, t('الـ hot path (الـ redirect) معزول تماماً عن الـ write path والـ analytics.', 'The hot path (redirect) is fully isolated from the write path and analytics.')),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility'), t('ملاحظات', 'Notes')],
          ['Redirect Service', t('يقرا الـ code، يدور في Redis ثم DB، يرجع 302، يبعت event للـ Kafka', 'Reads the code, looks up Redis then DB, returns 302, emits an event to Kafka'), t('stateless، Go/Node، autoscale على الـ CPU', 'Stateless, Go/Node, autoscaled on CPU')],
          ['Write API', t('validation للـ URL، فحص malware (Google Safe Browsing)، توليد code، حفظ', 'Validates the URL, checks malware (Google Safe Browsing), generates a code, persists'), t('rate limited per user/IP', 'Rate-limited per user/IP')],
          ['ID Generator', t('يطلع 64-bit IDs unique من غير coordination', 'Produces unique 64-bit IDs without coordination'), t('Snowflake: timestamp + worker id + sequence', 'Snowflake: timestamp + worker id + sequence')],
          ['Redis', t('cache للـ code → URL', 'Cache of code → URL'), t('LRU، TTL 24h', 'LRU, 24h TTL')],
          ['Links DB', t('source of truth', 'Source of truth'), t('Postgres مع read replicas', 'Postgres with read replicas')],
          ['Kafka + ClickHouse', t('pipeline للـ analytics', 'Analytics pipeline'), t('batch inserts كل ثانية', 'Batched inserts every second')],
        ),
      ]),
      sec('code-generation', t('توليد الـ short code (أهم قرار)', 'Short-code generation (the key decision)'), [
        p(
          'عندنا 3 اختيارات مشهورة. خلينا نقارنهم بجد مش كلام عام:',
          'There are three well-known options. Let us compare them concretely:',
        ),
        table(
          [t('الطريقة', 'Approach'), t('المميزات', 'Pros'), t('العيوب', 'Cons')],
          [t('Hash (MD5/SHA) لأول 7 حروف', 'Hash (MD5/SHA) first 7 chars'), t('نفس الـ URL يدي نفس الـ code (dedupe)', 'Same URL gives same code (dedupe)'), t('collisions لازم تتشيك بـ DB read قبل كل write؛ المستخدمين المختلفين ياخدوا نفس اللينك فـ analytics تتلخبط', 'Collisions need a DB check before every write; different users share a link so analytics mix')],
          [t('Counter مركزي (DB sequence) + base62', 'Central counter (DB sequence) + base62'), t('مفيش collisions، بسيط', 'No collisions, simple'), t('single point of failure، والـ codes متتالية فسهل حد يعمل enumerate لكل اللينكات', 'Single point of failure, and sequential codes let anyone enumerate all links')],
          [t('Snowflake ID + base62 (أو range allocation)', 'Snowflake ID + base62 (or range allocation)'), t('مفيش coordination في كل request، مفيش collisions', 'No per-request coordination, no collisions'), t('الـ 64-bit ID بيدي 11 حرف base62؛ محتاج تقليل', 'A 64-bit ID is 11 base62 chars; needs shortening')],
        ),
        p(
          'القرار: **Range allocation**. كل instance من الـ Write API بتحجز range من 100,000 رقم من counter مركزي (row في Postgres أو key في ZooKeeper/etcd) بـ `UPDATE ... RETURNING`. جوه الـ range بتعد locally من غير أي network call. بعدين بنعمل **shuffle** للرقم ببـ bijective function (زي multiply بـ prime كبير mod 62^7) عشان الـ codes متبقاش متتالية وسهلة التخمين، وبعدها base62.',
          'Decision: **range allocation**. Each Write API instance reserves a range of 100,000 numbers from a central counter (a Postgres row or an etcd/ZooKeeper key) via `UPDATE ... RETURNING`. Inside the range it counts locally with no network call. We then **shuffle** the number with a bijective function (e.g. multiply by a large prime mod 62^7) so codes are not sequential and guessable, then base62-encode.',
        ),
        code('typescript', `
          const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
          const SPACE = 62n ** 7n;              // 3.52e12 possible codes
          const PRIME = 2_147_483_647n;         // coprime with 62^7 → multiplication is a bijection

          export function encode(n: bigint): string {
            let x = (n * PRIME) % SPACE;        // scramble so neighbours look unrelated
            let out = '';
            for (let i = 0; i < 7; i++) {       // fixed length: pad with leading '0'
              out = ALPHABET[Number(x % 62n)] + out;
              x /= 62n;
            }
            return out;
          }

          class RangeAllocator {
            private next = 0n; private end = 0n;
            constructor(private db: { reserve(size: number): Promise<bigint> }) {}
            async nextId(): Promise<bigint> {
              if (this.next >= this.end) {               // range exhausted → one DB round trip per 100k ids
                const start = await this.db.reserve(100_000);
                this.next = start; this.end = start + 100_000n;
              }
              return this.next++;
            }
          }
        `, {
          notes: [
            [3, 'لأن الـ PRIME مش بيقسم 62^7، الضرب mod SPACE بيدي رقم مختلف لكل input (bijection) فمفيش collisions.', 'Because PRIME shares no factor with 62^7, multiplying mod SPACE maps every input to a distinct output (a bijection), so there are no collisions.'],
            [7, 'دايماً 7 حروف — طول ثابت أسهل في الـ routing والـ validation.', 'Always 7 characters — a fixed length simplifies routing and validation.'],
            [17, 'لو الـ instance وقعت بنخسر باقي الـ range — ده مقبول، عندنا 3.5 تريليون رقم.', 'If the instance crashes we lose the rest of its range — acceptable with 3.5 trillion codes available.'],
          ],
        }),
        warn(
          'الـ scrambling ده مش encryption. حد شاطر ممكن يعمله reverse. لو اللينكات private (مثلاً لينكات reset password)، استخدم random 10+ حروف من CSPRNG مع unique constraint.',
          'This scrambling is not encryption; a determined attacker can reverse it. For private links (e.g. password reset), use 10+ random characters from a CSPRNG with a unique constraint.',
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        diagram(`
          erDiagram
            USERS ||--o{ LINKS : "owns"
            LINKS ||--o{ CLICK_EVENTS : "receives"
            USERS {
              bigint id PK
              varchar email UK
              varchar plan
              timestamptz created_at
            }
            LINKS {
              char7 code PK
              text long_url
              bigint user_id FK
              boolean is_custom
              timestamptz expires_at
              boolean disabled
              timestamptz created_at
            }
            CLICK_EVENTS {
              char7 code
              timestamp ts
              varchar country
              varchar device
              varchar referrer
            }
        `),
        code('sql', `
          CREATE TABLE links (
            code        VARCHAR(32) PRIMARY KEY,           -- 7 chars generated, up to 32 for custom aliases
            long_url    TEXT        NOT NULL CHECK (length(long_url) <= 2048),
            user_id     BIGINT      REFERENCES users(id),
            is_custom   BOOLEAN     NOT NULL DEFAULT false,
            expires_at  TIMESTAMPTZ,
            disabled    BOOLEAN     NOT NULL DEFAULT false,
            created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
          );
          CREATE INDEX links_user_created ON links (user_id, created_at DESC);  -- "my links" page

          -- ClickHouse: append-only, columnar, cheap aggregations
          CREATE TABLE click_events (
            code String, ts DateTime, country LowCardinality(String),
            device LowCardinality(String), referrer String
          ) ENGINE = MergeTree PARTITION BY toYYYYMM(ts) ORDER BY (code, ts);
        `, {
          notes: [
            [2, 'الـ code هو الـ primary key وهو كمان الـ shard key — كل lookup بيروح لـ shard واحد.', 'The code is the primary key and also the shard key — every lookup hits exactly one shard.'],
            [9, 'index للصفحة بتاعة "لينكاتي" عشان مانعملش full scan.', 'An index for the "my links" page to avoid full scans.'],
            [15, 'الـ ORDER BY (code, ts) بيخلي query "كليكات اللينك ده آخر 7 أيام" تقرا بلوك صغير بس.', 'ORDER BY (code, ts) makes "clicks for this link over the last 7 days" read only a small block range.'],
          ],
        }),
        p(
          'ليه مش بنحط الـ clicks في Postgres؟ لأن 350 مليون row في اليوم هتعمل write amplification وهتبوظ الـ indexes. الـ ClickHouse مصمم للـ append-only والـ aggregations، وبيضغط الداتا 5-10x.',
          'Why not store clicks in Postgres? 350M rows/day would cause heavy write amplification and bloat indexes. ClickHouse is built for append-only data and aggregations, and compresses 5–10x.',
        ),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        code('http', `
          POST /api/v1/links
          Authorization: Bearer <token>
          Idempotency-Key: 6f1c-...-91ab
          Content-Type: application/json

          { "url": "https://shop.example.com/p/123?utm=fb", "alias": "ramadan-sale", "expiresAt": "2027-01-01T00:00:00Z" }

          HTTP/1.1 201 Created
          Location: /api/v1/links/ramadan-sale
          { "code": "ramadan-sale", "shortUrl": "https://sho.rt/ramadan-sale", "createdAt": "2026-11-29T10:00:00Z" }
        `),
        code('http', `
          GET /aZ3kP9q HTTP/1.1
          Host: sho.rt

          HTTP/1.1 302 Found
          Location: https://shop.example.com/p/123?utm=fb
          Cache-Control: private, max-age=90
        `),
        code('http', `
          GET /api/v1/links/aZ3kP9q/stats?from=2026-11-01&to=2026-11-29&groupBy=country

          HTTP/1.1 200 OK
          { "total": 18234, "series": [ { "key": "EG", "clicks": 12011 }, { "key": "SA", "clicks": 4210 } ] }
        `),
        h('301 ولا 302؟', '301 or 302?'),
        p(
          'الـ **301** (permanent) البراوزر بيعمله cache للأبد تقريباً، فالمرة الجاية مش هيكلمنا خالص — ده بيقلل الـ load جداً بس **بنخسر الـ analytics** ومش هنقدر نغير الـ destination أو نعطّل لينك. الـ **302** كل كليك بيعدي علينا. القرار: 302 مع `Cache-Control: private, max-age=90` — بنحمي نفسنا من الـ double-click وبنحتفظ بالـ analytics. لو عميل مش عايز analytics (plan مجاني) ممكن نديله 301.',
          'A **301** (permanent) is cached by browsers almost forever, so repeat visits never reach us — great for load but **we lose analytics** and cannot change the destination or disable the link. A **302** sends every click through us. Decision: 302 with `Cache-Control: private, max-age=90` — protects against rapid repeat clicks while keeping analytics. Customers who opt out of analytics could get 301.',
        ),
      ]),
      sec('data-flow', t('مسار الداتا', 'Data flow'), [
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant R as Redirect Service
            participant C as Redis
            participant D as Postgres replica
            participant K as Kafka
            B->>R: GET /aZ3kP9q
            R->>R: local LRU check 10k entries
            R->>C: GET link:aZ3kP9q
            alt cache hit about 95 percent
              C-->>R: long_url
            else miss
              R->>D: SELECT long_url, expires_at, disabled
              D-->>R: row
              R->>C: SET link:aZ3kP9q EX 86400
            end
            R-->>B: 302 Location long_url
            R-)K: produce click event, fire and forget
        `),
        p(
          'لاحظ إن الـ Kafka produce بيحصل **بعد** ما نبعت الـ response (أو async في الـ background) — مستحيل الـ analytics تأخر الـ redirect. لو Kafka واقع، الـ producer عنده buffer في الـ memory، ولو اتملى بنعمل drop للـ events ونزود metric — بنضحي بشوية analytics عشان الـ availability.',
          'Note that the Kafka produce happens **after** the response is sent (or asynchronously) — analytics can never slow down the redirect. If Kafka is down, the producer buffers in memory; if the buffer fills we drop events and increment a metric — sacrificing some analytics for availability.',
        ),
      ]),
      sec('auth', t('الـ Authentication', 'Authentication'), [
        ul(
          ['الـ redirect public تماماً — مفيش auth (أي auth هنا هيبطّأ الـ hot path).', 'Redirects are fully public — no auth (auth here would slow the hot path).'],
          ['الـ Write API والـ stats: JWT قصير العمر (15 دقيقة) للـ dashboard، و API keys (hashed بـ SHA-256 في الـ DB) للـ integrations.', 'Write API and stats: short-lived JWTs (15 min) for the dashboard, and API keys (stored as SHA-256 hashes) for integrations.'],
          ['Authorization: المستخدم يشوف stats اللينكات اللي `user_id` بتاعها بيساويه بس — check في الـ query نفسها مش بعدها.', 'Authorization: users see stats only for links whose `user_id` matches — enforced inside the query, not after it.'],
          ['Anonymous creation مسموح بـ rate limit صارم (10 لينك/ساعة لكل IP) و CAPTCHA بعد كده — عشان الـ spammers.', 'Anonymous creation is allowed with a strict rate limit (10 links/hour/IP) and a CAPTCHA beyond that — to deter spammers.'],
        ),
        p('اقرا أكتر في [[security]].', 'Read more in [[security]].'),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        table(
          [t('الطبقة', 'Layer'), t('بيتخزن إيه', 'What'), 'TTL', t('الـ Invalidation', 'Invalidation')],
          ['Browser', t('الـ 302 response', 'The 302 response'), '90s', t('بيخلص لوحده', 'Expires naturally')],
          ['CDN edge', t('الـ 302 للينكات الـ viral', '302 for viral links'), '60s', t('purge API لما اللينك يتعطّل', 'Purge API when a link is disabled')],
          [t('In-process LRU', 'In-process LRU'), t('أسخن 10,000 code', 'Hottest 10,000 codes'), '30s', t('TTL قصير يكفي', 'A short TTL is enough')],
          ['Redis', 'code → {url, expiresAt}', '24h', t('DEL عند update/disable', 'DEL on update/disable')],
        ),
        p(
          'الـ pattern هنا **cache-aside**. اللينك تقريباً immutable، فالـ invalidation سهلة: لما المستخدم يعطّل لينك بنعمل `DEL` من Redis و purge من الـ CDN. الـ TTL القصير في الـ in-process cache (30 ثانية) هو أقصى وقت لينك متعطل ممكن يفضل شغال — وده مقبول business-wise.',
          'The pattern is **cache-aside**. Links are almost immutable, so invalidation is easy: when a user disables a link we `DEL` it from Redis and purge the CDN. The short in-process TTL (30s) bounds how long a disabled link may keep working — acceptable for the business.',
        ),
        tip(
          'Negative caching: لما حد يطلب code مش موجود، خزّن "NOT_FOUND" في Redis لمدة 5 دقايق. ده بيحمي الـ DB من bots بتجرب codes عشوائية.',
          'Negative caching: when a code does not exist, store "NOT_FOUND" in Redis for 5 minutes. This shields the DB from bots probing random codes.',
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ['الـ Redirect Service stateless → horizontal scaling ورا الـ LB. كل instance (2 vCPU) بتعمل ~5k req/s، فـ 40k peak = 8 instances + headroom = 12.', 'The redirect service is stateless → horizontal scaling behind the LB. Each instance (2 vCPU) handles ~5k req/s, so a 40k peak needs 8 instances; run 12 for headroom.'],
          ['Redis Cluster بـ 3 primaries + replicas؛ 10GB hot set بيتوزع على الـ slots بالـ code.', 'Redis Cluster with 3 primaries + replicas; the 10 GB hot set spreads across slots by code.'],
          ['الـ DB: في الأول primary + 2 read replicas تكفي (الـ reads أغلبها بتخلص في الـ cache). لما نعدي 3TB أو الـ writes تزيد: shard بـ hash(code) — كل lookup بيروح لـ shard واحد.', 'DB: initially one primary + 2 read replicas suffices (most reads end in cache). Past 3 TB or higher write volume: shard by hash(code) — each lookup hits one shard.'],
          ['Multi-region: الـ redirect service و Redis في كل region؛ الـ writes تروح للـ primary region وتتعمل replicate. لينك جديد ممكن ياخد ثانية عشان يوصل للـ regions التانية — وده مقبول.', 'Multi-region: redirect service and Redis in every region; writes go to the primary region and replicate. A brand-new link may take a second to appear elsewhere — acceptable.'],
        ),
        p('التفاصيل العامة في [[scalability]] و [[distributed]].', 'General techniques in [[scalability]] and [[distributed]].'),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ['Hot path فيه صفر DB calls في 95%+ من الحالات.', 'The hot path has zero DB calls in 95%+ of requests.'],
          ['Keep-alive connections لـ Redis (connection pool) — فتح TCP connection جديد بياخد أكتر من الـ lookup نفسه.', 'Keep-alive pooled connections to Redis — opening a new TCP connection costs more than the lookup itself.'],
          ['الـ response صغير جداً (header بس) — مفيش body، مفيش HTML.', 'The response is tiny (headers only) — no body, no HTML.'],
          ['Kafka producer بـ `linger.ms=5` و batching عشان الـ throughput.', 'Kafka producer with `linger.ms=5` and batching for throughput.'],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        ul(
          ['**Hot key**: لينك واحد viral (مثلاً في ماتش الأهلي والزمالك) بيعمل 50k req/s على Redis shard واحد. الحل: الـ in-process LRU + CDN caching يمتصوا الضغط قبل Redis.', '**Hot key**: a single viral link (e.g. during a big football match) sends 50k req/s to one Redis shard. Fix: in-process LRU + CDN caching absorb it before Redis.'],
          ['**ID allocator**: لو range صغير (100 مثلاً) هيبقى عندنا DB write كل 100 لينك. بـ 100k range المشكلة بتختفي.', '**ID allocator**: with tiny ranges (e.g. 100) we would hit the DB every 100 links. 100k ranges eliminate this.'],
          ['**Analytics ingestion**: ClickHouse بيحب batches كبيرة (10k+ rows)، inserts صغيرة كتير بتعمل "too many parts". الـ consumer بيجمّع ثانية أو 10k event.', '**Analytics ingestion**: ClickHouse prefers large batches (10k+ rows); many small inserts cause "too many parts". Consumers batch per second or per 10k events.'],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        table(
          [t('اللي بيقع', 'What fails'), t('الأثر', 'Impact'), t('الـ Mitigation', 'Mitigation')],
          ['Redis cluster', t('كل الـ reads تروح للـ DB (40k/s)', 'All reads fall to the DB (40k/s)'), t('read replicas كفاية لـ ~20k/s + in-process LRU؛ circuit breaker و load shedding للـ anonymous traffic', 'Replicas handle ~20k/s + in-process LRU; circuit breaker and load-shedding of anonymous traffic')],
          ['Primary DB', t('مفيش لينكات جديدة', 'No new links'), t('الـ redirects شغالة من replicas؛ automatic failover (Patroni) في < 30s', 'Redirects keep working from replicas; automatic failover (Patroni) in < 30s')],
          ['Kafka', t('analytics متأخرة', 'Delayed analytics'), t('producer buffer؛ drop بعد امتلاءه مع metric', 'Producer buffer; drop after it fills, with a metric')],
          [t('الـ ID range service', 'ID range service'), t('instance مش قادرة تجيب range جديد', 'An instance cannot fetch a new range'), t('pre-fetch الـ range الجاي لما يفضل 10%', 'Pre-fetch the next range at 10% remaining')],
          [t('Region كامل', 'Whole region'), t('redirects في المنطقة دي', 'Redirects in that region'), t('GeoDNS / anycast failover لـ region تاني', 'GeoDNS / anycast failover to another region')],
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'Chosen'), t('ضحينا بإيه', 'What we gave up')],
          ['301 vs 302', '302 + short max-age', t('load أعلى علينا مقابل analytics دقيقة وإمكانية التعطيل', 'Higher load in exchange for accurate analytics and the ability to disable links')],
          [t('توليد الـ code', 'Code generation'), t('Range allocation + scramble', 'Range allocation + scramble'), t('مفيش dedupe لنفس الـ URL؛ ضياع ranges عند الـ crash', 'No dedupe of identical URLs; lost ranges on crash')],
          [t('Analytics', 'Analytics'), t('Async via Kafka', 'Async via Kafka'), t('ممكن نخسر events قليلة وقت الأعطال', 'May lose a few events during outages')],
          ['DB', 'Postgres', t('محتاجين sharding يدوي بعدين بدل DynamoDB الجاهز', 'Manual sharding later instead of a managed DynamoDB')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ['Edge redirects: نحط الـ mapping في edge KV store (Cloudflare Workers KV) فالـ redirect يتعمل في الـ edge بـ < 5ms من غير ما يوصل الـ origin.', 'Edge redirects: put mappings in an edge KV store (e.g. Cloudflare Workers KV) so redirects complete at the edge in < 5ms without reaching origin.'],
          ['QR codes ولينكات بتتغير حسب الجهاز (iOS → App Store، Android → Play Store).', 'QR codes and device-based targeting (iOS → App Store, Android → Play Store).'],
          ['Malware re-scanning دوري للـ destinations لأن صفحة سليمة النهارده ممكن تتخترق بكره.', 'Periodic malware re-scanning of destinations, since a clean page today may be compromised tomorrow.'],
          ['Bot filtering في الـ analytics (user-agent + rate heuristics) عشان الأرقام تبقى حقيقية.', 'Bot filtering in analytics (user-agent + rate heuristics) so numbers stay meaningful.'],
        ),
        best(
          'ابدأ بأبسط تصميم يحقق الأرقام: Postgres + Redis + service واحد. ضيف Kafka/ClickHouse لما الـ analytics تبقى مطلب حقيقي. الـ interviewer عايز يشوفك بتعرف إمتى تضيف complexity، مش إنك تحط كل حاجة من الأول.',
          'Start with the simplest design that meets the numbers: Postgres + Redis + one service. Add Kafka/ClickHouse when analytics is a real requirement. Interviewers want to see that you know when to add complexity, not that you add everything upfront.',
        ),
        mistake(
          'غلطة شائعة: استخدام `MD5(url).substring(0,7)` من غير التعامل مع الـ collisions. مع مليارات اللينكات الـ birthday paradox بيضمن collisions كتير.',
          'Common mistake: using `MD5(url).substring(0,7)` without handling collisions. With billions of links, the birthday paradox guarantees many collisions.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه اخترنا 302 بدل 301 للـ redirect؟', 'Why choose 302 instead of 301 for redirects?'),
        options: [
          t('لأن 302 أسرع في البراوزر', 'Because 302 is faster in the browser'),
          t('عشان كل كليك يعدي علينا فنسجل analytics ونقدر نعطّل اللينك', 'So every click reaches us, enabling analytics and link disabling'),
          t('لأن 301 deprecated', 'Because 301 is deprecated'),
          t('لأن 302 بيتعمله cache في الـ CDN بس', 'Because 302 is cached only by CDNs'),
        ],
        answer: 1,
        explanation: t('الـ 301 البراوزر بيحفظه ومش بيرجعلنا تاني، فبنخسر الـ analytics والتحكم.', 'Browsers cache 301s and stop contacting us, so we lose analytics and control.'),
        difficulty: 'intermediate',
      },
      {
        q: t('كام code ممكن نولّد بـ 7 حروف base62؟', 'How many codes can 7 base62 characters represent?'),
        options: [t('حوالي 62 مليون', 'About 62 million'), t('حوالي 3.5 تريليون', 'About 3.5 trillion'), t('حوالي 7 مليار', 'About 7 billion'), t('2^64', '2^64')],
        answer: 1,
        explanation: t('62^7 ≈ 3.52 × 10^12.', '62^7 ≈ 3.52 × 10^12.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه أفضل طريقة نحمي بيها Redis من لينك viral واحد عليه 50k req/s؟', 'Best way to protect Redis from one viral link at 50k req/s?'),
        options: [t('نزود الـ TTL', 'Increase the TTL'), t('in-process LRU cache + CDN caching', 'In-process LRU cache + CDN caching'), t('نشيل Redis', 'Remove Redis'), t('نستخدم 301', 'Use 301')],
        answer: 1,
        explanation: t('الـ hot key بيروح لـ shard واحد؛ طبقة cache قبل Redis بتمتص التكرار.', 'A hot key maps to one shard; a cache layer in front of Redis absorbs the repetition.'),
        difficulty: 'advanced',
      },
      {
        q: t('ليه بنبعت الـ click events على Kafka بدل ما نكتبها في الـ DB في نفس الـ request؟', 'Why send click events to Kafka instead of writing them to the DB in the request?'),
        options: [t('Kafka أرخص', 'Kafka is cheaper'), t('عشان الـ analytics متأخرش الـ redirect ولا توقعه لو الـ analytics store واقع', 'So analytics never slows or breaks the redirect if the analytics store is down'), t('عشان الـ security', 'For security'), t('لأن Postgres مش بيقبل inserts', 'Postgres does not accept inserts')],
        answer: 1,
        explanation: t('فصل الـ hot path عن الـ side effects هو المبدأ الأساسي هنا.', 'Decoupling side effects from the hot path is the core principle.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ضيف Custom aliases بأمان', 'Add custom aliases safely'),
        difficulty: 'advanced',
        requirements: [
          t('المستخدم يختار alias من 4 لـ 32 حرف `[a-zA-Z0-9-]`.', 'Users choose an alias of 4–32 characters `[a-zA-Z0-9-]`.'),
          t('لازم مايحصلش تعارض مع الـ codes المولّدة.', 'It must never collide with generated codes.'),
          t('امنع كلمات محجوزة (`api`, `admin`, `login`).', 'Block reserved words (`api`, `admin`, `login`).'),
          t('لو اتنين طلبوا نفس الـ alias في نفس اللحظة، واحد بس ينجح.', 'If two users request the same alias simultaneously, only one succeeds.'),
        ],
        hints: [
          t('فكر: إزاي تخلي الـ namespace بتاع الـ custom مختلف عن المولّد؟', 'Think: how can the custom namespace differ from the generated one?'),
          t('الـ unique constraint في الـ DB أقوى من أي check في الكود.', 'A DB unique constraint is stronger than any check in code.'),
        ],
        expected: t('`POST {alias: "eid-offer"}` → 201؛ نفس الطلب من مستخدم تاني → 409 Conflict.', '`POST {alias: "eid-offer"}` → 201; the same request from another user → 409 Conflict.'),
        solution: {
          lang: 'typescript',
          code: `const RESERVED = new Set(['api', 'admin', 'login', 'static', 'health']);
const ALIAS_RE = /^[a-zA-Z0-9-]{4,32}$/;

export async function createCustom(db: Db, userId: bigint, alias: string, url: string) {
  // Generated codes are exactly 7 chars of [0-9a-zA-Z]; require a '-' OR length != 7
  // so the two namespaces can never overlap.
  if (!ALIAS_RE.test(alias) || RESERVED.has(alias.toLowerCase())) throw new HttpError(422, 'invalid alias');
  if (alias.length === 7 && !alias.includes('-')) throw new HttpError(422, '7-char aliases must contain "-"');
  try {
    await db.query(
      'INSERT INTO links (code, long_url, user_id, is_custom) VALUES ($1, $2, $3, true)',
      [alias, url, userId],
    );
  } catch (e: any) {
    if (e.code === '23505') throw new HttpError(409, 'alias taken'); // unique_violation
    throw e;
  }
}`,
        },
        explanation: t(
          'الـ race condition بيتحل بالـ PRIMARY KEY: الـ INSERT التاني بيفشل بـ 23505 فنرجع 409. فصل الـ namespaces (الـ codes المولّدة 7 حروف من غير "-") بيضمن إن alias عمره ما يخطف code هيتولد بعدين.',
          'The PRIMARY KEY resolves the race: the second INSERT fails with 23505 and we return 409. Separating namespaces (generated codes are 7 chars without "-") guarantees an alias never steals a future generated code.',
        ),
      },
    ],
    interview: [
      {
        q: t('صمم URL shortener. ابدأ بالمتطلبات وقولي هتولّد الـ codes إزاي.', 'Design a URL shortener. Start with requirements and tell me how you generate codes.'),
        a: t(
          'هبدأ بالأسئلة: كام لينك في الشهر؟ نسبة القراءة؟ محتاجين analytics؟ custom aliases؟ لو 100M/شهر و 100:1 يبقى ~40 write/s و ~4k read/s. 7 حروف base62 = 3.5 تريليون، كفاية لعقود. للتوليد هستخدم range allocation: كل server يحجز 100k رقم من counter مركزي، يعد locally، ويعمل scramble بـ multiply-by-prime mod 62^7 عشان الـ codes متبقاش قابلة للتخمين، وبعدين base62. ده بيتجنب collisions الـ hashing وبيتجنب الـ single point of failure بتاع counter في كل request.',
          'I start with questions: links per month? read ratio? analytics? custom aliases? At 100M/month and 100:1, that is ~40 writes/s and ~4k reads/s. Seven base62 characters give 3.5 trillion codes — enough for decades. For generation I use range allocation: each server reserves 100k numbers from a central counter, counts locally, scrambles via multiply-by-prime mod 62^7 so codes are not guessable, then base62-encodes. This avoids hashing collisions and avoids a per-request single point of failure.',
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [
          t('لو عايز نفس الـ URL يرجع نفس الـ code؟', 'What if the same URL must return the same code?'),
          t('إزاي تمنع حد يعمل enumerate لكل اللينكات؟', 'How do you prevent enumeration of all links?'),
        ],
        mistakes: [
          t('القفز لـ MD5 من غير ما تتكلم عن الـ collisions.', 'Jumping to MD5 without addressing collisions.'),
          t('نسيان إن الـ analytics لازم تكون خارج الـ hot path.', 'Forgetting analytics must stay off the hot path.'),
        ],
      },
      {
        q: t('لينك واحد بقى viral وبيجيله 100k req/s. إيه اللي هيحصل وهتعمل إيه؟', 'One link goes viral at 100k req/s. What breaks and what do you do?'),
        a: t(
          'الـ key ده بيروح لـ Redis shard واحد، والـ shard ده هيبقى hot ممكن يوصل CPU 100%. الحل على طبقات: (1) in-process LRU في كل redirect instance بـ TTL 30s — كده كل instance بتسأل Redis مرة كل 30 ثانية بدل آلاف المرات. (2) CDN caching للـ 302 بـ max-age 60s للينكات اللي الـ QPS بتاعها عدى threshold. (3) لو لسه مش كفاية: replicate الـ hot key على كذا key (`link:abc#1..#8`) ونختار واحد random. الـ analytics هتفضل شغالة لأن الـ CDN logs بتتبعت للـ pipeline.',
          'That key maps to a single Redis shard, which may hit 100% CPU. Layered fix: (1) an in-process LRU in each redirect instance with a 30s TTL — each instance asks Redis once per 30s instead of thousands of times. (2) CDN caching of the 302 with max-age 60s for links above a QPS threshold. (3) If still insufficient: replicate the hot key across several keys (`link:abc#1..#8`) and pick one at random. Analytics continues because CDN logs feed the pipeline.',
        ),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إزاي تكتشف إن key بقى hot أوتوماتيك؟', 'How do you detect hot keys automatically?')],
        mistakes: [t('"هزود Redis nodes" — ده مش بيحل hot key لأنه لسه على shard واحد.', '"Add more Redis nodes" — that does not fix a hot key, which still lives on one shard.')],
      },
      {
        q: t('هتعمل expiry للينكات إزاي من غير ما تعمل scan يومي لـ 6 مليار row؟', 'How do you expire links without scanning 6 billion rows daily?'),
        a: t(
          'Lazy expiry: الـ redirect service بيشيك `expires_at` وقت القراءة ويرجع 410 Gone لو عدى. ده كفاية للصحة. التنظيف الفعلي للمساحة بيتعمل background job بـ index جزئي `CREATE INDEX ON links (expires_at) WHERE expires_at IS NOT NULL` ويمسح batches صغيرة (10k) بالليل. في Redis بنحط الـ TTL = min(24h, expires_at - now).',
          'Lazy expiry: the redirect service checks `expires_at` at read time and returns 410 Gone if past. That ensures correctness. Physical cleanup runs as a background job using a partial index `CREATE INDEX ON links (expires_at) WHERE expires_at IS NOT NULL`, deleting small batches (10k) off-peak. In Redis, TTL = min(24h, expires_at - now).',
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [t('ينفع نعيد استخدام الـ codes المنتهية؟', 'Should expired codes be reused?')],
        mistakes: [t('إعادة استخدام code قديم — ممكن يكون مطبوع على منتج ويودي الناس لمكان غلط.', 'Reusing old codes — they may be printed on products and send people to the wrong place.')],
      },
    ],
    related: ['sd-interview-rate-limiter', 'sd-interview-kv-store', 'case-studies-social-feed', 'caching-messaging', 'scalability', 'db-design', 'sd-basics'],
    realWorld: [
      t('bit.ly و TinyURL و t.co بتاع تويتر — كلهم بيستخدموا 301/302 مع analytics.', 'bit.ly, TinyURL and Twitter\'s t.co all use 301/302 redirects with analytics.'),
      t('حملات الـ SMS في شركات الاتصالات والبنوك في مصر بتستخدم short links عشان حدود الـ 160 حرف.', 'SMS campaigns by telecoms and banks use short links because of the 160-character limit.'),
      t('نفس فكرة الـ range allocation بتتستخدم في توليد order numbers و invoice numbers.', 'The same range-allocation idea is used for generating order and invoice numbers.'),
    ],
  },
];
export default lessons;
