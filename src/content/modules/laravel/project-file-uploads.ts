import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مشاريع عملية', 'Projects');

const lesson: Lesson = {
  id: 'laravel-project-file-uploads',
  title: t('مشروع 5: نظام رفع ومعالجة الملفات (S3، thumbnails، signed URLs)', 'Project 5: A File Upload & Processing System (S3, thumbnails, signed URLs)'),
  summary: t(
    'نظام ملفات production-grade: رفع عادي للملفات الصغيرة و direct-to-S3 بـ presigned URLs للكبيرة، validation حقيقي للـ MIME، جدول attachments polymorphic، thumbnails في queue، quota لكل مستخدم، تحميل بـ temporary URLs، وتنضيف الملفات اليتيمة.',
    'A production-grade file system: regular uploads for small files and direct-to-S3 presigned uploads for large ones, real MIME validation, a polymorphic attachments table, queued thumbnails, per-user quotas, downloads via temporary URLs, and orphan cleanup.',
  ),
  difficulty: 'advanced',
  minutes: 23,
  group: G,
  prerequisites: ['laravel-notifications-mail-storage', 'laravel-queues-jobs', 'laravel-project-auth-api'],
  objectives: [
    t('تختار بين الرفع عبر السيرفر والرفع المباشر لـ S3', 'Choose between uploading through the server and uploading directly to S3'),
    t('تصمم جدول attachments polymorphic مع metadata و quota', 'Design a polymorphic attachments table with metadata and quotas'),
    t('تعالج الصور في background job وتخدم الملفات الخاصة بأمان', 'Process images in a background job and serve private files securely'),
    t('تختبر الرفع بـ `Storage::fake` و `UploadedFile::fake`', 'Test uploads with `Storage::fake` and `UploadedFile::fake`'),
  ],
  sections: [
    sec('requirements', t('الـ Requirements والقرارات', 'Requirements and decisions'), [
      p(
        "منصة توظيف: المتقدم بيرفع صورة شخصية (لحد 5MB) و CV PDF (لحد 10MB) و فيديو تعريفي (لحد 500MB). الشركات تشوف ملفات المتقدمين لوظايفها بس. كل مستخدم ليه 1GB.",
        'A hiring platform: applicants upload a profile photo (up to 5MB), a PDF CV (up to 10MB) and an intro video (up to 500MB). Companies see only the files of applicants to their own jobs. Each user has 1GB.',
      ),
      table(
        [t('الطريقة', 'Approach'), t('مناسبة لـ', 'Good for'), t('العيب', 'Drawback')],
        [t('Multipart للـ API', 'Multipart to the API'), t('ملفات صغيرة، validation سهل', 'Small files, easy validation'), t('الملف بيعدي على PHP-FPM ويحجز worker طول الرفع', 'The file passes through PHP-FPM and occupies a worker for the whole upload')],
        [t('Presigned URL لـ S3', 'Presigned URL to S3'), t('ملفات كبيرة (فيديو)', 'Large files (video)'), t('الـ validation بيحصل بعد الرفع', 'Validation happens after upload')],
      ),
      p(
        "القرار: الصور والـ CV عبر الـ API (صغيرة ومحتاجين validation فوري)، والفيديو direct-to-S3 بـ presigned URL عشان 500MB مايعدوش على السيرفر بتاعنا. ده نفس الـ tradeoff اللي في [[api-design|API Design module]].",
        'Decision: photos and CVs go through the API (small, immediate validation), the video goes direct-to-S3 with a presigned URL so 500MB never crosses our servers. The same tradeoff appears in the [[api-design|API Design module]].',
      ),
    ]),
    sec('db-design', t('تصميم الـ Database', 'Database design'), [
      diagram(`
        erDiagram
          USERS ||--o{ ATTACHMENTS : uploads
          APPLICATIONS ||--o{ ATTACHMENTS : "attachable (morph)"
          USERS ||--o{ ATTACHMENTS : "attachable avatar (morph)"
          ATTACHMENTS ||--o{ ATTACHMENT_VARIANTS : "has thumbnails"
          ATTACHMENTS {
            ulid id PK
            bigint user_id FK
            string attachable_type
            bigint attachable_id
            string collection
            string disk
            string path UK
            string original_name
            string mime_type
            bigint size_bytes
            string status
            string checksum_sha256
            json meta
          }
          ATTACHMENT_VARIANTS {
            bigint id PK
            ulid attachment_id FK
            string name
            string path
            int width
            int height
          }
      `),
      ul(
        ['**ULID كـ id**: مش بيتخمن زي `1, 2, 3` فمحدش يقدر يلف على ملفات الناس، وبيتعمله sort بالوقت.', '**ULID id**: not guessable like `1, 2, 3`, so nobody can iterate over files, and it sorts by time.'],
        ['**polymorphic `attachable`**: نفس الجدول للـ avatar والـ CV والـ video ولأي model بعدين.', '**Polymorphic `attachable`**: one table for avatar, CV, video and any future model.'],
        ['**`status`**: `pending` (لسه بيترفع) → `processing` → `ready` أو `rejected`.', '**`status`**: `pending` (uploading) → `processing` → `ready` or `rejected`.'],
        ['**`original_name`** للعرض بس؛ الـ `path` بيتولد من السيرفر.', '**`original_name`** is for display only; the `path` is generated server-side.'],
      ),
      code('php', `
        <?php
        Schema::create('attachments', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->nullableMorphs('attachable');
            $table->string('collection', 30);
            $table->string('disk', 20)->default('s3');
            $table->string('path')->unique();
            $table->string('original_name');
            $table->string('mime_type', 100)->nullable();
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->string('status', 20)->default('pending')->index();
            $table->char('checksum_sha256', 64)->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();
        });
      `, {
        notes: [
          [5, '`nullableMorphs`: الفيديو بيترفع قبل ما الـ application تتعمل، وبيتربط بعدين.', '`nullableMorphs`: a video may be uploaded before the application exists and attached later.'],
          [13, 'الـ checksum بيكشف الملفات المكررة ويتأكد من سلامة الملف.', 'The checksum detects duplicates and verifies integrity.'],
        ],
      }),
    ]),
    sec('models', t('الـ Model والعلاقات', 'Model and relationships'), [
      code('php', `
        <?php
        namespace App\\Models;

        use Illuminate\\Database\\Eloquent\\Concerns\\HasUlids;

        class Attachment extends Model
        {
            use HasUlids;

            protected $guarded = ['id', 'status', 'path', 'disk'];

            protected function casts(): array
            {
                return ['meta' => 'array', 'size_bytes' => 'integer'];
            }

            public function attachable(): MorphTo { return $this->morphTo(); }
            public function owner(): BelongsTo { return $this->belongsTo(User::class, 'user_id'); }
            public function variants(): HasMany { return $this->hasMany(AttachmentVariant::class); }

            public function temporaryUrl(int $minutes = 5): string
            {
                return Storage::disk($this->disk)->temporaryUrl($this->path, now()->addMinutes($minutes), [
                    'ResponseContentDisposition' => 'attachment; filename="'.addslashes($this->original_name).'"',
                ]);
            }
        }

        trait HasAttachments
        {
            public function attachments(): MorphMany
            {
                return $this->morphMany(Attachment::class, 'attachable');
            }
        }

        // User:  public function storageUsedBytes(): int
        //        { return (int) Attachment::where('user_id', $this->id)->sum('size_bytes'); }
      `, {
        notes: [
          [8, '`HasUlids` بيولد ULID تلقائي عند الإنشاء.', '`HasUlids` generates a ULID automatically on create.'],
          [10, 'الـ path والـ disk والـ status بيتحددوا من السيرفر بس.', 'Path, disk and status are set by the server only.'],
          [23, 'لينك صالح 5 دقايق بس، والـ bucket نفسه private.', 'A link valid for five minutes; the bucket itself is private.'],
          [24, '`attachment` بيجبر التحميل بدل الفتح في الـ browser — حماية من HTML/SVG فيه scripts.', '`attachment` forces download instead of rendering — protection against HTML/SVG with scripts.'],
        ],
      }),
    ]),
    sec('upload-flow', t('الرفع عبر الـ API: Validation و Service', 'Uploading via the API: validation and service'), [
      code('php', `
        <?php
        class StoreAttachmentRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'collection' => ['required', Rule::in(['avatar', 'cv'])],
                    'file' => ['required', 'file', ...match ($this->input('collection')) {
                        'avatar' => [File::image()->max(5 * 1024)->dimensions(Rule::dimensions()->minWidth(200)->maxWidth(6000))],
                        'cv' => [File::types(['pdf'])->max(10 * 1024)],
                        default => [],
                    }],
                ];
            }

            public function after(): array
            {
                return [function (Validator $v) {
                    $file = $this->file('file');
                    if ($file && $this->user()->storageUsedBytes() + $file->getSize() > 1024 ** 3) {
                        $v->errors()->add('file', 'Storage quota (1GB) exceeded.');
                    }
                }];
            }
        }
      `, {
        notes: [
          [8, 'قواعد مختلفة لكل collection في request واحد.', 'Different rules per collection in one request.'],
          [9, '`File::image()` بيفحص الـ MIME الحقيقي من محتوى الملف (finfo) مش الامتداد. `max` بالـ KB.', '`File::image()` checks the real MIME from file contents (finfo), not the extension. `max` is in KB.'],
          [10, '`types([\'pdf\'])` كمان بيعتمد على الـ content sniffing.', '`types([\'pdf\'])` also relies on content sniffing.'],
          [20, 'الـ quota في `after()` لأنها محتاجة الـ user والـ DB.', 'The quota lives in `after()` because it needs the user and the DB.'],
        ],
      }),
      code('php', `
        <?php
        namespace App\\Services;

        class AttachmentService
        {
            public function store(User $user, UploadedFile $file, string $collection): Attachment
            {
                $disk = 's3';
                $path = sprintf('users/%d/%s/%s.%s', $user->id, $collection, Str::ulid(), $file->extension());

                Storage::disk($disk)->putFileAs(dirname($path), $file, basename($path), [
                    'visibility' => 'private',
                    'ContentType' => $file->getMimeType(),
                ]);

                $attachment = new Attachment([
                    'collection' => $collection,
                    'original_name' => Str::limit($file->getClientOriginalName(), 200, ''),
                    'mime_type' => $file->getMimeType(),
                    'size_bytes' => $file->getSize(),
                    'checksum_sha256' => hash_file('sha256', $file->getRealPath()),
                ]);
                $attachment->forceFill(['disk' => $disk, 'path' => $path, 'status' => 'processing']);
                $attachment->owner()->associate($user);

                if ($collection === 'avatar') {
                    $attachment->attachable()->associate($user);
                    $user->attachments()->where('collection', 'avatar')->each(fn ($old) => DeleteAttachment::dispatch($old->id));
                }

                $attachment->save();

                ProcessAttachment::dispatch($attachment->id)->afterCommit();

                return $attachment;
            }
        }
      `, {
        notes: [
          [9, 'الاسم من السيرفر (ULID) والامتداد من الـ MIME الحقيقي (`extension()`)، مش من اسم الملف اللي العميل بعته.', 'The name comes from the server (ULID) and the extension from the real MIME (`extension()`), not the client filename.'],
          [12, 'private: مفيش URL عام للملف أبدا.', 'Private: the file never gets a public URL.'],
          [18, 'الاسم الأصلي للعرض بس، ومقصوص.', 'The original name is for display only, and truncated.'],
          [28, 'الـ avatar القديم بيتمسح في الـ background.', 'The previous avatar is deleted in the background.'],
          [33, '`afterCommit` عشان الـ job ماتشتغلش قبل ما الـ row يتحفظ لو في transaction.', '`afterCommit` so the job never runs before the row is committed when inside a transaction.'],
        ],
      }),
      warn(
        "متخليش السيرفر يعتمد على امتداد الملف (`.jpg`) ولا على الـ `Content-Type` اللي العميل باعته — الاتنين بيتزوروا بسهولة. Laravel بيستخدم `finfo` على المحتوى في `mimes`/`File::types`/`image`.",
        'Never trust the file extension (`.jpg`) or the client-sent `Content-Type` — both are trivially forged. Laravel uses `finfo` on the contents for `mimes`/`File::types`/`image`.',
      ),
    ]),
    sec('direct-upload', t('الرفع المباشر لـ S3 للملفات الكبيرة', 'Direct-to-S3 uploads for large files'), [
      diagram(`
        sequenceDiagram
          participant C as Client
          participant API as Laravel API
          participant S3 as S3 bucket
          participant Q as Queue worker
          C->>API: POST /uploads/initiate name, size, mime
          API->>API: validate size and quota, create pending attachment
          API-->>C: presigned PUT URL valid 15 min + attachment id
          C->>S3: PUT file bytes directly
          C->>API: POST /uploads/{id}/complete
          API->>S3: HEAD object - real size and type
          API->>Q: ProcessAttachment
          Q->>S3: download, inspect, transcode
          Q->>API: status ready or rejected
      `),
      code('php', `
        <?php
        class DirectUploadController extends Controller
        {
            public function initiate(InitiateUploadRequest $request): JsonResponse
            {
                $path = sprintf('users/%d/video/%s.mp4', $request->user()->id, Str::ulid());

                $attachment = new Attachment($request->safe()->only('original_name') + ['collection' => 'video']);
                $attachment->forceFill(['disk' => 's3', 'path' => $path, 'status' => 'pending']);
                $attachment->owner()->associate($request->user())->save();

                ['url' => $url, 'headers' => $headers] = Storage::disk('s3')->temporaryUploadUrl(
                    $path, now()->addMinutes(15), ['ContentType' => 'video/mp4'],
                );

                return response()->json(['id' => $attachment->id, 'url' => $url, 'headers' => $headers], 201);
            }

            public function complete(Attachment $attachment): AttachmentResource
            {
                Gate::authorize('update', $attachment);
                abort_unless($attachment->status === 'pending', 409);

                $disk = Storage::disk('s3');
                abort_unless($disk->exists($attachment->path), 422, 'Upload not found.');

                $size = $disk->size($attachment->path);
                if ($size > 500 * 1024 * 1024) {
                    $disk->delete($attachment->path);
                    $attachment->forceFill(['status' => 'rejected'])->save();
                    abort(422, 'File too large.');
                }

                $attachment->forceFill(['size_bytes' => $size, 'status' => 'processing'])->save();
                ProcessAttachment::dispatch($attachment->id);

                return new AttachmentResource($attachment);
            }
        }
      `, {
        notes: [
          [12, '`temporaryUploadUrl` بيرجع URL و headers لازم العميل يبعتهم مع الـ PUT.', '`temporaryUploadUrl` returns a URL and headers the client must send with the PUT.'],
          [13, 'الـ `ContentType` جزء من التوقيع: العميل مايقدرش يرفع نوع تاني.', '`ContentType` is part of the signature: the client cannot upload another type.'],
          [27, 'مانثقش في الـ size اللي العميل قاله في `initiate`؛ بنسأل S3 عن الحجم الحقيقي.', 'We do not trust the size claimed at `initiate`; we ask S3 for the real size.'],
        ],
      }),
      tip(
        "الـ bucket محتاج CORS policy تسمح بـ `PUT` من domain الـ frontend. ولو العميل ماعملش `complete`، الـ attachment هيفضل `pending` — scheduled command بيمسح أي `pending` أقدم من ساعة من الـ DB و S3.",
        'The bucket needs a CORS policy allowing `PUT` from the frontend domain. If the client never calls `complete`, the attachment stays `pending` — a scheduled command deletes any `pending` older than an hour from the DB and S3.',
      ),
    ]),
    sec('processing', t('المعالجة في الـ Background', 'Background processing'), [
      code('php', `
        <?php
        namespace App\\Jobs;

        use Intervention\\Image\\Laravel\\Facades\\Image;

        class ProcessAttachment implements ShouldQueue
        {
            use Queueable;

            public int $tries = 3;
            public int $timeout = 300;
            public array $backoff = [10, 60, 300];

            public function __construct(public string $attachmentId)
            {
                $this->onQueue('media');
            }

            public function handle(): void
            {
                $attachment = Attachment::find($this->attachmentId);
                if (! $attachment || $attachment->status === 'ready') {
                    return;
                }

                if ($attachment->collection === 'avatar') {
                    $original = Storage::disk($attachment->disk)->get($attachment->path);

                    foreach (['thumb' => 150, 'medium' => 600] as $name => $width) {
                        $image = Image::read($original)->scaleDown(width: $width)->toWebp(80);
                        $variantPath = preg_replace('/\\.\\w+$/', "-{$name}.webp", $attachment->path);
                        Storage::disk($attachment->disk)->put($variantPath, (string) $image, 'private');

                        $attachment->variants()->updateOrCreate(['name' => $name], [
                            'path' => $variantPath, 'width' => $image->width(), 'height' => $image->height(),
                        ]);
                    }
                }

                $attachment->forceFill(['status' => 'ready'])->save();
                $attachment->owner->notify(new AttachmentReady($attachment));
            }

            public function failed(\\Throwable $e): void
            {
                Attachment::whereKey($this->attachmentId)->update(['status' => 'rejected']);
            }
        }
      `, {
        notes: [
          [12, 'backoff متزايد: لو S3 عنده مشكلة مؤقتة مانضربهوش تاني فورا.', 'Increasing backoff: do not hammer S3 again immediately on a transient error.'],
          [16, 'queue منفصلة `media` بـ workers ليهم memory أكبر، مايعطلوش الـ emails.', 'A separate `media` queue with higher-memory workers that never delays emails.'],
          [22, 'idempotent: لو الـ job اتكررت أو الملف اتمسح، تخرج بهدوء.', 'Idempotent: if the job repeats or the file was deleted, exit quietly.'],
          [30, 'Intervention Image v3: `scaleDown` مابيكبرش الصور الصغيرة، و WebP أصغر بكتير.', 'Intervention Image v3: `scaleDown` never upscales small images, and WebP is much smaller.'],
          [31, 'الـ variant بنفس اسم الأصل + `-thumb.webp` عشان نلاقيها ونمسحها بسهولة.', 'The variant reuses the original name + `-thumb.webp` so it is easy to find and delete.'],
          [44, '`failed` بيتنادى بعد ما الـ tries تخلص.', '`failed` runs after the tries are exhausted.'],
        ],
      }),
      p(
        "إعادة رسم الصورة (decode → resize → encode) كمان بتشيل أي payload مخبي في الـ metadata أو بعد نهاية الصورة، وبتشيل EXIF (فيه GPS location للمستخدم!). للفيديو، نفس الـ job بتنادي FFmpeg أو خدمة زي AWS MediaConvert.",
        'Re-encoding the image (decode → resize → encode) also strips any payload hidden in metadata or after the image end, and removes EXIF (which can include the user\'s GPS location!). For video, the same job calls FFmpeg or a service like AWS MediaConvert.',
      ),
    ]),
    sec('security', t('التحميل والأمان', 'Downloads and security'), [
      code('php', `
        <?php
        class AttachmentPolicy
        {
            public function view(User $user, Attachment $attachment): bool
            {
                if ($attachment->user_id === $user->id) {
                    return true;
                }

                return $attachment->attachable instanceof Application
                    && $user->company_id !== null
                    && $attachment->attachable->job->company_id === $user->company_id;
            }

            public function update(User $user, Attachment $attachment): bool
            {
                return $attachment->user_id === $user->id;
            }
        }

        // AttachmentController::download
        public function download(Attachment $attachment): RedirectResponse
        {
            Gate::authorize('view', $attachment);
            abort_unless($attachment->status === 'ready', 409);

            return redirect()->away($attachment->temporaryUrl(minutes: 2));
        }
      `, {
        notes: [
          [10, 'الشركة تشوف ملفات المتقدمين لوظايفها هي بس.', 'A company sees only files of applicants to its own jobs.'],
          [27, 'redirect لـ signed URL قصير: الـ bytes مابتعديش على السيرفر بتاعنا.', 'Redirect to a short-lived signed URL: the bytes never pass through our server.'],
        ],
      }),
      table(
        [t('الخطر', 'Threat'), t('الحماية', 'Mitigation')],
        [t('رفع PHP/HTML متنكر', 'Disguised PHP/HTML upload'), t('MIME sniffing + اسم من السيرفر + bucket مفيهوش execution', 'MIME sniffing + server-generated name + a bucket that never executes code')],
        ['Path traversal (`../../.env`)', t('عمرك ما تستخدم اسم العميل في الـ path', 'Never use the client name in the path')],
        [t('تخمين اللينكات', 'Guessing links'), t('ULID + private bucket + signed URLs قصيرة', 'ULID + private bucket + short signed URLs')],
        [t('Stored XSS بـ SVG', 'Stored XSS via SVG'), t('رفض SVG أو `Content-Disposition: attachment`', 'Reject SVG or force `Content-Disposition: attachment`')],
        ['DoS', t('حدود الحجم في Nginx و PHP و Laravel + quota + throttle', 'Size limits in Nginx, PHP and Laravel + quota + throttle')],
        [t('تسريب الموقع', 'Location leak'), t('إعادة encode بتشيل EXIF', 'Re-encoding strips EXIF')],
      ),
      mistake(
        "تخزين الـ uploads في `public/uploads` مع `$file->getClientOriginalName()`. ملف اسمه `shell.php` هيبقى قابل للتنفيذ على `https://site.com/uploads/shell.php`.",
        'Storing uploads in `public/uploads` using `$file->getClientOriginalName()`. A file named `shell.php` becomes executable at `https://site.com/uploads/shell.php`.',
      ),
    ]),
    sec('testing', t('الـ Testing', 'Testing'), [
      code('php', `
        <?php
        use Illuminate\\Http\\UploadedFile;

        beforeEach(function () {
            Storage::fake('s3');
            Queue::fake();
        });

        it('stores an avatar privately and queues processing', function () {
            $user = User::factory()->create();

            $response = $this->actingAs($user)->postJson('/api/v1/attachments', [
                'collection' => 'avatar',
                'file' => UploadedFile::fake()->image('me.jpg', 800, 800)->size(300),
            ])->assertCreated();

            $attachment = Attachment::findOrFail($response->json('data.id'));
            Storage::disk('s3')->assertExists($attachment->path);
            expect($attachment->path)->not->toContain('me.jpg');
            Queue::assertPushedOn('media', ProcessAttachment::class);
        });

        it('rejects a PHP file renamed to .jpg', function () {
            $fake = UploadedFile::fake()->createWithContent('evil.jpg', '<?php system($_GET["c"]);');

            $this->actingAs(User::factory()->create())->postJson('/api/v1/attachments', [
                'collection' => 'avatar', 'file' => $fake,
            ])->assertUnprocessable()->assertJsonValidationErrors('file');
        });

        it('enforces the storage quota', function () {
            $user = User::factory()->create();
            Attachment::factory()->for($user, 'owner')->create(['size_bytes' => 1024 ** 3 - 100]);

            $this->actingAs($user)->postJson('/api/v1/attachments', [
                'collection' => 'cv', 'file' => UploadedFile::fake()->create('cv.pdf', 50, 'application/pdf'),
            ])->assertUnprocessable();
        });

        it('hides applicant files from other companies', function () {
            $cv = Attachment::factory()->forApplication()->create(['status' => 'ready']);
            $stranger = User::factory()->forCompany()->create();

            $this->actingAs($stranger)->getJson("/api/v1/attachments/{$cv->id}/download")->assertForbidden();
        });
      `, {
        notes: [
          [5, '`Storage::fake` بيعمل disk مؤقت محلي؛ مفيش S3 حقيقي في الـ tests.', '`Storage::fake` creates a temporary local disk; no real S3 in tests.'],
          [14, '`fake()->image()` بيعمل صورة حقيقية بـ GD عشان الـ dimensions validation يشتغل.', '`fake()->image()` generates a real image with GD so dimension validation works.'],
          [19, 'نتأكد إن اسم العميل مش داخل في الـ path.', 'Assert the client filename is not part of the path.'],
          [24, 'ملف محتواه PHP باسم `.jpg`: الـ MIME sniffing هيرفضه.', 'A file containing PHP named `.jpg`: MIME sniffing rejects it.'],
        ],
      }),
    ]),
    sec('deployment', t('الـ Deployment', 'Deployment'), [
      code('nginx', `
        # nginx: allow 12MB through the API; videos go straight to S3
        client_max_body_size 12m;
      `),
      code('ini', `
        ; php.ini
        upload_max_filesize = 12M
        post_max_size = 13M
        memory_limit = 256M   ; image workers may need more: run them with -d memory_limit=512M
      `),
      ol(
        ['bucket private + Block Public Access، و IAM user للـ app عنده `s3:PutObject/GetObject/DeleteObject` على الـ prefix بتاعه بس.', 'A private bucket with Block Public Access, and an IAM user for the app limited to `s3:PutObject/GetObject/DeleteObject` on its prefix.'],
        ['CORS على الـ bucket لـ `PUT` من الـ frontend origin.', 'Bucket CORS allowing `PUT` from the frontend origin.'],
        ['Workers منفصلة: `queue:work --queue=media --memory=512 --timeout=320` (الـ timeout أكبر من `$timeout` بتاع الـ job).', 'Separate workers: `queue:work --queue=media --memory=512 --timeout=320` (longer than the job\'s `$timeout`).'],
        ['S3 lifecycle rule تمسح `pending` uploads الناقصة (multipart) بعد يوم.', 'An S3 lifecycle rule that removes incomplete (multipart) uploads after a day.'],
        ['CDN (CloudFront) بـ signed cookies لو عايز تخدم الصور الخاصة بسرعة.', 'A CDN (CloudFront) with signed cookies if you need fast delivery of private images.'],
      ),
      best(
        "اعتبر كل ملف مرفوع عدائي لحد ما يثبت العكس: validate المحتوى، ولّد الاسم بنفسك، خزنه private، عالجه في الـ background، وقدمه بـ signed URL قصير.",
        'Treat every uploaded file as hostile until proven otherwise: validate the content, generate the name yourself, store it privately, process it in the background and serve it via a short signed URL.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الفيديو 500MB بيترفع direct-to-S3؟', 'Why does the 500MB video upload go direct-to-S3?'),
      options: [t('S3 أرخص', 'S3 is cheaper'), t('عشان مايحجزش PHP-FPM worker طول الرفع ومايعديش على السيرفر', 'So it does not occupy a PHP-FPM worker for the whole upload or pass through the server'), t('Laravel مايقدرش يرفع ملفات كبيرة', 'Laravel cannot upload large files')],
      answer: 1,
      explanation: t('شوية مستخدمين على نت بطيء يقدروا يحجزوا كل الـ workers.', 'A few users on slow connections could tie up every worker.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`File::image()` بيعرف نوع الملف إزاي؟', 'How does `File::image()` determine the file type?'),
      options: [t('الامتداد', 'The extension'), t('الـ Content-Type من العميل', 'The client Content-Type'), t('فحص المحتوى (finfo / magic bytes)', 'Inspecting the contents (finfo / magic bytes)')],
      answer: 2,
      explanation: t('الامتداد والـ header الاتنين بيتزوروا؛ المحتوى هو الحقيقة.', 'Extension and header are both forgeable; the content is the truth.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `ProcessAttachment::dispatch(...)->afterCommit()`؟', 'Why `ProcessAttachment::dispatch(...)->afterCommit()`?'),
      options: [t('أسرع', 'Faster'), t('عشان الـ worker مايشتغلش على row لسه ماتعملهاش commit', 'So the worker never runs on a row that is not committed yet'), t('للـ retries', 'For retries')],
      answer: 1,
      explanation: t('الـ worker ممكن يلتقط الـ job في milliseconds، قبل الـ commit، فمايلاقيش الـ attachment.', 'A worker may pick up the job within milliseconds, before commit, and not find the attachment.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('تنضيف الملفات اليتيمة', 'Orphan cleanup'),
      difficulty: 'intermediate',
      requirements: [
        t('Artisan command `attachments:prune` يمسح الـ `pending` الأقدم من ساعة والـ `rejected` الأقدم من يوم', 'An `attachments:prune` Artisan command deleting `pending` older than an hour and `rejected` older than a day'),
        t('يمسح الملف والـ variants من S3 قبل الـ row', 'Delete the file and variants from S3 before the row'),
        t('يتشغل كل ساعة على server واحد', 'Run hourly on one server'),
      ],
      solution: {
        lang: 'php',
        code: `<?php
// app/Console/Commands/PruneAttachments.php
class PruneAttachments extends Command
{
    protected $signature = 'attachments:prune';

    public function handle(): int
    {
        Attachment::query()
            ->where(fn ($q) => $q
                ->where(fn ($q) => $q->where('status', 'pending')->where('created_at', '<', now()->subHour()))
                ->orWhere(fn ($q) => $q->where('status', 'rejected')->where('created_at', '<', now()->subDay())))
            ->with('variants')
            ->chunkById(200, function ($batch) {
                foreach ($batch as $attachment) {
                    $disk = Storage::disk($attachment->disk);
                    $disk->delete([$attachment->path, ...$attachment->variants->pluck('path')]);
                    $attachment->delete();
                }
            });

        return self::SUCCESS;
    }
}

// routes/console.php
Schedule::command('attachments:prune')->hourly()->onOneServer();`,
      },
      explanation: t('`chunkById` آمن مع المسح أثناء اللف، والملفات بتتمسح قبل الـ row عشان مايبقاش في ملف من غير سجل.', '`chunkById` is safe while deleting during iteration, and files go before the row so no file is left without a record.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تأمن file upload endpoint في Laravel؟', 'How do you secure a file upload endpoint in Laravel?'),
      a: t(
        "validation على المحتوى (`File::image()`/`types`) وحجم، اسم بيولده السيرفر، تخزين private بره الـ web root أو في S3 private، quota و throttle، إعادة encode للصور، `Content-Disposition: attachment` عند التحميل، و authorization بـ policy قبل أي signed URL.",
        'Content-based validation (`File::image()`/`types`) and size limits, server-generated names, private storage outside the web root or in private S3, quotas and throttling, re-encoding images, `Content-Disposition: attachment` on download, and policy authorization before issuing any signed URL.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Presigned upload: إزاي تتأكد إن العميل رفع اللي قال عليه؟', 'Presigned upload: how do you verify the client uploaded what it claimed?'),
      a: t(
        "الـ ContentType جزء من التوقيع، وبعد الـ `complete` بعمل HEAD على الـ object عشان الحجم الحقيقي، والـ job بتنزل الملف وتفحص الـ magic bytes و تعمل transcode. أي حاجة مش مطابقة تتعلم `rejected` وتتمسح. وفي lifecycle rule بتمسح اللي ماكملش.",
        'ContentType is part of the signature; after `complete` I HEAD the object for the real size, and the job downloads the file, checks magic bytes and transcodes it. Anything that does not match is marked `rejected` and deleted. A lifecycle rule removes incomplete uploads.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['laravel-notifications-mail-storage', 'laravel-queues-jobs', 'laravel-security', 'laravel-project-background-jobs', 'api-design'],
  realWorld: [
    t('LinkedIn و Wuzzuf بيعملوا نفس الفكرة: CVs private والشركة تشوف ملفات المتقدمين لوظايفها بس.', 'LinkedIn and job boards follow the same idea: private CVs that companies see only for their own postings.'),
    t('spatie/laravel-medialibrary بتقدم نفس الـ attachments + conversions جاهزة لو مش عايز تبنيها بنفسك.', 'spatie/laravel-medialibrary provides the same attachments + conversions out of the box if you would rather not build them.'),
  ],
};

const lessons: Lesson[] = [lesson];
export default lessons;
