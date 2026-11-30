import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مواضيع متقدمة', 'Advanced');

const cacheRedisBroadcasting: Lesson = {
  id: 'laravel-cache-redis-broadcasting',
  title: t("الـ Cache و Redis والـ Locks والـ Broadcasting بـ Reverb", "Cache, Redis, Locks and Broadcasting with Reverb"),
  summary: t("الـ caching بـ `remember` و `flexible` والـ tags، استخدام Redis مباشرة، الـ atomic locks ضد الـ race conditions، والـ real-time broadcasting بـ WebSockets عن طريق Reverb و Echo.", "Caching with `remember`, `flexible` and tags, using Redis directly, atomic locks against race conditions, and real-time broadcasting over WebSockets via Reverb and Echo."),
  difficulty: 'advanced',
  minutes: 24,
  group: G,
  prerequisites: ['laravel-queues-jobs', 'laravel-eloquent-performance'],
  objectives: [
    t("تطبق cache-aside بـ `Cache::remember` وتختار الـ TTL والـ invalidation", "Apply cache-aside with `Cache::remember` and choose TTLs and invalidation"),
    t("تستخدم `Cache::flexible` ضد الـ cache stampede", "Use `Cache::flexible` against cache stampedes"),
    t("تستخدم Redis data structures مباشرة (counters، sorted sets)", "Use Redis data structures directly (counters, sorted sets)"),
    t("تحمي العمليات الحرجة بـ `Cache::lock`", "Protect critical operations with `Cache::lock`"),
    t("تبعت events real-time للـ frontend بـ Reverb و private channels", "Push real-time events to the frontend with Reverb and private channels"),
  ],
  sections: [
    sec('cache-basics', t("الـ Cache API", "The Cache API"), [
      p("الـ cache بيوفر نتيجة حسابها غالي (query تقيلة، API خارجي) عشان المرة الجاية تتجاب من الـ memory. Laravel بيديك API واحد فوق drivers كتير: `redis`، `memcached`، `database` (الـ default في Laravel 11+)، `file`، `array` (للـ tests). النمط الأشهر هو **cache-aside**: دور في الـ cache، لو مش موجود احسب وخزّن.",
        "A cache stores the result of an expensive computation (a heavy query, an external API) so the next time it comes from memory. Laravel offers one API over many drivers: `redis`, `memcached`, `database` (the Laravel 11+ default), `file` and `array` (for tests). The most common pattern is **cache-aside**: look in the cache; on a miss, compute and store."),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Cache;

        $categories = Cache::remember('catalog:categories:v2', now()->addHour(), function () {
            return Category::withCount('products')->orderBy('name')->get();
        });

        Cache::put('fx:usd-egp', 48.7, 600);       // seconds
        Cache::get('fx:usd-egp', default: 50.0);
        Cache::forever('settings', $settings);     // until explicitly forgotten
        Cache::forget('catalog:categories:v2');
        Cache::increment('downloads:file:15');
        Cache::store('redis')->get('x');           // a specific store
        Cache::memo()->get('settings');            // memoised for the current request (Laravel 12.x)
      `, {
        notes: [
          [4, "الـ key فيه namespace و version (`v2`) — لو غيرت شكل البيانات غير الـ version بدل ما تعمل flush.", "The key has a namespace and version (`v2`) — bump the version when the data shape changes instead of flushing."],
          [8, "الـ TTL بالثواني أو `DateTimeInterface`.", "TTL in seconds or a `DateTimeInterface`."],
        ],
      }),
      h("الـ Invalidation", "Invalidation"),
      p("\"There are only two hard things: cache invalidation and naming things\". الاستراتيجيات: (1) TTL قصير ونتحمل بيانات قديمة شوية، (2) نمسح الـ key لما البيانات تتغير (observer أو event)، (3) نغير الـ key نفسه (versioned keys).",
        "\"There are only two hard things: cache invalidation and naming things.\" Strategies: (1) a short TTL, tolerating slightly stale data; (2) delete the key when data changes (observer or event); (3) change the key itself (versioned keys)."),
      code('php', `
        <?php
        // invalidate on write
        class CategoryObserver
        {
            public function saved(): void   { Cache::forget('catalog:categories:v2'); }
            public function deleted(): void { Cache::forget('catalog:categories:v2'); }
        }

        // tags (redis / memcached only): group and flush related keys
        Cache::tags(['catalog', "store:{$storeId}"])->remember("products:page:{$page}", 300, fn () => /* ... */ null);
        Cache::tags(["store:{$storeId}"])->flush();
      `, {
        notes: [[10, "الـ tags مش مدعومة في `file` و `database` drivers.", "Tags are not supported by the `file` and `database` drivers."]],
      }),
    ]),
    sec('stampede', t("الـ Cache stampede و `Cache::flexible`", "Cache stampede and `Cache::flexible`"), [
      p("الـ key الشعبي بينتهي، و 500 request في نفس الثانية يلاقوه مش موجود، فكلهم يعملوا الـ query التقيلة مرة واحدة — الـ DB تقع. ده **cache stampede** (أو thundering herd).",
        "A popular key expires and 500 requests in the same second find it missing, so all of them run the heavy query at once — the DB falls over. That is a **cache stampede** (thundering herd)."),
      code('php', `
        <?php
        // stale-while-revalidate: fresh for 60s, then serve stale up to 300s while ONE process refreshes after the response
        $stats = Cache::flexible('dashboard:stats', [60, 300], fn () => Stats::compute());

        // manual protection with a lock
        $value = Cache::get('report:big');
        if ($value === null) {
            $value = Cache::lock('report:big:lock', 30)->block(10, function () {
                return Cache::remember('report:big', 600, fn () => Report::buildHeavy());
            });
        }
      `, {
        notes: [
          [3, "`[fresh, stale]`: بعد 60 ثانية بيرجع القيمة القديمة فوراً ويعمل refresh في الخلفية (deferred).", "`[fresh, stale]`: after 60 seconds it returns the old value immediately and refreshes in the background (deferred)."],
          [8, "process واحد بس بيحسب؛ الباقيين بيستنوا لحد 10 ثواني وبعدين يقروا الـ cache.", "Only one process computes; others wait up to 10 seconds and then read the cache."],
        ],
      }),
      version("Laravel 11.23+: `Cache::flexible` للـ stale-while-revalidate.", "Laravel 11.23+: `Cache::flexible` for stale-while-revalidate."),
    ]),
    sec('redis', t("Redis مباشرة", "Using Redis directly"), [
      p("Redis أكتر من cache: فيه data structures. Laravel بيدي `Redis` facade للأوامر الخام. استخدمه لما الـ structure نفسها هي الحل (leaderboard، counters، sets).",
        "Redis is more than a cache: it has data structures. Laravel's `Redis` facade exposes raw commands. Use it when the structure itself is the solution (leaderboards, counters, sets)."),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Redis;

        // leaderboard with a sorted set
        Redis::zincrby('leaderboard:2026-11', 50, "user:{$user->id}");
        $top = Redis::zrevrange('leaderboard:2026-11', 0, 9, ['withscores' => true]);

        // unique daily visitors with a HyperLogLog (~12KB for millions of items)
        Redis::pfadd('visitors:'.today()->toDateString(), [$request->ip()]);
        $count = Redis::pfcount('visitors:'.today()->toDateString());

        // pipeline: many commands in one round trip
        Redis::pipeline(function ($pipe) use ($ids) {
            foreach ($ids as $id) {
                $pipe->incr("views:post:{$id}");
            }
        });
      `, {
        notes: [
          [5, "`zincrby` atomic — مفيش race condition حتى مع آلاف الـ requests.", "`zincrby` is atomic — no race condition even under thousands of requests."],
          [9, "HyperLogLog بيعد unique items بدقة ~99% بمساحة صغيرة جداً.", "HyperLogLog counts unique items with ~99% accuracy in tiny space."],
        ],
      }),
      table(
        [t("الاستخدام", "Use"), t("الـ Redis structure", "Redis structure")],
        [t("Cache, sessions", "Cache, sessions"), 'String + TTL'],
        [t("Counters، rate limits", "Counters, rate limits"), '`INCR` / `EXPIRE`'],
        [t("Leaderboards، trending", "Leaderboards, trending"), 'Sorted set'],
        [t("Queues", "Queues"), 'List / sorted set (delayed)'],
        [t("Unique visitors", "Unique visitors"), 'HyperLogLog'],
        [t("Real-time fan-out", "Real-time fan-out"), 'Pub/Sub'],
      ),
      warn("ما تستخدمش نفس الـ Redis database للـ cache والـ queues والـ sessions من غير تفكير. `cache:clear` بيعمل flush للـ cache DB — لو الـ queues في نفس الـ DB هتمسح الـ jobs! افصلهم بـ databases مختلفة (`REDIS_CACHE_DB`) أو instances.",
        "Do not casually share one Redis database for cache, queues and sessions. `cache:clear` flushes the cache DB — if queues live there too you lose jobs! Separate them with different databases (`REDIS_CACHE_DB`) or instances."),
    ]),
    sec('locks', t("الـ Atomic locks", "Atomic locks"), [
      p("الـ DB transactions بتحمي صفوف في الـ DB، بس ساعات محتاج تمنع عملية كاملة تحصل مرتين بالتوازي — زي إن العميل يدوس \"ادفع\" مرتين، أو process بيكلم API خارجي. الـ `Cache::lock` بيعمل distributed lock على Redis (أو database) يشتغل حتى مع أكتر من server.",
        "DB transactions protect rows, but sometimes you must stop an entire operation running twice in parallel — a customer double-clicking \"pay\", or a process calling an external API. `Cache::lock` creates a distributed lock on Redis (or the database) that works across servers."),
      code('php', `
        <?php
        public function pay(Request $request, Order $order, PaymentGateway $gateway)
        {
            $lock = Cache::lock("order:{$order->id}:pay", 30);

            if (! $lock->get()) {
                return response()->json(['message' => 'Payment already in progress.'], 409);
            }

            try {
                if ($order->isPaid()) {
                    return new OrderResource($order);          // idempotent
                }
                $charge = $gateway->charge($order->total(), idempotencyKey: "order-{$order->id}");
                $order->markPaid($charge->id);
                return new OrderResource($order);
            } finally {
                $lock->release();
            }
        }
      `, {
        notes: [
          [4, "الـ TTL (30s) بيضمن إن الـ lock يتفك لو الـ process مات.", "The TTL (30s) guarantees release if the process dies."],
          [6, "`get()` non-blocking: يا ياخد الـ lock يا يرجع false فوراً.", "`get()` is non-blocking: it either acquires the lock or returns false at once."],
          [18, "`finally` بيضمن الـ release حتى مع exception.", "`finally` guarantees release even on exceptions."],
        ],
      }),
    ]),
    sec('broadcasting', t("الـ Broadcasting بـ Reverb", "Broadcasting with Reverb"), [
      p("الـ broadcasting بيبعت Laravel events للـ browser لحظياً عن طريق WebSockets: \"الأوردر بتاعك اتشحن\"، رسالة جديدة في الشات، تحديث dashboard. **Reverb** هو WebSocket server رسمي من Laravel مكتوب بـ PHP، بيتكلم Pusher protocol فـ **Laravel Echo** بيشتغل معاه من غير تغيير. (أساسيات الـ WebSockets في [[http]].)",
        "Broadcasting pushes Laravel events to the browser instantly over WebSockets: \"your order shipped\", a new chat message, a dashboard update. **Reverb** is Laravel's first-party WebSocket server written in PHP; it speaks the Pusher protocol, so **Laravel Echo** works with it unchanged. (WebSocket basics in [[http]].)"),
      code('bash', `
        php artisan install:broadcasting     # installs Reverb, Echo, routes/channels.php
        php artisan reverb:start --debug     # local; in production run under Supervisor behind Nginx
      `),
      code('php', `
        <?php
        namespace App\\Events;

        use Illuminate\\Broadcasting\\PrivateChannel;
        use Illuminate\\Contracts\\Broadcasting\\ShouldBroadcast;

        class OrderStatusUpdated implements ShouldBroadcast
        {
            use Dispatchable, InteractsWithSockets, SerializesModels;

            public function __construct(public Order $order) {}

            public function broadcastOn(): array
            {
                return [new PrivateChannel("orders.{$this->order->user_id}")];
            }

            public function broadcastAs(): string { return 'order.status'; }

            public function broadcastWith(): array
            {
                return ['id' => $this->order->id, 'status' => $this->order->status->value];
            }
        }

        // routes/channels.php — who may listen on the private channel
        Broadcast::channel('orders.{userId}', fn (User $user, int $userId) => $user->id === $userId);
      `, {
        notes: [
          [7, "`ShouldBroadcast` بيبعت الـ event عن طريق الـ queue (محتاج worker). `ShouldBroadcastNow` فوري.", "`ShouldBroadcast` goes through the queue (needs a worker). `ShouldBroadcastNow` sends immediately."],
          [15, "Private channel: لازم authorization قبل الـ subscribe.", "A private channel requires authorization before subscribing."],
          [22, "ابعت أقل بيانات ممكنة — مش الـ model كله بكل حقوله.", "Send minimal data — not the whole model with every field."],
          [27, "الـ callback ده بيتنادى من `/broadcasting/auth` لما الـ client يحاول يعمل subscribe.", "This callback runs via `/broadcasting/auth` when the client subscribes."],
        ],
      }),
      code('typescript', `
        // resources/js/echo.ts
        import Echo from 'laravel-echo';
        import Pusher from 'pusher-js';
        (window as any).Pusher = Pusher;

        export const echo = new Echo({
          broadcaster: 'reverb',
          key: import.meta.env.VITE_REVERB_APP_KEY,
          wsHost: import.meta.env.VITE_REVERB_HOST,
          wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 80),
          wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
          forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'https') === 'https',
          enabledTransports: ['ws', 'wss'],
        });

        echo.private(\`orders.\${userId}\`).listen('.order.status', (e: { id: number; status: string }) => {
          toast(\`Order #\${e.id} is now \${e.status}\`);
        });
      `, {
        notes: [[16, "النقطة في `.order.status` معناها اسم مخصص من `broadcastAs` (من غير namespace).", "The leading dot in `.order.status` means a custom `broadcastAs` name (no namespace)."]],
      }),
      diagram(`
        sequenceDiagram
          participant App as Laravel app
          participant Q as Queue worker
          participant R as Reverb server
          participant B as Browser Echo
          B->>R: WebSocket connect
          B->>App: POST /broadcasting/auth channel private-orders.7
          App-->>B: signed auth
          B->>R: subscribe private-orders.7 + auth
          App->>Q: OrderStatusUpdated queued
          Q->>R: publish order.status
          R-->>B: event payload
      `, t("مسار الـ broadcast من الـ app للـ browser", "Broadcast path from the app to the browser")),
      table(
        [t("نوع الـ channel", "Channel type"), t("مين يسمع", "Who listens"), t("مثال", "Example")],
        ['Channel (public)', t("أي حد", "Anyone"), t("أسعار عامة، نتايج ماتش", "Public prices, match scores")],
        ['PrivateChannel', t("بعد authorization", "After authorization"), t("أوردرات المستخدم", "A user's orders")],
        ['PresenceChannel', t("private + مين online", "Private + who is online"), t("شات room، \"فلان بيكتب\"", "Chat room, \"X is typing\"")],
      ),
      tip("مع أكتر من Reverb server فعّل الـ scaling بـ Redis (`REVERB_SCALING_ENABLED=true`) عشان الرسائل توصل للـ clients المتوصلين بـ servers تانية.",
        "With several Reverb servers enable Redis scaling (`REVERB_SCALING_ENABLED=true`) so messages reach clients connected to other servers."),
    ]),
  ],
  quiz: [
    { q: t("أي driver مش بيدعم `Cache::tags`؟", "Which driver does not support `Cache::tags`?"),
      options: ['redis', 'memcached', 'file', t("كلهم بيدعموا", "All support it")],
      answer: 2, explanation: t("الـ tags محتاجة redis أو memcached.", "Tags require redis or memcached."), difficulty: 'intermediate' },
    { q: t("`Cache::flexible('k', [60, 300], fn)` بعد 120 ثانية بيعمل إيه؟", "What does `Cache::flexible('k', [60, 300], fn)` do after 120 seconds?"),
      options: [t("بيرجع null", "Returns null"), t("بيرجع القيمة القديمة ويعمل refresh في الخلفية", "Returns the stale value and refreshes in the background"), t("بيستنى الـ refresh", "Blocks for the refresh"), t("بيرمي exception", "Throws")],
      answer: 1, explanation: t("ده stale-while-revalidate.", "That is stale-while-revalidate."), difficulty: 'advanced' },
    { q: t("ليه الـ lock ليه TTL؟", "Why does a lock have a TTL?"),
      options: [t("للأداء", "Performance"), t("عشان يتفك لو الـ process مات وهو ماسكه", "So it is released if the holder process dies"), t("Redis بيطلب كده", "Redis demands it"), t("مالوش لازمة", "No reason")],
      answer: 1, explanation: t("من غير TTL، crash واحد بيقفل العملية للأبد.", "Without a TTL, one crash locks the operation forever."), difficulty: 'intermediate' },
    { q: t("event بـ `ShouldBroadcast` مش بيوصل للـ browser خالص والـ Reverb شغال. أول حاجة تشيكها؟", "A `ShouldBroadcast` event never reaches the browser though Reverb is running. First check?"),
      options: [t("الـ CSS", "CSS"), t("هل فيه queue worker شغال", "Whether a queue worker is running"), t("الـ migrations", "Migrations"), t("الـ route cache", "Route cache")],
      answer: 1, explanation: t("`ShouldBroadcast` بيتبعت عن طريق الـ queue.", "`ShouldBroadcast` is sent via the queue."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("Trending posts بـ Redis", "Trending posts with Redis"), difficulty: 'advanced',
      requirements: [
        t("كل view بيزود score البوست في sorted set خاص بالساعة الحالية", "Each view increments the post's score in a sorted set for the current hour"),
        t("`trending()` يجمع آخر 24 ساعة ويرجع top 10 مع cache دقيقة", "`trending()` merges the last 24 hours and returns the top 10, cached for a minute"),
        t("الـ keys القديمة تنتهي لوحدها", "Old keys expire on their own"),
      ],
      solution: { lang: 'php', code: `<?php
class Trending
{
    public function hit(int $postId): void
    {
        $key = 'trending:'.now()->format('YmdH');
        Redis::pipeline(function ($pipe) use ($key, $postId) {
            $pipe->zincrby($key, 1, (string) $postId);
            $pipe->expire($key, 60 * 60 * 25);
        });
    }

    /** @return Collection<int, Post> */
    public function trending(): Collection
    {
        $ids = Cache::remember('trending:top10', 60, function () {
            $keys = collect(range(0, 23))->map(fn ($h) => 'trending:'.now()->subHours($h)->format('YmdH'))->all();
            Redis::zunionstore('trending:24h', $keys);
            Redis::expire('trending:24h', 120);
            return array_map('intval', Redis::zrevrange('trending:24h', 0, 9));
        });

        return Post::whereIn('id', $ids)->get()->sortBy(fn ($p) => array_search($p->id, $ids))->values();
    }
}` },
      explanation: t("bucket لكل ساعة بـ TTL بيخلي البيانات القديمة تختفي لوحدها، و `zunionstore` بيجمع الـ 24 bucket في عملية واحدة على السيرفر. الترتيب بيترجع حسب الـ ids لأن `whereIn` مش بيحافظ عليه.", "An hourly bucket with a TTL makes old data vanish automatically, and `zunionstore` merges 24 buckets in one server-side operation. Order is restored by id because `whereIn` does not preserve it."),
    },
  ],
  interview: [
    { q: t("إزاي تمنع الـ cache stampede؟", "How do you prevent a cache stampede?"),
      a: t("stale-while-revalidate (`Cache::flexible`)، lock حوالين الـ recompute بحيث process واحد بس يحسب، jitter على الـ TTLs عشان الـ keys ما تنتهيش مع بعض، و warm-up للـ keys المهمة بـ scheduled job.",
        "Stale-while-revalidate (`Cache::flexible`), a lock around recomputation so only one process computes, TTL jitter so keys do not expire together, and warming important keys with a scheduled job."),
      level: 'advanced', kind: 'concept' },
    { q: t("إزاي تأمّن private channel؟", "How do you secure a private channel?"),
      a: t("الـ client لازم يعمل request لـ `/broadcasting/auth` (محمي بالـ auth middleware) والـ callback في `routes/channels.php` يرجع true بس للـ user المسموح. الـ Reverb بيرفض الـ subscribe من غير signature صحيحة. وما تبعتش بيانات حساسة في public channels.",
        "The client must call `/broadcasting/auth` (behind the auth middleware), and the callback in `routes/channels.php` returns true only for permitted users. Reverb rejects subscriptions lacking a valid signature. Never send sensitive data on public channels."),
      level: 'mid', kind: 'concept' },
  ],
  related: ['laravel-queues-jobs', 'laravel-performance', 'laravel-project-notifications', 'caching-messaging', 'http'],
  realWorld: [
    t("Cache لقائمة التصنيفات والإعدادات", "Caching category lists and settings"),
    t("منع الدفع المزدوج بـ lock", "Preventing double payments with a lock"),
    t("تتبع الأوردر لحظياً في تطبيق توصيل", "Live order tracking in a delivery app"),
  ],
};

const lessons: Lesson[] = [cacheRedisBroadcasting];
export default lessons;
