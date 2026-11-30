import { t, p, h, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'sd-interview-web-crawler',
    title: t('تمرين: صمم Web Crawler', 'Practice: Design a Web Crawler'),
    summary: t(
      'Walk-through: الـ URL frontier والـ politeness، الـ DNS، الـ dedup للـ URLs والمحتوى (Bloom filters و simhash)، الـ robots.txt، الـ traps، والتوزيع على workers.',
      'A walk-through: the URL frontier and politeness, DNS, URL and content dedup (Bloom filters and simhash), robots.txt, crawler traps, and distributing work across workers.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    prerequisites: ['sd-interview-framework', 'sd-interview-estimation'],
    objectives: [
      t('تصمم URL frontier بيوازن بين الأولوية والـ politeness', 'Design a URL frontier balancing priority and politeness'),
      t('تستخدم Bloom filters و fingerprints للـ dedup على مليارات العناصر', 'Use Bloom filters and fingerprints for dedup across billions of items'),
      t('تحمي الـ crawler من الـ traps والمواقع البطيئة', 'Protect the crawler from traps and slow sites'),
    ],
    sections: [
      sec('requirements', t('1. المتطلبات والتقديرات', '1. Requirements and estimation'), [
        ul(
          ['الغرض: indexing لمحرك بحث (مش archiving ولا monitoring) — الغرض بيغير كل حاجة', 'Purpose: search engine indexing (not archiving or monitoring) — the purpose changes everything'],
          ['HTML بس، مليار صفحة في الشهر، وإعادة crawl للصفحات اللي بتتغير', 'HTML only, 1B pages per month, and re-crawling pages that change'],
          ['احترام `robots.txt` وعدم ضرب أي سيرفر بأكتر من request كل ثانية', 'Respect `robots.txt` and never hit a host more than once per second'],
          ['قابل للتوسع أفقيًا ويكمل لو workers وقعت', 'Horizontally scalable and resilient to worker failures'],
        ),
        table(
          [t('المقياس', 'Metric'), t('الحساب', 'Calculation'), t('النتيجة', 'Result')],
          ['Pages/s', '1B / (30 × 86,400)', '~400/s (peak ~800)'],
          ['Avg page', '—', '~100 KB'],
          ['Storage/month', '1B × 100 KB', '~100 TB'],
          [t('URLs اتشافت', 'URLs seen'), t('بعد سنة', 'after a year'), t('~عشرات المليارات', '~tens of billions')],
        ),
        tip(
          '400 صفحة/ثانية رقم صغير لسيرفر واحد من ناحية CPU، بس المشكلة في الـ **I/O والـ latency** (كل fetch بياخد ثانية) وفي الـ politeness. فمحتاج آلاف الـ concurrent fetches موزعة.',
          '400 pages/s is small CPU-wise, but the challenge is **I/O and latency** (each fetch takes about a second) and politeness. So you need thousands of concurrent, distributed fetches.',
        ),
      ]),
      sec('high-level', t('2. التصميم العام', '2. High-level design'), [
        diagram(`
          flowchart LR
            SEED["Seed URLs"] --> F["URL Frontier"]
            F --> FW["Fetcher workers"]
            FW --> DNS["DNS cache"]
            FW --> RB["robots.txt cache"]
            FW --> WEB["Web"]
            FW --> CS["Content dedup: simhash"]
            CS --> S3[("Raw pages: object storage")]
            CS --> PARSE["Parser + link extractor"]
            PARSE --> NORM["URL normalizer + filter"]
            NORM --> SEEN["URL seen? Bloom filter"]
            SEEN --> F
            S3 --> IDX["Indexer pipeline"]
        `),
        ol(
          ['الـ frontier بيدي الـ fetcher URL جاهز (أولويته عالية والـ host بتاعه مسموح يتضرب دلوقتي).', 'The frontier hands the fetcher a ready URL (high priority and its host may be hit now).'],
          ['الـ fetcher يحل الـ DNS من cache، يتأكد من الـ robots.txt، ويعمل fetch بـ timeout وحد أقصى للحجم.', 'The fetcher resolves DNS from a cache, checks robots.txt, and fetches with a timeout and a max size.'],
          ['الـ content fingerprint: لو الصفحة شبه صفحة موجودة (mirror)، نوقف هنا.', 'Content fingerprint: if the page nearly duplicates an existing one (a mirror), stop here.'],
          ['نخزن الـ HTML الخام في object storage ونطلع الـ links.', 'Store raw HTML in object storage and extract links.'],
          ['الـ links بتتعمل normalize وfilter، والجديدة بس بتدخل الـ frontier.', 'Links are normalized and filtered; only new ones enter the frontier.'],
        ),
      ]),
      sec('frontier', t('3. Deep dive: الـ URL frontier', '3. Deep dive: the URL frontier'), [
        p(
          "الـ frontier مش مجرد queue. لازم يحقق حاجتين متعارضتين: **الأولوية** (الصفحات المهمة الأول) و **الـ politeness** (مفيش host ياخد أكتر من request في الثانية). التصميم الكلاسيكي (Mercator): **front queues** لكل مستوى أولوية، و **back queues** كل واحدة مربوطة بـ host واحد، و heap بيحدد إمتى كل host يبقى مسموح تاني.",
          'The frontier is not just a queue. It must satisfy two conflicting goals: **priority** (important pages first) and **politeness** (no host gets more than one request per second). The classic design (Mercator): **front queues** per priority level, **back queues** each bound to a single host, and a heap tracking when each host becomes eligible again.',
        ),
        code('typescript', `
          // Simplified politeness scheduler for one frontier shard
          type HostQueue = { host: string; urls: string[]; nextAllowedAt: number };

          class PoliteFrontier {
            private byHost = new Map<string, HostQueue>();
            private ready = new MinHeap<HostQueue>(q => q.nextAllowedAt);

            add(url: string) {
              const host = new URL(url).host;
              let q = this.byHost.get(host);
              if (!q) {
                q = { host, urls: [], nextAllowedAt: 0 };
                this.byHost.set(host, q);
                this.ready.push(q);
              }
              q.urls.push(url);
            }

            next(now: number, crawlDelayMs = 1000): string | null {
              const q = this.ready.peek();
              if (!q || q.nextAllowedAt > now) return null;   // nobody is allowed yet
              this.ready.pop();
              const url = q.urls.shift()!;
              q.nextAllowedAt = now + crawlDelayMs;
              if (q.urls.length) this.ready.push(q); else this.byHost.delete(q.host);
              return url;
            }
          }
        `, {
          notes: [
            ['6', 'Heap مترتب بـ "إمتى الـ host ده مسموح يتضرب تاني".', 'A heap ordered by "when may this host be hit again".'],
            ['22', 'لو أقرب host لسه وقته ماجاش، مفيش حد تاني جاهز (لأنه heap).', 'If the earliest host is not yet allowed, nobody is (it is a heap).'],
            ['25', 'الـ crawl delay ممكن ييجي من `Crawl-delay` في robots.txt أو من سرعة رد السيرفر.', 'The crawl delay may come from `Crawl-delay` in robots.txt or the server\'s response time.'],
          ],
        }),
        best(
          'وزّع الـ frontier على shards بـ **hash(host)**: كل الـ URLs بتاعة نفس الـ host بتروح لنفس الـ shard، فالـ politeness بيتطبق locally من غير distributed locks.',
          'Shard the frontier by **hash(host)**: all URLs of a host go to the same shard, so politeness is enforced locally without distributed locks.',
        ),
        p(
          "الـ frontier بيكبر لمليارات الـ URLs فمش هيقعد في الـ memory: الـ queues بتتخزن على disk (أو Kafka/RocksDB) مع buffer في الـ memory للرأس والديل بس.",
          'The frontier grows to billions of URLs, so it cannot live in memory: queues are disk-backed (or Kafka/RocksDB) with in-memory buffers for heads and tails only.',
        ),
      ]),
      sec('dedup', t('4. Deep dive: الـ dedup والـ traps', '4. Deep dive: dedup and traps'), [
        h('URL dedup', 'URL dedup'),
        p(
          "الأول **normalization**: lowercase للـ host، شيل الـ fragment (`#...`)، شيل الـ default port، رتب الـ query params، وشيل tracking params (`utm_*`). بعدين \"شفنا الـ URL ده قبل كده؟\" على عشرات المليارات: hash set عادي = مئات الـ GB. الحل **Bloom filter**: bit array + k hash functions، مفيش false negatives، وfalse positives بنسبة مضبوطة (1% بـ ~10 bits للعنصر ⇒ 10 مليار URL ≈ 12 GB). الـ false positive معناه إننا هنفوّت URL جديد نادرًا — مقبول لـ crawler.",
          'First, **normalization**: lowercase the host, drop the fragment (`#...`), remove default ports, sort query params, and strip tracking params (`utm_*`). Then "have we seen this URL?" across tens of billions: a plain hash set = hundreds of GB. The fix is a **Bloom filter**: a bit array + k hash functions, no false negatives and a tunable false-positive rate (1% at ~10 bits per item => 10B URLs ≈ 12 GB). A false positive means rarely skipping a new URL — acceptable for a crawler.',
        ),
        h('Content dedup', 'Content dedup'),
        p(
          "حوالي 30% من الويب صفحات متطابقة أو شبه متطابقة (mirrors، نفس المقال بـ ads مختلفة). Hash عادي (SHA-256) بيمسك التطابق الكامل بس. للتشابه: **SimHash** — fingerprint 64-bit بحيث الصفحات المتشابهة بيبقى الفرق بينها bits قليلة (Hamming distance ≤ 3). جوجل استخدمت ده.",
          'About 30% of the web is duplicate or near-duplicate pages (mirrors, the same article with different ads). A plain hash (SHA-256) only catches exact matches. For similarity: **SimHash** — a 64-bit fingerprint where similar pages differ in few bits (Hamming distance ≤ 3). Google has used this.',
        ),
        h('Crawler traps', 'Crawler traps'),
        ul(
          ['Calendars لا نهائية (`/calendar?month=2099-12` وبعده...)', 'Infinite calendars (`/calendar?month=2099-12` and onwards...)'],
          ['Session IDs في الـ URL بتعمل URL جديد لكل زيارة', 'Session IDs in URLs creating a new URL per visit'],
          ['Paths متكررة `/a/b/a/b/a/b/...` من relative links غلط', 'Repeating paths `/a/b/a/b/a/b/...` from broken relative links'],
        ),
        p(
          "الحماية: حد أقصى لطول الـ URL والـ depth، حد أقصى لعدد الصفحات لكل host (budget حسب أهميته)، اكتشاف الـ patterns المتكررة في الـ path، وتجاهل params معروفة.",
          'Defenses: max URL length and depth, a per-host page budget (scaled by importance), detecting repeating path patterns, and ignoring known params.',
        ),
        warn(
          'الـ DNS ممكن يبقى bottleneck خفي: الـ resolvers العامة بطيئة وبتعمل rate limit. لازم DNS cache محلي وresolvers خاصة بالـ crawler.',
          'DNS can be a hidden bottleneck: public resolvers are slow and rate-limited. You need a local DNS cache and dedicated resolvers.',
        ),
      ]),
      sec('tradeoffs', t('5. الـ trade-offs والـ follow-ups', '5. Trade-offs and follow-ups'), [
        table(
          [t('السؤال', 'Question'), t('الإجابة المختصرة', 'Short answer')],
          [t('إمتى تعيد crawl لصفحة؟', 'When to re-crawl a page?'), t('حسب معدل تغيرها التاريخي وأهميتها (news كل دقايق، about page كل شهر)؛ استخدم `If-Modified-Since`/`ETag`', 'By historical change rate and importance (news every few minutes, an about page monthly); use `If-Modified-Since`/`ETag`')],
          [t('صفحات JS-rendered؟', 'JS-rendered pages?'), t('pool منفصل من headless browsers للصفحات اللي محتاجاه بس — أغلى 10–100x', 'A separate headless-browser pool only for pages that need it — 10–100x costlier')],
          [t('worker وقع في النص؟', 'A worker dies mid-way?'), t('الـ URLs اللي خدها بتتعمل lease بـ timeout وترجع للـ frontier', 'Its URLs are leased with a timeout and return to the frontier')],
          [t('الأولوية بتتحسب إزاي؟', 'How is priority computed?'), t('PageRank تقريبي، عمق الـ URL، معدل التحديث، وجودة الـ host', 'Approximate PageRank, URL depth, update frequency, and host quality')],
        ),
        mistake(
          'queue FIFO واحدة: هتلاقي آلاف الـ URLs من نفس الموقع ورا بعض، فيا إما تضرب السيرفر (impolite) يا إما الـ workers تقعد مستنية.',
          'A single FIFO queue: thousands of URLs from one site end up consecutive, so you either hammer the server (impolite) or workers sit idle.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنستخدم Bloom filter للـ URL dedup؟', 'Why use a Bloom filter for URL dedup?'),
        options: [
          t('عشان مفيش false positives', 'Because there are no false positives'),
          t('عشان بيوفر memory بشكل ضخم مقابل false positives نادرة ومقبولة', 'It saves huge memory in exchange for rare, acceptable false positives'),
          t('عشان بيدعم الحذف بسهولة', 'Because it supports deletion easily'),
          t('عشان بيرتب الـ URLs', 'Because it sorts URLs'),
        ],
        answer: 1,
        explanation: t('Bloom filter مفيهوش false negatives، والـ false positive هنا معناه بس إننا نفوت URL جديد نادرًا.', 'A Bloom filter has no false negatives; a false positive here only means rarely skipping a new URL.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تضمن الـ politeness من غير distributed locks؟', 'How do you ensure politeness without distributed locks?'),
        options: [t('Shard الـ frontier بـ hash(host)', 'Shard the frontier by hash(host)'), t('Shard بـ hash(url)', 'Shard by hash(url)'), t('Random assignment', 'Random assignment'), t('Global rate limiter واحد', 'One global rate limiter')],
        answer: 0,
        explanation: t('كل URLs الـ host في shard واحد، فالـ scheduler المحلي يقدر يطبق الـ delay.', 'All of a host\'s URLs live in one shard, so the local scheduler can enforce the delay.'),
        difficulty: 'intermediate',
      },
      {
        q: t('SimHash بيستخدم لإيه؟', 'What is SimHash used for?'),
        options: [t('تشفير الصفحات', 'Encrypting pages'), t('اكتشاف الصفحات شبه المتطابقة', 'Detecting near-duplicate pages'), t('ضغط الـ HTML', 'Compressing HTML'), t('حساب PageRank', 'Computing PageRank')],
        answer: 1,
        explanation: t('الـ fingerprints للصفحات المتشابهة بتختلف في bits قليلة، فالـ Hamming distance بيكشف التشابه.', 'Fingerprints of similar pages differ in few bits, so Hamming distance reveals similarity.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('اكتب URL normalizer', 'Write a URL normalizer'),
        difficulty: 'intermediate',
        requirements: [
          t('lowercase للـ scheme والـ host، شيل الـ fragment والـ default port.', 'Lowercase scheme and host; drop the fragment and default port.'),
          t('رتب الـ query params وشيل أي `utm_*` و `fbclid`.', 'Sort query params and drop any `utm_*` and `fbclid`.'),
          t('حل الـ relative links بالنسبة للصفحة الأم، وارفض أي scheme غير http/https.', 'Resolve relative links against the parent page and reject non-http(s) schemes.'),
        ],
        hints: [t('الـ `URL` constructor بياخد base كـ argument تاني.', 'The `URL` constructor accepts a base as its second argument.')],
        expected: t("`normalize('../a?b=2&utm_source=x&a=1#top', 'https://Ex.com:443/x/y')` ⇒ `https://ex.com/a?a=1&b=2`", "`normalize('../a?b=2&utm_source=x&a=1#top', 'https://Ex.com:443/x/y')` => `https://ex.com/a?a=1&b=2`"),
        solution: { lang: 'typescript', code: `const DROP = /^(utm_|fbclid$|gclid$)/;

export function normalize(href: string, base: string): string | null {
  let u: URL;
  try { u = new URL(href, base); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;

  u.hash = '';                                   // drop fragment
  u.hostname = u.hostname.toLowerCase();
  if ((u.protocol === 'https:' && u.port === '443') ||
      (u.protocol === 'http:' && u.port === '80')) u.port = '';

  const params = [...u.searchParams.entries()]
    .filter(([k]) => !DROP.test(k))
    .sort(([a], [b]) => a.localeCompare(b));
  u.search = new URLSearchParams(params).toString();

  return u.toString();
}` },
        explanation: t('الـ normalization بيقلل التكرار بنسبة كبيرة قبل حتى ما نوصل للـ Bloom filter. الـ `URL` API بيتعامل مع `..` والـ encoding صح.', 'Normalization removes a large share of duplicates before the Bloom filter is even consulted. The `URL` API handles `..` and encoding correctly.'),
      },
    ],
    interview: [
      {
        q: t('موقع بطيء جدًا (كل صفحة 20 ثانية). بيأثر على الـ crawler إزاي وتعمل إيه؟', 'A very slow site (20s per page). How does it affect the crawler and what do you do?'),
        a: t('بيحجز connections وworkers. الحل: async I/O (آلاف الـ fetches لكل worker)، timeouts صارمة، وزيادة الـ crawl delay للـ host ده تلقائيًا (adaptive politeness: لو السيرفر بطيء يبقى مضغوط، فخفف عليه).', 'It ties up connections and workers. Fix: async I/O (thousands of fetches per worker), strict timeouts, and automatically raising that host\'s crawl delay (adaptive politeness: a slow server is a stressed server, so back off).'),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('إزاي تخلي الـ crawler يكمل بعد crash للـ cluster كله؟', 'How does the crawler resume after the whole cluster crashes?'),
        a: t('الـ frontier persistent (disk/Kafka)، الـ Bloom filter بيتعمله checkpoint دوري لـ object storage، والـ URLs اللي كانت in-flight ليها lease فبترجع تلقائيًا. ممكن نعيد fetch شوية صفحات — مقبول لأن العملية idempotent.', 'The frontier is persistent (disk/Kafka), the Bloom filter is checkpointed periodically to object storage, and in-flight URLs hold leases so they return automatically. A few pages may be re-fetched — fine, since fetching is idempotent.'),
        level: 'mid',
        kind: 'system-design',
      },
    ],
    related: ['sd-interview-framework', 'sd-interview-typeahead', 'distributed', 'scalability'],
    realWorld: [
      t('Common Crawl بتنشر crawl شهري لمليارات الصفحات مفتوح المصدر، وتصميمها قريب من اللي فوق (Apache Nutch).', 'Common Crawl publishes a monthly open crawl of billions of pages, with a design close to the one above (Apache Nutch).'),
      t('نفس الأفكار بتتطبق في price monitoring وSEO tools والـ link checkers بنطاق أصغر.', 'The same ideas apply at smaller scale in price monitoring, SEO tools and link checkers.'),
    ],
  },
];
export default lessons;
