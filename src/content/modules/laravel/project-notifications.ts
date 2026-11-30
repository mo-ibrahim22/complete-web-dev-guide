import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مشاريع عملية', 'Projects');

const lesson: Lesson = {
  id: 'laravel-project-notifications',
  title: t('مشروع 6: نظام إشعارات متعدد القنوات (Database، Mail، SMS، Real-time)', 'Project 6: A Multi-channel Notification System (database, mail, SMS, real-time)'),
  summary: t(
    'نظام إشعارات بيحترم تفضيلات المستخدم: inbox في الـ database، email، SMS بـ custom channel، و real-time بـ Reverb — كله queued، مع API للـ read/unread، digest يومي، rate limiting للـ SMS، و Pest tests.',
    'A notification system that respects user preferences: a database inbox, email, SMS via a custom channel and real-time via Reverb — all queued, with a read/unread API, a daily digest, SMS rate limiting and Pest tests.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: G,
  prerequisites: ['laravel-notifications-mail-storage', 'laravel-cache-redis-broadcasting', 'laravel-queues-jobs'],
  objectives: [
    t('تصمم notifications بتختار قنواتها من تفضيلات المستخدم', 'Design notifications that choose channels from user preferences'),
    t('تكتب custom channel للـ SMS وتبث real-time بـ Reverb', 'Write a custom SMS channel and broadcast in real time with Reverb'),
    t('تبني inbox API (unread count، mark as read) بأداء كويس', 'Build an inbox API (unread count, mark as read) that performs well'),
    t('تختبر القنوات بـ `Notification::fake` وتشغل النظام في production', 'Test channels with `Notification::fake` and run the system in production'),
  ],
  sections: [
    sec('requirements', t('الـ Requirements', 'Requirements'), [
      p(
        "تطبيق توصيل أكل: المستخدم لازم يعرف لما طلبه يتأكد، يخرج مع الطيار، يوصل. المطعم يعرف بالطلبات الجديدة فورا. والمستخدم يقدر يقفل الـ emails التسويقية بس يفضل يوصله SMS لما الطلب يوصل.",
        'A food delivery app: users must know when their order is confirmed, out for delivery and delivered. Restaurants learn about new orders instantly. Users can turn off marketing emails but still get an SMS when their order arrives.',
      ),
      table(
        [t('الإشعار', 'Notification'), 'database', 'mail', 'sms', 'broadcast', t('ممكن يتقفل؟', 'Can opt out?')],
        ['OrderConfirmed', '✓', '✓', '', '✓', t('mail بس', 'mail only')],
        ['OrderOutForDelivery', '✓', '', '✓', '✓', t('sms', 'sms')],
        ['NewOrderForRestaurant', '✓', '', '', '✓', t('لأ', 'No')],
        ['WeeklyOffers', '✓', '✓', '', '', t('كله', 'All')],
        ['PasswordChanged', '', '✓', '', '', t('لأ (أمان)', 'No (security)')],
      ),
      p(
        "القاعدة اللي هتحكم التصميم: **كل notification بتعرف القنوات الممكنة ليها، والمستخدم بيقرر يقفل أنهي منها، والإشعارات الأمنية مابتتقفلش.**",
        'The rule that drives the design: **each notification declares its possible channels, the user decides which to disable, and security notifications cannot be disabled.**',
      ),
    ]),
    sec('db-design', t('تصميم الـ Database', 'Database design'), [
      code('bash', `
        php artisan make:notifications-table
        php artisan install:broadcasting   # installs Reverb, echo config, routes/channels.php
        php artisan make:migration create_notification_preferences_table
      `),
      diagram(`
        erDiagram
          USERS ||--o{ NOTIFICATIONS : "notifiable (morph)"
          USERS ||--o{ NOTIFICATION_PREFERENCES : sets
          NOTIFICATIONS {
            uuid id PK
            string type
            string notifiable_type
            bigint notifiable_id
            json data
            timestamp read_at
            timestamp created_at
          }
          NOTIFICATION_PREFERENCES {
            bigint id PK
            bigint user_id FK
            string notification_key
            string channel
            boolean enabled
          }
          USERS {
            bigint id PK
            string phone
            string locale
          }
      `),
      code('php', `
        <?php
        Schema::create('notification_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('notification_key', 50);
            $table->string('channel', 20);
            $table->boolean('enabled');
            $table->unique(['user_id', 'notification_key', 'channel']);
        });

        // add to the generated notifications migration:
        $table->index(['notifiable_type', 'notifiable_id', 'read_at']);
      `, {
        notes: [
          [8, 'unique: تفضيل واحد لكل (مستخدم، نوع، قناة).', 'Unique: one preference per (user, type, channel).'],
          [12, 'index بيخلي `unreadNotifications()->count()` سريع حتى مع ملايين الـ rows.', 'This index keeps `unreadNotifications()->count()` fast even with millions of rows.'],
        ],
      }),
      tip(
        "بنخزن الـ preferences **اللي المستخدم غيرها بس** (opt-out). لو مفيش row، يبقى الـ default = مفعل. ده بيوفر ملايين الـ rows وبيخلي إضافة notification جديدة مش محتاجة migration للبيانات.",
        'We store **only preferences the user changed** (opt-outs). No row means the default: enabled. That saves millions of rows and means adding a new notification needs no data migration.',
      ),
    ]),
    sec('models', t('الـ Base Notification والتفضيلات', 'The base notification and preferences'), [
      code('php', `
        <?php
        namespace App\\Notifications;

        use Illuminate\\Bus\\Queueable;
        use Illuminate\\Contracts\\Queue\\ShouldQueue;
        use Illuminate\\Notifications\\Notification;

        abstract class UserNotification extends Notification implements ShouldQueue
        {
            use Queueable;

            /** Channels this notification may use, in Laravel channel names. */
            abstract protected function channels(): array;

            /** Channels the user is not allowed to disable. */
            protected function mandatory(): array { return []; }

            public static function key(): string
            {
                return Str::kebab(class_basename(static::class));
            }

            public function via(object $notifiable): array
            {
                $disabled = $notifiable->disabledChannelsFor(static::key());

                return array_values(array_filter(
                    $this->channels(),
                    fn ($ch) => in_array($ch, $this->mandatory(), true) || ! in_array($ch, $disabled, true),
                ));
            }

            public function viaQueues(): array
            {
                return ['mail' => 'notifications', 'sms' => 'sms', 'database' => 'notifications', 'broadcast' => 'realtime'];
            }
        }
      `, {
        notes: [
          [8, '`ShouldQueue` = كل قناة بتتبعت كـ job منفصلة؛ فشل الـ SMS مايأثرش على الـ email.', '`ShouldQueue` sends each channel as a separate job; an SMS failure does not affect the email.'],
          [18, 'المفتاح اللي بيتخزن في الـ preferences: `order-out-for-delivery`.', 'The key stored in preferences: `order-out-for-delivery`.'],
          [25, '`via` بتتنادى لحظة `notify()` قبل الـ queue، فبتقرأ آخر تفضيلات.', '`via` runs when `notify()` is called, before queueing, so it reads the latest preferences.'],
          [35, 'queue لكل قناة: الـ real-time ماتستناش ورا 10,000 email.', 'A queue per channel: real-time never waits behind 10,000 emails.'],
        ],
      }),
      code('php', `
        <?php
        // User model
        public function notificationPreferences(): HasMany
        {
            return $this->hasMany(NotificationPreference::class);
        }

        public function disabledChannelsFor(string $key): array
        {
            return Cache::remember("user:{$this->id}:notif-prefs", 3600, fn () =>
                $this->notificationPreferences()->where('enabled', false)
                    ->get(['notification_key', 'channel'])
                    ->groupBy('notification_key')
                    ->map->pluck('channel')
                    ->toArray()
            )[$key] ?? [];
        }

        public function routeNotificationForSms(): ?string
        {
            return $this->phone;
        }

        public function receivesBroadcastNotificationsOn(): string
        {
            return 'users.'.$this->id;
        }
      `, {
        notes: [
          [10, 'cache لكل مستخدم: الإشعارات كتير والـ preferences نادرا ما تتغير. بنمسحه لما يحدّثها.', 'Cached per user: notifications are frequent, preferences rarely change. We clear it on update.'],
          [19, 'Laravel بينادي `routeNotificationFor{Channel}` عشان يعرف الرقم.', 'Laravel calls `routeNotificationFor{Channel}` to find the number.'],
          [24, 'الـ private channel اللي الـ broadcast notifications بتتبعت عليه.', 'The private channel broadcast notifications are sent on.'],
        ],
      }),
      code('php', `
        <?php
        class OrderOutForDelivery extends UserNotification
        {
            public function __construct(public Order $order) {}

            protected function channels(): array
            {
                return ['database', 'broadcast', 'sms'];
            }

            public function toArray(object $notifiable): array
            {
                return [
                    'order_id' => $this->order->id,
                    'title' => __('notifications.out_for_delivery.title', locale: $notifiable->locale),
                    'body' => __('notifications.out_for_delivery.body', ['eta' => $this->order->eta_minutes], $notifiable->locale),
                    'action_url' => "/orders/{$this->order->id}",
                ];
            }

            public function toBroadcast(object $notifiable): BroadcastMessage
            {
                return new BroadcastMessage($this->toArray($notifiable));
            }

            public function toSms(object $notifiable): string
            {
                return __('notifications.out_for_delivery.sms', ['eta' => $this->order->eta_minutes], $notifiable->locale);
            }

            public function shouldSend(object $notifiable, string $channel): bool
            {
                return $this->order->fresh()->status === OrderStatus::OutForDelivery;
            }
        }
      `, {
        notes: [
          [4, 'الـ `Order` بيتعمله serialize كـ id بس (SerializesModels) ويتحمل من الـ DB في الـ worker.', 'The `Order` is serialized as an id only (SerializesModels) and reloaded in the worker.'],
          [11, '`toArray` بيتخزن في `data` (database) — خليه صغير ومفيهوش بيانات حساسة.', '`toArray` is stored in `data` (database) — keep it small and free of sensitive data.'],
          [15, 'الترجمة بلغة المستخدم مش لغة الـ request (الـ worker مالوش request).', 'Translated in the user\'s locale, not the request\'s (the worker has no request).'],
          [31, '`shouldSend` آخر check قبل الإرسال: لو الطلب اتلغى وهو في الـ queue، مانبعتش SMS غلط.', '`shouldSend` is the final check before sending: if the order was cancelled while queued, no misleading SMS goes out.'],
        ],
      }),
    ]),
    sec('channels', t('Custom SMS Channel و Real-time', 'A custom SMS channel and real-time'), [
      code('php', `
        <?php
        namespace App\\Notifications\\Channels;

        class SmsChannel
        {
            public function __construct(private SmsGateway $gateway) {}

            public function send(object $notifiable, Notification $notification): void
            {
                $to = $notifiable->routeNotificationFor('sms', $notification);
                if (! $to || ! method_exists($notification, 'toSms')) {
                    return;
                }

                $allowed = RateLimiter::attempt("sms:{$to}", maxAttempts: 5, callback: fn () => true, decaySeconds: 3600);
                if (! $allowed) {
                    Log::warning('SMS rate limit hit', ['to' => Str::mask($to, '*', 3, 5)]);
                    return;
                }

                $this->gateway->send($to, $notification->toSms($notifiable));
            }
        }

        // AppServiceProvider::boot — register the channel under a short name
        Notification::extend('sms', fn ($app) => $app->make(SmsChannel::class));

        // SmsGateway implementation using the HTTP client
        class HttpSmsGateway implements SmsGateway
        {
            public function send(string $to, string $message): void
            {
                Http::withToken(config('services.sms.token'))
                    ->timeout(10)
                    ->retry(2, 500, throw: false)
                    ->post(config('services.sms.url'), ['to' => $to, 'text' => $message])
                    ->throw();
            }
        }
      `, {
        notes: [
          [6, 'interface → تقدر تبدل المزود (Vonage، Twilio، مزود مصري) بـ binding واحد.', 'An interface → swap the provider (Vonage, Twilio, a local provider) with one binding.'],
          [15, 'حد أقصى 5 SMS في الساعة لنفس الرقم: الـ SMS بفلوس، و bug ممكن يبعت آلاف.', 'At most 5 SMS per hour per number: SMS costs money, and a bug could send thousands.'],
          [17, 'ماتكتبش رقم الموبايل كامل في الـ logs.', 'Never log the full phone number.'],
          [26, '`extend` بيخلي اسم القناة `sms` في `via()` والـ preferences بدل اسم الـ class.', '`extend` makes the channel name `sms` in `via()` and preferences instead of the class name.'],
          [37, '`throw()` في الآخر: لو فشل، الـ job تفشل وتتعمل retry من الـ queue.', '`throw()` at the end: on failure the job fails and the queue retries it.'],
        ],
      }),
      code('php', `
        <?php
        // routes/channels.php
        Broadcast::channel('users.{id}', fn (User $user, int $id) => $user->id === $id);
        Broadcast::channel('restaurants.{restaurant}', fn (User $user, Restaurant $restaurant) =>
            $user->restaurants()->whereKey($restaurant->id)->exists());

        // bootstrap/app.php — authorize channels with Sanctum tokens for the mobile app
        ->withBroadcasting(__DIR__.'/../routes/channels.php', ['prefix' => 'api', 'middleware' => ['api', 'auth:sanctum']])
      `, {
        notes: [
          [3, 'private channel: المستخدم يسمع إشعاراته هو بس.', 'A private channel: users hear only their own notifications.'],
          [4, 'موظفين المطعم بس يسمعوا الطلبات الجديدة.', 'Only restaurant staff hear new orders.'],
          [8, 'الـ `/api/broadcasting/auth` بيقبل Bearer tokens بدل الـ session.', '`/api/broadcasting/auth` accepts Bearer tokens instead of the session.'],
        ],
      }),
      code('javascript', `
        // frontend (Laravel Echo + Reverb)
        echo.private(\`users.\${userId}\`).notification((n) => {
          toast(n.title, n.body);
          unreadCount.value++;
        });
      `),
      version(
        "Laravel 11+: Reverb هو الـ WebSocket server الرسمي (`php artisan install:broadcasting`) بدل Pusher أو laravel-websockets. بيتكلم Pusher protocol، فالـ Echo client زي ما هو.",
        'Laravel 11+: Reverb is the first-party WebSocket server (`php artisan install:broadcasting`) replacing Pusher or laravel-websockets. It speaks the Pusher protocol, so the Echo client is unchanged.',
      ),
    ]),
    sec('controllers', t('الـ Inbox API والـ Preferences', 'The inbox API and preferences'), [
      code('php', `
        <?php
        class NotificationController extends Controller
        {
            public function index(Request $request)
            {
                $items = $request->user()->notifications()
                    ->when($request->boolean('unread'), fn ($q) => $q->whereNull('read_at'))
                    ->cursorPaginate(20);

                return NotificationResource::collection($items)->additional([
                    'meta' => ['unread_count' => $request->user()->unreadNotifications()->count()],
                ]);
            }

            public function markRead(Request $request, string $id): JsonResponse
            {
                $request->user()->notifications()->whereKey($id)->firstOrFail()->markAsRead();

                return response()->json(status: 204);
            }

            public function markAllRead(Request $request): JsonResponse
            {
                $request->user()->unreadNotifications()->update(['read_at' => now()]);

                return response()->json(status: 204);
            }
        }

        class UpdatePreferencesRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'preferences' => ['required', 'array'],
                    'preferences.*.key' => ['required', Rule::in(NotificationRegistry::optionalKeys())],
                    'preferences.*.channel' => ['required', Rule::in(['mail', 'sms', 'database', 'broadcast'])],
                    'preferences.*.enabled' => ['required', 'boolean'],
                ];
            }
        }
      `, {
        notes: [
          [8, 'cursor pagination: الـ inbox بيكبر بسرعة والإشعارات الجديدة مابتلخبطش الصفحات.', 'Cursor pagination: the inbox grows fast and new notifications do not shift pages.'],
          [11, 'الـ unread count بيستخدم الـ index اللي عملناه.', 'The unread count uses the index we added.'],
          [17, 'من خلال `notifications()` بتاعة المستخدم: مايقدرش يعلم إشعار حد تاني.', 'Through the user\'s `notifications()`: cannot mark someone else\'s notification.'],
          [24, 'update واحد بدل loop على كل إشعار.', 'One UPDATE instead of looping over each notification.'],
          [36, 'الـ registry بيرجع الإشعارات اللي ممكن تتقفل بس؛ `password-changed` مش فيها.', 'The registry returns only opt-out-able notifications; `password-changed` is not among them.'],
        ],
      }),
      code('php', `
        <?php
        // PreferenceController::update
        public function update(UpdatePreferencesRequest $request): JsonResponse
        {
            $user = $request->user();

            NotificationPreference::upsert(
                collect($request->validated('preferences'))->map(fn ($p) => [
                    'user_id' => $user->id,
                    'notification_key' => $p['key'],
                    'channel' => $p['channel'],
                    'enabled' => $p['enabled'],
                ])->all(),
                uniqueBy: ['user_id', 'notification_key', 'channel'],
                update: ['enabled'],
            );

            Cache::forget("user:{$user->id}:notif-prefs");

            return response()->json(status: 204);
        }
      `, {
        notes: [
          [7, '`upsert` = query واحدة لكل التغييرات، بيعتمد على الـ unique index.', '`upsert` applies every change in one query, relying on the unique index.'],
          [18, 'نمسح الـ cache عشان `via()` تشوف التفضيلات الجديدة فورا.', 'Clear the cache so `via()` sees new preferences immediately.'],
        ],
      }),
    ]),
    sec('digest', t('الـ Digest وتقليل الإزعاج', 'Digests and reducing noise'), [
      p(
        "لو مطعم عنده 200 تقييم في اليوم، مش هنبعتله 200 email. بنخزن في الـ database بس، وكل يوم الساعة 9 الصبح job بتجمع غير المقروء وتبعته email واحد.",
        'If a restaurant gets 200 reviews a day, we will not send 200 emails. We store them in the database only, and every day at 9 AM a job gathers the unread ones into a single email.',
      ),
      code('php', `
        <?php
        // routes/console.php
        Schedule::job(new SendDailyDigests)->dailyAt('09:00')->timezone('Africa/Cairo')->onOneServer();

        class SendDailyDigests implements ShouldQueue
        {
            use Queueable;

            public function handle(): void
            {
                User::query()
                    ->whereHas('unreadNotifications', fn ($q) => $q
                        ->where('type', NewReview::class)
                        ->where('created_at', '>=', now()->subDay()))
                    ->chunkById(500, function ($users) {
                        foreach ($users as $user) {
                            $user->notify(new ReviewsDigest(
                                $user->unreadNotifications()->where('type', NewReview::class)
                                    ->where('created_at', '>=', now()->subDay())->count()
                            ));
                        }
                    });
            }
        }

        // keep the table small
        Schedule::call(fn () => DatabaseNotification::whereNotNull('read_at')
            ->where('created_at', '<', now()->subDays(90))->delete())->daily()->name('prune-notifications');
      `, {
        notes: [
          [3, 'timezone صريح: 9 الصبح بتوقيت القاهرة مش UTC.', 'Explicit timezone: 9 AM Cairo time, not UTC.'],
          [15, '`chunkById` عشان ماتحملش كل المستخدمين في الـ memory.', '`chunkById` avoids loading every user into memory.'],
          [27, 'الإشعارات المقروءة الأقدم من 90 يوم بتتمسح.', 'Read notifications older than 90 days are deleted.'],
        ],
      }),
      ul(
        ['**Quiet hours**: في `shouldSend` ارجع false للـ SMS بين 11 بالليل و 8 الصبح لغير العاجل، وسيبه للـ database.', '**Quiet hours**: return false from `shouldSend` for non-urgent SMS between 11 PM and 8 AM and leave it in the database.'],
        ['**Dedup**: لو نفس الحدث ممكن يتكرر (webhook مكرر)، استخدم `ShouldBeUnique` على الـ job اللي بتعمل `notify`.', '**Dedup**: if the same event can repeat (duplicate webhook), use `ShouldBeUnique` on the job that calls `notify`.'],
      ),
    ]),
    sec('testing', t('الـ Testing', 'Testing'), [
      code('php', `
        <?php
        it('respects a disabled sms preference', function () {
            Notification::fake();
            $user = User::factory()->create();
            $user->notificationPreferences()->create([
                'notification_key' => OrderOutForDelivery::key(), 'channel' => 'sms', 'enabled' => false,
            ]);
            $order = Order::factory()->for($user)->outForDelivery()->create();

            $user->notify(new OrderOutForDelivery($order));

            Notification::assertSentTo($user, OrderOutForDelivery::class, function ($n, array $channels) {
                return in_array('database', $channels) && ! in_array('sms', $channels);
            });
        });

        it('never lets users disable security emails', function () {
            $this->actingAs(User::factory()->create())
                ->putJson('/api/v1/notification-preferences', ['preferences' => [
                    ['key' => 'password-changed', 'channel' => 'mail', 'enabled' => false],
                ]])->assertUnprocessable();
        });

        it('sends sms through the gateway and rate limits per number', function () {
            Http::fake(['sms.example.com/*' => Http::response(['ok' => true])]);
            $user = User::factory()->create(['phone' => '+201001234567']);
            $order = Order::factory()->for($user)->outForDelivery()->create();

            foreach (range(1, 7) as $i) {
                app(SmsChannel::class)->send($user, new OrderOutForDelivery($order));
            }

            Http::assertSentCount(5);
        });

        it('marks all as read in one request', function () {
            $user = User::factory()->create();
            $user->notify(new WeeklyOffers()); // sync because QUEUE_CONNECTION=sync in tests
            $user->notify(new WeeklyOffers());

            $this->actingAs($user)->postJson('/api/v1/notifications/read-all')->assertNoContent();
            expect($user->unreadNotifications()->count())->toBe(0);
        });
      `, {
        notes: [
          [12, 'الـ callback بياخد الـ channels اللي `via()` رجعتها فعلا.', 'The callback receives the channels `via()` actually returned.'],
          [21, 'validation بيرفض أي key مش optional.', 'Validation rejects any non-optional key.'],
          [33, 'الـ SMS السادس والسابع اتمنعوا بالـ rate limiter.', 'The sixth and seventh SMS were blocked by the rate limiter.'],
        ],
      }),
    ]),
    sec('deployment', t('الـ Deployment', 'Deployment'), [
      code('ini', `
        ; supervisor: one program per concern
        [program:reverb]
        command=php /var/www/app/current/artisan reverb:start --host=0.0.0.0 --port=8080
        autorestart=true

        [program:worker-realtime]
        command=php /var/www/app/current/artisan queue:work redis --queue=realtime --sleep=0 --tries=1
        numprocs=2

        [program:worker-notifications]
        command=php /var/www/app/current/artisan queue:work redis --queue=notifications,sms --tries=3 --backoff=30
        numprocs=4
      `, {
        notes: [
          [3, 'Reverb process طويل العمر؛ Nginx بيعمل proxy لـ `wss://` عليه.', 'Reverb is a long-lived process; Nginx proxies `wss://` to it.'],
          [7, 'الـ real-time من غير retries: إشعار متأخر 5 دقايق مالوش لازمة، وهو موجود في الـ database أصلا.', 'Real-time has no retries: a notification five minutes late is pointless, and it is in the database anyway.'],
        ],
      }),
      ol(
        ['Mail عبر SES/Postmark/Mailgun مع SPF و DKIM و DMARC، وإلا الإيميلات هتروح spam.', 'Mail via SES/Postmark/Mailgun with SPF, DKIM and DMARC, otherwise emails land in spam.'],
        ['`php artisan reverb:restart` و `queue:restart` في الـ deploy script.', '`php artisan reverb:restart` and `queue:restart` in the deploy script.'],
        ['Reverb بيحتاج Redis scaling (`REVERB_SCALING_ENABLED=true`) لو عندك أكتر من Reverb server.', 'Reverb needs Redis scaling (`REVERB_SCALING_ENABLED=true`) with more than one Reverb server.'],
        ['تنبيه على حجم queue الـ `sms` وتكلفة المزود اليومية.', 'Alert on the `sms` queue size and the provider\'s daily spend.'],
      ),
      warn(
        "لو الـ `notify()` بيتنادى جوه `DB::transaction` والـ transaction عملت rollback، الإشعار ممكن يكون اتبعت لطلب مش موجود. خلي الـ queued notifications `afterCommit` (`'after_commit' => true` في `config/queue.php`) أو نادي `->afterCommit()`.",
        "If `notify()` is called inside `DB::transaction` and the transaction rolls back, the notification may already be sent for an order that does not exist. Make queued notifications `afterCommit` (`'after_commit' => true` in `config/queue.php`) or call `->afterCommit()`.",
      ),
      mistake(
        "تبعت الإشعارات synchronous من الـ controller: SMTP بطيء أو مزود SMS واقع = الـ API كله بيقع أو بيبطأ.",
        'Sending notifications synchronously from the controller: a slow SMTP server or a down SMS provider makes the whole API slow or failing.',
      ),
      best(
        "خلي الـ database channel مصدر الحقيقة (الـ inbox)، وكل القنوات التانية \"best effort\" بـ queues وretries مختلفة حسب أهميتها وتكلفتها.",
        'Make the database channel the source of truth (the inbox) and treat every other channel as best effort with queues and retries tuned to its importance and cost.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه بنخزن الـ opt-outs بس في `notification_preferences`؟', 'Why store only opt-outs in `notification_preferences`?'),
      options: [t('أمان', 'Security'), t('عدد rows أقل، وأي notification جديدة مفعلة تلقائيا من غير data migration', 'Fewer rows, and new notifications are enabled automatically without a data migration'), t('Laravel بيطلب كده', 'Laravel requires it')],
      answer: 1,
      explanation: t('الـ default = enabled، فمفيش داعي نخزن الحالة العادية.', 'The default is enabled, so there is no need to store the common case.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الطلب اتلغى بعد ما `OrderOutForDelivery` دخلت الـ queue. إيه اللي يمنع الـ SMS؟', 'The order was cancelled after `OrderOutForDelivery` was queued. What stops the SMS?'),
      options: ['`via()`', '`shouldSend()`', '`viaQueues()`'],
      answer: 1,
      explanation: t('`shouldSend` بتتنادى في الـ worker لحظة الإرسال لكل قناة.', '`shouldSend` runs in the worker at send time for each channel.'),
      difficulty: 'advanced',
    },
    {
      q: t('ليه queue منفصلة للـ broadcast؟', 'Why a separate queue for broadcast?'),
      options: [t('عشان ماتستناش ورا آلاف الـ emails', 'So it does not wait behind thousands of emails'), t('Reverb بيطلب كده', 'Reverb requires it'), t('أرخص', 'It is cheaper')],
      answer: 0,
      explanation: t('الإشعار الـ real-time قيمته في سرعته.', 'A real-time notification is only valuable if it is fast.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Push notifications بـ FCM', 'Push notifications with FCM'),
      difficulty: 'advanced',
      requirements: [
        t('جدول `device_tokens` (user_id، token، platform) و endpoint لتسجيل الـ token', 'A `device_tokens` table (user_id, token, platform) and an endpoint to register a token'),
        t('`FcmChannel` يبعت لكل أجهزة المستخدم', 'An `FcmChannel` sending to all user devices'),
        t('لو FCM رد إن الـ token مش صالح، امسحه', 'If FCM says a token is invalid, delete it'),
      ],
      hints: [t('FCM HTTP v1 بيرجع `UNREGISTERED` للـ tokens الميتة.', 'FCM HTTP v1 returns `UNREGISTERED` for dead tokens.')],
      solution: {
        lang: 'php',
        code: `<?php
class FcmChannel
{
    public function __construct(private FcmClient $fcm) {}

    public function send(object $notifiable, Notification $notification): void
    {
        $payload = $notification->toFcm($notifiable); // ['title' => ..., 'body' => ..., 'data' => [...]]

        $notifiable->deviceTokens()->each(function (DeviceToken $device) use ($payload) {
            $response = $this->fcm->send($device->token, $payload);

            if ($response->json('error.details.0.errorCode') === 'UNREGISTERED') {
                $device->delete();
                return;
            }

            $response->throw();
        });
    }
}

// DeviceTokenController::store
public function store(Request $request)
{
    $data = $request->validate([
        'token' => ['required', 'string', 'max:4096'],
        'platform' => ['required', Rule::in(['ios', 'android', 'web'])],
    ]);

    $request->user()->deviceTokens()->updateOrCreate(['token' => $data['token']], $data);

    return response()->noContent();
}`,
      },
      explanation: t('نفس نمط الـ SmsChannel: class فيها `send`، والـ notification بتضيف `FcmChannel::class` في `channels()` و method `toFcm`.', 'The same pattern as SmsChannel: a class with `send`; the notification adds `FcmChannel::class` to `channels()` and a `toFcm` method.'),
    },
  ],
  interview: [
    {
      q: t('صمم نظام إشعارات بيبعت ملايين الإشعارات في اليوم بـ Laravel.', 'Design a Laravel notification system that sends millions per day.'),
      a: t(
        "كل notification `ShouldQueue` مع `viaQueues` لكل قناة، workers منفصلة لكل queue بأعداد مختلفة، الـ database channel هو الـ inbox وعليه index على `(notifiable, read_at)` و pruning، preferences متخزنة كـ opt-outs و cached، rate limiting للقنوات المكلفة، digests للأحداث الكتير، Reverb مع Redis scaling للـ real-time، و monitoring على حجم الـ queues وتكلفة المزودين.",
        'Every notification is `ShouldQueue` with `viaQueues` per channel, separate workers per queue sized differently, the database channel as the inbox indexed on `(notifiable, read_at)` and pruned, preferences stored as cached opt-outs, rate limits on costly channels, digests for chatty events, Reverb with Redis scaling for real time, and monitoring of queue depth and provider spend.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('إيه الفرق بين `via()` و `shouldSend()`؟', 'What is the difference between `via()` and `shouldSend()`?'),
      a: t(
        "`via()` بتحدد القنوات وقت الـ `notify()` (قبل الـ queue). `shouldSend()` بتتنادى لكل قناة في لحظة الإرسال الفعلي في الـ worker، فهي مكان الـ checks اللي ممكن تتغير وهو مستني: حالة الطلب، quiet hours.",
        '`via()` selects channels at `notify()` time (before queueing). `shouldSend()` runs per channel at actual send time in the worker, so it is where checks that may change while waiting belong: order state, quiet hours.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['laravel-notifications-mail-storage', 'laravel-cache-redis-broadcasting', 'laravel-queues-jobs', 'laravel-project-background-jobs', 'laravel-project-ecommerce'],
  realWorld: [
    t('تطبيقات زي Talabat و Uber Eats بتجمع real-time + push + SMS للحالات المهمة بس، والباقي في الـ inbox.', 'Apps like Talabat and Uber Eats combine real-time + push + SMS for critical states only, and keep the rest in the inbox.'),
    t('GitHub بيدي settings لكل نوع إشعار ولكل قناة (web/email) — نفس جدول الـ preferences.', 'GitHub offers settings per notification type and channel (web/email) — the same preferences table.'),
  ],
};

const lessons: Lesson[] = [lesson];
export default lessons;
