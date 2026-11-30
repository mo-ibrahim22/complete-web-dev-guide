import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-file-uploads',
  title: t('رفع الملفات من الـ Frontend للـ API', 'File Uploads from Frontend to API'),
  summary: t(
    'تصميم الـ upload من الأول للآخر: `multipart/form-data` مقابل presigned URLs، الـ progress bar، الإلغاء، الـ validation على الناحيتين، الملفات الكبيرة (multipart/resumable)، والأمان.',
    'End-to-end upload design: `multipart/form-data` vs presigned URLs, progress bars, cancellation, validation on both sides, large files (multipart/resumable) and security.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('ربط الـ Frontend بالـ Backend', 'Frontend Integration'),
  prerequisites: ['api-design-fetch-axios-httpclient'],
  objectives: [
    t('تفهم إزاي `multipart/form-data` بيتبعت على السلك', 'Understand how `multipart/form-data` travels on the wire'),
    t('ترفع ملف مع progress و cancel من React و Angular', 'Upload a file with progress and cancellation from React and Angular'),
    t('تصمم upload مباشر لـ S3 بـ presigned URL', 'Design a direct-to-S3 upload with a presigned URL'),
    t('تأمن الـ upload (حجم، نوع، اسم، تخزين)', 'Secure uploads (size, type, name, storage)'),
  ],
  sections: [
    sec('wire', t('الـ multipart على السلك', 'Multipart on the wire'), [
      p(
        "JSON مش مناسب للملفات (لازم base64 = حجم أكبر بـ 33%). الطريقة القياسية هي `multipart/form-data`: الـ body مقسوم لأجزاء بينهم **boundary**، كل جزء ليه headers خاصة بيه (اسم الحقل، اسم الملف، النوع).",
        "JSON is unsuitable for files (base64 inflates size by 33%). The standard is `multipart/form-data`: the body is split into parts separated by a **boundary**, each with its own headers (field name, filename, type).",
      ),
      code('http', `
        POST /v1/products/42/images HTTP/1.1
        Content-Type: multipart/form-data; boundary=----WebKitFormBoundaryX1

        ------WebKitFormBoundaryX1
        Content-Disposition: form-data; name="alt"

        Red sneakers, side view
        ------WebKitFormBoundaryX1
        Content-Disposition: form-data; name="image"; filename="shoe.webp"
        Content-Type: image/webp

        <binary bytes>
        ------WebKitFormBoundaryX1--
      `, {
        notes: [
          ['2', 'المتصفح هو اللي بيولد الـ boundary — عشان كده **متحطش `Content-Type` بإيدك**.', 'The browser generates the boundary — so **never set `Content-Type` yourself**.'],
          ['10', 'الـ `Content-Type` هنا جاي من العميل ومش موثوق؛ السيرفر لازم يتأكد من الـ magic bytes.', 'This `Content-Type` is client-supplied and untrusted; the server must check magic bytes.'],
        ],
      }),
    ]),
    sec('client', t('من الـ frontend: progress و cancel', 'From the frontend: progress and cancel'), [
      code('tsx', `
        function ImageUploader({ productId }: { productId: string }) {
          const [progress, setProgress] = useState(0);
          const ctrl = useRef<AbortController>();
          const qc = useQueryClient();

          const upload = useMutation({
            mutationFn: async (file: File) => {
              if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Only JPEG, PNG or WebP');
              if (file.size > 5 * 1024 * 1024) throw new Error('Max 5 MB');
              const form = new FormData();
              form.append('image', file);
              form.append('alt', file.name);
              ctrl.current = new AbortController();
              const { data } = await api.post('/products/' + productId + '/images', form, {
                signal: ctrl.current.signal,
                onUploadProgress: (e) => setProgress(Math.round((e.loaded / (e.total ?? file.size)) * 100)),
              });
              return data;
            },
            onSuccess: () => qc.invalidateQueries({ queryKey: ['products', 'detail', productId] }),
          });

          return (
            <div>
              <input type="file" accept="image/jpeg,image/png,image/webp"
                     onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])} />
              {upload.isPending && (
                <>
                  <progress value={progress} max={100} /> {progress}%
                  <button onClick={() => ctrl.current?.abort()}>Cancel</button>
                </>
              )}
              {upload.isError && <p role="alert">{toUserMessage(upload.error)}</p>}
            </div>
          );
        }
      `, {
        title: t('React + Axios', 'React + Axios'),
        notes: [
          ['8-9', 'الـ validation في الـ client لـ UX بس (رسالة فورية) — السيرفر لازم يعيدها.', 'Client validation is for UX only (instant feedback) — the server must repeat it.'],
          ['10-12', '`FormData` بيبني الـ multipart، ومن غير `Content-Type` header.', '`FormData` builds the multipart body — with no `Content-Type` header.'],
          ['16', 'Axios بيدي upload progress (XHR تحت). fetch مابيديش upload progress لحد دلوقتي.', 'Axios provides upload progress (XHR underneath). fetch still offers no upload progress.'],
        ],
      }),
      code('typescript', `
        upload(file: File): Observable<number | ProductImage> {
          const form = new FormData();
          form.append('image', file);
          return this.http.post<ProductImage>(this.base + '/images', form, { reportProgress: true, observe: 'events' }).pipe(
            map((ev) => {
              if (ev.type === HttpEventType.UploadProgress) return Math.round((100 * ev.loaded) / (ev.total ?? file.size));
              if (ev.type === HttpEventType.Response) return ev.body!;
              return 0;
            }),
          );
        }
        // cancel = unsubscribe from the returned subscription
      `, {
        title: t('Angular HttpClient', 'Angular HttpClient'),
        notes: [
          ['4', '`observe: \'events\'` بيرجعلك كل الأحداث مش الـ body بس.', '`observe: \'events\'` emits every event, not just the body.'],
        ],
      }),
    ]),
    sec('strategies', t('فين الملف يروح؟ استراتيجيتين', 'Where does the file go? Two strategies'), [
      table(
        ['', t('عن طريق الـ API (proxy)', 'Through the API (proxy)'), t('Presigned URL مباشر لـ S3', 'Direct presigned URL to S3')],
        [t('المسار', 'Path'), 'Browser → API → S3', 'Browser → S3 (API signs only)'],
        [t('حمل السيرفر', 'Server load'), t('كل الـ bytes بتعدي عليه', 'Every byte passes through it'), t('تقريباً صفر', 'Near zero')],
        [t('الحجم المناسب', 'Good for'), t('صغير (< 10 MB): avatars، مستندات', 'Small (< 10 MB): avatars, documents'), t('كبير: فيديو، ملفات GB', 'Large: video, multi-GB files')],
        ['Validation', t('قبل التخزين', 'Before storing'), t('بعد الرفع (event / scan job)', 'After upload (event / scan job)')],
        [t('التعقيد', 'Complexity'), t('بسيط', 'Simple'), t('CORS على الـ bucket + خطوة confirm', 'Bucket CORS + a confirm step')],
      ),
      diagram(`
        sequenceDiagram
          participant B as Browser
          participant A as API
          participant S as S3 bucket
          participant W as Worker
          B->>A: POST /uploads {filename, type, size}
          A->>A: validate type and size, create pending record
          A-->>B: 201 {uploadId, url, fields} presigned 5 min
          B->>S: POST file directly to S3 with fields
          S-->>B: 204
          B->>A: POST /uploads/{id}/complete
          A->>W: enqueue scan + thumbnails
          W->>S: read, virus-scan, resize
          W->>A: mark ready
      `, t('Presigned upload مع خطوة تأكيد ومعالجة async.', 'Presigned upload with a confirm step and async processing.')),
      code('typescript', `
        import { S3Client } from '@aws-sdk/client-s3';
        import { createPresignedPost } from '@aws-sdk/s3-presigned-post';

        const s3 = new S3Client({ region: process.env.AWS_REGION });

        router.post('/uploads', requireAuth, async (req, res) => {
          const { contentType, size } = UploadRequest.parse(req.body);       // zod: allowlist + max size
          const key = 'users/' + req.user.id + '/' + crypto.randomUUID();
          const { url, fields } = await createPresignedPost(s3, {
            Bucket: process.env.UPLOAD_BUCKET!,
            Key: key,
            Expires: 300,
            Conditions: [['content-length-range', 1, 50 * 1024 * 1024], ['eq', '$Content-Type', contentType]],
            Fields: { 'Content-Type': contentType },
          });
          const upload = await db.upload.create({ data: { key, userId: req.user.id, status: 'pending', size } });
          res.status(201).json({ uploadId: upload.id, url, fields });
        });
      `, {
        title: t('Express: توقيع الـ upload', 'Express: signing the upload'),
        notes: [
          ['8', 'الاسم على الـ storage بنولده إحنا (UUID) — عمرنا ما نستخدم اسم ملف المستخدم.', 'We generate the storage key (UUID) — never the user-supplied filename.'],
          ['13', 'الـ `content-length-range` condition بيخلي S3 نفسه يرفض أي ملف أكبر.', 'The `content-length-range` condition makes S3 itself reject larger files.'],
        ],
      }),
      info(
        "التفاصيل على السيرفر لكل framework: [[express-file-uploads]] (multer)، [[nestjs]] (`FileInterceptor`)، و [[laravel]] (`$request->file()->store()`).",
        "Server-side details per framework: [[express-file-uploads]] (multer), [[nestjs]] (`FileInterceptor`) and [[laravel]] (`$request->file()->store()`).",
      ),
    ]),
    sec('large', t('الملفات الكبيرة جداً', 'Very large files'), [
      ul(
        ["**S3 multipart upload**: الملف بيتقسم لـ chunks (5 MB+)، كل chunk ليه presigned URL، بتترفع بالتوازي، ولو واحد فشل تعيده لوحده. في الآخر `CompleteMultipartUpload`.", "**S3 multipart upload**: the file is split into chunks (5 MB+), each with its own presigned URL, uploaded in parallel; a failed chunk is retried alone. Finish with `CompleteMultipartUpload`."],
        ["**tus protocol** (resumable): لو النت فصل عند 80%، تكمل من 80% مش من الأول. مكتبات زي Uppy بتعمله جاهز.", "**tus protocol** (resumable): if the connection drops at 80% you resume from 80%, not zero. Libraries such as Uppy support it out of the box."],
        ["ضغط/resize الصور في المتصفح قبل الرفع (`createImageBitmap` + canvas → WebP) بيوفر bandwidth جامد على الموبايل.", "Compressing/resizing images in the browser before upload (`createImageBitmap` + canvas → WebP) saves a lot of mobile bandwidth."],
      ),
    ]),
    sec('security', t('الأمان', 'Security'), [
      ol(
        ["**حد للحجم** في كل طبقة: Nginx `client_max_body_size`، الـ framework (multer `limits`)، و S3 conditions.", "**Size limits** at every layer: Nginx `client_max_body_size`, the framework (multer `limits`) and S3 conditions."],
        ["**Allowlist للنوع** بالـ magic bytes (`file-type` package) مش بالامتداد ولا بالـ `Content-Type` اللي العميل بعته.", "**Type allowlist** by magic bytes (`file-type` package), not by extension or the client-sent `Content-Type`."],
        ["**اسم عشوائي** — اسم المستخدم ممكن يبقى `../../etc/passwd` (path traversal).", "**Random names** — a user filename may be `../../etc/passwd` (path traversal)."],
        ["**خزن برة الـ web root** أو في bucket private، وقدم الملفات بـ signed URLs قصيرة العمر.", "**Store outside the web root** or in a private bucket, and serve files via short-lived signed URLs."],
        ["**ممنوع SVG/HTML** من المستخدمين على نفس الـ domain — SVG ممكن يبقى فيه `<script>` = stored XSS. قدمهم من domain منفصل أو بـ `Content-Disposition: attachment`.", "**No user SVG/HTML** on your main domain — SVG can contain `<script>` = stored XSS. Serve from a separate domain or with `Content-Disposition: attachment`."],
        ["**Virus scan** (ClamAV) للمستندات قبل ما تتاح لمستخدمين تانيين.", "**Virus-scan** (ClamAV) documents before exposing them to other users."],
      ),
      mistake(
        "`headers: { 'Content-Type': 'multipart/form-data' }` مع FormData. كده الـ boundary مش هيتبعت والسيرفر مش هيعرف يقسم الـ body — هتلاقي `req.file` = undefined.",
        "`headers: { 'Content-Type': 'multipart/form-data' }` with FormData. The boundary is then missing and the server cannot split the body — `req.file` ends up undefined.",
      ),
      warn(
        "الـ uploads اللي فضلت `pending` (المستخدم قفل التاب) لازم يتمسحوا بـ S3 lifecycle rule أو cron job، وإلا الـ bucket هيكبر بفلوس من غير فايدة.",
        "Uploads left `pending` (the user closed the tab) must be cleaned by an S3 lifecycle rule or a cron job, or the bucket grows and costs money for nothing.",
      ),
      best(
        "رجّع من الـ API resource كامل للملف `{ id, url, width, height, status }` مش path بس، وخلي الـ UI يعرض `status: processing` لحد ما الـ thumbnails تجهز.",
        "Return a full file resource from the API `{ id, url, width, height, status }`, not just a path, and let the UI show `status: processing` until thumbnails are ready.",
      ),
      tip(
        "للـ drag & drop استخدم `onDrop` و `e.dataTransfer.files`، وماتنساش `e.preventDefault()` في `onDragOver` وإلا المتصفح هيفتح الملف.",
        "For drag and drop use `onDrop` and `e.dataTransfer.files`, and remember `e.preventDefault()` in `onDragOver` or the browser will open the file.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه مانحطش `Content-Type: multipart/form-data` بإيدنا مع FormData؟', 'Why not set `Content-Type: multipart/form-data` manually with FormData?'),
      options: [t('عشان CORS', 'Because of CORS'), t('عشان الـ boundary مش هيتضاف', 'The boundary would be missing'), t('عشان أبطأ', 'It is slower'), t('عشان الـ JSON', 'Because of JSON')],
      answer: 1,
      explanation: t('المتصفح بيولد الـ header كامل بالـ boundary لو سبته.', 'The browser generates the full header with the boundary if you leave it alone.'),
      difficulty: 'beginner',
    },
    {
      q: t('رفع فيديوهات 2 GB. الأنسب؟', 'Uploading 2 GB videos. Best approach?'),
      options: [t('base64 في JSON', 'base64 in JSON'), t('multipart عبر الـ API', 'multipart through the API'), t('S3 multipart upload بـ presigned URLs', 'S3 multipart upload with presigned URLs'), t('WebSocket', 'WebSocket')],
      answer: 2,
      explanation: t('الـ bytes بتروح مباشرة للـ storage، بالتوازي، ومع retry لكل chunk.', 'Bytes go straight to storage, in parallel, with per-chunk retries.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أحسن طريقة للتأكد من نوع الملف على السيرفر؟', 'Best way to verify file type on the server?'),
      options: [t('الامتداد', 'The extension'), t('`Content-Type` من العميل', 'The client `Content-Type`'), t('الـ magic bytes في أول الملف', 'Magic bytes at the start of the file'), t('حجم الملف', 'File size')],
      answer: 2,
      explanation: t('الامتداد والـ header بيتزوروا بسهولة؛ الـ signature في المحتوى أصعب.', 'Extension and header are trivially forged; the content signature is harder.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Avatar upload كامل', 'A complete avatar upload'),
      difficulty: 'intermediate',
      requirements: [
        t('React: اختيار صورة، preview قبل الرفع بـ `URL.createObjectURL`، progress، cancel', 'React: pick an image, preview it before upload with `URL.createObjectURL`, progress, cancel'),
        t('Express: endpoint `PUT /me/avatar` بـ multer، حد 2 MB، JPEG/PNG/WebP بس', 'Express: a `PUT /me/avatar` endpoint with multer, 2 MB limit, JPEG/PNG/WebP only'),
        t('رجع 413 للحجم و 415 للنوع', 'Return 413 for size and 415 for type'),
      ],
      hints: [t('multer بيرمي `LIMIT_FILE_SIZE`، ولازم تعمل `URL.revokeObjectURL` لما تخلص.', 'multer throws `LIMIT_FILE_SIZE`, and call `URL.revokeObjectURL` when done.')],
      solution: {
        lang: 'typescript',
        code: `// server
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
router.put('/me/avatar', requireAuth, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ title: 'avatar is required' });
  const type = await fileTypeFromBuffer(req.file.buffer);
  if (!type || !['image/jpeg', 'image/png', 'image/webp'].includes(type.mime))
    return res.status(415).json({ title: 'Unsupported image type' });
  const key = 'avatars/' + req.user.id + '/' + crypto.randomUUID() + '.' + type.ext;
  await storage.put(key, req.file.buffer, type.mime);
  const user = await users.update(req.user.id, { avatarKey: key });
  res.json({ avatarUrl: storage.publicUrl(user.avatarKey) });
});
app.use((err, _req, res, next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ title: 'Max 2 MB' });
  next(err);
});

// client (preview)
const [preview, setPreview] = useState<string>();
useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
const onPick = (f: File) => { setPreview(URL.createObjectURL(f)); upload.mutate(f); };`,
      },
      explanation: t('الـ preview محلي فوري، والسيرفر بيتحقق من الحجم والـ magic bytes ويخزن باسم عشوائي.', 'The preview is instant and local; the server checks size and magic bytes and stores under a random name.'),
    },
  ],
  interview: [
    {
      q: t('صمم image upload لتطبيق فيه ملايين المستخدمين.', 'Design image uploads for an app with millions of users.'),
      a: t(
        "Presigned POST لـ S3 مع conditions على الحجم والنوع ومفتاح عشوائي، record بحالة pending في الـ DB، confirm endpoint، queue job بيعمل scan و resize لكذا مقاس WebP/AVIF، الصور بتتقدم من CDN، lifecycle rule يمسح الـ pending القديمة، وحدود rate limit للـ uploads لكل مستخدم.",
        "Presigned POST to S3 with size/type conditions and a random key, a pending DB record, a confirm endpoint, a queue job that scans and resizes into several WebP/AVIF sizes, images served from a CDN, a lifecycle rule purging stale pending uploads, and per-user upload rate limits.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('ليه رفع SVG من المستخدمين خطر؟', 'Why are user-uploaded SVGs dangerous?'),
      a: t(
        "SVG هو XML ممكن يحتوي `<script>` و event handlers. لو اتقدم من نفس الـ origin بـ `image/svg+xml` وفتحه حد مباشرة، الـ script هيشتغل بصلاحيات موقعك = stored XSS. الحل: امنعه، أو sanitize (DOMPurify)، أو قدمه من domain منفصل مع CSP.",
        "SVG is XML that can contain `<script>` and event handlers. Served from your origin as `image/svg+xml` and opened directly, the script runs with your site's privileges = stored XSS. Fix: disallow it, sanitise it (DOMPurify), or serve it from a separate domain with CSP.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['api-design-fetch-axios-httpclient', 'api-design-react-tanstack-query', 'express-file-uploads', 'security', 'laravel', 'nestjs'],
  realWorld: [
    t('Dropbox و Google Drive بيستخدموا chunked resumable uploads عشان الملفات الكبيرة تكمل بعد انقطاع النت.', 'Dropbox and Google Drive use chunked resumable uploads so large files survive connection drops.'),
    t('أغلب الـ e-commerce بترفع صور المنتجات لـ S3/Cloudinary مباشرة والـ API بيخزن الـ key بس.', 'Most e-commerce platforms upload product images straight to S3/Cloudinary and the API stores only the key.'),
  ],
};
export default lesson;
