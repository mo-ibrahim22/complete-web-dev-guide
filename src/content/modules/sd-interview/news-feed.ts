import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const newsFeed: Lesson = {
  id: 'sd-interview-news-feed',
  title: t('تمرين: صمم News Feed', 'Practice: Design a News Feed'),
  summary: t(
    'walk-through بأسلوب الإنترفيو لـ feed زي Twitter/Facebook: fan-out on write مقابل fan-out on read، مشكلة الـ celebrities، الـ ranking، والـ pagination.',
    'An interview-style walk-through of a Twitter/Facebook-like feed: fan-out on write vs on read, the celebrity problem, ranking, and pagination.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('تمارين محلولة', 'Worked Exercises'),
  prerequisites: ['sd-interview-framework', 'sd-interview-estimation'],
  objectives: [
    t('تحدد الـ scope وتحسب الـ read/write ratio للـ feed', 'Scope the feed and compute its read/write ratio'),
    t('تقارن push (fan-out on write) و pull (fan-out on read) و hybrid', 'Compare push (fan-out on write), pull (fan-out on read) and hybrid'),
    t('تصمم الـ feed cache في Redis و cursor pagination', 'Design the feed cache in Redis and cursor pagination'),
    t('تتعامل مع follow-ups: celebrities، الـ ranking، الـ deletes', 'Handle follow-ups: celebrities, ranking, deletes'),
  ],
  sections: [
    sec('requirements', t('Requirements و Estimation', 'Requirements and estimation'), [
      p(
        "الإنترفيور: \"صمم الـ home timeline بتاع Twitter.\" نوضح الـ scope: user بيعمل post (نص + media)، بيعمل follow لناس، وبيشوف feed فيه posts الناس اللي متابعهم. الترتيب chronological ولا ranked؟ نبدأ chronological ونضيف ranking كـ deep dive.",
        "Interviewer: \"Design Twitter's home timeline.\" Clarify scope: users post (text + media), follow others, and view a feed of posts from people they follow. Chronological or ranked? Start chronological and add ranking as a deep dive.",
      ),
      code('text', `
        Functional
          - createPost(text, mediaIds)
          - follow(userId) / unfollow(userId)
          - getFeed(cursor, limit=20)  -> posts from followees, newest first
        Non-functional
          - 300M DAU, feed p99 < 200 ms
          - A new post visible to followers within ~5 s (eventual consistency OK)
          - Highly available reads > strict consistency
        Estimation
          - Writes: 300M × 2 posts/day ≈ 600M/day ≈ 7K posts/s (peak ~20K)
          - Reads:  300M × 10 feed loads/day = 3B/day ≈ 35K reads/s (peak ~100K)
          - Avg 200 followers -> push fan-out ≈ 7K × 200 = 1.4M timeline inserts/s
          - Feed cache: 300M users × 500 ids × 8 bytes ≈ 1.2 TB  -> Redis cluster
      `, {
        notes: [
          [7, 'الـ eventual consistency هي اللي بتسمحلنا بالـ async fan-out.', 'Eventual consistency is what permits asynchronous fan-out.'],
          [12, 'الرقم ده هو قلب السؤال: الـ fan-out ممكن يبقى أتقل من الـ writes نفسها بمراحل.', 'This number is the crux: fan-out can dwarf the writes themselves.'],
          [13, 'بنخزن post ids بس مش الـ posts نفسها في الـ timeline.', 'We store only post ids, not full posts, in timelines.'],
        ],
      }),
    ]),
    sec('api-data', t('الـ API والـ Data Model', 'API and data model'), [
      code('http', `
        POST /v1/posts              { "text": "...", "mediaIds": ["m1"] }
        POST /v1/users/{id}/follow
        GET  /v1/feed?cursor=eyJ0cyI6MTcwMH0&limit=20
        -> { "items": [ { "id": "p9", "author": {...}, "text": "...", "createdAt": "..." } ],
             "nextCursor": "eyJ0cyI6MTY5OX0" }
      `, {
        notes: [[3, 'cursor مش offset: الـ feed بيتغير كل ثانية، والـ offset هيكرر أو يتخطى posts.', 'A cursor, not an offset: the feed changes every second, so offsets would duplicate or skip posts.']],
      }),
      table(
        [t('الـ Data', 'Data'), t('التخزين', 'Store'), t('السبب', 'Why')],
        ['posts(id, author_id, text, media, created_at)', t('Cassandra/DynamoDB partitioned by author_id', 'Cassandra/DynamoDB partitioned by author_id'), t('write-heavy، lookup بالـ id و "posts بتاعة user"', 'Write-heavy; lookups by id and "posts by user"')],
        ['follows(follower_id, followee_id)', t('جدولين: followers و following', 'Two tables: followers and following'), t('الاتجاهين محتاجين lookup سريع', 'Both directions need fast lookups')],
        ['timeline:{userId}', t('Redis sorted set (score = time)', 'Redis sorted set (score = time)'), t('read سريع لآخر N id', 'Fast reads of latest N ids')],
        [t('الـ media', 'Media'), 'S3 + CDN', t('blobs كبيرة، بتتقرا كتير', 'Large blobs, read heavily')],
      ),
      tip(
        "الـ post ids خليها Snowflake-style (timestamp في الـ bits العليا) — بتتعمل sort بالوقت من غير ما تقرا الـ post، وتنفع كـ cursor مباشرة.",
        "Use Snowflake-style post ids (timestamp in the high bits) — they sort by time without reading the post and work directly as cursors.",
      ),
    ]),
    sec('fanout', t('القرار الأساسي: Push ولا Pull؟', 'The core decision: push or pull?'), [
      table(
        ['', t('Fan-out on write (push)', 'Fan-out on write (push)'), t('Fan-out on read (pull)', 'Fan-out on read (pull)')],
        [t('إمتى الشغل', 'When work happens'), t('وقت الـ post: نضيف الـ id لـ timeline كل follower', 'At post time: add the id to every follower\'s timeline'), t('وقت الـ read: نجيب آخر posts من كل followee ونعمل merge', 'At read time: fetch recent posts of each followee and merge')],
        [t('سرعة الـ read', 'Read latency'), t('سريع جدًا: ZREVRANGE واحد', 'Very fast: one ZREVRANGE'), t('بطيء: مئات الـ queries + merge', 'Slow: hundreds of queries + merge')],
        [t('تكلفة الـ write', 'Write cost'), t('عالية؛ celebrity بـ 50M follower = 50M insert', 'High; a celebrity with 50M followers = 50M inserts'), t('رخيصة: insert واحد', 'Cheap: one insert')],
        [t('Users خاملين', 'Inactive users'), t('بنهدر شغل على timelines محدش هيقراها', 'Wasted work on timelines nobody reads'), t('مفيش هدر', 'No waste')],
      ),
      p(
        "الإجابة القوية: **hybrid**. للـ users العاديين push. للـ celebrities (مثلًا > 100K follower) مفيش fan-out؛ وقت الـ read بنجيب الـ timeline الجاهز ونعمل merge مع آخر posts للـ celebrities اللي الـ user متابعهم (عددهم قليل).",
        "The strong answer: **hybrid**. Push for regular users. For celebrities (say > 100K followers) skip fan-out; at read time fetch the precomputed timeline and merge in recent posts from the few celebrities the user follows.",
      ),
      diagram(`
        flowchart LR
          U["Author"] --> PS["Post service"]
          PS --> DB[("Posts DB")]
          PS -->|"post.created"| Q[["Kafka"]]
          Q --> FW["Fan-out workers"]
          FW -->|"followers if author not celebrity"| TL[("Redis timelines")]
          R["Reader"] --> FS["Feed service"]
          FS --> TL
          FS -->|"celebrity posts"| CC[("Celebrity posts cache")]
          FS -->|"hydrate ids"| PC[("Post cache")]
      `, t('الـ hybrid fan-out', 'Hybrid fan-out')),
      code('typescript', `
        // Fan-out worker (consumer of post.created)
        async function onPostCreated(e: { postId: string; authorId: string; ts: number }) {
          if (await isCelebrity(e.authorId)) return;          // pulled at read time instead
          for await (const batch of followersOf(e.authorId, 1000)) {
            const pipe = redis.pipeline();
            for (const f of batch) {
              if (!(await isActive(f))) continue;              // skip users inactive for 30+ days
              pipe.zadd(\`tl:\${f}\`, e.ts, e.postId);
              pipe.zremrangebyrank(\`tl:\${f}\`, 0, -801);     // keep latest 800
            }
            await pipe.exec();
          }
        }

        // Feed read
        async function getFeed(userId: string, beforeTs = Infinity, limit = 20) {
          const [own, celeb] = await Promise.all([
            redis.zrevrangebyscore(\`tl:\${userId}\`, \`(\${beforeTs}\`, '-inf', 'WITHSCORES', 'LIMIT', 0, limit),
            recentCelebrityPosts(await celebritiesFollowedBy(userId), beforeTs, limit),
          ]);
          const merged = mergeByTs(pairs(own), celeb).slice(0, limit);
          return { items: await hydrate(merged.map((x) => x.id)), nextCursor: merged.at(-1)?.ts };
        }
      `, {
        notes: [
          [5, 'pipeline بيبعت 1000 command في round trip واحد.', 'A pipeline sends 1,000 commands in one round trip.'],
          [9, 'الـ timeline محدود الحجم؛ اللي يعمل scroll أبعد بيروح pull fallback.', 'Timelines are bounded; users scrolling further fall back to pull.'],
          [18, 'الـ `(` معناها exclusive عشان الـ cursor ميرجعش نفس الـ post.', '`(` means exclusive, so the cursor does not repeat the same post.'],
          [22, 'الـ hydrate بيجيب الـ posts بـ multi-get من الـ post cache.', 'Hydration fetches posts via multi-get from the post cache.'],
        ],
      }),
    ]),
    sec('deep-dives', t('Deep dives', 'Deep dives'), [
      h('الـ Ranking', 'Ranking'),
      p(
        "الـ ranked feed بيتعمل على مرحلتين: candidate generation (الـ timeline + posts مقترحة، ~500 post) وبعدين ranking model بيدي score لكل واحد (احتمال engagement، الحداثة، العلاقة بالكاتب). الـ ranking بيحصل وقت الـ read وبيتعمل cache للصفحة الأولى دقيقة أو اتنين.",
        "A ranked feed has two stages: candidate generation (timeline + suggested posts, ~500) then a ranking model scoring each (engagement probability, recency, affinity with the author). Ranking runs at read time and the first page is cached for a minute or two.",
      ),
      h('الـ Edge cases', 'Edge cases'),
      ul(
        ["**Delete:** مش لازم نشيل الـ id من 50M timeline؛ الـ hydrate بيفلتر الـ posts المحذوفة (tombstone في الـ post cache).", "**Delete:** no need to remove the id from 50M timelines; hydration filters deleted posts (a tombstone in the post cache)."],
        ["**Unfollow:** فلتر وقت الـ read بالـ following set، والتنضيف lazy.", "**Unfollow:** filter at read time against the following set; clean up lazily."],
        ["**User جديد أو راجع بعد غياب:** الـ timeline مش موجود → اعمله rebuild بالـ pull وخزنه.", "**New or returning user:** no timeline → rebuild via pull and store it."],
        ["**Privacy/blocks:** فلتر في الـ hydrate، لأن الـ block ممكن يحصل بعد الـ fan-out.", "**Privacy/blocks:** filter during hydration, since a block may happen after fan-out."],
      ),
      warn(
        "الـ fan-out lag: لو Kafka consumers اتأخروا، الـ posts هتظهر متأخرة. راقب الـ consumer lag واعمل autoscale للـ workers عليه، وخلي الـ author يشوف الـ post بتاعه فورًا (read-your-writes) بإضافته في الـ client.",
        "Fan-out lag: if Kafka consumers fall behind, posts appear late. Monitor consumer lag and autoscale workers on it, and show authors their own post immediately (read-your-writes) by inserting it client-side.",
      ),
      mistake(
        "تقول \"هنعمل JOIN بين follows و posts وORDER BY created_at\" وتقف. ده شغال لـ 1000 user بس؛ مع 300M user الـ query هتلمس مئات الـ partitions لكل read. لازم توضح ليه بتعمل precompute.",
        "Saying \"we'll JOIN follows and posts ORDER BY created_at\" and stopping. That works for 1,000 users; at 300M it touches hundreds of partitions per read. Explain why you precompute.",
      ),
      best(
        "اربط كل قرار برقم من الـ estimation: \"الـ reads 35K/s والـ p99 200ms، فلازم الـ read يبقى O(1) lookup → precomputed timelines.\" ده اللي بيفرق senior عن junior.",
        "Tie each decision to an estimation number: \"Reads are 35K/s with a 200 ms p99, so a read must be an O(1) lookup → precomputed timelines.\" That is what separates senior from junior answers.",
      ),
      info(
        "Twitter فعلًا استخدم الـ hybrid ده: timelines في Redis لكل user نشط، والـ high-follower accounts بيتعملهم merge وقت الـ read.",
        "Twitter actually used this hybrid: per-user Redis timelines for active users, with high-follower accounts merged at read time.",
      ),
    ]),
    sec('wrap-up', t('الخلاصة في الإنترفيو', 'Interview wrap-up'), [
      ol(
        ["Requirements: 300M DAU، read-heavy، eventual consistency مقبولة.", "Requirements: 300M DAU, read-heavy, eventual consistency acceptable."],
        ["Posts في wide-column store، follows في جدولين، timelines كـ Redis sorted sets.", "Posts in a wide-column store, follows in two tables, timelines as Redis sorted sets."],
        ["Hybrid fan-out عبر Kafka workers، celebrities بالـ pull.", "Hybrid fan-out via Kafka workers; celebrities pulled."],
        ["Cursor pagination بـ Snowflake ids، hydrate من post cache.", "Cursor pagination with Snowflake ids; hydrate from a post cache."],
        ["Deep dives: ranking، deletes، lag monitoring.", "Deep dives: ranking, deletes, lag monitoring."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه fan-out on write وحده بيفشل مع الـ celebrities؟', 'Why does pure fan-out on write fail for celebrities?'),
      options: [t('عشان الـ reads بتبطأ', 'Reads become slow'), t('post واحد = ملايين الـ inserts وتأخير كبير', 'One post = millions of inserts and big delays'), t('عشان Redis مش بيدعم sorted sets', 'Redis lacks sorted sets'), t('عشان الـ privacy', 'Because of privacy')],
      answer: 1,
      explanation: t('الـ write amplification بيساوي عدد الـ followers.', 'Write amplification equals the follower count.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه cursor pagination مش offset في الـ feed؟', 'Why cursor rather than offset pagination for feeds?'),
      options: [t('أقصر في الـ URL', 'Shorter URLs'), t('posts جديدة بتزق الـ offsets فبيحصل تكرار أو تخطي', 'New posts shift offsets, causing duplicates or skips'), t('الـ offset مش مدعوم في HTTP', 'HTTP does not support offsets'), t('الاتنين زي بعض', 'They are equivalent')],
      answer: 1,
      explanation: t('الـ cursor بيثبت النقطة اللي وقفنا عندها.', 'A cursor pins the point where we stopped.'),
      difficulty: 'beginner',
    },
    {
      q: t('7K posts/s و 200 follower في المتوسط. الـ timeline inserts/s في push؟', '7K posts/s with 200 followers on average. Timeline inserts/s with push?'),
      options: ['7K', '200K', '1.4M', '14M'],
      answer: 2,
      explanation: t('7,000 × 200 = 1,400,000.', '7,000 × 200 = 1,400,000.'),
      difficulty: 'beginner',
    },
    {
      q: t('Post اتحذف. أرخص طريقة تشيله من الـ feeds؟', 'A post is deleted. Cheapest way to remove it from feeds?'),
      options: [t('نمسح الـ id من كل timeline فورًا', 'Delete the id from every timeline immediately'), t('نفلتره وقت الـ hydrate', 'Filter it out during hydration'), t('نعمل rebuild لكل الـ timelines', 'Rebuild all timelines'), t('نسيبه', 'Leave it')],
      answer: 1,
      explanation: t('الـ hydrate بيلاقي tombstone فيشيله؛ الـ id هيخرج من الـ timeline لوحده مع الوقت.', 'Hydration sees a tombstone and drops it; the id ages out of the timeline naturally.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Merge لـ K feeds مترتبة', 'Merge K sorted feeds'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك K arrays من `{id, ts}` كل واحدة مترتبة تنازليًا بالـ ts', 'You have K arrays of `{id, ts}`, each sorted descending by ts'),
        t('ارجع أحدث `limit` عنصر، من غير تكرار ids', 'Return the latest `limit` items without duplicate ids'),
        t('Time O(limit · log K)', 'Time O(limit · log K)'),
      ],
      hints: [t('max-heap فيه أول عنصر من كل array', 'A max-heap seeded with the head of each array')],
      expected: t('mergeFeeds([[{id:"a",ts:5},{id:"b",ts:1}],[{id:"c",ts:3}]], 2) → a, c', 'mergeFeeds([[{id:"a",ts:5},{id:"b",ts:1}],[{id:"c",ts:3}]], 2) → a, c'),
      solution: {
        lang: 'typescript',
        code: `type Item = { id: string; ts: number };

function mergeFeeds(feeds: Item[][], limit: number): Item[] {
  // heap of [ts, feedIndex, position]; max-heap by ts
  const heap: [number, number, number][] = [];
  const up = (i: number) => {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] >= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
    }
  };
  const down = (i: number) => {
    for (;;) {
      let m = i; const l = 2 * i + 1, r = l + 1;
      if (l < heap.length && heap[l][0] > heap[m][0]) m = l;
      if (r < heap.length && heap[r][0] > heap[m][0]) m = r;
      if (m === i) return;
      [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
    }
  };
  const push = (x: [number, number, number]) => { heap.push(x); up(heap.length - 1); };
  const pop = () => { const top = heap[0]; const last = heap.pop()!; if (heap.length) { heap[0] = last; down(0); } return top; };

  feeds.forEach((f, i) => f.length && push([f[0].ts, i, 0]));
  const out: Item[] = [];
  const seen = new Set<string>();
  while (heap.length && out.length < limit) {
    const [, fi, pos] = pop();
    const item = feeds[fi][pos];
    if (!seen.has(item.id)) { seen.add(item.id); out.push(item); }
    if (pos + 1 < feeds[fi].length) push([feeds[fi][pos + 1].ts, fi, pos + 1]);
  }
  return out;
}`,
      },
      explanation: t('الـ heap فيه دايمًا عنصر واحد بالكتير من كل feed، فكل pop/push بـ O(log K). بنعمل `limit` pop تقريبًا، فالـ Time O(limit · log K) والـ Space O(K). ده بالظبط اللي الـ feed service بيعمله مع الـ celebrity posts.', 'The heap holds at most one item per feed, so each pop/push is O(log K). We pop about `limit` times: O(limit · log K) time, O(K) space. This is exactly what the feed service does with celebrity posts.'),
    },
  ],
  interview: [
    {
      q: t('صمم الـ news feed لـ 300M DAU.', 'Design the news feed for 300M DAU.'),
      a: t(
        'Requirements و numbers (35K reads/s، 7K posts/s). Posts في Cassandra، follows graph، timelines في Redis sorted sets فيها ids بس. Post service بينشر event على Kafka، fan-out workers بيعملوا push للـ followers النشطين، والـ celebrities بيتعملهم pull وقت الـ read. Feed service بيعمل merge و hydrate من post cache ويرجع cursor. Deep dives: ranking، deletes بالـ filtering، monitoring للـ consumer lag.',
        'Requirements and numbers (35K reads/s, 7K posts/s). Posts in Cassandra, a follow graph, timelines as Redis sorted sets of ids. The post service publishes to Kafka; fan-out workers push to active followers; celebrities are pulled at read time. The feed service merges, hydrates from a post cache and returns a cursor. Deep dives: ranking, deletes via filtering, consumer-lag monitoring.',
      ),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إزاي تضيف ads في الـ feed؟', 'How would you insert ads into the feed?'), t('لو user متابع 5000 celebrity؟', 'What if a user follows 5,000 celebrities?')],
      mistakes: [t('تخزين الـ post كامل في كل timeline', 'Storing whole posts in every timeline'), t('offset pagination', 'Offset pagination')],
    },
    {
      q: t('إمتى تختار pull بالكامل؟', 'When would you choose pure pull?'),
      a: t(
        'لما الـ reads قليلة مقارنة بالـ writes، أو الـ users أغلبهم خاملين، أو الـ graph فيه fan-out ضخم دايمًا (زي متابعة topics فيها ملايين). كمان في البداية لـ MVP لأنه أبسط بكتير.',
        'When reads are rare relative to writes, most users are inactive, or the graph always has huge fan-out (e.g., following topics with millions of posts). Also for an MVP, since it is much simpler.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['sd-interview-framework', 'sd-interview-estimation', 'sd-interview-chat', 'case-studies', 'caching-messaging'],
  realWorld: [
    t('Twitter و Instagram و LinkedIn كلهم بيستخدموا hybrid fan-out بأشكال مختلفة.', 'Twitter, Instagram and LinkedIn all use forms of hybrid fan-out.'),
    t('نفس النمط بيتطبق على activity feeds في GitHub ونشاط الطلبات في تطبيقات التوصيل.', 'The same pattern applies to GitHub activity feeds and order-activity streams in delivery apps.'),
  ],
};

const lessons: Lesson[] = [newsFeed];
export default lessons;
