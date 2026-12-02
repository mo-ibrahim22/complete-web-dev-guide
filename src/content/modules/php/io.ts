import { t, p, ul, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const advanced = t('PHP المتقدم', 'Advanced PHP');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-files-json-http
  {
    id: 'php-files-json-http',
    title: t('رفع الملفات، الـ Filesystem، الـ JSON و الـ HTTP requests', 'File Uploads, Filesystem, JSON and HTTP Requests'),
    summary: t(
      'إزاي تستقبل file upload بأمان، تقرا وتكتب ملفات و streams، تتعامل مع JSON صح بـ `JSON_THROW_ON_ERROR`، وتنادي APIs خارجية بـ cURL أو streams.',
      'How to receive file uploads safely, read and write files and streams, handle JSON correctly with `JSON_THROW_ON_ERROR`, and call external APIs with cURL or streams.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: advanced,
    prerequisites: ['php-forms-sessions'],
    objectives: [
      t('تتحقق من الـ upload (errors، size، MIME الحقيقي) وتخزنه باسم آمن', 'Validate an upload (errors, size, real MIME) and store it under a safe name'),
      t('تستخدم `file_get_contents`، `fopen`/`fgets` والـ `SplFileObject` للملفات الكبيرة', 'Use `file_get_contents`, `fopen`/`fgets` and `SplFileObject` for large files'),
      t('تعمل encode/decode لـ JSON مع error handling صح', 'Encode/decode JSON with proper error handling'),
      t('تبعت HTTP requests بـ cURL مع timeouts وstatus checks', 'Send HTTP requests with cURL, timeouts and status checks'),
    ],
    sections: [
      sec('uploads', t('رفع الملفات بأمان', 'Safe file uploads'), [
        p(
          "لما form فيها `enctype=\"multipart/form-data\"` تتبعت، PHP بتحفظ الملف في temp folder وتحط معلوماته في `$_FILES`. الملف ده **input من المستخدم** — اسمه، والـ `type` اللي جاي من الـ browser، وحجمه كلهم ممكن يتزوروا. القاعدة: صدّق بس اللي إنت بتتحقق منه بنفسك على السيرفر.",
          'When a form with `enctype="multipart/form-data"` is submitted, PHP stores the file in a temp folder and describes it in `$_FILES`. That file is **user input** — its name, browser-reported `type` and size can all be forged. Rule: trust only what you verify yourself on the server.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          const MAX_BYTES = 2 * 1024 * 1024;
          const ALLOWED = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

          function storeAvatar(array $file, string $dir): string
          {
              if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
                  throw new RuntimeException('Upload failed with code ' . ($file['error'] ?? -1));
              }
              if (!is_uploaded_file($file['tmp_name'])) {
                  throw new RuntimeException('Not an uploaded file');
              }
              if ($file['size'] > MAX_BYTES) {
                  throw new RuntimeException('File too large');
              }

              $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
              $ext = ALLOWED[$mime] ?? throw new RuntimeException("Type {$mime} not allowed");

              $name = bin2hex(random_bytes(16)) . '.' . $ext;
              if (!move_uploaded_file($file['tmp_name'], $dir . '/' . $name)) {
                  throw new RuntimeException('Could not move file');
              }
              return $name;
          }

          // usage in a POST handler
          $saved = storeAvatar($_FILES['avatar'], __DIR__ . '/../storage/avatars');
          echo json_encode(['file' => $saved]);
        `, {
          notes: [
            [9, 'دايما شيك على `error` الأول (`UPLOAD_ERR_INI_SIZE` لو أكبر من `upload_max_filesize`).', 'Always check `error` first (`UPLOAD_ERR_INI_SIZE` if larger than `upload_max_filesize`).'],
            [19, '`finfo` بيقرا الـ magic bytes من الملف نفسه، مش `$file[\'type\']` اللي الـ browser بعته.', '`finfo` reads magic bytes from the file itself, not the browser-sent `$file[\'type\']`.'],
            [20, 'الـ extension بتيجي من whitelist إنت بتتحكم فيها، مش من اسم الملف.', 'The extension comes from your whitelist, never from the original filename.'],
            [22, 'اسم عشوائي: مفيش path traversal ولا overwrite ولا `shell.php.jpg`.', 'A random name prevents path traversal, overwrites and `shell.php.jpg` tricks.'],
          ],
          output: '{"file":"9f2c...e1.png"}',
        }),
        warn(
          "خزّن الـ uploads **بره** الـ document root (مش في `public/`) أو في object storage زي S3، واعرضهم عن طريق script بيتحقق من الصلاحيات. لو الـ web server ممكن ينفذ PHP في فولدر الـ uploads، ملف `.php` واحد = RCE.",
          'Store uploads **outside** the document root (not under `public/`) or in object storage like S3, and serve them through a script that checks permissions. If the web server can execute PHP in the uploads folder, one `.php` file means remote code execution.',
        ),
        table(
          [t('الإعداد في php.ini', 'php.ini setting'), t('بيتحكم في', 'Controls')],
          ['`upload_max_filesize`', t('أقصى حجم لملف واحد', 'Max size of one file')],
          ['`post_max_size`', t('أقصى حجم للـ request كله (لازم ≥ اللي فوق)', 'Max size of the whole request (must be ≥ the above)')],
          ['`max_file_uploads`', t('عدد الملفات في request واحد', 'Number of files per request')],
          ['`file_uploads`', t('تشغيل/إيقاف الرفع', 'Enable/disable uploads')],
        ),
      ]),
      sec('filesystem', t('القراءة والكتابة في الملفات', 'Reading and writing files'), [
        code('php', `
          <?php
          declare(strict_types=1);

          $path = __DIR__ . '/data/log.txt';

          // small files: one call
          file_put_contents($path, "first line\\n", LOCK_EX);
          file_put_contents($path, "second line\\n", FILE_APPEND | LOCK_EX);
          echo file_get_contents($path);

          // large files: stream line by line (constant memory)
          $h = fopen($path, 'rb') ?: throw new RuntimeException('Cannot open');
          try {
              while (($line = fgets($h)) !== false) {
                  echo strtoupper($line);
              }
          } finally {
              fclose($h);
          }

          // generators + SplFileObject for big CSVs
          function rows(string $csv): Generator
          {
              $f = new SplFileObject($csv);
              $f->setFlags(SplFileObject::READ_CSV | SplFileObject::SKIP_EMPTY | SplFileObject::READ_AHEAD);
              foreach ($f as $row) {
                  yield $row;
              }
          }
        `, {
          notes: [
            [7, '`LOCK_EX` بيمنع اتنين requests يكتبوا في نفس الوقت ويبوظوا الملف.', '`LOCK_EX` prevents two concurrent requests from corrupting the file.'],
            [9, '`file_get_contents` بيحمّل الملف كله في الـ memory — كويس للملفات الصغيرة بس.', '`file_get_contents` loads the whole file into memory — fine only for small files.'],
            [12, '`fopen` + `fgets` = memory ثابتة حتى لو الملف 5GB.', '`fopen` + `fgets` keeps memory flat even for a 5GB file.'],
            [22, 'Generator بيرجع صف صف من غير ما يحمّل الـ CSV كله.', 'A generator yields rows one by one without loading the whole CSV.'],
          ],
          output: `
            first line
            second line
            FIRST LINE
            SECOND LINE
          `,
        }),
        mistake(
          "`file_get_contents($_GET['file'])` = path traversal (`../../etc/passwd`) وكمان SSRF لأن الـ function بتقبل URLs. اعمل whitelist أو `basename()` + `realpath()` وتأكد إن الناتج جوه الفولدر المسموح.",
          "`file_get_contents($_GET['file'])` enables path traversal (`../../etc/passwd`) and SSRF, since the function accepts URLs. Whitelist names, or use `basename()` + `realpath()` and confirm the result stays inside the allowed folder.",
        ),
      ]),
      sec('json', t('الـ JSON صح', 'JSON done right'), [
        p(
          "`json_decode` القديم كان بيرجع `null` بصمت لو الـ JSON بايظ — ومش هتعرف تفرق بينه وبين JSON قيمته فعلا `null`. استخدم دايما `JSON_THROW_ON_ERROR`.",
          'Legacy `json_decode` silently returned `null` for broken JSON — indistinguishable from a JSON document whose value is `null`. Always use `JSON_THROW_ON_ERROR`.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          $raw = file_get_contents('php://input'); // body of a JSON POST
          $raw = $raw !== '' ? $raw : '{"name":"Sara","tags":["php","api"],"price":19.90}';

          try {
              $data = json_decode($raw, associative: true, flags: JSON_THROW_ON_ERROR);
          } catch (JsonException $e) {
              http_response_code(400);
              exit(json_encode(['error' => 'Invalid JSON: ' . $e->getMessage()]));
          }

          echo $data['name'], ' ', count($data['tags']), PHP_EOL;

          echo json_encode(
              ['city' => 'القاهرة', 'url' => 'https://x.com/a/b', 'price' => 19.90],
              JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION,
          ), PHP_EOL;

          var_dump(json_validate('{"ok":true}'));
        `, {
          notes: [
            [4, '`php://input` = الـ raw body. `$_POST` بيتملا بس لـ form-encoded.', '`php://input` is the raw body; `$_POST` is filled only for form-encoded requests.'],
            [8, '`associative: true` = arrays بدل `stdClass`.', '`associative: true` returns arrays instead of `stdClass`.'],
            [17, 'من غير `JSON_UNESCAPED_UNICODE` العربي هيطلع `\\u0627...`.', 'Without `JSON_UNESCAPED_UNICODE` Arabic becomes `\\u0627...` escapes.'],
            [20, '`json_validate` (PHP 8.3+) بيتحقق من غير ما يبني الـ array — أوفر في الـ memory.', '`json_validate` (PHP 8.3+) checks validity without building the structure — cheaper on memory.'],
          ],
          output: `
            Sara 2
            {"city":"القاهرة","url":"https://x.com/a/b","price":19.9}
            bool(true)
          `,
        }),
        tip(
          "للـ objects بتوعك نفذ `JsonSerializable` عشان تتحكم في شكل الـ output بدل ما تكشف كل الـ properties (زي `password_hash`).",
          'Implement `JsonSerializable` on your objects to control the output shape instead of exposing every property (such as `password_hash`).',
        ),
        version(
          "`json_validate()`: PHP 8.3+. الـ named arguments في `json_decode`: PHP 8.0+.",
          '`json_validate()`: PHP 8.3+. Named arguments in `json_decode`: PHP 8.0+.',
        ),
      ]),
      sec('http', t('نداء APIs خارجية: cURL', 'Calling external APIs: cURL'), [
        p(
          "PHP بتنادي APIs بطريقتين: `file_get_contents` مع stream context (بسيطة) أو cURL (كاملة: timeouts، headers، retries، TLS options). في المشاريع الكبيرة هتستخدم Guzzle أو Symfony HttpClient أو Laravel `Http`، وكلهم فوق cURL.",
          'PHP calls APIs in two ways: `file_get_contents` with a stream context (simple) or cURL (complete: timeouts, headers, retries, TLS options). Larger projects use Guzzle, Symfony HttpClient or Laravel `Http`, all built on cURL.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          function postJson(string $url, array $payload, string $token): array
          {
              $ch = curl_init($url);
              curl_setopt_array($ch, [
                  CURLOPT_POST => true,
                  CURLOPT_POSTFIELDS => json_encode($payload, JSON_THROW_ON_ERROR),
                  CURLOPT_HTTPHEADER => [
                      'Content-Type: application/json',
                      'Accept: application/json',
                      'Authorization: Bearer ' . $token,
                  ],
                  CURLOPT_RETURNTRANSFER => true,
                  CURLOPT_CONNECTTIMEOUT => 3,
                  CURLOPT_TIMEOUT => 10,
              ]);

              $body = curl_exec($ch);
              if ($body === false) {
                  $err = curl_error($ch);
                  curl_close($ch);
                  throw new RuntimeException("Network error: {$err}");
              }
              $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
              curl_close($ch);

              if ($status >= 400) {
                  throw new RuntimeException("HTTP {$status}: {$body}");
              }
              return json_decode($body, true, flags: JSON_THROW_ON_ERROR);
          }

          $res = postJson('https://httpbin.org/post', ['order' => 42], 'test-token');
          echo $res['json']['order'];
        `, {
          notes: [
            [15, 'من غير `RETURNTRANSFER` الـ response بيتطبع بدل ما يترجع.', 'Without `RETURNTRANSFER` the response is printed instead of returned.'],
            [16, 'timeouts إجبارية: الـ default بتاع cURL مفيش timeout، فـ API واقع يعلّق الـ PHP-FPM workers كلهم.', 'Timeouts are mandatory: cURL defaults to none, so one hung API can tie up every PHP-FPM worker.'],
            [21, '`false` = مشكلة network/DNS/TLS، مش HTTP error.', '`false` means a network/DNS/TLS failure, not an HTTP error.'],
            [29, 'cURL مش بيعتبر 404 أو 500 error؛ لازم تشيك على الـ status بنفسك.', 'cURL does not treat 404 or 500 as errors; you must check the status yourself.'],
          ],
          output: '42',
        }),
        diagram(`
          sequenceDiagram
            participant P as "PHP-FPM worker"
            participant A as "External API"
            P->>A: POST /charge (timeout 10s)
            alt responds in time
              A-->>P: 200 JSON
            else hangs
              P-->>P: CURLE_OPERATION_TIMEDOUT after 10s
            end
        `, t('الـ worker محجوز طول ما الـ request مستني — عشان كده الـ timeouts مهمة.', 'The worker is blocked while waiting — which is why timeouts matter.')),
        mistake(
          "`CURLOPT_SSL_VERIFYPEER => false` عشان \"يشتغل\". ده بيلغي حماية TLS كلها ويخليك عرضة لـ MITM. صلّح الـ CA bundle بدل كده.",
          '`CURLOPT_SSL_VERIFYPEER => false` "to make it work" disables TLS protection entirely and exposes you to MITM. Fix the CA bundle instead.',
        ),
        best(
          "غلّف كل API خارجي في class (مثلا `PaymobClient`) ورا interface، عشان تقدر تعمله fake في الـ tests وتحط retries و logging في مكان واحد.",
          'Wrap each external API in a class (e.g. `PaymobClient`) behind an interface so you can fake it in tests and centralize retries and logging.',
        ),
        ul(
          ['استخدم `CURLOPT_CONNECTTIMEOUT` (اتصال) و `CURLOPT_TIMEOUT` (الكل) الاتنين.', 'Set both `CURLOPT_CONNECTTIMEOUT` (connect) and `CURLOPT_TIMEOUT` (total).'],
          ['متعملش log للـ tokens والـ headers الحساسة.', 'Never log tokens or sensitive headers.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه أوثق طريقة تعرف بيها نوع الملف المرفوع؟', 'What is the most reliable way to determine an uploaded file\'s type?'),
        options: [t('`$_FILES[\'f\'][\'type\']`', '`$_FILES[\'f\'][\'type\']`'), t('الـ extension في الاسم', 'The filename extension'), t('`finfo` على المحتوى', '`finfo` on the content')],
        answer: 2,
        explanation: t("`$_FILES['f']['type']` والامتداد الاتنين جايين من الـ client وممكن يتزوروا.", "`$_FILES['f']['type']` and the file extension both come from the client and can be forged."),
        difficulty: 'beginner',
      },
      {
        q: t('`json_decode(\'{bad\')` من غير flags بيرجع إيه؟', 'What does `json_decode(\'{bad\')` return with no flags?'),
        options: ['`false`', '`null`', t('يرمي JsonException', 'Throws JsonException')],
        answer: 1,
        explanation: t('من غير `JSON_THROW_ON_ERROR` بيرجع `null` بصمت.', 'Without `JSON_THROW_ON_ERROR` it silently returns `null`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('API رجع 500. `curl_exec` بيرجع إيه؟', 'An API returns 500. What does `curl_exec` return?'),
        options: ['`false`', t('الـ body (string)', 'The body (string)'), t('exception', 'An exception')],
        answer: 1,
        explanation: t('الـ HTTP errors مش network errors؛ لازم تقرا `CURLINFO_RESPONSE_CODE`.', 'HTTP errors are not network errors; read `CURLINFO_RESPONSE_CODE`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Importer لـ CSV كبير', 'A large CSV importer'),
        difficulty: 'intermediate',
        requirements: [
          t('اقرا CSV فيه `email,name` (ممكن مليون سطر) بـ generator', 'Read an `email,name` CSV (possibly a million rows) with a generator'),
          t('تجاهل الـ header والإيميلات الغلط (`filter_var`)', 'Skip the header and invalid emails (`filter_var`)'),
          t('اطبع JSON summary: عدد الصالح والغلط', 'Print a JSON summary of valid and invalid counts'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

function rows(string $path): Generator
{
    $f = new SplFileObject($path);
    $f->setFlags(SplFileObject::READ_CSV | SplFileObject::SKIP_EMPTY | SplFileObject::READ_AHEAD);
    foreach ($f as $i => $row) {
        if ($i === 0) continue; // header
        yield $row;
    }
}

$valid = $invalid = 0;
foreach (rows($argv[1] ?? 'users.csv') as [$email, $name]) {
    filter_var($email, FILTER_VALIDATE_EMAIL) ? $valid++ : $invalid++;
}

echo json_encode(['valid' => $valid, 'invalid' => $invalid], JSON_THROW_ON_ERROR), PHP_EOL;
echo 'peak MB: ', round(memory_get_peak_usage() / 1048576, 1), PHP_EOL;`,
        },
        explanation: t('الـ generator بيخلي الـ memory ثابتة تقريبا مهما كبر الملف.', 'The generator keeps memory roughly constant regardless of file size.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تأمّن feature رفع الصور؟', 'How do you secure an image-upload feature?'),
        a: t(
          "شيك على `error` و `is_uploaded_file`، حدد الحجم، اعرف الـ MIME بـ `finfo` وقارنه بـ whitelist، ولّد اسم عشوائي واختار الـ extension بنفسك، خزّن بره الـ webroot أو في S3، امنع تنفيذ PHP في فولدر الـ uploads، واعمل re-encode للصورة (GD/Imagick) لو عايز تشيل أي payload أو EXIF.",
          'Check `error` and `is_uploaded_file`, cap the size, detect MIME with `finfo` against a whitelist, generate a random name with your own extension, store outside the webroot or in S3, disable PHP execution in the upload folder, and re-encode images (GD/Imagick) to strip payloads and EXIF.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('ليه الـ timeouts مهمة أكتر في PHP-FPM؟', 'Why do timeouts matter even more under PHP-FPM?'),
        a: t(
          "كل request بيحجز worker process طول مدته. لو API خارجي علّق ومفيش timeout، الـ workers (`pm.max_children`) بيخلصوا وكل الموقع يقع حتى الصفحات اللي مالهاش علاقة بالـ API.",
          'Each request occupies a worker process for its whole duration. If an external API hangs with no timeout, workers (`pm.max_children`) are exhausted and the whole site goes down, even pages unrelated to that API.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['php-forms-sessions', 'php-security-auth', 'php-rest-api', 'http'],
    realWorld: [
      t('رفع صور المنتجات والـ avatars ومستندات الـ KYC.', 'Uploading product images, avatars and KYC documents.'),
      t('ربط payment gateways و shipping APIs بـ cURL أو Guzzle.', 'Integrating payment gateways and shipping APIs via cURL or Guzzle.'),
      t('استيراد ملفات Excel/CSV كبيرة في لوحات التحكم.', 'Importing large Excel/CSV files in admin dashboards.'),
    ],
  },
];

export default lessons;
