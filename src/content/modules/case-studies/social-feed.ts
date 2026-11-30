import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-social-feed',
    title: t('تصميم الـ Feed في السوشيال ميديا (زي Twitter/X و Instagram)', 'Designing a Social Media Feed (like Twitter/X / Instagram)'),
    summary: t(
      'تصميم home timeline: fan-out on write مقابل fan-out on read، الحل الهجين للمشاهير، تخزين الـ timelines في Redis، الـ ranking، الـ counters (likes)، الـ pagination بـ cursors، والميديا على CDN.',
      'Designing a home timeline: fan-out on write vs fan-out on read, the hybrid approach for celebrities, storing timelines in Redis, ranking, counters (likes), cursor pagination, and media on a CDN.',
    ),
    difficulty: 'advanced',
    minutes: 27,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['case-studies-url-shortener', 'caching-messaging'],
    objectives: [
      t('تشرح fan-out on write و fan-out on read والحل الهجين وإمتى تستخدم كل واحد', 'Explain fan-out on write, fan-out on read and the hybrid, and when to use each'),
      t('تصمم تخزين الـ timeline في Redis بحجم محدود', 'Design bounded timeline storage in Redis'),
      t('تعمل counters (likes، views) بتستحمل ملايين الـ writes على نفس البوست', 'Build counters (likes, views) that survive millions of writes on one post'),
      t('تعمل pagination ثابتة بـ cursors بدل offsets', 'Implement stable pagination with cursors instead of offsets'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          "لما تفتح Twitter، بتشوف الـ **home timeline**: آخر البوستات من الناس اللي انت متابعهم، مترتبة. السؤال البسيط ده — \"هات آخر 20 بوست من الـ 400 واحد اللي بتابعهم\" — لو اتنفذ بـ SQL join على كل request، هيقتل أي DB لما يبقى عندك 200 مليون مستخدم بيفتحوا التطبيق 10 مرات في اليوم.",
          "When you open Twitter you see the **home timeline**: recent posts from accounts you follow, ordered. That simple question — \"get the latest 20 posts from the 400 people I follow\" — executed as a SQL join on every request would kill any database once you have 200 million users opening the app 10 times a day.",
        ),
        p(
          "التحدي الحقيقي إن الـ graph غير متوازن جداً: معظم الناس عندهم 200 follower، بس محمد صلاح عنده 60 مليون. أي حل لازم يتعامل مع الطرفين.",
          "The real challenge is that the graph is extremely skewed: most people have 200 followers, but a football star has 60 million. Any solution must handle both ends.",
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ["نشر بوست (نص لحد 500 حرف + لحد 4 صور أو فيديو).", "Publish a post (text up to 500 chars + up to 4 images or a video)."],
          ["Follow / unfollow.", "Follow / unfollow."],
          ["Home timeline: بوستات المتابَعين، مترتبة (زمنياً أو بالـ ranking)، مع infinite scroll.", "Home timeline: posts from followees, ordered (chronologically or ranked), with infinite scroll."],
          ["User timeline: بوستات شخص معين.", "User timeline: one person's posts."],
          ["Like، reply، repost، وعدادات لكل واحدة.", "Like, reply, repost, with a counter for each."],
        ),
        info(
          "برا الـ scope: search، trends، DMs (شوف [[case-studies-chat]])، notifications (شوف [[case-studies-notifications]]).",
          "Out of scope: search, trends, DMs (see [[case-studies-chat]]), notifications (see [[case-studies-notifications]]).",
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          [t('المستخدمين', 'Users'), t('500M، 200M DAU', '500M, 200M DAU'), t('افتراض', 'Assumption')],
          [t('Timeline latency', 'Timeline latency'), 'p99 < 200ms', t('أول شاشة في التطبيق', 'The app\'s first screen')],
          [t('Post visibility', 'Post visibility'), t('عند المتابعين خلال 5 ثواني (eventual)', 'Visible to followers within 5 s (eventual)'), t('مش لازم فوري', 'Need not be instant')],
          ['Availability', '99.99%', t('القراءة أهم من الكتابة', 'Reads matter more than writes')],
          [t('Durability', 'Durability'), t('البوست ماينفعش يضيع', 'A post must never be lost'), t('الـ timeline cache ينفع يتبني تاني', 'The timeline cache can be rebuilt')],
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Writes: 200M DAU * 0.5 posts/day = 100M posts/day ≈ 1,150 posts/s (peak ~5k/s)
          Reads:  200M DAU * 10 timeline loads/day = 2B/day ≈ 23k/s (peak ~100k/s)
          → read:write ≈ 20:1

          Fan-out on write cost: avg 200 followers → 100M * 200 = 20B timeline inserts/day ≈ 230k/s
            (only active followers matter: ~40% → ~90k/s)

          Post storage: 100M * 1 KB metadata = 100 GB/day → 36 TB/year (sharded)
          Media: 20% of posts have 2 MB media → 40 TB/day (object storage + CDN)

          Timeline cache: 200M active users * 800 entries * 16 B (postId 8B + authorId 8B)
            = 2.56 TB in Redis  → ~40 nodes of 64 GB with replicas
        `, {
          notes: [
            [5, "الـ fan-out بيحوّل 1,150 write في الثانية لـ 230 ألف — ده التمن اللي بندفعه عشان القراءة تبقى رخيصة.", "Fan-out turns 1,150 writes/s into 230k — the price we pay to make reads cheap."],
            [11, "بنخزن IDs بس في الـ timeline، مش البوست كله — كده 800 بوست = 12.8KB لكل مستخدم.", "Store only IDs in timelines, not whole posts — 800 entries = 12.8 KB per user."],
          ],
        }),
      ]),
      sec('fanout', t('Fan-out on write ولا on read؟', 'Fan-out on write or on read?'), [
        p(
          "ده قلب التصميم كله. فيه طريقتين نجهز بيهم الـ timeline:",
          "This is the heart of the design. There are two ways to build a timeline:",
        ),
        table(
          ['', t('Fan-out on read (pull)', 'Fan-out on read (pull)'), t('Fan-out on write (push)', 'Fan-out on write (push)')],
          [t('امتى بنشتغل', 'When work happens'), t('وقت القراءة: نجيب بوستات كل المتابَعين وندمجهم', 'At read time: fetch posts of all followees and merge'), t('وقت النشر: نحط الـ postId في timeline كل follower', 'At publish time: push postId into every follower\'s timeline')],
          [t('تكلفة النشر', 'Publish cost'), 'O(1)', t('O(عدد الـ followers)', 'O(followers)')],
          [t('تكلفة القراءة', 'Read cost'), t('O(عدد المتابَعين) — بطيء', 'O(followees) — slow'), t('O(1) — قراءة list واحدة', 'O(1) — read one list')],
          [t('مشكلته', 'Problem'), t('كل فتحة للتطبيق = 400 query', 'Every app open = 400 queries'), t('مشهور بـ 60M follower = 60M write لكل بوست', 'A celebrity with 60M followers = 60M writes per post')],
          [t('مناسب لـ', 'Good for'), t('المشاهير، والمستخدمين غير النشطين', 'Celebrities and inactive users'), t('الأغلبية العادية', 'The ordinary majority')],
        ),
        diagram(`
          flowchart LR
            P["New post by author"] --> FS["Fan-out service"]
            FS --> Q{"author followers > 100k?"}
            Q -- "no: push" --> W["For each ACTIVE follower: LPUSH timeline:follower postId"]
            Q -- "yes: celebrity" --> CEL["Store only in author's own list"]
            R["Read home timeline"] --> M["Merge"]
            M --> TL[("timeline:me - pushed IDs")]
            M --> CL[("recent posts of the celebrities I follow")]
            M --> RANK["Rank + hydrate"]
        `, t('الحل الهجين: push للعاديين، pull للمشاهير، والدمج وقت القراءة.', 'The hybrid: push for ordinary authors, pull for celebrities, merged at read time.')),
        p(
          "**الحل الهجين** (اللي Twitter استخدمته فعلاً): لو الكاتب عنده أقل من حد معين (مثلاً 100k)، نعمل push. لو مشهور، مانعملش fan-out خالص؛ وقت القراءة بنجيب آخر بوستات المشاهير اللي انت متابعهم (عادةً عددهم صغير، 5-20) وندمجهم مع الـ timeline الجاهزة. كمان مانعملش push للمستخدمين اللي مافتحوش التطبيق من 30 يوم — الـ timeline بتاعتهم بتتبني on-demand لما يرجعوا.",
          "**The hybrid** (what Twitter actually used): if the author has fewer than a threshold (e.g. 100k) followers, push. If a celebrity, do no fan-out at all; at read time fetch the recent posts of the celebrities you follow (usually few, 5-20) and merge them into the precomputed timeline. Also skip pushing to users inactive for 30 days — their timeline is rebuilt on demand when they return.",
        ),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart TB
            C["Clients"] --> GW["API gateway"]
            GW --> PS["Post service"]
            GW --> TS["Timeline service"]
            GW --> GS["Graph service - follows"]
            GW --> MS["Media service - presigned uploads"]
            PS --> PDB[("Posts - Cassandra / sharded MySQL by post_id")]
            PS --> K[["Kafka - PostCreated"]]
            K --> FO["Fan-out workers"]
            FO --> GS
            FO --> TLC[("Redis - timeline lists")]
            TS --> TLC
            TS --> PC[("Redis / Memcached - post objects")]
            TS --> RK["Ranking service"]
            GS --> GDB[("Graph DB - follows sharded by user")]
            MS --> S3[("Object storage")]
            S3 --> CDN["CDN"]
            GW --> ENG["Engagement service - likes, counters"]
            ENG --> CNT[("Redis counters + Cassandra")]
        `),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility'), t('ملاحظات', 'Notes')],
          ['Post service', t('إنشاء البوست، التحقق، الحفظ الدائم، نشر الـ event', 'Create post, validate, persist durably, publish event'), t('مصدر الحقيقة للبوستات', 'Source of truth for posts')],
          ['Graph service', t('مين بيتابع مين، في الاتجاهين', 'Who follows whom, both directions'), t('followers:X و following:X', 'followers:X and following:X')],
          ['Fan-out workers', t('يوزعوا الـ postId على timelines المتابعين النشطين', 'Distribute postId to active followers\' timelines'), t('async، بيتعمل scale بعدد الـ partitions', 'Async; scale with partitions')],
          ['Timeline service', t('يجمع IDs، يدمج المشاهير، يرتب، يعمل hydrate', 'Collect IDs, merge celebrities, rank, hydrate'), t('أهم endpoint في النظام', 'The most important endpoint')],
          ['Engagement', t('likes، reposts، العدادات', 'Likes, reposts, counters'), t('sharded counters', 'Sharded counters')],
          ['Media service', t('presigned uploads، transcoding، الصور بمقاسات', 'Presigned uploads, transcoding, image sizes'), t('شوف [[case-studies-file-storage]]', 'See [[case-studies-file-storage]]')],
        ),
      ]),
      sec('schema', t('الـ Data model', 'Data model'), [
        diagram(`
          erDiagram
            USERS ||--o{ POSTS : writes
            USERS ||--o{ FOLLOWS : follower
            USERS ||--o{ FOLLOWS : followee
            POSTS ||--o{ LIKES : receives
            POSTS {
              bigint post_id PK
              bigint author_id
              string text
              json media
              bigint reply_to
              timestamp created_at
            }
            FOLLOWS {
              bigint follower_id PK
              bigint followee_id PK
              timestamp created_at
            }
            LIKES {
              bigint post_id PK
              bigint user_id PK
              timestamp created_at
            }
        `),
        code('sql', `
          -- Cassandra (CQL): tables designed per query
          CREATE TABLE posts_by_id (
            post_id    bigint PRIMARY KEY,     -- Snowflake id: time-sortable
            author_id  bigint,
            text       text,
            media      list<text>,
            created_at timestamp
          );

          CREATE TABLE posts_by_author (
            author_id  bigint,
            post_id    bigint,
            PRIMARY KEY ((author_id), post_id)
          ) WITH CLUSTERING ORDER BY (post_id DESC);   -- user timeline = one partition scan

          CREATE TABLE followers (
            followee_id bigint, follower_id bigint,
            PRIMARY KEY ((followee_id), follower_id)
          );
          CREATE TABLE following (
            follower_id bigint, followee_id bigint,
            PRIMARY KEY ((follower_id), followee_id)
          );
        `, {
          notes: [
            [3, "Snowflake IDs: 41 bit timestamp + machine + sequence. الترتيب بالـ id = الترتيب بالوقت، فمش محتاجين index على created_at.", "Snowflake IDs: 41-bit timestamp + machine + sequence. Ordering by id = ordering by time, so no index on created_at is needed."],
            [10, "في Cassandra بنعمل table لكل query (denormalization). user timeline = partition واحدة مترتبة.", "In Cassandra we make one table per query (denormalisation). A user timeline = one sorted partition."],
            [16, "الـ graph متخزن في الاتجاهين: followers للـ fan-out، و following للـ pull بتاع المشاهير.", "The graph is stored both ways: followers for fan-out, following for pulling celebrities."],
          ],
        }),
        code('bash', `
          # Home timeline in Redis: list of "postId:authorId", newest first, capped at 800
          LPUSH timeline:42 "1863401122334455:7"
          LTRIM timeline:42 0 799
          LRANGE timeline:42 0 19          # first page
        `, {
          notes: [[3, "LTRIM بيقص القايمة؛ محدش بيعمل scroll لأكتر من 800 بوست، واللي يعمل نجيبله من الـ DB.", "LTRIM caps the list; nobody scrolls beyond 800, and anyone who does is served from the DB."]],
        }),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        code('http', `
          POST /v1/posts
          Idempotency-Key: 9a1d...
          { "text": "Goal!!", "mediaIds": ["m_81"], "replyTo": null }
          → 201 { "postId": "1863401122334455", "createdAt": "2026-11-30T19:02:11Z" }

          GET /v1/timeline/home?limit=20&cursor=eyJtYXhJZCI6MTg2MzQwMTEyMjMzNDQ1NX0
          → 200 {
              "posts": [ { "postId": "1863...", "author": { "id": 7, "handle": "mo", "avatar": "https://cdn/..." },
                           "text": "...", "media": [...], "likeCount": 1204, "likedByMe": true } ],
              "nextCursor": "eyJtYXhJZCI6MTg2MzM5..."
            }

          GET    /v1/users/7/posts?cursor=...
          PUT    /v1/users/me/following/7           (idempotent follow)
          DELETE /v1/users/me/following/7
          PUT    /v1/posts/1863.../like             (idempotent)
          DELETE /v1/posts/1863.../like
        `, {
          notes: [
            [6, "الـ cursor بيشفّر آخر postId شفته (maxId)؛ الصفحة الجاية = بوستات id أقل منه.", "The cursor encodes the last postId seen (maxId); the next page = posts with a smaller id."],
            [16, "PUT للـ like بدل POST: تكرار الطلب مايعملش like مرتين.", "PUT for like instead of POST: repeating the request never double-likes."],
          ],
        }),
        mistake(
          "استخدام `?page=3&offset=40` للـ feed. لو اتنشر 5 بوستات جديدة وانت بتعمل scroll، كل حاجة بتتزحلق وتشوف نفس البوستات تاني. الـ cursor المبني على آخر id ثابت مهما اتضاف فوق.",
          "Using `?page=3&offset=40` for a feed. If 5 new posts arrive while you scroll, everything shifts and you see duplicates. A cursor based on the last id is stable no matter what is added on top.",
        ),
      ]),
      sec('data-flow', t('مسار النشر والقراءة', 'Publish and read flows'), [
        diagram(`
          sequenceDiagram
            participant A as Author
            participant P as Post service
            participant DB as Posts DB
            participant K as Kafka
            participant F as Fan-out worker
            participant G as Graph service
            participant R as Redis timelines
            A->>P: POST /posts
            P->>DB: write post
            P->>K: PostCreated postId, authorId
            P-->>A: 201
            K->>F: consume
            F->>G: followers of author, active only, pages of 5k
            loop each page
              F->>R: pipeline LPUSH + LTRIM per follower
            end
        `),
        code('typescript', `
          async function getHomeTimeline(userId: number, cursor?: string, limit = 20) {
            const maxId = cursor ? decodeCursor(cursor).maxId : Infinity;

            // 1. precomputed (pushed) entries
            const pushed = (await redis.lrange('timeline:' + userId, 0, 799))
              .map(parseEntry).filter((e) => e.postId < maxId);

            // 2. pull: celebrities I follow (small set, cached per user)
            const celebs = await graph.celebritiesFollowedBy(userId);
            const pulled = await Promise.all(celebs.map((c) => recentPostsOf(c, maxId, limit)));

            // 3. merge, rank, cut
            const candidates = mergeByIdDesc(pushed, ...pulled);
            const page = (await ranker.rank(userId, candidates)).slice(0, limit);

            // 4. hydrate: one multi-get for posts, one for authors, one for my likes
            const posts = await postCache.mget(page.map((e) => e.postId));
            return { posts, nextCursor: encodeCursor({ maxId: page.at(-1)?.postId }) };
          }
        `, {
          notes: [
            [10, "`recentPostsOf` بيقرا من cache للمشهور ده — آخر 100 بوست بتوعه في Redis — مش من الـ DB.", "`recentPostsOf` reads a per-celebrity cache — their last 100 posts in Redis — not the DB."],
            [17, "الـ hydration بـ multi-get: 3 round trips مهما كان عدد البوستات، مش N+1.", "Hydration with multi-gets: 3 round trips regardless of post count, not N+1."],
          ],
        }),
        warn(
          "لو ranking مش زمني، الـ cursor بـ maxId لوحده مش كفاية لأن الترتيب مش بالـ id. الحل الشائع: نثبّت snapshot من الـ candidates المترتبة للـ session (في Redis لمدة 30 دقيقة) والـ cursor يبقى offset جوه الـ snapshot ده.",
          "With non-chronological ranking, a maxId cursor alone is insufficient because order is not by id. The common fix: freeze a snapshot of ranked candidates for the session (in Redis for 30 minutes) and make the cursor an offset into that snapshot.",
        ),
      ]),
      sec('counters', t('العدادات (likes، views)', 'Counters (likes, views)'), [
        p(
          "بوست فيرال بياخد 50 ألف like في الدقيقة. لو كل like = `UPDATE posts SET like_count = like_count + 1`، الصف ده هيبقى hot row وكل الـ writes هتستنى على نفس الـ lock.",
          "A viral post gets 50k likes per minute. If each like is `UPDATE posts SET like_count = like_count + 1`, that row becomes a hot row and every write queues on the same lock.",
        ),
        ol(
          ["الـ like نفسه (مين عمل like) بيتخزن في جدول `likes` بـ primary key (post_id, user_id) — ده بيمنع التكرار ويرد على \"هل أنا عملت like؟\".", "The like itself (who liked) is stored in a `likes` table with primary key (post_id, user_id) — preventing duplicates and answering \"did I like it?\"."],
          ["العداد في Redis بـ `INCR` (100k ops/s للـ key الواحد).", "The counter lives in Redis with `INCR` (100k ops/s per key)."],
          ["للبوستات الفيرال جداً: **sharded counter** — `likes:{post}:{0..15}`، كل like يزود shard عشوائي، والقراءة = مجموع الـ 16.", "For extremely viral posts: a **sharded counter** — `likes:{post}:{0..15}`; each like increments a random shard; read = sum of 16."],
          ["Job كل دقيقة بيعمل flush للعدادات للـ DB الدائمة. العداد المعروض تقريبي وده مقبول.", "A job flushes counters to durable storage every minute. The displayed count is approximate and that is acceptable."],
        ),
        tip(
          "عشان كده بتشوف \"1.2M\" مش \"1,204,337\" — مش بس للشكل، الرقم الدقيق أصلاً مش متاح لحظياً ومش مهم.",
          "That is why you see \"1.2M\" rather than \"1,204,337\" — not only for looks; the exact number is not available in real time and does not matter.",
        ),
      ]),
      sec('auth', t('الـ Authentication والخصوصية', 'Authentication and privacy'), [
        ul(
          ["OAuth2/OIDC للـ login، و access tokens قصيرة (شوف [[case-studies-auth-system]]).", "OAuth2/OIDC for login and short-lived access tokens (see [[case-studies-auth-system]])."],
          ["الحسابات الخاصة (private): الـ fan-out بيحصل عادي للمتابعين المقبولين بس؛ والـ hydration بيشيك الصلاحية تاني وقت القراءة لو حد اتعمله remove.", "Private accounts: fan-out goes only to approved followers; hydration re-checks permission at read time in case someone was removed."],
          ["Block: الـ timeline service بيفلتر البوستات من المحظورين وقت الـ hydration (set في Redis).", "Blocks: the timeline service filters blocked authors during hydration (a Redis set)."],
          ["البوست المحذوف: soft delete + tombstone؛ مش بنشيله من ملايين الـ timelines — بيتفلتر وقت الـ hydration.", "Deleted posts: soft delete + tombstone; we do not remove it from millions of timelines — it is filtered during hydration."],
          ["Rate limits على النشر والـ follow لمكافحة الـ spam (شوف [[sd-interview-rate-limiter-kv-store]]).", "Rate limits on posting and following to fight spam (see [[sd-interview-rate-limiter-kv-store]])."],
        ),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        table(
          [t('الـ Cache', 'Cache'), t('المحتوى', 'Content'), t('الـ TTL / السياسة', 'TTL / policy')],
          [t('Timeline lists', 'Timeline lists'), t('IDs لكل مستخدم نشط', 'IDs per active user'), t('مالهاش TTL؛ LTRIM لـ 800؛ تتمسح للي مش نشط', 'No TTL; LTRIM to 800; evicted for inactive users')],
          [t('Post objects', 'Post objects'), t('البوست كـ JSON', 'Post as JSON'), t('24 ساعة؛ البوستات الجديدة هي الأهم', '24 h; new posts are hottest')],
          [t('User objects', 'User objects'), t('الاسم، الصورة، handle', 'Name, avatar, handle'), t('ساعة + invalidation عند التعديل', '1 h + invalidate on edit')],
          [t('Celebrity recent', 'Celebrity recent'), t('آخر 100 بوست لكل مشهور', 'Last 100 posts per celebrity'), t('write-through عند النشر', 'Write-through on publish')],
          [t('Media', 'Media'), t('صور وفيديو', 'Images and video'), t('CDN، immutable URLs', 'CDN, immutable URLs')],
        ),
        warn(
          "Hot key: بوست مشهور جداً بيتقرا ملايين المرات في الدقيقة من نفس الـ Redis node. الحل: local in-process cache لثواني قليلة في الـ timeline service، أو replicate الـ key على كذا node.",
          "Hot key: a very popular post read millions of times per minute from one Redis node. The fix: a local in-process cache for a few seconds in the timeline service, or replicating the key across nodes.",
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ["Posts DB sharded بالـ post_id (أو author_id للـ user timeline) — Cassandra بيعمل ده تلقائياً.", "Posts DB sharded by post_id (or author_id for user timelines) — Cassandra does this natively."],
          ["Redis timelines: cluster بـ 16384 slots، الـ key = `timeline:{userId}` فبيتوزع تلقائي.", "Redis timelines: a cluster with 16,384 slots; key = `timeline:{userId}` distributes automatically."],
          ["Fan-out workers بيتعمل scale أفقي بعدد Kafka partitions؛ وقت الأحداث الكبيرة (ماتش نهائي) الـ lag بيزيد بس النظام مابيقعش.", "Fan-out workers scale horizontally with Kafka partitions; during big events (a final) lag grows but the system stays up."],
          ["Priority: الـ fan-out للمستخدمين اللي online دلوقتي الأول.", "Priority: fan out to currently-online users first."],
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ["قراءة timeline = LRANGE واحد + ~10 pulls للمشاهير بالتوازي + 3 multi-gets. كله في الذاكرة.", "A timeline read = one LRANGE + ~10 parallel celebrity pulls + 3 multi-gets. All in memory."],
          ["Pipelining في الـ fan-out: 5,000 LPUSH في round trip واحد.", "Pipelining in fan-out: 5,000 LPUSHes in one round trip."],
          ["Prefetch: التطبيق بيجيب الصفحة الجاية قبل ما توصل لآخر الصفحة الحالية.", "Prefetch: the app loads the next page before you reach the end of the current one."],
          ["الصور بمقاسات متعددة (thumbnail، feed، full) بصيغة WebP/AVIF من CDN.", "Images in several sizes (thumbnail, feed, full) as WebP/AVIF from a CDN."],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        table(
          [t('الـ Bottleneck', 'Bottleneck'), t('العَرَض', 'Symptom'), t('الحل', 'Fix')],
          [t('Celebrity fan-out', 'Celebrity fan-out'), t('ملايين writes لكل بوست', 'Millions of writes per post'), t('pull للمشاهير (hybrid)', 'Pull for celebrities (hybrid)')],
          [t('Hot post', 'Hot post'), t('Redis node واحد مضغوط', 'One Redis node overloaded'), t('local cache + replicas', 'Local cache + replicas')],
          [t('Like counter', 'Like counter'), t('hot row', 'Hot row'), t('sharded counters + batch flush', 'Sharded counters + batch flush')],
          [t('أحداث كبيرة', 'Big events'), t('fan-out lag دقائق', 'Minutes of fan-out lag'), t('أولوية للـ online، autoscale workers', 'Prioritise online users, autoscale workers')],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        ul(
          ["**Redis timeline node وقع**: الـ replica بتاخد مكانه. لو الاتنين ضاعوا، الـ timeline بتتبني تاني on-demand من الـ following list + posts_by_author (أبطأ مرة واحدة).", "**A Redis timeline node fails**: its replica takes over. If both are lost, timelines are rebuilt on demand from the following list + posts_by_author (slower once)."],
          ["**Fan-out worker وقع في النص**: Kafka offset ماتعملوش commit فبيتعاد. LPUSH مش idempotent، فبنعمل dedupe وقت القراءة بالـ postId (أو نستخدم sorted set بالـ id كـ score).", "**A fan-out worker crashes mid-way**: the Kafka offset was not committed, so it replays. LPUSH is not idempotent, so we dedupe by postId at read time (or use a sorted set scored by id)."],
          ["**Ranking service بطيء**: timeout 50ms ثم fallback للترتيب الزمني — feed أقل ذكاء أحسن من feed مش بيفتح.", "**Ranking service slow**: 50 ms timeout then fall back to chronological — a less clever feed beats a feed that will not load."],
          ["**Unfollow**: البوستات القديمة لسه في الـ timeline؛ بتتفلتر وقت القراءة بمقارنة مع following set.", "**Unfollow**: old posts are still in the timeline; they are filtered at read time against the following set."],
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'We chose'), t('التمن', 'The cost')],
          [t('Hybrid fan-out', 'Hybrid fan-out'), t('قراءة سريعة للكل', 'Fast reads for everyone'), t('تعقيد: مسارين + دمج', 'Complexity: two paths + merging')],
          [t('IDs بس في الـ timeline', 'IDs only in timelines'), t('ذاكرة أقل بكتير، تعديل البوست سهل', 'Far less memory; easy post edits'), t('hydration إضافي وقت القراءة', 'Extra hydration at read time')],
          [t('Eventual visibility', 'Eventual visibility'), t('النشر سريع ومش مربوط بعدد الـ followers', 'Publishing fast and independent of follower count'), t('متابع ممكن يشوف البوست بعد ثواني', 'A follower may see it seconds later')],
          [t('عدادات تقريبية', 'Approximate counters'), t('ملايين likes من غير hot rows', 'Millions of likes without hot rows'), t('الرقم مش دقيق لحظياً', 'Not exact in real time')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ["Ranking بـ ML (engagement prediction) مع candidate generation من برا الـ graph (\"For you\").", "ML ranking (engagement prediction) with candidate generation beyond the graph (\"For you\")."],
          ["Real-time \"New posts\" pill بـ SSE بدل الـ polling.", "A real-time \"New posts\" pill over SSE instead of polling."],
          ["Edge caching للـ timelines العامة (user timelines للمشاهير).", "Edge caching for public timelines (celebrities' user timelines)."],
          ["Content moderation pipeline قبل الـ fan-out للحسابات الجديدة.", "A content moderation pipeline before fan-out for new accounts."],
        ),
        best(
          "في أي feed: **ادفع التكلفة في المكان اللي أقل تكراراً**. القراءة 20x الكتابة، فالـ push بيكسب — لحد ما الكتابة الواحدة تبقى 60 مليون write. هنا تقلب للـ pull. الـ hybrid هو تطبيق مباشر لفكرة إنك تحط الشغل في المكان الأرخص لكل حالة.",
          "For any feed: **pay the cost where it happens least often**. Reads are 20x writes, so push wins — until a single write becomes 60 million writes. Then you flip to pull. The hybrid is a direct application of putting the work where it is cheapest for each case.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t("ليه fan-out on write مش مناسب لحساب عنده 60 مليون follower؟", "Why is fan-out on write a bad fit for an account with 60M followers?"),
        options: [t("Redis مايقدرش يخزن 60M key", "Redis cannot store 60M keys"), t("كل بوست هيعمل 60M write وتأخير دقائق", "Every post triggers 60M writes and minutes of delay"), t("الـ followers مش هيشوفوه خالص", "Followers never see it"), t("مفيش مشكلة", "No problem")],
        answer: 1,
        explanation: t("عشان كده المشاهير بيتعملهم pull وقت القراءة.", "That is why celebrities are pulled at read time."),
        difficulty: 'intermediate',
      },
      {
        q: t("ليه بنخزن postIds بس في الـ timeline مش البوست كامل؟", "Why store only postIds in timelines rather than full posts?"),
        options: [t("الذاكرة أقل بكتير، وتعديل/حذف البوست ميحتاجش يلمس ملايين timelines", "Much less memory, and editing/deleting a post does not touch millions of timelines"), t("أسرع في الكتابة بس", "Only faster writes"), t("Redis مابيخزنش JSON", "Redis cannot store JSON"), t("للأمان", "For security")],
        answer: 0,
        explanation: t("الـ hydration بـ multi-get رخيص، والـ post cache واحد للكل.", "Hydration with multi-get is cheap, and there is one post cache for everyone."),
        difficulty: 'intermediate',
      },
      {
        q: t("إيه مشكلة offset pagination في الـ feed؟", "What is wrong with offset pagination for a feed?"),
        options: [t("مفيش", "Nothing"), t("البوستات الجديدة بتزحلق الصفحات فتشوف تكرار أو تفوّت بوستات", "New posts shift pages so you see duplicates or miss posts"), t("مابتدعمش JSON", "No JSON support"), t("بطيئة في Redis بس", "Slow only in Redis")],
        answer: 1,
        explanation: t("الـ cursor بآخر id ثابت مهما اتضاف.", "A last-id cursor is stable regardless of insertions."),
        difficulty: 'beginner',
      },
      {
        q: t("إزاي تعد likes لبوست فيرال من غير hot row؟", "How do you count likes on a viral post without a hot row?"),
        options: [t("SELECT COUNT(*) كل مرة", "SELECT COUNT(*) every time"), t("Sharded counters في Redis + flush دوري للـ DB", "Sharded counters in Redis + periodic flush to the DB"), t("lock على الصف", "Lock the row"), t("مانعدش", "Do not count")],
        answer: 1,
        explanation: t("بنوزع الـ writes على كذا key وبنجمعهم وقت القراءة.", "Spread writes over several keys and sum at read time."),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('دمج الـ timeline الهجين', 'Merging the hybrid timeline'),
        difficulty: 'intermediate',
        requirements: [
          t("اكتب `mergeByIdDesc(...lists)` بتدمج قوايم مترتبة تنازلياً بالـ postId وتشيل التكرار.", "Write `mergeByIdDesc(...lists)` that merges lists sorted descending by postId and removes duplicates."),
          t("التعقيد لازم يبقى O(N log k) حيث k عدد القوايم.", "Complexity must be O(N log k) where k is the number of lists."),
        ],
        hints: [t("k-way merge بـ max-heap.", "A k-way merge with a max-heap.")],
        solution: {
          lang: 'typescript',
          code: `type Entry = { postId: bigint; authorId: number };

export function mergeByIdDesc(...lists: Entry[][]): Entry[] {
  // heap of [entry, listIndex, positionInList], ordered by postId desc
  const heap: [Entry, number, number][] = [];
  const less = (a: [Entry, number, number], b: [Entry, number, number]) => a[0].postId > b[0].postId;
  const push = (x: [Entry, number, number]) => {
    heap.push(x);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!less(heap[i], heap[p])) break;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && less(heap[l], heap[m])) m = l;
        if (r < heap.length && less(heap[r], heap[m])) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    return top;
  };

  lists.forEach((l, i) => l.length && push([l[0], i, 0]));
  const out: Entry[] = [];
  const seen = new Set<bigint>();
  while (heap.length) {
    const [e, li, pos] = pop();
    if (!seen.has(e.postId)) { seen.add(e.postId); out.push(e); }
    if (pos + 1 < lists[li].length) push([lists[li][pos + 1], li, pos + 1]);
  }
  return out;
}`,
        },
        explanation: t(
          "كل عنصر بيدخل ويخرج من heap حجمه k مرة واحدة: O(N log k). الـ Set بيشيل التكرار الناتج عن replay في الـ fan-out.",
          "Each element enters and leaves a heap of size k once: O(N log k). The Set removes duplicates caused by fan-out replays.",
        ),
      },
    ],
    interview: [
      {
        q: t("صمم Twitter home timeline.", "Design the Twitter home timeline."),
        a: t(
          "ابدأ بالأرقام: 20:1 read/write، 23k reads/s. القراءة لازم تبقى O(1) فبنعمل fan-out on write لـ Redis lists (IDs بس، مقصوصة 800) للمستخدمين النشطين. المشاهير (> 100k follower) مابيتعملهمش fan-out؛ بنعمل pull لآخر بوستاتهم من cache وقت القراءة وندمج. hydration بـ multi-get، cursor بالـ Snowflake id. counters مقسمة في Redis. Kafka بين الـ post service والـ fan-out workers فالنشر سريع حتى لو الـ fan-out متأخر.",
          "Start with numbers: 20:1 read/write, 23k reads/s. Reads must be O(1), so fan out on write into Redis lists (IDs only, capped at 800) for active users. Celebrities (>100k followers) get no fan-out; their recent posts are pulled from a cache at read time and merged. Hydrate with multi-gets, paginate with a Snowflake-id cursor. Sharded counters in Redis. Kafka between the post service and fan-out workers so publishing is fast even when fan-out lags.",
        ),
        level: 'advanced',
        kind: 'system-design',
        followUps: [
          t("إزاي تتعامل مع unfollow؟", "How do you handle unfollow?"),
          t("إزاي تضيف ranking؟", "How do you add ranking?"),
          t("مستخدم رجع بعد 6 شهور — الـ timeline بتاعته فين؟", "A user returns after 6 months — where is their timeline?"),
        ],
        mistakes: [
          t("JOIN على كل request من غير caching.", "A JOIN per request with no caching."),
          t("fan-out للمشاهير.", "Fanning out for celebrities."),
        ],
      },
      {
        q: t("إيه Snowflake ID وليه مفيد هنا؟", "What is a Snowflake ID and why is it useful here?"),
        a: t(
          "64-bit: 41 bit timestamp بالـ ms + 10 bit machine id + 12 bit sequence. بيتولد من غير coordination، فريد، ومترتب زمنياً تقريباً — فالترتيب والـ cursor pagination بيبقوا على الـ id نفسه ومش محتاجين index على الوقت.",
          "64-bit: 41-bit millisecond timestamp + 10-bit machine id + 12-bit sequence. Generated without coordination, unique, and roughly time-ordered — so sorting and cursor pagination use the id itself with no time index.",
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['sd-interview-news-feed', 'case-studies-url-shortener', 'case-studies-notifications', 'case-studies-file-storage', 'caching-messaging', 'scalability', 'db-design'],
    realWorld: [
      t("Twitter استخدمت hybrid fan-out بـ Redis timelines لسنين (معروف من talks بتاعة Raffi Krikorian).", "Twitter used hybrid fan-out with Redis timelines for years (described in Raffi Krikorian's talks)."),
      t("Instagram بتعمل fan-out on write لـ Cassandra، مع ranking بـ ML فوقه.", "Instagram fans out on write into Cassandra, with ML ranking on top."),
      t("LinkedIn و Facebook بيعتمدوا أكتر على pull + ranking ضخم لأن الـ feed مش زمني.", "LinkedIn and Facebook lean more on pull + heavy ranking because the feed is not chronological."),
    ],
  },
];
export default lessons;
