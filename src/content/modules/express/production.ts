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
];

export default lessons;
