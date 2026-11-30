import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-stampede',
  title: t('الحماية من الـ Cache Stampede', 'Cache Stampede Protection'),
  summary: t(
    'key واحد شعبي ينتهي، وفي نفس اللحظة 5000 request يلاقوا miss ويضربوا الـ DB مع بعض. هنشوف 4 حلول: request coalescing، distributed lock، stale-while-revalidate، و probabilistic early expiration.',
    'One hot key expires and 5000 requests miss at once and hammer the DB together. Learn four fixes: request coalescing, a distributed lock, stale-while-revalidate and probabilistic early expiration.',
  ),
  difficulty: 'advanced',
  minutes: 20,
  group: t('الـ Caching', 'Caching'),
  prerequisites: ['caching-messaging-invalidation'],
  objectives: [
    t('تفهم ليه الـ stampede بيحصل وإزاي بيوقع الـ DB', 'Understand why stampedes happen and how they topple the DB'),
    t('تطبق single-flight داخل الـ process و lock موزع بـ Redis', 'Implement in-process single-flight and a distributed Redis lock'),
    t('تستخدم stale-while-revalidate و early expiration', 'Use stale-while-revalidate and early expiration'),
    t('تفرق بين stampede و penetration و avalanche', 'Distinguish stampede, penetration and avalanche'),
  ],
  sections: [
    sec('problem', t('المشكلة', 'The problem'), [
      p(
        'تخيل الصفحة الرئيسية بتاعة متجر وقت عرض "الجمعة البيضا": الـ key `home:deals` بيتقرا 5000 مرة في الثانية وبياخد 800ms عشان يتحسب من الـ DB. أول ما يخلص الـ TTL، كل الـ requests في الـ 800ms دول (حوالي 4000) هيلاقوا miss ويشغلوا نفس الـ query التقيلة مع بعض. الـ DB بتتخنق، الـ query بتبطأ أكتر، والـ requests الجديدة كمان بتلاقي miss — دايرة مقفولة.',
        'Picture a store home page during a Black Friday sale: `home:deals` is read 5000 times per second and takes 800ms to compute from the DB. When its TTL ends, every request during those 800ms (about 4000) misses and runs the same heavy query concurrently. The DB chokes, the query slows further, and new requests miss too — a vicious circle.',
      ),
      diagram(`
        sequenceDiagram
          participant R as 4000 requests
          participant C as Redis
          participant D as DB
          Note over C: home:deals expires
          R->>C: GET home:deals (miss x4000)
          R->>D: heavy query x4000
          Note over D: CPU 100%, connections exhausted
          D-->>R: timeouts / 504
      `, t('Thundering herd: كل الـ misses بتروح للـ DB في نفس الوقت.', 'Thundering herd: every miss hits the DB at the same moment.')),
      table(
        [t('المشكلة', 'Problem'), t('السبب', 'Cause'), t('الحل الأساسي', 'Main fix')],
        ['Stampede / dogpile', t('key واحد سخن انتهى', 'One hot key expired'), t('lock / coalescing / SWR', 'Lock / coalescing / SWR')],
        ['Avalanche', t('keys كتير انتهوا مع بعض أو Redis وقع', 'Many keys expired together, or Redis went down'), t('TTL jitter، replicas، circuit breaker', 'TTL jitter, replicas, circuit breaker')],
        ['Penetration', t('طلبات لـ keys مش موجودة أصلاً (id=-1) فمفيش حاجة تتكاش', 'Requests for keys that never exist (id=-1), so nothing gets cached'), t('cache الـ null لفترة قصيرة، Bloom filter، validation', 'Cache nulls briefly, Bloom filter, validation')],
      ),
    ]),
    sec('coalescing', t('الحل 1: Request coalescing (single-flight)', 'Fix 1: request coalescing (single-flight)'), [
      p(
        'جوه نفس الـ process: لو فيه request بالفعل بيحسب الـ key ده، الباقيين يستنوا نفس الـ Promise بدل ما يعملوا query جديدة. بيحول 4000 query لـ query واحدة **لكل instance**.',
        'Within one process: if a request is already computing this key, the others await the same Promise instead of issuing new queries. It turns 4000 queries into one **per instance**.',
      ),
      code('typescript', `
        const inFlight = new Map<string, Promise<unknown>>();

        export async function getOrLoad<T>(key: string, ttl: number, loader: () => Promise<T>): Promise<T> {
          const cached = await redis.get(key);
          if (cached) return JSON.parse(cached) as T;

          const existing = inFlight.get(key);
          if (existing) return existing as Promise<T>;

          const p = (async () => {
            try {
              const value = await loader();
              await redis.set(key, JSON.stringify(value), 'EX', ttl);
              return value;
            } finally {
              inFlight.delete(key);
            }
          })();
          inFlight.set(key, p);
          return p;
        }
      `, {
        notes: [
          ['7-8', 'فيه حد بيحمّل؟ استنى نفس النتيجة.', 'Someone already loading? Await the same result.'],
          [16, '`finally` بيضمن الشيل حتى لو الـ loader فشل — وإلا كل الطلبات الجاية تستنى Promise مرفوض.', '`finally` guarantees removal even on failure — otherwise future calls await a rejected Promise.'],
        ],
      }),
      tip(
        'مع 20 instance لسه عندك 20 query بدل 4000 — غالباً كفاية جداً. لو لأ، نروح للـ lock الموزع.',
        'With 20 instances you still have 20 queries instead of 4000 — usually plenty. If not, move to a distributed lock.',
      ),
    ]),
    sec('lock', t('الحل 2: Distributed lock', 'Fix 2: a distributed lock'), [
      p(
        'request واحد بس على مستوى الـ cluster كله ياخد lock (`SET key NX PX`) ويعيد الحساب. الباقيين يا إما يستنوا شوية ويعيدوا القراية، يا إما (أحسن) يرجعوا نسخة stale لو موجودة.',
        'Only one request across the whole cluster takes a lock (`SET key NX PX`) and recomputes. The rest either wait briefly and retry the read, or (better) return a stale copy if one exists.',
      ),
      code('typescript', `
        import { randomUUID } from 'node:crypto';

        async function getWithLock<T>(key: string, ttl: number, loader: () => Promise<T>): Promise<T> {
          for (let attempt = 0; attempt < 20; attempt++) {
            const cached = await redis.get(key);
            if (cached) return JSON.parse(cached);

            const token = randomUUID();
            const locked = await redis.set(\`lock:\${key}\`, token, 'PX', 5000, 'NX');
            if (locked) {
              try {
                const value = await loader();
                await redis.set(key, JSON.stringify(value), 'EX', ttl);
                return value;
              } finally {
                await redis.eval(
                  "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0",
                  1, \`lock:\${key}\`, token,
                );
              }
            }
            await new Promise((r) => setTimeout(r, 50 + Math.random() * 50));
          }
          return loader();
        }
      `, {
        notes: [
          [9, '`NX` = بس لو مش موجود، `PX 5000` = الـ lock بينتهي لوحده لو الـ process ماتت.', '`NX` = only if absent, `PX 5000` = the lock self-expires if the process dies.'],
          ['16-19', 'Lua script atomic: امسح الـ lock بس لو لسه بتاعي (الـ token). من غيره ممكن تمسح lock حد تاني بعد ما بتاعك انتهى.', 'An atomic Lua script: delete the lock only if it is still mine (the token). Otherwise you might delete someone else\'s lock after yours expired.'],
          [23, 'backoff صغير بعشوائية عشان المستنيين ميضربوش Redis مع بعض.', 'A small randomized backoff so waiters do not hit Redis in sync.'],
          [25, 'fallback أخير: بعد ثانية انتظار، احسب بنفسك بدل ما ترجع error.', 'Last resort: after ~1s of waiting, compute directly rather than fail.'],
        ],
      }),
      code('php', `
        $deals = Cache::flexible('home:deals', [60, 300], fn () => Deal::homepage()->get());

        // Or with an explicit atomic lock:
        $value = Cache::lock('lock:home:deals', 10)->block(3, function () {
            return Cache::remember('home:deals', 300, fn () => Deal::homepage()->get());
        });
      `, {
        title: t('في Laravel', 'In Laravel'),
        notes: [
          [1, '`Cache::flexible` (Laravel 11.23+): fresh لـ 60 ثانية، وبين 60 و 300 بيرجع القديم ويعيد الحساب في الخلفية — ده SWR جاهز.', '`Cache::flexible` (Laravel 11.23+): fresh for 60s; between 60 and 300s it serves the old value and recomputes in the background — built-in SWR.'],
          [4, '`block(3)` يستنى لحد 3 ثواني ياخد الـ lock.', '`block(3)` waits up to 3 seconds for the lock.'],
        ],
      }),
    ]),
    sec('swr', t('الحل 3 و 4: Stale-while-revalidate و Early expiration', 'Fixes 3 and 4: stale-while-revalidate and early expiration'), [
      p(
        '**Stale-while-revalidate**: خزن مع القيمة "soft expiry" أقصر من الـ TTL الحقيقي. بعد الـ soft expiry رجّع القيمة القديمة فوراً، وواحد بس (بـ lock) يعيد الحساب في الخلفية. المستخدمين عمرهم ما يستنوا، والـ DB بتشوف query واحدة.',
        '**Stale-while-revalidate**: store a "soft expiry" shorter than the real TTL alongside the value. After the soft expiry return the old value immediately while one caller (holding a lock) recomputes in the background. Users never wait and the DB sees one query.',
      ),
      code('typescript', `
        type Entry<T> = { value: T; softExpiresAt: number };

        async function getSWR<T>(key: string, softTtlMs: number, hardTtlSec: number, loader: () => Promise<T>) {
          const raw = await redis.get(key);
          if (raw) {
            const entry = JSON.parse(raw) as Entry<T>;
            if (Date.now() > entry.softExpiresAt) {
              const gotLock = await redis.set(\`refresh:\${key}\`, '1', 'PX', 10_000, 'NX');
              if (gotLock) void refresh(key, softTtlMs, hardTtlSec, loader);
            }
            return entry.value;
          }
          return refresh(key, softTtlMs, hardTtlSec, loader);
        }

        async function refresh<T>(key: string, softTtlMs: number, hardTtlSec: number, loader: () => Promise<T>) {
          const value = await loader();
          const entry: Entry<T> = { value, softExpiresAt: Date.now() + softTtlMs };
          await redis.set(key, JSON.stringify(entry), 'EX', hardTtlSec);
          return value;
        }
      `, {
        notes: [
          [9, '`void` = متستناش؛ الـ refresh في الخلفية.', '`void` = do not await; refresh in the background.'],
          [11, 'رجّع القديم فوراً حتى لو stale.', 'Return the old value immediately, even if stale.'],
        ],
      }),
      p(
        '**Probabilistic early expiration (XFetch)**: كل request قبل الانتهاء بفترة قصيرة عنده احتمال صغير بيزيد كل ما الـ expiry قرب إنه يعيد الحساب بدري. النتيجة: request واحد غالباً بيجدد قبل الانتهاء، من غير locks خالص.',
        '**Probabilistic early expiration (XFetch)**: shortly before expiry each request has a small probability — rising as expiry approaches — of recomputing early. Usually one request refreshes before expiry, with no locks at all.',
      ),
      code('typescript', `
        // delta = how long recomputation takes (ms), beta ~ 1
        function shouldRefreshEarly(expiresAt: number, delta: number, beta = 1) {
          return Date.now() - delta * beta * Math.log(Math.random()) >= expiresAt;
        }
      `, {
        notes: [[3, '`log(random)` سالب، فالشرط بيبقى أسهل كل ما نقرب من `expiresAt` أو كل ما الحساب أبطأ.', '`log(random)` is negative, so the condition grows likelier near `expiresAt` or for slower computations.']],
      }),
      table(
        [t('الحل', 'Fix'), t('المميزات', 'Pros'), t('العيوب', 'Cons')],
        ['Single-flight', t('بسيط، مفيش Redis زيادة', 'Simple, no extra Redis'), t('query لكل instance', 'One query per instance')],
        ['Distributed lock', t('query واحدة في الـ cluster', 'One query cluster-wide'), t('الباقي بيستنى، تعقيد locks', 'Others wait, lock complexity')],
        ['Stale-while-revalidate', t('مفيش انتظار للمستخدم', 'Users never wait'), t('داتا قديمة شوية مقبولة', 'Accepts slightly stale data')],
        ['XFetch', t('من غير locks', 'Lock-free'), t('احتمالي، محتاج تعرف delta', 'Probabilistic, needs delta')],
      ),
    ]),
    sec('penetration', t('Penetration و Avalanche', 'Penetration and avalanche'), [
      code('typescript', `
        const NULL_MARKER = '__null__';

        async function getUser(id: string) {
          const cached = await redis.get(\`user:\${id}\`);
          if (cached === NULL_MARKER) return null;
          if (cached) return JSON.parse(cached);

          const user = await db.users.find(id);
          if (!user) {
            await redis.set(\`user:\${id}\`, NULL_MARKER, 'EX', 60);
            return null;
          }
          await redis.set(\`user:\${id}\`, JSON.stringify(user), 'EX', 600);
          return user;
        }
      `, {
        title: t('Negative caching ضد الـ penetration', 'Negative caching against penetration'),
        notes: [[10, 'كاش "مش موجود" لفترة قصيرة — attacker بيبعت ids عشوائية مش هيوصل للـ DB كل مرة.', 'Cache "not found" briefly — an attacker sending random ids no longer reaches the DB every time.']],
      }),
      ul(
        ['**Avalanche**: TTL jitter، Redis replicas/cluster، و circuit breaker قدام الـ DB لو الـ cache كله وقع ([[distributed-resilience]]).', '**Avalanche**: TTL jitter, Redis replicas/cluster, and a circuit breaker before the DB if the whole cache fails ([[distributed-resilience]]).'],
        ['**Cache warming**: قبل حدث كبير (حملة، deploy) املأ الـ keys السخنة مسبقاً بـ job.', '**Cache warming**: before a big event (a campaign, a deploy) pre-fill hot keys with a job.'],
      ),
      warn(
        'لما Redis يقع، الـ fallback الساذج "روح للـ DB" بيحول كل الـ traffic للـ DB مرة واحدة. حط حد (rate limit أو bulkhead) على الـ DB path، وارجع degraded response لو لازم.',
        'When Redis goes down, the naive "fall back to the DB" sends all traffic to the DB at once. Limit the DB path (rate limit or bulkhead) and return a degraded response if needed.',
      ),
      mistake(
        'Lock من غير expiry (`SETNX` بس). لو الـ process اللي ماسكاه ماتت، الـ key مش هيتحسب تاني أبداً لحد ما حد يمسحه يدوي.',
        'A lock without expiry (plain `SETNX`). If its holder dies, the key is never recomputed until someone deletes the lock by hand.',
      ),
      best(
        'للـ hot keys: SWR + lock + jitter + monitoring للـ DB QPS وقت الـ expiries. ولو الحساب تقيل جداً، خليه background job بيحدث الـ cache دورياً وماتخليش الـ requests تحسبه خالص.',
        'For hot keys: SWR + lock + jitter + monitoring DB QPS around expiries. If computation is very heavy, have a background job refresh the cache periodically so requests never compute it.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق بين stampede و avalanche؟', 'Stampede versus avalanche?'),
      options: [t('مفيش', 'None'), t('الـ stampede key واحد سخن؛ الـ avalanche keys كتير أو الـ cache كله', 'A stampede is one hot key; an avalanche is many keys or the whole cache'), t('الـ avalanche في الـ CDN بس', 'Avalanche is CDN-only'), t('الـ stampede أمني', 'Stampede is a security issue')],
      answer: 1,
      explanation: t('الحلول مختلفة: lock للأول، jitter و HA للتاني.', 'Different fixes: locks for the first, jitter and HA for the second.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنحط token عشوائي في قيمة الـ lock؟', 'Why store a random token as the lock value?'),
      options: [t('للأمان من الـ hackers', 'Security from hackers'), t('عشان نمسح الـ lock بس لو لسه بتاعنا', 'So we only release the lock if it is still ours'), t('Redis بيطلب كده', 'Redis requires it'), t('للـ logging', 'For logging')],
      answer: 1,
      explanation: t('لو الـ lock انتهى وحد تاني أخده، مش عايزين نمسح بتاعه.', 'If ours expired and someone else took it, we must not delete theirs.'),
      difficulty: 'advanced',
    },
    {
      q: t('attacker بيطلب `/users/{random}` بـ ids مش موجودة. الحل الأنسب؟', 'An attacker requests `/users/{random}` with non-existent ids. Best fix?'),
      options: [t('TTL أطول', 'Longer TTL'), t('negative caching أو Bloom filter + rate limiting', 'Negative caching or a Bloom filter + rate limiting'), t('تكبير Redis', 'Bigger Redis'), t('SWR', 'SWR')],
      answer: 1,
      explanation: t('ده cache penetration — مفيش قيمة تتكاش أصلاً.', 'This is cache penetration — there is no value to cache.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Single-flight + negative caching', 'Single-flight + negative caching'),
      difficulty: 'advanced',
      requirements: [
        t('عدّل `getOrLoad` بحيث لو الـ loader رجع null يتكاش marker لمدة 30 ثانية', 'Modify `getOrLoad` so a null loader result caches a marker for 30 seconds'),
        t('اكتب test يثبت إن 100 call متوازية بيعملوا loader call واحدة', 'Write a test proving 100 concurrent calls trigger one loader call'),
      ],
      solution: {
        lang: 'typescript',
        code: `import { describe, it, expect, vi } from 'vitest';

it('coalesces concurrent loads', async () => {
  const loader = vi.fn(async () => {
    await new Promise((r) => setTimeout(r, 50));
    return { id: 1 };
  });
  const results = await Promise.all(
    Array.from({ length: 100 }, () => getOrLoad('product:1', 60, loader)),
  );
  expect(loader).toHaveBeenCalledTimes(1);
  expect(results.every((r) => r?.id === 1)).toBe(true);
});`,
      },
      explanation: t('الـ loader بطيء 50ms عشان كل الـ calls تتداخل. في الكود: لو `value === null` خزن `__null__` بـ TTL 30، ووقت القراية رجّع null لو لقيت الـ marker.', 'The loader takes 50ms so all calls overlap. In code: if `value === null`, store `__null__` with TTL 30, and on read return null when the marker is found.'),
    },
  ],
  interview: [
    {
      q: t('الصفحة الرئيسية بتوقع الـ DB كل 5 دقايق بالظبط. ليه وإزاي تحلها؟', 'The home page takes down the DB exactly every 5 minutes. Why, and how do you fix it?'),
      a: t(
        'ده stampede: key سخن TTL بتاعه 5 دقايق، ومع الانتهاء كل الـ requests بتعمل miss مع بعض. الحل: stale-while-revalidate (رجّع القديم وجدد في الخلفية بـ lock)، أو background job يجدد الـ key قبل ما ينتهي، و single-flight في كل instance، و jitter. وأراقب DB QPS و p99 حوالين وقت الانتهاء.',
        'A stampede: a hot key with a 5-minute TTL; on expiry every request misses together. Fix: stale-while-revalidate (serve old, refresh in background under a lock), or a background job refreshing the key before expiry, plus per-instance single-flight and jitter. Monitor DB QPS and p99 around expiry.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('Redis lock بـ `SET NX PX` آمن 100%؟', 'Is a `SET NX PX` Redis lock 100% safe?'),
      a: t(
        'لأ. لو الـ process اتعطلت (GC pause) أكتر من الـ PX، الـ lock بينتهي وحد تاني ياخده فيبقى فيه اتنين شغالين. وفي failover الـ replica ممكن متكونش استلمت الـ lock. للـ cache refresh ده مقبول (أسوأ حاجة query زيادة). للـ correctness الحقيقية (فلوس) استخدم fencing tokens أو constraint في الـ DB.',
        'No. If the process stalls (a GC pause) longer than PX, the lock expires and another caller takes it, so two run. During failover the replica may not have received the lock. For cache refresh this is acceptable (worst case an extra query). For true correctness (money) use fencing tokens or a DB constraint.',
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['caching-messaging-invalidation', 'caching-messaging-cache-aside', 'caching-messaging-redis', 'caching-messaging-http-cdn', 'distributed-resilience'],
  realWorld: [
    t('Facebook استخدموا "leases" في Memcache عشان request واحد بس يعيد الملء.', 'Facebook used "leases" in Memcache so only one request refills a key.'),
    t('الـ CDNs بتعمل request collapsing: miss واحد بس بيروح للـ origin مهما كان عدد الطلبات.', 'CDNs perform request collapsing: only one miss goes to the origin regardless of request count.'),
  ],
};
export default lesson;
