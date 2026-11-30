import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مشاريع عملية', 'Projects');

const lesson: Lesson = {
  id: 'laravel-project-background-jobs',
  title: t('مشروع 7: نظام Background Jobs (استيراد CSV ضخم، batches، progress، Horizon)', 'Project 7: A Background Job System (huge CSV imports, batches, progress, Horizon)'),
  summary: t(
    'نبني import/export لـ 200,000 منتج من غير ما الـ API يقف: رفع الملف ورد 202، تقسيم الشغل لـ batch من chunks، progress API، retries و backoff و job middleware، التعامل مع الـ failed jobs، idempotency، و Horizon في production.',
    'We build import/export for 200,000 products without blocking the API: upload and reply 202, split the work into a batch of chunks, a progress API, retries, backoff and job middleware, failed-job handling, idempotency, and Horizon in production.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: G,
  prerequisites: ['laravel-queues-jobs', 'laravel-project-file-uploads'],
  objectives: [
    t('تحول عملية طويلة لـ async flow بـ 202 Accepted و progress tracking', 'Turn a long operation into an async flow with 202 Accepted and progress tracking'),
    t('تستخدم `Bus::batch` و chains و job middleware صح', 'Use `Bus::batch`, chains and job middleware correctly'),
    t('تكتب jobs idempotent تستحمل الـ retries والـ failures', 'Write idempotent jobs that survive retries and failures'),
    t('تظبط Horizon و timeouts والـ `retry_after` في production', 'Configure Horizon, timeouts and `retry_after` in production'),
  ],
  sections: [
    sec('requirements', t('الـ Requirements', 'Requirements'), [
      p(
        "تاجر جملة عايز يرفع ملف CSV فيه 200,000 منتج (SKU، اسم، سعر، كمية) يحدث بيه المخزن كل يوم، ويعمل export للطلبات الشهرية. لو عملنا ده جوه الـ request، الـ PHP هيعمل timeout بعد 30–60 ثانية، والـ Nginx هيرجع 504، والمستخدم هيضغط تاني فيبدأ import تاني!",
        'A wholesaler wants to upload a CSV of 200,000 products (SKU, name, price, quantity) to update stock daily, and export monthly orders. Inside a request, PHP times out after 30–60 seconds, Nginx returns 504, and the user clicks again, starting a second import!',
      ),
      ul(
        ['الـ API يرد فورا بـ `202 Accepted` و `import_id`.', 'The API replies immediately with `202 Accepted` and an `import_id`.'],
        ['المستخدم يشوف progress (مثلا 43%) وعدد الـ rows الفاشلة وأسبابها.', 'The user sees progress (e.g. 43%) and the count and reasons of failed rows.'],
        ['لو حاجة فشلت في النص، الـ retry مايكررش المنتجات أو يبوظها.', 'If something fails midway, retries neither duplicate nor corrupt products.'],
        ['import واحد بس شغال لكل تاجر في نفس الوقت.', 'Only one import runs per merchant at a time.'],
        ['لما يخلص: notification بالنتيجة.', 'When done: a notification with the result.'],
      ),
      diagram(`
        flowchart LR
          A["POST /imports CSV"] --> B["Store file on S3 + create import row"]
          B --> C["202 Accepted + import_id"]
          B --> D["PrepareImport job"]
          D --> E["Bus::batch of ImportChunk jobs, 1000 rows each"]
          E --> F["then: mark completed + notify"]
          E --> G["catch: record failure"]
          E --> H["finally: delete temp chunks"]
          C -.-> I["GET /imports/id polls progress"]
      `),
    ]),
    sec('db-design', t('تصميم الـ Database', 'Database design'), [
      code('bash', `
        php artisan make:queue-batches-table
        php artisan make:queue-failed-table   # usually already present
        php artisan migrate
        composer require laravel/horizon && php artisan horizon:install
      `),
      diagram(`
        erDiagram
          USERS ||--o{ IMPORTS : starts
          IMPORTS ||--o| JOB_BATCHES : "tracked by batch_id"
          IMPORTS ||--o{ IMPORT_ERRORS : collects
          IMPORTS {
            ulid id PK
            bigint user_id FK
            string type
            string file_path
            string status
            string batch_id
            int total_rows
            int processed_rows
            int failed_rows
            timestamp started_at
            timestamp finished_at
          }
          JOB_BATCHES {
            string id PK
            string name
            int total_jobs
            int pending_jobs
            int failed_jobs
            timestamp finished_at
            timestamp cancelled_at
          }
          IMPORT_ERRORS {
            bigint id PK
            ulid import_id FK
            int row_number
            json errors
          }
      `, t('`job_batches` جدول Laravel الجاهز، و `imports` بتاعنا للـ business state.', '`job_batches` is the built-in Laravel table; `imports` holds our business state.')),
      p(
        "ليه جدول `imports` منفصل لو `job_batches` بيعد الـ jobs؟ لأن الـ batch بيعرف عدد **الـ jobs**، بس المستخدم عايز عدد **الـ rows** والأخطاء بالسطر، وعايز السجل يفضل موجود بعد ما الـ batches القديمة تتمسح بـ `queue:prune-batches`.",
        'Why a separate `imports` table when `job_batches` counts jobs? Because the batch knows the number of **jobs**, while the user wants the number of **rows** and per-row errors, and the record must persist after old batches are removed by `queue:prune-batches`.',
      ),
      code('php', `
        <?php
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')->constrained('users');
            $table->string('sku', 64);
            $table->string('name');
            $table->unsignedInteger('price_cents');
            $table->unsignedInteger('stock');
            $table->timestamps();
            $table->unique(['merchant_id', 'sku']);
        });
      `, {
        notes: [
          [10, 'الـ unique ده هو مفتاح الـ idempotency: `upsert` على `(merchant_id, sku)` مستحيل يكرر منتج.', 'This unique key is the idempotency key: an `upsert` on `(merchant_id, sku)` can never duplicate a product.'],
        ],
      }),
    ]),
    sec('controllers', t('الـ Controller والـ Validation: رد 202', 'Controller and validation: replying 202'), [
      code('php', `
        <?php
        class StoreImportRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'file' => ['required', File::types(['csv', 'txt'])->max(50 * 1024)],
                ];
            }

            public function after(): array
            {
                return [function (Validator $v) {
                    $running = Import::where('user_id', $this->user()->id)
                        ->whereIn('status', ['queued', 'running'])->exists();
                    if ($running) {
                        $v->errors()->add('file', 'An import is already running.');
                    }
                }];
            }
        }

        class ImportController extends Controller
        {
            public function store(StoreImportRequest $request): JsonResponse
            {
                $path = $request->file('file')->store("imports/{$request->user()->id}", 's3');

                $import = $request->user()->imports()->create([
                    'type' => 'products', 'file_path' => $path, 'status' => 'queued',
                ]);

                PrepareImport::dispatch($import)->onQueue('imports');

                return response()->json(new ImportResource($import), 202)
                    ->header('Location', route('imports.show', $import));
            }

            public function show(Import $import): ImportResource
            {
                Gate::authorize('view', $import);

                return new ImportResource($import);
            }
        }
      `, {
        notes: [
          [7, 'CSV أحيانا الـ MIME بتاعه `text/plain`، فبنقبل `txt` كمان.', 'CSV is sometimes detected as `text/plain`, so we accept `txt` too.'],
          [14, 'import واحد شغال لكل تاجر. الـ job نفسها كمان عليها `WithoutOverlapping` كخط دفاع تاني.', 'One running import per merchant. The job itself also has `WithoutOverlapping` as a second line of defense.'],
          [27, 'الملف بيتخزن الأول: الـ worker ممكن يكون على server تاني، فلازم S3 مش disk محلي.', 'The file is stored first: the worker may run on another server, so it must be S3, not local disk.'],
          [35, '`202 Accepted` = استلمت الطلب وهشتغل عليه، مش خلصته.', '`202 Accepted` means received and will process, not done.'],
          [36, 'الـ `Location` header بيقول للعميل يسأل فين عن الـ progress.', 'The `Location` header tells the client where to poll for progress.'],
        ],
      }),
      code('php', `
        <?php
        class ImportResource extends JsonResource
        {
            public function toArray(Request $request): array
            {
                $batch = $this->batch_id ? Bus::findBatch($this->batch_id) : null;

                return [
                    'id' => $this->id,
                    'status' => $this->status,
                    'progress' => $batch?->progress() ?? ($this->status === 'completed' ? 100 : 0),
                    'total_rows' => $this->total_rows,
                    'processed_rows' => $this->processed_rows,
                    'failed_rows' => $this->failed_rows,
                    'errors_url' => $this->failed_rows ? route('imports.errors', $this->resource) : null,
                    'finished_at' => $this->finished_at?->toIso8601String(),
                ];
            }
        }
      `, {
        notes: [
          [6, '`Bus::findBatch` بيقرا من `job_batches`.', '`Bus::findBatch` reads from `job_batches`.'],
          [11, '`progress()` = نسبة الـ jobs اللي خلصت (0–100).', '`progress()` is the percentage of completed jobs (0–100).'],
        ],
      }),
    ]),
    sec('jobs', t('الـ Jobs: Prepare و Batch و Chunks', 'The jobs: prepare, batch and chunks'), [
      code('php', `
        <?php
        namespace App\\Jobs;

        class PrepareImport implements ShouldQueue
        {
            use Queueable;

            public int $timeout = 300;

            public function __construct(public Import $import) {}

            public function middleware(): array
            {
                return [(new WithoutOverlapping("import:{$this->import->user_id}"))->releaseAfter(60)->expireAfter(3600)];
            }

            public function handle(): void
            {
                $stream = Storage::disk('s3')->readStream($this->import->file_path);
                $header = array_map('trim', fgetcsv($stream));
                $reader = LazyCollection::make(function () use ($stream) {
                    while (($row = fgetcsv($stream)) !== false) {
                        yield $row;
                    }
                });

                $jobs = $reader->chunk(1000)
                    ->map(fn ($chunk, $i) => new ImportChunk($this->import->id, $header, $chunk->values()->all(), $i * 1000 + 2))
                    ->all();

                $this->import->update(['total_rows' => count($jobs) ? (count($jobs) - 1) * 1000 + count(end($jobs)->rows) : 0]);

                $importId = $this->import->id;
                $batch = Bus::batch($jobs)
                    ->name("import:{$importId}")
                    ->onQueue('imports')
                    ->allowFailures()
                    ->then(fn (Batch $b) => Import::find($importId)?->markCompleted())
                    ->catch(fn (Batch $b, Throwable $e) => Log::error('Import chunk failed', ['import' => $importId, 'error' => $e->getMessage()]))
                    ->finally(fn (Batch $b) => Import::find($importId)?->notifyOwner())
                    ->dispatch();

                $this->import->update(['batch_id' => $batch->id, 'status' => 'running', 'started_at' => now()]);
            }
        }
      `, {
        notes: [
          [14, '`WithoutOverlapping` بـ key لكل تاجر: لو import تاني بدأ، يترجع للـ queue بعد 60 ثانية.', '`WithoutOverlapping` keyed per merchant: a second import is released back to the queue for 60 seconds.'],
          [19, '`readStream` + `fgetcsv`: بنقرا سطر سطر، مش 50MB في الـ memory.', '`readStream` + `fgetcsv`: we read line by line, never 50MB in memory.'],
          [21, '`LazyCollection` بتدينا `chunk` و `map` على stream من غير ما تحمله كله.', '`LazyCollection` gives us `chunk` and `map` over a stream without loading it all.'],
          [28, 'كل job فيها 1000 row ورقم أول سطر عشان رسائل الخطأ تقول "سطر 4521".', 'Each job carries 1000 rows and its first line number so errors can say "row 4521".'],
          [37, '`allowFailures`: chunk فاشلة ماتلغيش باقي الـ batch.', '`allowFailures`: one failed chunk does not cancel the rest of the batch.'],
          [38, 'الـ closures بتتعمل serialize، فبنستخدم `$importId` مش `$this`.', 'Closures are serialized, so we capture `$importId`, not `$this`.'],
        ],
      }),
      tip(
        "للملفات الضخمة جدا (ملايين الـ rows)، حتى الـ array بتاعة الـ jobs بتبقى كبيرة. الحل: اعمل batch فاضي وضيف له jobs تدريجيا بـ `$batch->add([...])` من جوه loop على الـ stream.",
        'For truly huge files (millions of rows) even the jobs array grows large. The fix: dispatch an empty batch and add jobs gradually with `$batch->add([...])` from inside the stream loop.',
      ),
      code('php', `
        <?php
        class ImportChunk implements ShouldQueue
        {
            use Batchable, Queueable;

            public int $tries = 5;
            public int $timeout = 120;
            public int $maxExceptions = 2;

            public function __construct(
                public string $importId,
                public array $header,
                public array $rows,
                public int $firstLine,
            ) {}

            public function backoff(): array
            {
                return [5, 30, 120];
            }

            public function handle(): void
            {
                if ($this->batch()?->cancelled()) {
                    return;
                }

                $import = Import::findOrFail($this->importId);
                $valid = [];
                $errors = [];

                foreach ($this->rows as $offset => $row) {
                    $data = array_combine($this->header, array_pad($row, count($this->header), null));
                    $v = Validator::make($data, [
                        'sku' => ['required', 'string', 'max:64'],
                        'name' => ['required', 'string', 'max:255'],
                        'price' => ['required', 'numeric', 'min:0'],
                        'quantity' => ['required', 'integer', 'min:0'],
                    ]);

                    if ($v->fails()) {
                        $errors[] = ['import_id' => $import->id, 'row_number' => $this->firstLine + $offset, 'errors' => json_encode($v->errors()->all())];
                        continue;
                    }

                    $valid[] = [
                        'merchant_id' => $import->user_id,
                        'sku' => $data['sku'],
                        'name' => $data['name'],
                        'price_cents' => (int) round($data['price'] * 100),
                        'stock' => (int) $data['quantity'],
                        'created_at' => now(), 'updated_at' => now(),
                    ];
                }

                DB::transaction(function () use ($import, $valid, $errors) {
                    Product::upsert($valid, uniqueBy: ['merchant_id', 'sku'], update: ['name', 'price_cents', 'stock', 'updated_at']);
                    DB::table('import_errors')->where('import_id', $import->id)
                        ->whereBetween('row_number', [$this->firstLine, $this->firstLine + count($this->rows) - 1])->delete();
                    DB::table('import_errors')->insert($errors);
                    $import->increment('processed_rows', count($valid));
                    $import->increment('failed_rows', count($errors));
                });
            }
        }
      `, {
        notes: [
          [4, '`Batchable` بيدي `$this->batch()` والـ job بتتعد في الـ batch progress.', '`Batchable` provides `$this->batch()` and counts the job toward batch progress.'],
          [8, '`maxExceptions`: لو exception حقيقية اتكررت مرتين، وقف — حتى لو الـ tries لسه فاضل منها (مثلا releases بسبب lock).', '`maxExceptions`: stop after two real exceptions, even if tries remain (e.g. releases due to a lock).'],
          [24, 'لو المستخدم لغى الـ import، باقي الـ chunks بتخرج بهدوء.', 'If the user cancels the import, remaining chunks exit quietly.'],
          [34, 'validation لكل row: الـ rows الغلط بتتسجل ومابتوقفش الـ chunk.', 'Per-row validation: bad rows are recorded and do not stop the chunk.'],
          [50, 'الفلوس بالقروش integer، زي [[laravel-project-ecommerce]].', 'Money in integer cents, as in [[laravel-project-ecommerce]].'],
          [57, '`upsert` = query واحدة لـ 1000 row، و idempotent: الـ retry بيكتب نفس القيم.', '`upsert` is one query for 1000 rows and idempotent: a retry writes the same values.'],
          [58, 'بنمسح أخطاء نفس الـ rows قبل ما نكتبها تاني عشان الـ retry مايكررهاش.', 'Delete errors for these rows before re-inserting so a retry does not duplicate them.'],
        ],
      }),
      warn(
        "الـ `increment('processed_rows')` جوه نفس الـ transaction مع الـ upsert. لو حطيته بره وحصل crash بين الاتنين، الـ retry هيعد الـ rows مرتين والـ progress هيبقى 130%.",
        'The `increment(\'processed_rows\')` lives in the same transaction as the upsert. Outside it, a crash between the two makes the retry count rows twice and progress reaches 130%.',
      ),
    ]),
    sec('reliability', t('الـ Retries والـ Timeouts والـ Failed Jobs', 'Retries, timeouts and failed jobs'), [
      table(
        [t('الإعداد', 'Setting'), t('القيمة', 'Value'), t('ليه', 'Why')],
        ['`$timeout` (job)', '120s', t('بعده الـ worker بيقتل الـ job', 'After this the worker kills the job')],
        ['`--timeout` (worker)', '≥ job timeout', t('حد أقصى للـ worker نفسه', 'Upper bound for the worker itself')],
        ['`retry_after` (`config/queue.php`)', '> أطول timeout (مثلا 330s)', t('لو أقل، job لسه شغالة هتتسلم لـ worker تاني فتتنفذ مرتين!', 'If shorter, a still-running job is handed to another worker and runs twice!')],
        ['`$tries`', '5', t('محاولات كلية بما فيها الـ releases', 'Total attempts including releases')],
        ['`backoff()`', '[5, 30, 120]', t('مهلة متزايدة بين المحاولات', 'Increasing delay between attempts')],
        ['`maxExceptions`', '2', t('exceptions حقيقية قبل الاستسلام', 'Real exceptions before giving up')],
      ),
      code('php', `
        <?php
        // Throttle calls to an external pricing API used during import
        public function middleware(): array
        {
            return [
                new RateLimited('pricing-api'),
                (new ThrottlesExceptions(maxAttempts: 3, decaySeconds: 300))->backoff(1),
            ];
        }

        // AppServiceProvider::boot
        RateLimiter::for('pricing-api', fn (object $job) => Limit::perMinute(120));

        // Failed job hook on the chunk
        public function failed(?Throwable $e): void
        {
            Import::whereKey($this->importId)->increment('failed_rows', count($this->rows));
            report($e);
        }
      `, {
        notes: [
          [6, '`RateLimited` بيعمل release للـ job لو عدينا الحد بدل ما تفشل.', '`RateLimited` releases the job when over the limit instead of failing it.'],
          [7, '`ThrottlesExceptions`: لو الـ API الخارجي بيرمي errors، نهدى 5 دقايق بدل ما نضربه.', '`ThrottlesExceptions`: when the external API keeps erroring, back off five minutes instead of hammering it.'],
          [15, '`failed` بيتنادى مرة بعد آخر محاولة؛ الـ chunk كلها بتتحسب فاشلة.', '`failed` runs once after the last attempt; the whole chunk counts as failed.'],
        ],
      }),
      code('bash', `
        php artisan queue:failed                      # list failed jobs
        php artisan queue:retry 9b1c...               # retry one
        php artisan queue:retry --queue=imports       # retry all on a queue
        php artisan queue:retry-batch {batchId}       # retry failed jobs of a batch
        php artisan queue:prune-failed --hours=168    # keep a week
      `),
      mistake(
        "`retry_after` = 90 (الـ default) وعندك job بتاخد 3 دقايق. بعد 90 ثانية Redis بيعتبرها ضاعت ويسلمها لـ worker تاني، فتشتغل مرتين بالتوازي. اجعل `retry_after` دايما أكبر من أطول `timeout`.",
        '`retry_after` = 90 (the default) with a job that takes three minutes. After 90 seconds Redis assumes it was lost and hands it to another worker, so it runs twice concurrently. Always make `retry_after` longer than the longest `timeout`.',
      ),
    ]),
    sec('export', t('الـ Export بـ Chain', 'Export with a chain'), [
      p(
        "الـ export خطواته متتالية مش متوازية: اعمل الملف، اضغطه، ابعت اللينك. ده بالظبط `Bus::chain`: لو خطوة فشلت، اللي بعدها ماتتنفذش.",
        'Export steps are sequential, not parallel: build the file, compress it, send the link. That is exactly `Bus::chain`: if a step fails, the following ones never run.',
      ),
      code('php', `
        <?php
        Bus::chain([
            new BuildOrdersCsv($export),
            new CompressExport($export),
            new NotifyExportReady($export),
        ])->onQueue('exports')
          ->catch(fn (Throwable $e) => $export->update(['status' => 'failed']))
          ->dispatch();

        // BuildOrdersCsv::handle — stream rows straight to S3 without holding them in memory
        $tmp = fopen('php://temp', 'w+');
        fputcsv($tmp, ['number', 'date', 'total', 'status']);
        Order::where('merchant_id', $this->export->user_id)
            ->whereBetween('created_at', [$this->export->from, $this->export->to])
            ->lazyById(2000)
            ->each(fn (Order $o) => fputcsv($tmp, [$o->number, $o->created_at->toDateString(), $o->total_cents / 100, $o->status->value]));
        rewind($tmp);
        Storage::disk('s3')->writeStream($this->export->path, $tmp);
      `, {
        notes: [
          [7, '`catch` على الـ chain كلها.', '`catch` covers the whole chain.'],
          [15, '`lazyById` بيقرا 2000 row كل مرة بـ `WHERE id > ?` — أسرع وأأمن من `offset`.', '`lazyById` reads 2000 rows at a time with `WHERE id > ?` — faster and safer than `offset`.'],
          [18, '`writeStream` بيرفع من غير ما يحمل الملف كله كـ string.', '`writeStream` uploads without loading the whole file as a string.'],
        ],
      }),
    ]),
    sec('testing', t('الـ Testing', 'Testing'), [
      code('php', `
        <?php
        it('accepts an import and returns 202 with a location', function () {
            Storage::fake('s3');
            Bus::fake();
            $user = User::factory()->create();

            $this->actingAs($user)->postJson('/api/v1/imports', [
                'file' => UploadedFile::fake()->createWithContent('p.csv', "sku,name,price,quantity\\nA1,Shirt,199.5,10\\n"),
            ])->assertAccepted()->assertHeader('Location');

            Bus::assertDispatched(PrepareImport::class);
        });

        it('splits the file into a batch of chunks', function () {
            Storage::fake('s3');
            Bus::fake();
            $csv = "sku,name,price,quantity\\n".collect(range(1, 2500))->map(fn ($i) => "S{$i},Item {$i},10,5")->join("\\n");
            Storage::disk('s3')->put('imports/1/p.csv', $csv);
            $import = Import::factory()->create(['file_path' => 'imports/1/p.csv']);

            (new PrepareImport($import))->handle();

            Bus::assertBatched(fn (PendingBatch $batch) =>
                $batch->name === "import:{$import->id}" && $batch->jobs->count() === 3);
            expect($import->fresh()->total_rows)->toBe(2500);
        });

        it('upserts valid rows, records invalid ones, and is idempotent', function () {
            $import = Import::factory()->create();
            $job = new ImportChunk($import->id, ['sku', 'name', 'price', 'quantity'], [
                ['A1', 'Shirt', '199.50', '10'],
                ['A2', '', 'abc', '-1'],
            ], 2);

            $job->handle();
            $job->handle(); // simulate a retry

            expect(Product::count())->toBe(1)
                ->and(Product::first()->price_cents)->toBe(19950)
                ->and(DB::table('import_errors')->where('row_number', 3)->count())->toBe(1);
        });
      `, {
        notes: [
          [4, '`Bus::fake` بيسجل الـ dispatches من غير ما ينفذها.', '`Bus::fake` records dispatches without executing them.'],
          [9, '`assertAccepted` بتتأكد إن الرد 202.', '`assertAccepted` checks for 202.'],
          [24, '2500 row ÷ 1000 = 3 chunks في الـ batch.', '2500 rows ÷ 1000 = 3 chunks.'],
          [36, 'تنفيذ الـ job مرتين = اختبار مباشر للـ idempotency.', 'Running the job twice is a direct idempotency test.'],
          [40, 'السطر 3 في الملف (بعد الـ header) هو الـ row الغلط، ومتسجل مرة واحدة بس.', 'Line 3 of the file (after the header) is the bad row, recorded only once.'],
        ],
      }),
      tip(
        "`processed_rows` بعد الـ retry هيبقى 2 مش 1 في الـ test ده، لأن الـ increment مش idempotent. لو ده مهم، احسب الـ progress من `job_batches` أو خزن الـ chunks اللي خلصت في جدول بـ unique key.",
        'After the retry `processed_rows` will be 2, not 1, in this test because increments are not idempotent. If that matters, derive progress from `job_batches` or record completed chunks in a table with a unique key.',
      ),
    ]),
    sec('deployment', t('الـ Deployment بـ Horizon', 'Deployment with Horizon'), [
      code('php', `
        <?php
        // config/horizon.php
        'environments' => [
            'production' => [
                'supervisor-default' => [
                    'connection' => 'redis',
                    'queue' => ['high', 'default', 'notifications'],
                    'balance' => 'auto',
                    'minProcesses' => 2,
                    'maxProcesses' => 10,
                    'tries' => 3,
                    'timeout' => 60,
                ],
                'supervisor-imports' => [
                    'connection' => 'redis',
                    'queue' => ['imports', 'exports'],
                    'balance' => 'simple',
                    'maxProcesses' => 4,
                    'memory' => 512,
                    'timeout' => 310,
                ],
            ],
        ],
      `, {
        notes: [
          [8, '`auto` بيوزع الـ processes على الـ queues حسب الضغط.', '`auto` distributes processes across queues by load.'],
          [17, 'supervisor منفصل للشغل التقيل: الـ imports ماتعطلش الـ emails وماتاكلش كل الـ DB connections.', 'A separate supervisor for heavy work: imports never delay emails or exhaust DB connections.'],
          [20, 'أكبر من `$timeout` بتاع `PrepareImport` (300)، و `retry_after` في `config/queue.php` لازم يبقى أكبر منه.', 'Greater than `PrepareImport`\'s `$timeout` (300); `retry_after` in `config/queue.php` must exceed it.'],
        ],
      }),
      ol(
        ['`php artisan horizon` تحت Supervisor، و `php artisan horizon:terminate` في كل deploy.', 'Run `php artisan horizon` under Supervisor and `php artisan horizon:terminate` on every deploy.'],
        ['`Schedule::command(\'horizon:snapshot\')->everyFiveMinutes()` عشان الـ metrics.', '`Schedule::command(\'horizon:snapshot\')->everyFiveMinutes()` for metrics.'],
        ['امسح الـ batches القديمة: `Schedule::command(\'queue:prune-batches --hours=48 --unfinished=72\')->daily()`.', '`Schedule::command(\'queue:prune-batches --hours=48 --unfinished=72\')->daily()`.'],
        ['احمي `/horizon` بـ `Gate::define(\'viewHorizon\', ...)` في `HorizonServiceProvider`.', 'Protect `/horizon` with `Gate::define(\'viewHorizon\', ...)` in `HorizonServiceProvider`.'],
        ['تنبيهات Horizon على الـ wait time (`waits` في الـ config) — لو الـ imports queue استنت أكتر من 5 دقايق، زود workers.', 'Horizon wait-time alerts (`waits` in config) — if the imports queue waits over five minutes, add workers.'],
      ),
      best(
        "أي حاجة بتاخد أكتر من ثانية أو بتكلم خدمة خارجية: queue. وكل job لازم تبقى idempotent، صغيرة، ليها timeout، وبتعرف تتصرف لو اتنفذت مرتين.",
        'Anything that takes more than a second or calls an external service goes on a queue. Every job must be idempotent, small, time-limited, and safe to run twice.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الـ status code المناسب لـ endpoint بيبدأ import في الخلفية؟', 'Which status code fits an endpoint that starts a background import?'),
      options: ['200 OK', '201 Created', '202 Accepted', '204 No Content'],
      answer: 2,
      explanation: t('202 = الطلب اتقبل للمعالجة بس لسه ماخلصش؛ ومعاه `Location` للـ progress.', '202 means accepted for processing but not finished; paired with a `Location` for progress.'),
      difficulty: 'beginner',
    },
    {
      q: t('`retry_after` = 90 والـ job بتاخد 180 ثانية. إيه اللي هيحصل؟', '`retry_after` = 90 and a job takes 180 seconds. What happens?'),
      options: [t('هتفشل', 'It fails'), t('هتتسلم لـ worker تاني وتتنفذ مرتين بالتوازي', 'It is handed to another worker and runs twice concurrently'), t('ولا حاجة', 'Nothing')],
      answer: 1,
      explanation: t('الـ queue بتفترض إن الـ job ضاعت بعد `retry_after` وتعيد تسليمها.', 'The queue assumes the job was lost after `retry_after` and redelivers it.'),
      difficulty: 'advanced',
    },
    {
      q: t('إيه اللي بيخلي `ImportChunk` idempotent؟', 'What makes `ImportChunk` idempotent?'),
      options: [t('`$tries = 5`', '`$tries = 5`'), t('`upsert` على unique key `(merchant_id, sku)` ومسح الأخطاء القديمة لنفس الـ rows', '`upsert` on the unique `(merchant_id, sku)` and clearing old errors for the same rows'), t('`Batchable`', '`Batchable`')],
      answer: 1,
      explanation: t('تشغيلها مرتين بيوصل لنفس الحالة النهائية.', 'Running it twice yields the same final state.'),
      difficulty: 'intermediate',
    },
    {
      q: t('امتى تستخدم `Bus::chain` بدل `Bus::batch`؟', 'When do you use `Bus::chain` instead of `Bus::batch`?'),
      options: [t('لما الخطوات لازم تتنفذ بالترتيب وكل واحدة معتمدة على اللي قبلها', 'When steps must run in order, each depending on the previous'), t('لما عايز توازي', 'When you want parallelism'), t('مفيش فرق', 'No difference')],
      answer: 0,
      explanation: t('الـ batch للشغل المتوازي المستقل، والـ chain للخطوات المتتالية.', 'Batches are for independent parallel work; chains for sequential steps.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('إلغاء الـ import', 'Cancelling an import'),
      difficulty: 'intermediate',
      requirements: [
        t('`POST /imports/{import}/cancel` لصاحب الـ import بس', '`POST /imports/{import}/cancel` for the import owner only'),
        t('يلغي الـ batch والـ chunks اللي لسه ماشتغلتش تخرج من غير ما تكتب', 'Cancel the batch so chunks not yet run exit without writing'),
        t('الـ status تبقى `cancelled` و 409 لو الـ import خلص', 'Status becomes `cancelled`, and 409 if the import already finished'),
      ],
      solution: {
        lang: 'php',
        code: `<?php
public function cancel(Import $import): ImportResource
{
    Gate::authorize('update', $import);
    abort_unless(in_array($import->status, ['queued', 'running'], true), 409, 'Import already finished.');

    if ($import->batch_id) {
        Bus::findBatch($import->batch_id)?->cancel();
    }

    $import->update(['status' => 'cancelled', 'finished_at' => now()]);

    return new ImportResource($import);
}

// test
it('cancels a running import', function () {
    $import = Import::factory()->running()->create();
    $batch = Bus::batch([])->dispatch();
    $import->update(['batch_id' => $batch->id]);

    $this->actingAs($import->user)->postJson("/api/v1/imports/{$import->id}/cancel")->assertOk();

    expect(Bus::findBatch($batch->id)->cancelled())->toBeTrue()
        ->and($import->fresh()->status)->toBe('cancelled');
});`,
      },
      explanation: t('`cancel()` بيعلم الـ batch في `job_batches`، وكل `ImportChunk` بتتشيك على `$this->batch()->cancelled()` في أولها.', '`cancel()` flags the batch in `job_batches`, and each `ImportChunk` checks `$this->batch()->cancelled()` first.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تعمل import لملف CSV فيه مليون سطر في Laravel؟', 'How do you import a one-million-row CSV in Laravel?'),
      a: t(
        "أخزن الملف في S3 وأرد 202. job بتقرا الملف stream بـ `LazyCollection` وتقسمه chunks (1000 row) وتعمل `Bus::batch` (أو تضيف للـ batch تدريجيا). كل chunk بتعمل validation لكل row و `upsert` على unique key جوه transaction قصيرة، وتسجل الأخطاء بالسطر. progress من الـ batch، `WithoutOverlapping` لكل مستخدم، queue و supervisor منفصلين في Horizon، و `retry_after` أكبر من الـ timeout.",
        'Store the file in S3 and reply 202. A job streams the file with `LazyCollection`, splits it into 1000-row chunks and dispatches a `Bus::batch` (or adds to it incrementally). Each chunk validates rows and `upsert`s on a unique key inside a short transaction, logging errors per line. Progress comes from the batch, `WithoutOverlapping` per user, a separate queue and Horizon supervisor, and `retry_after` greater than the timeout.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('يعني إيه job idempotent وليه مهم؟', 'What is an idempotent job and why does it matter?'),
      a: t(
        "job لو اتنفذت مرة أو أكتر بتوصل لنفس النتيجة. الـ queues في Laravel (وأغلب الـ queues) at-least-once: الـ job ممكن تتكرر بعد crash أو timeout أو `retry_after`. فبستخدم upsert و unique keys و checks على الحالة (`if already processed, return`) بدل inserts و increments عمياني.",
        'A job that reaches the same result whether it runs once or several times. Laravel queues (like most queues) are at-least-once: a job may repeat after a crash, timeout or `retry_after`. So use upserts, unique keys and state checks (`if already processed, return`) instead of blind inserts and increments.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('job بتفشل بشكل متقطع بسبب API خارجي. هتعمل إيه؟', 'A job fails intermittently due to an external API. What do you do?'),
      a: t(
        "`backoff` متزايد، `ThrottlesExceptions` عشان أهدى لما الـ API واقع، `RateLimited` لو في حد للـ requests، `maxExceptions` عشان ماستنزفش المحاولات، `timeout` على الـ HTTP client، و `failed()` تسجل وتبلغ. وبعد الإصلاح `queue:retry`.",
        'Increasing `backoff`, `ThrottlesExceptions` to back off while the API is down, `RateLimited` if there is a request quota, `maxExceptions` to avoid burning attempts, a timeout on the HTTP client, and `failed()` to record and alert. After the fix, `queue:retry`.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['laravel-queues-jobs', 'laravel-project-file-uploads', 'laravel-project-notifications', 'laravel-performance', 'laravel-deployment'],
  realWorld: [
    t('Shopify و Salla بيعملوا import للمنتجات بنفس الطريقة: رفع، 202، progress bar، وتقرير بالأسطر الغلط في الآخر.', 'Shopify and Salla import products the same way: upload, 202, a progress bar and a report of bad rows at the end.'),
    t('Laravel Vapor و Laravel Cloud بيشغلوا نفس الـ jobs على SQS أو Redis بـ workers بتزيد وتقل أوتوماتيك.', 'Laravel Vapor and Laravel Cloud run the same jobs on SQS or Redis with autoscaling workers.'),
  ],
};

const lessons: Lesson[] = [lesson];
export default lessons;
