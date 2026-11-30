import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const prod = t('Express في الـ Production', 'Production-Ready Express');

const lessons: Lesson[] = [
  {
    id: 'express-file-uploads',
    title: t('رفع الملفات بـ Multer', 'File Uploads with Multer'),
    summary: t(
      'إزاي Express يستقبل `multipart/form-data` بـ multer: disk vs memory storage، الـ limits، الـ fileFilter، التحقق من النوع بالـ magic bytes، رفع لـ S3، وتحويل أخطاء multer لـ responses مظبوطة.',
      'How Express receives `multipart/form-data` with multer: disk vs memory storage, limits, fileFilter, verifying type by magic bytes, uploading to S3, and turning multer errors into proper responses.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: prod,
    prerequisites: ['express-middleware', 'express-errors', 'express-validation'],
    objectives: [
      t('تستخدم `upload.single` و `upload.array` و `upload.fields`', 'Use `upload.single`, `upload.array` and `upload.fields`'),
      t('تختار بين diskStorage و memoryStorage', 'Choose between diskStorage and memoryStorage'),
      t('تحط limits وتعمل validate للنوع الحقيقي للملف', 'Set limits and validate the real file type'),
      t('تحول `MulterError` لـ 413 و 415 و 400', 'Map `MulterError` to 413, 415 and 400'),
    ],
    sections: [
      sec('why', t('ليه `express.json()` مش كفاية؟', 'Why is `express.json()` not enough?'), [
        p(
          "`express.json()` بيفهم `application/json` بس. الملفات بتيجي `multipart/form-data` (اتشرحت على السلك في [[api-design-file-uploads]]). Express مالوش parser built-in ليها، فبنستخدم **multer** — middleware مبني على busboy بيقرا الـ stream ويحط الحقول النصية في `req.body` والملفات في `req.file` / `req.files`.",
          "`express.json()` only understands `application/json`. Files arrive as `multipart/form-data` (explained on the wire in [[api-design-file-uploads]]). Express has no built-in parser for it, so we use **multer** — a busboy-based middleware that reads the stream and puts text fields in `req.body` and files in `req.file` / `req.files`.",
        ),
        code('bash', `npm i multer file-type`),
        diagram(`
          flowchart LR
            R["multipart request"] --> M["multer middleware"]
            M -->|"limits exceeded"| E["MulterError -> error handler 413"]
            M -->|"fileFilter rejects"| E2["415"]
            M --> H["route handler: req.file + req.body"]
            H --> V["verify magic bytes"]
            V --> S["store: disk / S3"]
            S --> DB[("save metadata")]
        `),
      ]),
      sec('basics', t('الاستخدام الأساسي', 'Basic usage'), [
        code('javascript', `
          import multer from 'multer';
          import path from 'node:path';
          import crypto from 'node:crypto';

          const storage = multer.diskStorage({
            destination: 'storage/uploads',                       // outside /public
            filename: (_req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
          });

          const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);

          export const uploadImages = multer({
            storage,
            limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 10, fieldSize: 100 * 1024 },
            fileFilter: (_req, file, cb) => {
              if (!ALLOWED.has(file.mimetype)) return cb(new UnsupportedTypeError(file.mimetype));
              cb(null, true);
            },
          });

          // one file in field "avatar"
          router.put('/me/avatar', requireAuth, uploadImages.single('avatar'), usersController.setAvatar);
          // up to 5 files in field "photos"
          router.post('/products/:id/photos', requireAuth, uploadImages.array('photos', 5), productsController.addPhotos);
          // different fields
          router.post('/docs', requireAuth, uploadImages.fields([{ name: 'front', maxCount: 1 }, { name: 'back', maxCount: 1 }]), docsController.create);
        `, {
          notes: [
            ['6', 'خزن برة الـ static folder — مايتقدمش مباشرة من غير صلاحيات.', 'Store outside the static folder — never served directly without permission checks.'],
            ['7', 'اسم عشوائي؛ `originalname` ممكن يبقى `../../app.js`.', 'A random name; `originalname` could be `../../app.js`.'],
            ['14', 'الـ limits هي أهم سطر: من غيرها أي حد يملى الـ disk.', 'Limits are the most important line: without them anyone can fill the disk.'],
            ['16', '`file.mimetype` جاي من العميل — فلتر أولي بس، مش حماية.', '`file.mimetype` comes from the client — a first filter, not protection.'],
          ],
        }),
        table(
          ['', 'diskStorage', 'memoryStorage'],
          [t('الملف بيروح فين', 'Where the file goes'), t('ملف مؤقت/نهائي على الـ disk', 'A file on disk'), t('`req.file.buffer` في الـ RAM', '`req.file.buffer` in RAM')],
          [t('مناسب لـ', 'Good for'), t('ملفات كبيرة، تخزين محلي', 'Large files, local storage'), t('ملفات صغيرة رايحة لـ S3 أو معالجة (sharp)', 'Small files headed to S3 or processing (sharp)')],
          [t('الخطر', 'Risk'), t('لازم تمسح الملفات لو الـ request فشل', 'Must clean up files if the request fails'), t('ملفات كبيرة × requests كتير = RAM خلصت', 'Large files × many requests = out of memory')],
        ),
      ]),
      sec('verify', t('التحقق الحقيقي والتخزين', 'Real verification and storage'), [
        code('javascript', `
          import { fileTypeFromBuffer } from 'file-type';
          import sharp from 'sharp';
          import { PutObjectCommand } from '@aws-sdk/client-s3';

          const memUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

          router.put('/me/avatar', requireAuth, memUpload.single('avatar'), async (req, res) => {
            if (!req.file) throw new AppError(400, 'avatar file is required');
            const type = await fileTypeFromBuffer(req.file.buffer);
            if (!type || !ALLOWED.has(type.mime)) throw new AppError(415, 'Only JPEG, PNG or WebP images');

            const webp = await sharp(req.file.buffer).rotate().resize(256, 256, { fit: 'cover' }).webp({ quality: 80 }).toBuffer();
            const key = 'avatars/' + req.user.id + '/' + crypto.randomUUID() + '.webp';
            await s3.send(new PutObjectCommand({ Bucket: process.env.BUCKET, Key: key, Body: webp, ContentType: 'image/webp' }));

            const user = await usersService.setAvatar(req.user.id, key);
            res.json({ avatarUrl: cdnUrl(user.avatarKey) });
          });
        `, {
          notes: [
            ['9', '`file-type` بيقرا أول bytes (magic number) — `FF D8 FF` يعني JPEG مهما كان الامتداد.', '`file-type` reads the first bytes (magic number) — `FF D8 FF` means JPEG whatever the extension.'],
            ['12', 'إعادة encoding بـ sharp بتشيل أي payload مخفي و EXIF (فيه GPS أحياناً).', 'Re-encoding with sharp strips hidden payloads and EXIF (which sometimes includes GPS).'],
            ['8', 'Express 5: الـ `throw` جوه async handler بيوصل للـ error middleware لوحده.', 'Express 5: a `throw` inside an async handler reaches the error middleware automatically.'],
          ],
        }),
        code('javascript', `
          // error middleware — map multer errors
          app.use((err, req, res, next) => {
            if (err instanceof multer.MulterError) {
              const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
              return res.status(status).json({ title: err.message, status, code: err.code, field: err.field });
            }
            if (err instanceof UnsupportedTypeError) return res.status(415).json({ title: err.message, status: 415 });
            next(err);
          });
        `, {
          notes: [
            ['4', 'الأكواد: `LIMIT_FILE_SIZE`، `LIMIT_FILE_COUNT`، `LIMIT_UNEXPECTED_FILE` (اسم field غلط).', 'Codes: `LIMIT_FILE_SIZE`, `LIMIT_FILE_COUNT`, `LIMIT_UNEXPECTED_FILE` (wrong field name).'],
          ],
        }),
        version(
          "multer 2.x (2025) صلح ثغرات DoS في 1.x — اتأكد إنك على 2.0+ مع Express 5.",
          "multer 2.x (2025) fixed DoS vulnerabilities from 1.x — make sure you are on 2.0+ with Express 5.",
        ),
      ]),
      sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "`app.use(upload.any())` global. أي route في التطبيق بقى بيقبل ملفات من أي field — باب مفتوح للـ DoS. حط multer على الـ routes اللي محتاجاه بس وبأسماء fields محددة.",
          "A global `app.use(upload.any())`. Every route now accepts files in any field — an open door for DoS. Attach multer only to routes that need it, with explicit field names.",
        ),
        mistake(
          "الـ validation (zod) قبل multer. الـ `req.body` لسه فاضي لأن multer هو اللي بيعمله parse للـ multipart. رتب: `upload.single()` ثم validate.",
          "Running validation (zod) before multer. `req.body` is still empty because multer is what parses multipart. Order: `upload.single()` then validate.",
        ),
        ul(
          ["مع diskStorage: لو الـ DB save فشل امسح الملف (`fs.promises.unlink`) في `catch`.", "With diskStorage: if the DB save fails, delete the file (`fs.promises.unlink`) in `catch`."],
          ["Nginx `client_max_body_size` لازم يبقى ≥ حد multer وإلا Nginx هيرجع 413 HTML قبل Express.", "Nginx `client_max_body_size` must be ≥ the multer limit, or Nginx returns an HTML 413 before Express."],
          ["للملفات الكبيرة جداً استخدم presigned URLs بدل ما الـ bytes تعدي على Express.", "For very large files use presigned URLs instead of streaming bytes through Express."],
        ),
        best(
          "قدم الملفات الخاصة من route محمي (`res.download` بعد فحص الصلاحية) أو signed URL قصير العمر — مش من `express.static`.",
          "Serve private files from a protected route (`res.download` after a permission check) or a short-lived signed URL — not from `express.static`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ field اسمه `photo` بس كتبت `upload.single(\'image\')`. هيحصل إيه؟', 'The field is `photo` but you wrote `upload.single(\'image\')`. What happens?'),
        options: [t('هيتجاهل الملف', 'The file is ignored'), t('`MulterError: LIMIT_UNEXPECTED_FILE`', '`MulterError: LIMIT_UNEXPECTED_FILE`'), t('`req.file` هيشتغل عادي', '`req.file` works normally'), t('500 من Express', 'A 500 from Express')],
        answer: 1,
        explanation: t('multer بيرفض أي file field مش متوقع.', 'multer rejects any unexpected file field.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أحسن status لملف أكبر من الحد؟', 'Best status for a file over the limit?'),
        options: ['400', '413', '415', '422'],
        answer: 1,
        explanation: t('413 Content Too Large. والـ 415 للنوع غير المدعوم.', '413 Content Too Large. 415 is for unsupported types.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `file.mimetype` مش كفاية للتحقق؟', 'Why is `file.mimetype` insufficient for verification?'),
        options: [t('عشان بطيء', 'It is slow'), t('عشان العميل هو اللي بيبعته ويقدر يزوره', 'The client sends it and can forge it'), t('عشان multer بيغيره', 'multer changes it'), t('عشان مش موجود', 'It does not exist')],
        answer: 1,
        explanation: t('اتحقق من الـ magic bytes بـ `file-type`.', 'Verify magic bytes with `file-type`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صور المنتج مع cleanup', 'Product photos with cleanup'),
        difficulty: 'intermediate',
        requirements: [
          t('`POST /products/:id/photos` بيقبل لحد 5 صور (diskStorage، 3 MB لكل صورة)', '`POST /products/:id/photos` accepts up to 5 images (diskStorage, 3 MB each)'),
          t('اتحقق من كل صورة بالـ magic bytes', 'Verify each image by magic bytes'),
          t('لو أي صورة فشلت أو الـ DB فشل: امسح كل الملفات اللي اترفعت', 'If any image fails or the DB fails: delete all uploaded files'),
        ],
        hints: [t('`fileTypeFromFile(path)` للملفات على الـ disk.', '`fileTypeFromFile(path)` for files on disk.')],
        solution: {
          lang: 'javascript',
          code: `router.post('/products/:id/photos', requireAuth, requireRole('admin'), uploadImages.array('photos', 5), async (req, res) => {
  const files = req.files ?? [];
  try {
    if (files.length === 0) throw new AppError(400, 'At least one photo is required');
    for (const f of files) {
      const type = await fileTypeFromFile(f.path);
      if (!type || !ALLOWED.has(type.mime)) throw new AppError(415, f.originalname + ' is not a valid image');
    }
    const photos = await productsService.addPhotos(req.params.id, files.map((f) => ({ path: f.filename, size: f.size })));
    res.status(201).json(photos);
  } catch (err) {
    await Promise.allSettled(files.map((f) => fs.promises.unlink(f.path)));
    throw err;
  }
});`,
        },
        explanation: t('`allSettled` بيضمن إن الـ cleanup يكمل حتى لو مسح ملف فشل، وبعدين بنرمي الـ error الأصلي للـ error middleware.', '`allSettled` lets cleanup finish even if one unlink fails, then the original error is rethrown to the error middleware.'),
      },
    ],
    interview: [
      {
        q: t('إيه المخاطر الأمنية في file uploads وإزاي تتعامل معاها في Express؟', 'What are the security risks of file uploads and how do you handle them in Express?'),
        a: t(
          "DoS بالحجم أو العدد (multer limits + Nginx)، path traversal بالاسم (اسم عشوائي)، تزوير النوع (magic bytes)، stored XSS بـ SVG/HTML (allowlist + domain منفصل)، malware (scan)، والتسريب (تخزين private + signed URLs). وmulter على الـ routes المحددة بس.",
          "DoS via size or count (multer limits + Nginx), path traversal via names (random names), type spoofing (magic bytes), stored XSS via SVG/HTML (allowlist + separate domain), malware (scanning), and leaks (private storage + signed URLs). And multer only on specific routes.",
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('memoryStorage ولا diskStorage؟', 'memoryStorage or diskStorage?'),
        a: t(
          "memory للملفات الصغيرة اللي رايحة لـ S3 أو معالجة فورية، مع limit صغير. disk للملفات الأكبر أو لما التخزين محلي، مع cleanup. وللملفات الضخمة ولا ده ولا ده — presigned URL مباشر للـ storage.",
          "Memory for small files headed to S3 or immediate processing, with a small limit. Disk for larger files or local storage, with cleanup. For huge files neither — a presigned URL straight to storage.",
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['express-middleware', 'express-errors', 'express-security', 'api-design-file-uploads', 'security'],
    realWorld: [
      t('أغلب APIs الـ e-commerce المبنية على Express بتستخدم multer memoryStorage + sharp + S3 للصور.', 'Most Express-based e-commerce APIs use multer memoryStorage + sharp + S3 for images.'),
    ],
  },
  {
    id: 'express-security',
    title: t('تأمين Express: helmet و CORS و Rate Limiting و Cookies و Logging', 'Hardening Express: helmet, CORS, Rate Limiting, Cookies and Logging'),
    summary: t(
      'نحول الـ API من \"شغال\" لـ \"جاهز للـ production\": security headers بـ helmet، CORS بـ allowlist، rate limiting (عام وعلى الـ login)، cookies آمنة، حدود الـ body، structured logging بـ pino، و graceful shutdown.',
      'Take the API from \"works\" to \"production-ready\": security headers with helmet, allowlisted CORS, rate limiting (global and on login), secure cookies, body limits, structured logging with pino, and graceful shutdown.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group: prod,
    prerequisites: ['express-middleware', 'express-auth'],
    objectives: [
      t('تركب الـ security middleware بالترتيب الصح', 'Assemble security middleware in the right order'),
      t('تظبط CORS مع credentials من غير ما تفتح الـ API للعالم', 'Configure CORS with credentials without opening the API to the world'),
      t('تعمل rate limiting عام وصارم على الـ auth مع Redis store', 'Apply global and strict auth rate limiting with a Redis store'),
      t('تعمل logging بـ pino-http مع redaction و request ids', 'Log with pino-http using redaction and request ids'),
    ],
    sections: [
      sec('app', t('الـ app.js الجاهز للـ production', 'The production-ready app.js'), [
        code('javascript', `
          import express from 'express';
          import helmet from 'helmet';
          import cors from 'cors';
          import cookieParser from 'cookie-parser';
          import { rateLimit } from 'express-rate-limit';
          import { pinoHttp } from 'pino-http';
          import { logger } from './logger.js';
          import { config } from './config.js';

          export const app = express();

          app.set('trust proxy', 1);                         // behind exactly one proxy (Nginx / ALB)
          app.disable('x-powered-by');

          app.use(pinoHttp({ logger, genReqId: (req) => req.headers['x-request-id'] ?? crypto.randomUUID() }));
          app.use(helmet());
          app.use(cors({ origin: config.CORS_ORIGINS, credentials: true, maxAge: 600 }));
          app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));
          app.use(express.json({ limit: '100kb' }));
          app.use(cookieParser());

          app.get('/health', (_req, res) => res.json({ ok: true }));
          app.use('/v1', v1Router);

          app.use(notFound);
          app.use(errorHandler);
        `, {
          notes: [
            ['12', 'من غير `trust proxy` كل الـ requests هتبان جاية من IP الـ proxy، والـ rate limiter هيحظر الكل مع بعض. ماتحطش `true` — ده بيصدق أي `X-Forwarded-For` مزور.', 'Without `trust proxy` every request appears to come from the proxy IP and the rate limiter blocks everyone together. Do not use `true` — it trusts any forged `X-Forwarded-For`.'],
            ['13', 'مايقولش للمهاجم إنك Express.', 'Do not advertise Express to attackers.'],
            ['15', 'الـ logger أول حاجة عشان يسجل حتى الـ requests اللي هتترفض.', 'The logger comes first so it records even rejected requests.'],
            ['18', 'Rate limit قبل الـ parsing — نرفض الـ abuse بأقل تكلفة.', 'Rate limiting before parsing — reject abuse at the lowest cost.'],
            ['19', 'حد للـ body: JSON بـ 50 MB ممكن يوقف الـ event loop.', 'A body limit: 50 MB of JSON can block the event loop.'],
          ],
        }),
        diagram(`
          flowchart LR
            Req["Request"] --> L["pino-http"] --> H["helmet headers"] --> C["CORS"] --> RL["rate limit"] --> J["json 100kb"] --> CP["cookies"] --> R["routes"] --> E["404 + error handler"]
        `, t('ترتيب الـ middleware في الـ production.', 'Production middleware order.')),
      ]),
      sec('helmet', t('helmet: الـ security headers', 'helmet: security headers'), [
        table(
          ['Header', t('بيحمي من', 'Protects against')],
          ['`Content-Security-Policy`', t('XSS — بيحدد مصادر الـ scripts المسموحة', 'XSS — restricts allowed script sources')],
          ['`Strict-Transport-Security`', t('HTTPS downgrade — المتصفح يستخدم HTTPS دايماً', 'HTTPS downgrade — the browser always uses HTTPS')],
          ['`X-Content-Type-Options: nosniff`', t('MIME sniffing — ملف نصي يتنفذ كـ script', 'MIME sniffing — a text file executed as script')],
          ['`X-Frame-Options` / `frame-ancestors`', t('Clickjacking — موقعك جوه iframe', 'Clickjacking — your site inside an iframe')],
          ['`Referrer-Policy`', t('تسريب URLs فيها tokens لمواقع تانية', 'Leaking URLs with tokens to other sites')],
          ['`Cross-Origin-Resource-Policy`', t('مواقع تانية تحمّل resources بتاعتك', 'Other sites loading your resources')],
        ),
        p(
          "لـ JSON API الـ defaults بتاعة helmet كويسة جداً. الـ CSP بيفرق أكتر لو Express بيقدم HTML (SSR أو admin panel) — ساعتها ظبطه بـ `helmet({ contentSecurityPolicy: { directives: {...} } })`.",
          "For a JSON API helmet's defaults are very good. CSP matters most when Express serves HTML (SSR or an admin panel) — then tune it with `helmet({ contentSecurityPolicy: { directives: {...} } })`.",
        ),
      ]),
      sec('cors', t('CORS صح', 'CORS done right'), [
        code('javascript', `
          const allowlist = new Set(config.CORS_ORIGINS);           // ['https://shop.example', 'https://admin.shop.example']
          app.use(cors({
            origin(origin, cb) {
              if (!origin) return cb(null, true);                   // curl, server-to-server, same-origin
              cb(null, allowlist.has(origin));                      // false -> no CORS headers -> browser blocks
            },
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
            allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'Idempotency-Key'],
            exposedHeaders: ['X-Request-Id', 'RateLimit', 'RateLimit-Policy'],
            maxAge: 600,
          }));
        `, {
          notes: [
            ['4', 'الـ requests من غير `Origin` مش جاية من متصفح cross-origin — CORS مش بيحمي منها أصلاً، الـ auth هو اللي بيحمي.', 'Requests without `Origin` are not cross-origin browser calls — CORS never protected against them; auth does.'],
            ['11', '`exposedHeaders` عشان الـ JS في المتصفح يقدر يقرا الـ headers دي.', '`exposedHeaders` lets browser JS read these headers.'],
          ],
        }),
        warn(
          "CORS مش security للـ API بتاعك — هو بيحمي **المستخدمين** من مواقع تانية بتستخدم الـ cookies بتاعتهم. أي حد يقدر يكلم الـ API بـ curl. الحماية الحقيقية: authentication و authorization.",
          "CORS is not security for your API — it protects **users** from other sites using their cookies. Anyone can call the API with curl. Real protection is authentication and authorization.",
        ),
        mistake(
          "`cors({ origin: true, credentials: true })` — بيعكس أي origin، يعني أي موقع في الدنيا يقدر يعمل requests بـ cookies المستخدم ويقرا الرد.",
          "`cors({ origin: true, credentials: true })` — reflects any origin, so any website can make requests with the user's cookies and read the response.",
        ),
      ]),
      sec('ratelimit', t('Rate limiting', 'Rate limiting'), [
        code('javascript', `
          import { RedisStore } from 'rate-limit-redis';
          import { redis } from './redis.js';

          // strict limiter for credential endpoints: per IP + email
          export const loginLimiter = rateLimit({
            windowMs: 15 * 60_000,
            limit: 5,
            skipSuccessfulRequests: true,                         // only failed attempts count
            keyGenerator: (req) => req.ip + ':' + String(req.body?.email ?? '').toLowerCase(),
            store: new RedisStore({ sendCommand: (...args) => redis.sendCommand(args), prefix: 'rl:login:' }),
            handler: (req, res, _next, options) =>
              res.status(429).json({ title: 'Too many login attempts', status: 429, retryAfterSeconds: Math.ceil(options.windowMs / 1000) }),
          });

          authRouter.post('/login', express.json({ limit: '10kb' }), loginLimiter, authController.login);
        `, {
          notes: [
            ['8', 'المحاولات الناجحة مابتتحسبش — المستخدم العادي مش هيتحظر.', 'Successful attempts do not count — normal users are not blocked.'],
            ['9', 'الـ key = IP + email: بيوقف brute force على حساب واحد من IP واحد.', 'Key = IP + email: stops brute-forcing one account from one IP.'],
            ['10', 'Redis store لازم لو عندك أكتر من instance؛ الـ memory store كل instance ليها عداد لوحدها.', 'A Redis store is required with multiple instances; the memory store keeps a separate counter per instance.'],
            ['15', 'الـ JSON parser قبل الـ limiter هنا عشان الـ keyGenerator محتاج `req.body.email`.', 'The JSON parser runs before the limiter here because keyGenerator needs `req.body.email`.'],
          ],
        }),
        info(
          "الـ algorithms (fixed window، sliding window، token bucket) ومقارنتها على مستوى الـ system في [[scalability]].",
          "The algorithms (fixed window, sliding window, token bucket) and their system-level comparison are in [[scalability]].",
        ),
      ]),
      sec('cookies', t('Cookies آمنة', 'Secure cookies'), [
        code('javascript', `
          res.cookie('refresh_token', token, {
            httpOnly: true,                    // invisible to JavaScript (XSS cannot read it)
            secure: true,                      // HTTPS only
            sameSite: 'strict',                // not sent on cross-site requests (CSRF)
            path: '/v1/auth/refresh',          // only sent where it is needed
            maxAge: 14 * 24 * 60 * 60 * 1000,  // ms in Express
            signed: false,
          });
          res.clearCookie('refresh_token', { path: '/v1/auth/refresh' }); // same path or it will not be cleared
        `, {
          notes: [
            ['7', 'في Express الـ `maxAge` بالـ milliseconds (في الـ header بيتحول لثواني).', 'In Express `maxAge` is in milliseconds (converted to seconds in the header).'],
            ['10', '`clearCookie` لازم نفس الـ path والـ domain وإلا الـ cookie القديمة تفضل.', '`clearCookie` needs the same path and domain or the old cookie remains.'],
          ],
        }),
        tip(
          "الـ password hashing (argon2/bcrypt) والـ JWT اتشرحوا في [[express-auth]]. هنا بنكمل الصورة بحماية الطبقة اللي حواليهم.",
          "Password hashing (argon2/bcrypt) and JWTs are covered in [[express-auth]]. Here we complete the picture by hardening the layer around them.",
        ),
      ]),
      sec('logging', t('Logging بـ pino و graceful shutdown', 'Logging with pino and graceful shutdown'), [
        code('javascript', `
          // logger.js
          import pino from 'pino';
          export const logger = pino({
            level: process.env.LOG_LEVEL ?? 'info',
            redact: { paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]', '*.password'], censor: '[REDACTED]' },
            transport: process.env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
          });

          // in a handler: req.log already carries reqId
          req.log.info({ orderId: order.id }, 'order placed');

          // server.js — graceful shutdown
          const server = app.listen(config.PORT, () => logger.info({ port: config.PORT }, 'listening'));
          for (const sig of ['SIGTERM', 'SIGINT']) {
            process.on(sig, () => {
              logger.info({ sig }, 'shutting down');
              server.close(async () => { await db.disconnect(); process.exit(0); });
              setTimeout(() => process.exit(1), 10_000).unref();
            });
          }
        `, {
          notes: [
            ['5', 'الـ redaction بيمنع الـ tokens والـ passwords من الوصول للـ logs.', 'Redaction keeps tokens and passwords out of logs.'],
            ['7', 'pino أسرع بكتير من winston لأنه بيكتب JSON بأقل overhead؛ الـ pretty في الـ dev بس.', 'pino is much faster than winston because it writes JSON with minimal overhead; pretty output only in dev.'],
            ['16', '`server.close` بيوقف استقبال connections جديدة ويستنى الـ requests الحالية تخلص.', '`server.close` stops accepting new connections and waits for in-flight requests to finish.'],
            ['17', 'حد أقصى 10 ثواني — Kubernetes بيبعت SIGKILL بعد 30.', 'A 10-second cap — Kubernetes sends SIGKILL after 30.'],
          ],
          output: `{"level":30,"time":1764500000000,"reqId":"a1f…","req":{"method":"POST","url":"/v1/orders","headers":{"authorization":"[REDACTED]"}},"res":{"statusCode":201},"responseTime":38,"msg":"request completed"}`,
        }),
      ]),
      sec('checklist', t('Security checklist', 'Security checklist'), [
        ol(
          ["`helmet()`، `x-powered-by` مقفول، `trust proxy` مظبوط.", "`helmet()`, `x-powered-by` disabled, `trust proxy` configured."],
          ["CORS allowlist من env، مفيش `origin: true` مع credentials.", "CORS allowlist from env, never `origin: true` with credentials."],
          ["Rate limit عام + صارم على login/register/forgot-password بـ Redis store.", "Global rate limit + strict limits on login/register/forgot-password with a Redis store."],
          ["حدود للـ body والـ uploads ([[express-file-uploads]]).", "Body and upload limits ([[express-file-uploads]])."],
          ["Validation لكل input بـ zod ([[express-validation]]) و parameterized queries / sanitize لـ Mongo operators.", "Validate every input with zod ([[express-validation]]) and use parameterised queries / sanitise Mongo operators."],
          ["Cookies: HttpOnly + Secure + SameSite.", "Cookies: HttpOnly + Secure + SameSite."],
          ["Errors من غير stack في الـ production، و logs بـ redaction.", "No stack traces in production errors, and logs with redaction."],
          ["`npm audit` / Dependabot، و Node LTS محدث.", "`npm audit` / Dependabot, and an up-to-date Node LTS."],
        ),
        best(
          "اختبر الـ hardening بنفسك: `curl -I` تشوف الـ headers، `curl -H 'Origin: https://evil.example'` تتأكد إن مفيش `Access-Control-Allow-Origin`، و loop بـ 10 login غلط تتأكد من الـ 429. وحوّل ده لـ tests في [[express-api-testing]].",
          "Verify the hardening yourself: `curl -I` to see headers, `curl -H 'Origin: https://evil.example'` to confirm no `Access-Control-Allow-Origin`, and a loop of 10 bad logins to confirm the 429. Then turn it into tests in [[express-api-testing]].",
        ),
        warn(
          "MongoDB operator injection: `{ \"email\": { \"$ne\": null } }` في الـ body ممكن يعدي login لو بتبعت `req.body.email` مباشرة لـ `findOne`. الـ zod schema اللي بتطلب `z.string().email()` بتقفل الباب ده.",
          "MongoDB operator injection: `{ \"email\": { \"$ne\": null } }` in the body can bypass login if you pass `req.body.email` straight to `findOne`. A zod schema requiring `z.string().email()` closes that door.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ API ورا Nginx والـ rate limiter بيحظر كل المستخدمين مع بعض. السبب؟', 'The API is behind Nginx and the rate limiter blocks all users together. Why?'),
        options: [t('Redis واقع', 'Redis is down'), t('`trust proxy` مش متظبط فكل الـ IPs = IP الـ proxy', '`trust proxy` is not set, so every IP equals the proxy IP'), t('helmet', 'helmet'), t('CORS', 'CORS')],
        answer: 1,
        explanation: t('`app.set(\'trust proxy\', 1)` بيخلي `req.ip` ياخد العميل الحقيقي من `X-Forwarded-For`.', '`app.set(\'trust proxy\', 1)` makes `req.ip` use the real client from `X-Forwarded-For`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('CORS بيحمي من إيه بالظبط؟', 'What exactly does CORS protect against?'),
        options: [t('أي حد يكلم الـ API', 'Anyone calling the API'), t('مواقع تانية تقرا ردود الـ API باسم المستخدم من المتصفح', 'Other sites reading API responses as the user from the browser'), t('SQL injection', 'SQL injection'), t('DDoS', 'DDoS')],
        answer: 1,
        explanation: t('سياسة متصفح؛ curl و Postman مش بيطبقوها.', 'A browser policy; curl and Postman ignore it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('عندك 4 instances و rate limiter بـ memory store بحد 5. المهاجم فعلياً يقدر يعمل كام محاولة؟', 'Four instances with a memory-store limiter of 5. How many attempts can an attacker actually make?'),
        options: ['5', t('لحد 20', 'Up to 20'), '1', t('مالانهاية', 'Unlimited')],
        answer: 1,
        explanation: t('كل instance ليها عداد منفصل؛ الحل Redis store مشترك.', 'Each instance has its own counter; the fix is a shared Redis store.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Hardening لـ API موجود', 'Harden an existing API'),
        difficulty: 'intermediate',
        requirements: [
          t('أضف helmet و CORS allowlist من `CORS_ORIGINS` و rate limit عام 100/دقيقة', 'Add helmet, a CORS allowlist from `CORS_ORIGINS` and a global 100/minute rate limit'),
          t('limiter على `POST /auth/forgot-password`: 3 في الساعة لكل email', 'A limiter on `POST /auth/forgot-password`: 3 per hour per email'),
          t('رد forgot-password يبقى نفسه سواء الإيميل موجود أو لأ', 'The forgot-password response is identical whether or not the email exists'),
        ],
        hints: [t('الرد الموحد بيمنع user enumeration.', 'A uniform response prevents user enumeration.')],
        solution: {
          lang: 'javascript',
          code: `app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGINS.split(','), credentials: true }));
app.use(rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: 'draft-8', legacyHeaders: false }));
app.use(express.json({ limit: '100kb' }));

const forgotLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: 3,
  keyGenerator: (req) => 'forgot:' + String(req.body?.email ?? '').toLowerCase(),
  store: new RedisStore({ sendCommand: (...a) => redis.sendCommand(a) }),
});

authRouter.post('/forgot-password', forgotLimiter, async (req, res) => {
  const { email } = ForgotSchema.parse(req.body);
  const user = await users.findByEmail(email);
  if (user) await queue.add('send-reset-email', { userId: user.id });   // async, constant time
  res.status(202).json({ message: 'If the email exists, a reset link has been sent.' });
});`,
        },
        explanation: t('الـ limiter بالـ email بيمنع إغراق صندوق حد بالإيميلات، والرد الثابت + الـ queue بيخلوا مفيش فرق في الرد ولا في الوقت.', 'The per-email limiter stops flooding someone\'s inbox, and the constant reply + queue leave no difference in response or timing.'),
      },
    ],
    interview: [
      {
        q: t('إيه الخطوات اللي بتعملها عشان تأمن Express API قبل الـ production؟', 'What steps do you take to secure an Express API before production?'),
        a: t(
          "helmet، CORS allowlist، rate limiting عام وعلى الـ auth بـ Redis، `trust proxy` صح، body/upload limits، validation بـ zod لكل input، hashing بـ argon2، cookies HttpOnly/Secure/SameSite، error handler مايسربش stack، pino مع redaction و request id، dependency scanning، HTTPS ورا reverse proxy، و graceful shutdown.",
          "helmet, a CORS allowlist, global and auth rate limiting with Redis, correct `trust proxy`, body/upload limits, zod validation on every input, argon2 hashing, HttpOnly/Secure/SameSite cookies, an error handler that never leaks stacks, pino with redaction and request ids, dependency scanning, HTTPS behind a reverse proxy, and graceful shutdown.",
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه pino بدل `console.log`؟', 'Why pino instead of `console.log`?'),
        a: t(
          "Structured JSON تقدر تعمل عليه search و filter، levels تقدر تتحكم فيها بـ env، redaction للبيانات الحساسة، child loggers بالـ request id، وأداء عالي (async، overhead قليل) — `console.log` sync على stdout ومن غير structure.",
          "Structured JSON you can search and filter, levels controllable via env, redaction of sensitive data, child loggers carrying the request id, and high performance (async, low overhead) — `console.log` is synchronous to stdout and unstructured.",
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['express-middleware', 'express-auth', 'express-file-uploads', 'express-api-testing', 'security', 'scalability'],
    realWorld: [
      t('هجمات credential stuffing على صفحات login بتتوقف أساساً بـ rate limiting بالـ IP والـ account مع CAPTCHA بعد عدد محاولات.', 'Credential-stuffing attacks on login pages are mainly stopped with per-IP and per-account rate limits plus a CAPTCHA after several attempts.'),
      t('الـ Kubernetes rolling deployments بتعتمد على graceful shutdown عشان مفيش request يتقطع.', 'Kubernetes rolling deployments rely on graceful shutdown so no request is cut off.'),
    ],
  },
];

export default lessons;
