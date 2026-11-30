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

const notificationsMailStorage: Lesson = {
  id: 'laravel-notifications-mail-storage',
  title: t("الـ Notifications والـ Mail والـ File Storage", "Notifications, Mail and File Storage"),
  summary: t("تبعت إيميلات بـ Mailables، تبعت notifications على أكتر من channel (mail، database، broadcast) من class واحد، وتخزن ملفات على local أو S3 بنفس الـ API.", "Send email with Mailables, deliver notifications over several channels (mail, database, broadcast) from one class, and store files on local disks or S3 with the same API."),
  difficulty: 'intermediate',
  minutes: 22,
  group: G,
  prerequisites: ['laravel-queues-jobs', 'laravel-events-observers'],
  objectives: [
    t("تكتب Mailable بـ `envelope` و `content` و `attachments` وتبعته queued", "Write a Mailable with `envelope`, `content` and `attachments` and send it queued"),
    t("تفرق بين Mailable و Notification وتعرف إمتى تستخدم كل واحد", "Distinguish Mailables from Notifications and know when to use each"),
    t("تبعت notification على mail و database و broadcast وتقرا الـ unread", "Send a notification via mail, database and broadcast, and read unread ones"),
    t("تستخدم `Storage` disks (local، public، s3) و temporary URLs بأمان", "Use `Storage` disks (local, public, s3) and temporary URLs safely"),
    t("تختبر الكل بـ `Mail::fake` و `Notification::fake` و `Storage::fake`", "Test all of it with `Mail::fake`, `Notification::fake` and `Storage::fake`"),
  ],
  sections: [
    sec('mail', t("الـ Mail و Mailables", "Mail and Mailables"), [
      p("بص، أي تطبيق حقيقي بيبعت إيميلات: تأكيد أوردر، فاتورة، reset password. في Laravel كل إيميل هو class اسمه **Mailable** — فيه الـ subject والـ view والـ attachments. الـ transport نفسه (SMTP، Postmark، SES، Resend) بيتحدد من الـ config، فالكود بتاعك ما يعرفش الإيميل بيتبعت إزاي.",
        "Every real application sends email: order confirmations, invoices, password resets. In Laravel each email is a class called a **Mailable** that holds the subject, view and attachments. The transport itself (SMTP, Postmark, SES, Resend) is chosen in config, so your code does not know how mail is delivered."),
      code('bash', `
        php artisan make:mail OrderConfirmed --markdown=mail.orders.confirmed
      `),
      code('php', `
        <?php
        namespace App\\Mail;

        use App\\Models\\Order;
        use Illuminate\\Bus\\Queueable;
        use Illuminate\\Contracts\\Queue\\ShouldQueue;
        use Illuminate\\Mail\\Attachment;
        use Illuminate\\Mail\\Mailable;
        use Illuminate\\Mail\\Mailables\\Content;
        use Illuminate\\Mail\\Mailables\\Envelope;
        use Illuminate\\Queue\\SerializesModels;

        class OrderConfirmed extends Mailable implements ShouldQueue
        {
            use Queueable, SerializesModels;

            public function __construct(public Order $order) {}

            public function envelope(): Envelope
            {
                return new Envelope(subject: "Order #{$this->order->number} confirmed");
            }

            public function content(): Content
            {
                return new Content(markdown: 'mail.orders.confirmed', with: [
                    'url' => route('orders.show', $this->order),
                ]);
            }

            public function attachments(): array
            {
                return [Attachment::fromStorageDisk('s3', $this->order->invoice_path)->as('invoice.pdf')];
            }
        }
      `, {
        notes: [
          [13, "`ShouldQueue` على الـ Mailable معناه إن `send()` نفسها هتتحط في الـ queue — الـ request ما يستناش SMTP.", "`ShouldQueue` on the Mailable means even `send()` is queued — the request never waits on SMTP."],
          [17, "الـ public properties بتبقى متاحة في الـ view تلقائياً. `SerializesModels` بيخزن الـ id بس ويرجع يجيب الـ model في الـ worker.", "Public properties are automatically available in the view. `SerializesModels` stores only the id and re-fetches the model in the worker."],
          [33, "الملف بيتقري من الـ disk وقت الإرسال، مش وقت الـ dispatch.", "The file is read from the disk at send time, not dispatch time."],
        ],
      }),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Mail;

        Mail::to($order->user)->send(new OrderConfirmed($order));      // queued because of ShouldQueue
        Mail::to('ops@shop.test')->cc($manager)->queue(new DailyReport($report));
        Mail::to($user)->later(now()->addMinutes(10), new ReviewRequest($order));
      `),
      code('ini', `
        # .env — local development: write mail to the log or to Mailpit
        MAIL_MAILER=log
        # MAIL_MAILER=smtp  MAIL_HOST=127.0.0.1  MAIL_PORT=1025   (Mailpit / Herd / Sail)
        MAIL_FROM_ADDRESS="no-reply@shop.test"
        MAIL_FROM_NAME="\${APP_NAME}"
      `),
      tip("في الـ development استخدم `MAIL_MAILER=log` أو Mailpit عشان ما تبعتش إيميل حقيقي لعميل بالغلط. وفي الـ production فيه `failover` mailer: لو الـ provider الأساسي وقع يجرب التاني.",
        "In development use `MAIL_MAILER=log` or Mailpit so you never email a real customer by accident. In production there is a `failover` mailer that tries a second provider when the primary fails."),
    ]),
    sec('notifications', t("الـ Notifications: رسالة واحدة على أكتر من channel", "Notifications: one message, many channels"), [
      p("الـ Mailable بيبعت إيميل وبس. الـ **Notification** بيوصف *حدث يهم المستخدم* (\"الأوردر اتشحن\") وبيقرر يتبعت على أنهي channels: `mail`، `database` (الجرس اللي في الـ navbar)، `broadcast` (real-time)، `vonage` (SMS)، أو channels من المجتمع (Slack، Telegram، FCM). كل channel ليها method: `toMail`، `toArray`، `toBroadcast`.",
        "A Mailable only sends email. A **Notification** describes *an event the user cares about* (\"your order shipped\") and decides which channels deliver it: `mail`, `database` (the bell icon in the navbar), `broadcast` (real-time), `vonage` (SMS), or community channels (Slack, Telegram, FCM). Each channel has a method: `toMail`, `toArray`, `toBroadcast`."),
      code('bash', `
        php artisan make:notification OrderShipped
        php artisan make:notifications-table && php artisan migrate
      `),
      code('php', `
        <?php
        namespace App\\Notifications;

        use Illuminate\\Bus\\Queueable;
        use Illuminate\\Contracts\\Queue\\ShouldQueue;
        use Illuminate\\Notifications\\Messages\\BroadcastMessage;
        use Illuminate\\Notifications\\Messages\\MailMessage;
        use Illuminate\\Notifications\\Notification;

        class OrderShipped extends Notification implements ShouldQueue
        {
            use Queueable;

            public function __construct(public Order $order, public string $trackingNo) {}

            public function via(object $notifiable): array
            {
                return $notifiable->prefers_sms
                    ? ['vonage', 'database']
                    : ['mail', 'database', 'broadcast'];
            }

            public function toMail(object $notifiable): MailMessage
            {
                return (new MailMessage)
                    ->subject('Your order is on the way')
                    ->greeting("Hi {$notifiable->name},")
                    ->line("Order #{$this->order->number} has shipped.")
                    ->action('Track order', route('orders.track', $this->order))
                    ->line("Tracking number: {$this->trackingNo}");
            }

            public function toArray(object $notifiable): array
            {
                return ['order_id' => $this->order->id, 'tracking' => $this->trackingNo];
            }

            public function toBroadcast(object $notifiable): BroadcastMessage
            {
                return new BroadcastMessage($this->toArray($notifiable));
            }
        }
      `, {
        notes: [
          [16, "`via` بتتنادى لكل مستخدم — تقدر تختار الـ channels حسب تفضيلاته.", "`via` runs per recipient — you can choose channels from their preferences."],
          [24, "`MailMessage` بيبني إيميل جاهز بالـ template الافتراضي من غير ما تكتب view.", "`MailMessage` builds a ready email with the default template, no view required."],
          [33, "`toArray` هو اللي بيتخزن JSON في عمود `data` في جدول `notifications`.", "`toArray` is what gets stored as JSON in the `data` column of the `notifications` table."],
        ],
      }),
      code('php', `
        <?php
        // the User model uses the Notifiable trait
        $order->user->notify(new OrderShipped($order, 'EG123456'));

        // many recipients
        Notification::send(User::role('admin')->get(), new LowStockAlert($product));

        // on-demand: someone who is not a user in your DB
        Notification::route('mail', 'supplier@acme.test')->notify(new PurchaseOrderCreated($po));

        // reading the bell icon
        $user->unreadNotifications()->limit(10)->get();
        $user->unreadNotifications->markAsRead();
      `),
      diagram(t(`
        flowchart LR
          A["$user->notify()"] --> Q["Queue"]
          Q --> V{"via()"}
          V --> M["mail: toMail"]
          V --> D["database: toArray"]
          V --> B["broadcast: Reverb"]
          D --> N["جدول notifications"]
          B --> F["الـ Frontend عن طريق Echo"]
      `, `
        flowchart LR
          A["$user->notify()"] --> Q["Queue"]
          Q --> V{"via()"}
          V --> M["mail: toMail"]
          V --> D["database: toArray"]
          V --> B["broadcast: Reverb"]
          D --> N["notifications table"]
          B --> F["Frontend via Echo"]
      `), t("الـ notification الواحد بيتوزع على الـ channels بعد ما يتعمله queue.", "One notification fans out to its channels after being queued.")),
      table(
        [t("السؤال", "Question"), 'Mailable', 'Notification'],
        [t("القنوات", "Channels"), t("إيميل بس", "Email only"), t("mail, database, broadcast, SMS, Slack...", "mail, database, broadcast, SMS, Slack...")],
        [t("التصميم", "Design"), t("تحكم كامل في الـ view", "Full control of the view"), t("`MailMessage` جاهز (أو Mailable جوه `toMail`)", "Ready `MailMessage` (or return a Mailable from `toMail`)")],
        [t("مناسب لـ", "Good for"), t("فواتير، newsletters، تقارير", "Invoices, newsletters, reports"), t("أحداث تخص المستخدم: شحن، تعليق، دفع", "User-facing events: shipped, comment, payment")],
      ),
      mistake("تبعت notification من غير `ShouldQueue` جوه request — كل channel (SMTP، SMS API) بيضيف ثانية أو أكتر على الـ response، ولو الـ provider وقع الـ request كله بيفشل.",
        "Sending a notification without `ShouldQueue` inside a request — every channel (SMTP, SMS API) adds a second or more to the response, and if the provider is down the whole request fails."),
      warn("لو بتبعت notification جوه DB transaction، استخدم `afterCommit()` (أو `after_commit` في الـ queue config) — وإلا الـ worker ممكن يشتغل قبل الـ commit ويلاقي الأوردر مش موجود.",
        "If you notify inside a DB transaction, use `afterCommit()` (or `after_commit` in the queue config) — otherwise the worker may run before the commit and not find the order."),
    ]),
    sec('storage', t("الـ File Storage والـ disks", "File storage and disks"), [
      p("الـ `Storage` facade مبني على Flysystem: نفس الـ API لكل الـ disks. بتعرف الـ disks في `config/filesystems.php`. في Laravel 11+ الـ `local` disk بقى `storage/app/private` (ملفات خاصة)، والـ `public` disk هو `storage/app/public` ومتاح للـ web بعد `php artisan storage:link`. في الـ production غالباً هتستخدم `s3` (أو أي S3-compatible زي R2 و MinIO).",
        "The `Storage` facade is built on Flysystem: one API for every disk. Disks are defined in `config/filesystems.php`. Since Laravel 11 the `local` disk points to `storage/app/private` (private files), and the `public` disk is `storage/app/public`, web-accessible after `php artisan storage:link`. In production you will usually use `s3` (or any S3-compatible store such as R2 or MinIO)."),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Storage;

        // upload from a request (validated first!)
        $path = $request->file('avatar')->store('avatars', 'public');     // avatars/9fX2...jpg
        $user->update(['avatar_path' => $path]);
        $url = Storage::disk('public')->url($path);                       // /storage/avatars/9fX2...jpg

        // private file on S3 with a short-lived signed URL
        $path = $request->file('invoice')->storeAs("invoices/{$order->id}", 'invoice.pdf', 's3');
        $link = Storage::disk('s3')->temporaryUrl($path, now()->addMinutes(5));

        // general operations
        Storage::disk('s3')->put('exports/report.csv', $csv);
        Storage::disk('s3')->exists($path);
        Storage::disk('s3')->delete($oldPath);
        return Storage::disk('s3')->download($path, 'my-invoice.pdf');
      `, {
        notes: [
          [5, "`store` بيولد اسم عشوائي آمن — ما تستخدمش اسم الملف اللي جاي من المستخدم.", "`store` generates a safe random name — never use the client-supplied filename."],
          [11, "temporary URL موقّع بينتهي بعد 5 دقايق: الملف يفضل private والـ bucket مش public.", "A signed temporary URL expiring in 5 minutes: the file stays private and the bucket is not public."],
        ],
      }),
      code('ini', `
        FILESYSTEM_DISK=s3
        AWS_ACCESS_KEY_ID=...
        AWS_SECRET_ACCESS_KEY=...
        AWS_DEFAULT_REGION=eu-central-1
        AWS_BUCKET=shop-prod-files
        # AWS_ENDPOINT=https://<account>.r2.cloudflarestorage.com   (S3-compatible)
      `),
      best("خزّن في الـ DB الـ **path** مش الـ URL. الـ URL بيتغير لو غيرت الـ CDN أو الـ disk، والـ path لأ. ولّد الـ URL وقت العرض (في الـ API Resource).",
        "Store the **path** in the DB, not the URL. URLs change when you switch CDN or disk; paths do not. Generate the URL at render time (in the API Resource)."),
      warn("الـ validation للملفات (`mimes`، `max`، `image`، `dimensions`) إجباري قبل أي `store`. تفاصيل الـ upload الآمن في [[laravel-security]].",
        "File validation (`mimes`, `max`, `image`, `dimensions`) is mandatory before any `store`. Secure-upload details are in [[laravel-security]]."),
    ]),
    sec('testing', t("اختبار الإيميلات والـ notifications والملفات", "Testing mail, notifications and files"), [
      p("الـ fakes بتستبدل الـ implementation الحقيقية بواحدة بتسجل اللي حصل بس، فالـ test سريع وما يبعتش حاجة فعلاً. (الـ testing بالتفصيل في [[laravel-testing]].)",
        "Fakes replace the real implementation with one that only records what happened, so tests are fast and nothing is actually sent. (Testing in depth in [[laravel-testing]].)"),
      code('php', `
        <?php
        use Illuminate\\Http\\UploadedFile;

        it('ships an order and notifies the customer', function () {
            Notification::fake();
            Mail::fake();
            Storage::fake('s3');

            $order = Order::factory()->paid()->create();

            $this->actingAs(User::factory()->admin()->create())
                ->postJson("/api/admin/orders/{$order->id}/ship", [
                    'tracking_no' => 'EG123',
                    'label' => UploadedFile::fake()->create('label.pdf', 120, 'application/pdf'),
                ])
                ->assertOk();

            Notification::assertSentTo($order->user, OrderShipped::class,
                fn (OrderShipped $n) => $n->trackingNo === 'EG123');
            Mail::assertNothingSent();
            Storage::disk('s3')->assertExists("labels/{$order->id}.pdf");
        });
      `, {
        notes: [
          [5, "لازم الـ fake يتعمل **قبل** الكود اللي بيبعت.", "The fake must be set up **before** the code that sends."],
          [18, "الـ closure بيتأكد من محتوى الـ notification مش بس نوعها.", "The closure checks the notification's content, not just its type."],
        ],
      }),
    ]),
  ],
  quiz: [
    { q: t("عايز تبعت \"الأوردر اتشحن\" كإيميل وكمان يظهر في جرس الـ notifications. تستخدم إيه؟", "You want \"order shipped\" sent by email and shown in the bell icon. What do you use?"),
      options: [t("Mailable بس", "A Mailable only"), t("Notification بـ `via` = mail و database", "A Notification with `via` = mail and database"), t("Event بس", "An event only"), t("Job بيكتب في الـ DB", "A job writing to the DB")],
      answer: 1, explanation: t("الـ Notification مصمم لرسالة واحدة على أكتر من channel.", "Notifications are designed for one message over many channels."), difficulty: 'beginner' },
    { q: t("في Laravel 11+ الـ `local` disk بيشاور على فين؟", "In Laravel 11+, where does the `local` disk point?"),
      options: ['public/', 'storage/app/public', 'storage/app/private', 'resources/'],
      answer: 2, explanation: t("الـ local بقى private افتراضياً؛ الـ public disk هو `storage/app/public`.", "Local is private by default; the public disk is `storage/app/public`."), difficulty: 'intermediate' },
    { q: t("إيه أفضل طريقة تدي العميل لينك لفاتورة private على S3؟", "Best way to give a customer a link to a private invoice on S3?"),
      options: [t("تخلي الـ bucket public", "Make the bucket public"), t("`temporaryUrl` بينتهي بعد دقايق", "A `temporaryUrl` expiring after minutes"), t("تبعت الـ AWS keys للـ frontend", "Send AWS keys to the frontend"), t("تحط الملف في `public/`", "Put the file in `public/`")],
      answer: 1, explanation: t("signed URL قصير العمر بيدي access مؤقت من غير ما الملف يبقى public.", "A short-lived signed URL grants temporary access without making the file public."), difficulty: 'intermediate' },
    { q: t("الـ test بيعمل `Notification::fake()` بعد الـ request. النتيجة؟", "A test calls `Notification::fake()` after the request. Result?"),
      options: [t("شغال عادي", "Works fine"), t("الـ notification الحقيقي اتبعت والـ assertion هيفشل", "The real notification was sent and the assertion fails"), t("syntax error", "Syntax error"), t("بيتعمل retry", "It retries")],
      answer: 1, explanation: t("الـ fake لازم يتسجل قبل الكود اللي بيبعت.", "The fake must be registered before the sending code runs."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("Notification لـ low stock", "A low-stock notification"), difficulty: 'intermediate',
      requirements: [
        t("لما مخزون منتج يقل عن 5 ابعت `LowStockAlert` لكل الأدمنز", "When a product's stock drops below 5, send `LowStockAlert` to all admins"),
        t("الـ channels: database دايماً، و mail بس لو `notify_by_email` = true", "Channels: database always, mail only when `notify_by_email` is true"),
        t("queued، وما يتبعتش أكتر من مرة كل ساعة لنفس المنتج", "Queued, and not sent more than once per hour per product"),
        t("test بـ `Notification::fake`", "A test using `Notification::fake`"),
      ],
      hints: [t("استخدم `Cache::add` كـ throttle — بترجع false لو الـ key موجود.", "Use `Cache::add` as a throttle — it returns false if the key exists.")],
      solution: { lang: 'php', code: `<?php
class LowStockAlert extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Product $product) {}

    public function via(object $admin): array
    {
        return $admin->notify_by_email ? ['database', 'mail'] : ['database'];
    }

    public function toMail(object $admin): MailMessage
    {
        return (new MailMessage)
            ->subject("Low stock: {$this->product->name}")
            ->line("Only {$this->product->stock} left.")
            ->action('Restock', route('admin.products.edit', $this->product));
    }

    public function toArray(object $admin): array
    {
        return ['product_id' => $this->product->id, 'stock' => $this->product->stock];
    }
}

class ProductObserver
{
    public function updated(Product $product): void
    {
        if ($product->wasChanged('stock') && $product->stock < 5
            && Cache::add("low-stock:{$product->id}", true, now()->addHour())) {
            Notification::send(User::where('is_admin', true)->get(), new LowStockAlert($product));
        }
    }
}

it('alerts admins once per hour', function () {
    Notification::fake();
    $admin = User::factory()->create(['is_admin' => true]);
    $product = Product::factory()->create(['stock' => 10]);

    $product->update(['stock' => 3]);
    $product->update(['stock' => 2]);

    Notification::assertSentToTimes($admin, LowStockAlert::class, 1);
});` },
      explanation: t("الـ observer بيكتشف التغيير، و `Cache::add` atomic فبيضمن إشعار واحد في الساعة حتى مع تحديثات متوازية. `via` بيقرر الـ channels لكل أدمن.", "The observer detects the change, and `Cache::add` is atomic, guaranteeing one alert per hour even with concurrent updates. `via` decides channels per admin."),
    },
  ],
  interview: [
    { q: t("إيه الفرق بين Mailable و Notification في Laravel؟", "What is the difference between a Mailable and a Notification in Laravel?"),
      a: t("الـ Mailable بيمثل إيميل واحد بتحكم كامل في الـ view والـ attachments. الـ Notification بيمثل حدث للمستخدم وبيتبعت على channels متعددة (mail، database، broadcast، SMS) من class واحد، و `via()` بتختار الـ channels لكل مستخدم. ممكن `toMail` يرجع Mailable لو محتاج تصميم مخصص.",
        "A Mailable represents one email with full control over view and attachments. A Notification represents a user-facing event delivered over multiple channels (mail, database, broadcast, SMS) from one class, with `via()` picking channels per recipient. `toMail` can return a Mailable when custom design is needed."),
      level: 'junior', kind: 'concept' },
    { q: t("إزاي تتعامل مع ملفات المستخدمين في app شغال على أكتر من server؟", "How do you handle user files in an app running on several servers?"),
      a: t("ما تخزنش على الـ local disk لأن كل server ليه disk منفصل — استخدم object storage (S3/R2) عن طريق `Storage::disk('s3')`. خزن الـ path في الـ DB، اعرض private files بـ `temporaryUrl`، وحط CDN قدام الـ public files. في الـ tests استخدم `Storage::fake`.",
        "Do not store on the local disk because each server has its own — use object storage (S3/R2) via `Storage::disk('s3')`. Store the path in the DB, serve private files via `temporaryUrl`, and put a CDN in front of public files. Use `Storage::fake` in tests."),
      level: 'mid', kind: 'scenario', followUps: [t("إزاي ترفع ملفات كبيرة من غير ما تعدي على الـ PHP server؟", "How do you upload large files without passing through the PHP server?")] },
    { q: t("ليه نعمل queue للإيميلات؟", "Why queue emails?"),
      a: t("الـ SMTP أو الـ API بتاع الـ provider بطيء وممكن يفشل. الـ queue بيخلي الـ response سريع، وبيدي retries تلقائية لو الـ provider وقع، وبيعزل فشل الإيميل عن نجاح العملية الأساسية (الأوردر يتسجل حتى لو الإيميل اتأخر).",
        "SMTP or the provider API is slow and can fail. Queuing keeps the response fast, gives automatic retries if the provider is down, and isolates email failure from the main operation (the order is saved even if the email is delayed)."),
      level: 'junior', kind: 'concept' },
  ],
  related: ['laravel-queues-jobs', 'laravel-events-observers', 'laravel-cache-redis-broadcasting', 'laravel-project-notifications', 'laravel-security'],
  realWorld: [
    t("إيميل تأكيد الأوردر بفاتورة PDF مرفقة", "Order-confirmation email with an attached PDF invoice"),
    t("جرس notifications في لوحة التحكم + push لحظي", "A notifications bell in a dashboard plus live push"),
    t("صور المنتجات على S3 وراها CDN", "Product images on S3 behind a CDN"),
  ],
};

const lessons: Lesson[] = [cacheRedisBroadcasting, notificationsMailStorage];
export default lessons;
