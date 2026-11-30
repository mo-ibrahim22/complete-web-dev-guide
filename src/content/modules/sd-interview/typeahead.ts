import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'sd-interview-typeahead',
    title: t('تمرين: صمم Typeahead / Autocomplete', 'Practice: Design Typeahead / Autocomplete'),
    summary: t(
      'Walk-through: الـ trie مع top-k متخزن في كل node، تجميع الـ query logs offline، الـ sharding بالـ prefix، الـ caching على كل الطبقات، والـ debounce في الـ client.',
      'A walk-through: a trie with top-k stored at each node, offline aggregation of query logs, prefix sharding, caching at every layer, and client-side debouncing.',
    ),
    difficulty: 'advanced',
    minutes: 20,
    prerequisites: ['sd-interview-framework', 'sd-interview-estimation'],
    objectives: [
      t('تصمم data structure بيرجع أعلى k اقتراحات لأي prefix في O(طول الـ prefix)', 'Design a structure returning top-k suggestions for any prefix in O(prefix length)'),
      t('تفصل مسار القراءة السريع عن مسار تحديث البيانات البطيء', 'Separate the fast read path from the slow data-update path'),
      t('تقلل الحمل بالـ caching والـ debounce', 'Reduce load with caching and debouncing'),
    ],
    sections: [
      sec('requirements', t('1. المتطلبات والتقديرات', '1. Requirements and estimation'), [
        ul(
          ['مع كل حرف، رجّع أعلى 10 اقتراحات تبدأ بالـ prefix مترتبة بالشعبية', 'On each keystroke, return the top 10 suggestions starting with the prefix, ranked by popularity'],
          ['Latency أقل من 100ms end-to-end (اليوزر بيكتب أسرع من كده)', 'Under 100ms end-to-end latency (users type faster than that)'],
          ['البيانات مش لازم تبقى real-time؛ تحديث كل ساعة أو يوم مقبول (إلا الـ trending)', 'Data need not be real-time; hourly or daily updates are fine (except trending)'],
          ['فلترة الاقتراحات المسيئة', 'Filter offensive suggestions'],
        ),
        table(
          [t('المقياس', 'Metric'), t('الحساب', 'Calculation'), t('النتيجة', 'Result')],
          ['Searches/day', t('مفروض', 'assumed'), '5B'],
          ['Keystroke requests', t('× ~6 حروف لكل بحث (بعد debounce)', '× ~6 chars per search (after debounce)'), '30B/day'],
          ['QPS', '30B / 100k', '~300k/s (peak ~600k)'],
          [t('عبارات فريدة', 'Unique phrases'), t('بعد فلترة النادر', 'after filtering rare ones'), '~100M'],
        ),
        tip(
          'الملاحظة المهمة: الـ workload ده **read-heavy بشكل متطرف** والـ data بتتغير ببطء. ده بيقول: حضّر الإجابات مسبقًا (precompute) وخلي الـ read path مجرد lookup.',
          'The key observation: this workload is **extremely read-heavy** and data changes slowly. That says: precompute answers and make the read path a pure lookup.',
        ),
      ]),
      sec('trie', t('2. الـ data structure: Trie بـ top-k', '2. Data structure: a trie with top-k'), [
        p(
          "الـ **trie** شجرة كل edge فيها حرف، وكل path من الـ root بيمثل prefix. البحث عن prefix طوله L = O(L). بس لو عملنا traverse لكل الـ subtree تحت الـ prefix عشان نجيب أعلى 10، ده ممكن يبقى ملايين nodes لـ prefix زي `a`. الحل: **نخزن الـ top-k الجاهزة في كل node** وقت البناء. القراءة تبقى O(L) بالظبط والتمن memory أكتر.",
          'A **trie** is a tree where each edge is a character and each root path represents a prefix. Looking up a prefix of length L is O(L). But traversing the entire subtree under the prefix to find the top 10 could touch millions of nodes for a prefix like `a`. The fix: **store the precomputed top-k at each node** at build time. Reads become exactly O(L), at the cost of more memory.',
        ),
        code('typescript', `
          interface Suggestion { phrase: string; score: number }
          class TrieNode {
            children = new Map<string, TrieNode>();
            top: Suggestion[] = [];               // precomputed top-k for this prefix
          }

          const K = 10;

          export function build(phrases: Suggestion[]): TrieNode {
            const root = new TrieNode();
            for (const s of phrases) {
              let node = root;
              for (const ch of s.phrase) {
                if (!node.children.has(ch)) node.children.set(ch, new TrieNode());
                node = node.children.get(ch)!;
                insertTopK(node.top, s);
              }
            }
            return root;
          }

          function insertTopK(top: Suggestion[], s: Suggestion) {
            top.push(s);
            top.sort((a, b) => b.score - a.score);
            if (top.length > K) top.pop();
          }

          export function suggest(root: TrieNode, prefix: string): string[] {
            let node: TrieNode | undefined = root;
            for (const ch of prefix.toLowerCase()) {
              node = node.children.get(ch);
              if (!node) return [];
            }
            return node.top.map(s => s.phrase);
          }
        `, {
          notes: [
            ['4', 'كل node شايلة أفضل 10 جاهزين — ده قلب التصميم.', 'Each node holds its best 10 ready-made — the heart of the design.'],
            ['16', 'وقت البناء بس بنحدث الـ top-k على طول الـ path. البناء offline فبطؤه مش مشكلة.', 'Only at build time do we update top-k along the path. The build is offline, so its cost is fine.'],
            ['30-33', 'القراءة: walk على حروف الـ prefix ورجّع الـ list الجاهزة — O(L).', 'Read: walk the prefix characters and return the ready list — O(L).'],
          ],
          output: "suggest(root, 'ca') -> ['cairo weather', 'cairo metro', 'car price', ...]",
        }),
        p(
          "ممكن نخزن references للـ phrases بدل النص نفسه، ونحدد أقصى طول prefix بنخدمه (مثلا 20 حرف؛ بعدها الـ client يكمل من آخر نتيجة). وبديل عملي للـ trie المكتوب يدوي: جدول **prefix ⇒ top10** في key-value store (Redis/DynamoDB) — نفس الفكرة بالظبط من غير ما نشيل شجرة في الـ memory.",
          'We can store phrase references instead of text, and cap the served prefix length (e.g. 20 chars; beyond that the client filters the last result). A practical alternative to a hand-written trie: a **prefix => top10** table in a key-value store (Redis/DynamoDB) — the exact same idea without holding a tree in memory.',
        ),
      ]),
      sec('high-level', t('3. التصميم العام: مسار القراءة ومسار البيانات', '3. High-level: read path and data path'), [
        diagram(`
          flowchart LR
            subgraph Read["Read path, ms"]
              U["Browser: debounce + local cache"] --> CDN["CDN / edge cache"]
              CDN --> API["Suggest API"]
              API --> TS["Trie servers, sharded by prefix"]
            end
            subgraph Data["Data path, hours"]
              L["Search logs"] --> K["Kafka"]
              K --> AGG["Batch aggregation: counts with time decay"]
              AGG --> FIL["Filter: blocklist, min count"]
              FIL --> B["Trie builder"]
              B --> SNAP[("Trie snapshots in object storage")]
            end
            SNAP -.->|load new version| TS
        `),
        p(
          "الفصل ده أهم نقطة في الإجابة: الـ trie servers **read-only**، بتحمّل snapshot جديد كل ساعة وتعمل swap atomic (blue/green لكل shard). مفيش writes على مسار القراءة خالص، فالـ latency ثابتة والـ scaling مجرد إضافة replicas.",
          'This separation is the most important point of the answer: trie servers are **read-only**, loading a new snapshot hourly and swapping atomically (blue/green per shard). There are no writes on the read path at all, so latency is stable and scaling is just adding replicas.',
        ),
        h('الـ ranking', 'Ranking'),
        p(
          "الـ score مش مجرد عدد مرات البحث كله؛ بنستخدم **time decay** (بحث النهاردة وزنه أكبر من بحث من سنة) عشان الحاجات الجديدة تطلع. وممكن نضيف personalization خفيف في الـ API (دمج آخر عمليات بحث اليوزر من الـ client) من غير ما نعقد الـ trie.",
          'The score is not just the all-time search count; we apply **time decay** (today\'s searches outweigh last year\'s) so fresh topics surface. Light personalization can be added in the API (merging the user\'s recent searches from the client) without complicating the trie.',
        ),
      ]),
      sec('scaling', t('4. الـ sharding والـ caching', '4. Sharding and caching'), [
        p(
          "100 مليون عبارة مع top-k في كل node ممكن توصل عشرات الـ GB. نعمل **shard بالـ prefix**: بس التقسيم بالحرف الأول ساذج (shard الـ `s` أكبر بكتير من الـ `x`). الأحسن: تقسيم بناءً على **توزيع الـ traffic الفعلي** (`a`–`ag`، `ah`–`az`...)، وخريطة الـ ranges دي متخزنة في config service.",
          '100M phrases with top-k per node can reach tens of GB. We **shard by prefix**: splitting by first letter is naive (the `s` shard is far bigger than `x`). Better: ranges based on **actual traffic distribution** (`a`–`ag`, `ah`–`az`...), with the range map stored in a config service.',
        ),
        table(
          [t('الطبقة', 'Layer'), t('بتوفر إيه', 'What it saves')],
          [t('Debounce في الـ client (~150ms)', 'Client debounce (~150ms)'), t('مش كل حرف بيعمل request', 'Not every keystroke sends a request')],
          [t('Cache في الـ browser', 'Browser cache'), t('الـ backspace مايعملش request جديد', 'Backspace does not trigger a new request')],
          ['CDN `Cache-Control: max-age=3600`', t('الـ prefixes القصيرة الشائعة بتتخدم من الـ edge', 'Short, popular prefixes are served from the edge')],
          [t('Trie servers in-memory', 'In-memory trie servers'), t('الباقي في ميلي ثواني', 'Everything else in milliseconds')],
        ),
        best(
          'استخدم `AbortController` في الـ client عشان تلغي الـ request القديم لما اليوزر يكتب حرف جديد، وإلا رد قديم بطيء ممكن يوصل بعد الجديد ويظهر اقتراحات غلط.',
          'Use `AbortController` on the client to cancel the previous request when the user types again, or a slow stale response may arrive after the new one and show wrong suggestions.',
        ),
        warn(
          'الـ trending (حدث حصل من 10 دقايق) مش هيظهر مع rebuild كل ساعة. الحل: stream processor (Flink) بيحسب الـ trending في نافذة قصيرة ويدمجها مع نتيجة الـ trie في الـ API.',
          'Trending topics (an event 10 minutes ago) will not appear with hourly rebuilds. Fix: a stream processor (Flink) computes trending over a short window, merged with trie results in the API.',
        ),
        mistake(
          'تحديث الـ trie مع كل عملية بحث مباشرة: writes بـ 300k/s على structure مشترك بتقتل الـ read latency ومش محتاجينها أصلا.',
          'Updating the trie on every search: 300k writes/s on a shared structure kills read latency and is not needed anyway.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنخزن الـ top-k في كل node في الـ trie؟', 'Why store top-k in every trie node?'),
        options: [
          t('عشان نوفر memory', 'To save memory'),
          t('عشان القراءة تبقى O(طول الـ prefix) من غير traversal للـ subtree', 'So reads are O(prefix length) with no subtree traversal'),
          t('عشان البناء يبقى أسرع', 'To make building faster'),
          t('عشان نقدر نحذف عبارات', 'To allow deleting phrases'),
        ],
        answer: 1,
        explanation: t('بندفع memory ووقت بناء offline مقابل read path ثابت وسريع جدًا.', 'We pay memory and offline build time for a constant, very fast read path.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه أحسن طريقة للـ sharding هنا؟', 'What is the best sharding approach here?'),
        options: [t('بالحرف الأول', 'By first letter'), t('Ranges بناءً على توزيع الـ traffic', 'Ranges based on traffic distribution'), t('Random', 'Random'), t('بالـ user id', 'By user id')],
        answer: 1,
        explanation: t('الحروف مش متساوية في الاستخدام؛ الـ ranges المحسوبة من الـ traffic بتوزع الحمل بالتساوي.', 'Letters are not equally used; traffic-derived ranges balance the load.'),
        difficulty: 'intermediate',
      },
      {
        q: t('اليوزر كتب "cai" وبعدين "cair" بسرعة، ورد "cai" وصل متأخر. إيه الحل؟', 'The user typed "cai" then quickly "cair", and the "cai" response arrived last. What is the fix?'),
        options: [t('زوّد الـ cache TTL', 'Increase cache TTL'), t('ألغِ الـ request القديم بـ AbortController أو تجاهل أي رد لا يطابق الـ input الحالي', 'Abort the old request with AbortController or ignore responses not matching the current input'), t('ابعت requests أقل', 'Send fewer requests'), t('استخدم WebSocket', 'Use WebSocket')],
        answer: 1,
        explanation: t('ده race condition في الـ client؛ لازم الرد يتربط بالـ input اللي طلبه.', 'This is a client race condition; responses must be tied to the input that requested them.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Autocomplete client بـ debounce و cancel', 'An autocomplete client with debounce and cancel'),
        difficulty: 'intermediate',
        requirements: [
          t('استنى 150ms بعد آخر حرف قبل الـ request.', 'Wait 150ms after the last keystroke before requesting.'),
          t('ألغِ أي request شغال لما يتبعت جديد.', 'Abort any in-flight request when a new one is sent.'),
          t('اعمل cache في الـ memory للـ prefixes اللي اتجابت.', 'Cache fetched prefixes in memory.'),
        ],
        hints: [t('`AbortController` لكل request، و `Map` للـ cache.', 'One `AbortController` per request, and a `Map` for the cache.')],
        expected: t('كتابة "cairo" بسرعة بتعمل request واحد بس، والـ backspace لـ "cair" بيرجع من الـ cache.', 'Typing "cairo" quickly sends a single request, and backspacing to "cair" is served from the cache.'),
        solution: { lang: 'typescript', code: `export function createSuggester(render: (items: string[]) => void) {
  const cache = new Map<string, string[]>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inflight: AbortController | undefined;

  return function onInput(raw: string) {
    const q = raw.trim().toLowerCase();
    clearTimeout(timer);
    if (!q) return render([]);
    if (cache.has(q)) return render(cache.get(q)!);

    timer = setTimeout(async () => {
      inflight?.abort();
      inflight = new AbortController();
      try {
        const res = await fetch(\`/api/suggest?q=\${encodeURIComponent(q)}\`, { signal: inflight.signal });
        const items: string[] = await res.json();
        cache.set(q, items);
        render(items);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') console.error(e);
      }
    }, 150);
  };
}` },
        explanation: t('الـ debounce بيقلل الـ requests بشكل ضخم، والـ abort بيمنع الـ stale responses، والـ cache بيخلي الـ backspace فوري.', 'Debounce cuts requests dramatically, abort prevents stale responses, and the cache makes backspace instant.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تشيل اقتراح مسيء فورًا من غير ما تستنى الـ rebuild؟', 'How do you remove an offensive suggestion immediately without waiting for a rebuild?'),
        a: t('Blocklist صغيرة بتتوزع على الـ API servers (config push) وبتتفلتر بيها النتايج قبل الرد، مع purge للـ CDN للـ prefixes المتأثرة. الـ rebuild الجاي بيشيلها من الـ trie نهائيًا.', 'A small blocklist pushed to API servers (config push) filters results before responding, plus a CDN purge for affected prefixes. The next rebuild removes it from the trie for good.'),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('هتدعم لغات زي العربي إزاي؟', 'How would you support languages such as Arabic?'),
        a: t('Normalization قبل البناء والبحث: توحيد الهمزات (أ إ آ ⇒ ا)، الـ ة/ه، والـ ى/ي، وشيل التشكيل. الـ trie بيشتغل على Unicode code points عادي، ونفصل tries لكل locale عشان الـ ranking يختلف.', 'Normalize before building and querying: unify hamza forms, taa marbuta/haa, alef maqsura/yaa, and strip diacritics. The trie works on Unicode code points as usual, with separate tries per locale since ranking differs.'),
        level: 'mid',
        kind: 'system-design',
      },
    ],
    related: ['sd-interview-framework', 'sd-interview-web-crawler', 'caching-messaging', 'scalability'],
    realWorld: [
      t('Google و Amazon و YouTube بيستخدموا نفس الفصل بين offline aggregation و serving layer سريع جدًا للـ autocomplete.', 'Google, Amazon and YouTube use the same split between offline aggregation and a very fast serving layer for autocomplete.'),
      t('في المشاريع الأصغر، Elasticsearch `completion suggester` أو Redis sorted sets بيحققوا نفس الفكرة من غير trie مكتوب يدوي.', 'In smaller projects, the Elasticsearch `completion suggester` or Redis sorted sets achieve the same idea without a hand-built trie.'),
    ],
  },
];
export default lessons;
