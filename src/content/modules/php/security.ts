import { t, p, ul, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const group = t('الأمان والأداء', 'Security and Performance');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-security-auth
  {
    id: 'php-security-auth',
    title: t('الـ Authentication والأمان في PHP', 'Authentication and Security in PHP'),
    summary: t(
      'نظام login كامل بـ `password_hash`/`password_verify`، session fixation والـ cookie flags، الـ CSRF tokens، الـ XSS escaping، الـ rate limiting، وقائمة أمان عملية لأي app PHP.',
      'A complete login system with `password_hash`/`password_verify`, session fixation and cookie flags, CSRF tokens, XSS escaping, rate limiting, and a practical security checklist for any PHP app.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    group,
    prerequisites: ['php-forms-sessions', 'php-pdo'],
    objectives: [
      t('تخزن الباسوردات بـ `password_hash` (bcrypt/Argon2id) وتعمل rehash', 'Store passwords with `password_hash` (bcrypt/Argon2id) and rehash when needed'),
      t('تبني login/logout آمن بـ sessions و `session_regenerate_id`', 'Build secure login/logout with sessions and `session_regenerate_id`'),
      t('تحمي الـ forms من CSRF والـ output من XSS', 'Protect forms against CSRF and output against XSS'),
      t('تضيف rate limiting وsecurity headers', 'Add rate limiting and security headers'),
    ],
    sections: [
      sec('passwords', t('تخزين الباسوردات', 'Storing passwords'), [
        p(
          "الباسورد عمره ما يتخزن plain text، ولا بـ `md5` أو `sha1` أو `sha256` (دول سريعين جدا: GPU بيجرب مليارات في الثانية). محتاج hash **بطيء ومتعمد** وفيه salt عشوائي: bcrypt أو Argon2id. PHP بتعمل ده كله في function واحدة.",
          'A password is never stored in plain text, nor with `md5`, `sha1` or `sha256` (far too fast: a GPU tries billions per second). You need a **deliberately slow** hash with a random salt: bcrypt or Argon2id. PHP does all of this in one function.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          $hash = password_hash('S3cure!pass', PASSWORD_DEFAULT);
          echo $hash, PHP_EOL;

          var_dump(password_verify('S3cure!pass', $hash));
          var_dump(password_verify('wrong', $hash));

          $argon = password_hash('S3cure!pass', PASSWORD_ARGON2ID, [
              'memory_cost' => 65536, // KiB
              'time_cost' => 4,
              'threads' => 1,
          ]);
          echo substr($argon, 0, 30), '...', PHP_EOL;

          // on successful login: upgrade old hashes transparently
          if (password_needs_rehash($hash, PASSWORD_ARGON2ID)) {
              $hash = password_hash('S3cure!pass', PASSWORD_ARGON2ID);
              // UPDATE users SET password_hash = ? WHERE id = ?
          }
        `, {
          notes: [
            [4, '`PASSWORD_DEFAULT` حاليا bcrypt (cost 12 من PHP 8.4). الـ salt بيتولد ويتخزن جوه الـ hash نفسه.', '`PASSWORD_DEFAULT` is currently bcrypt (cost 12 since PHP 8.4). The salt is generated and embedded in the hash.'],
            [7, '`password_verify` بيقرا الـ algorithm والـ salt من الـ hash وبيقارن بـ constant time.', '`password_verify` reads algorithm and salt from the hash and compares in constant time.'],
            [10, 'Argon2id: memory-hard، أصعب على الـ GPUs.', 'Argon2id is memory-hard, which is tougher on GPUs.'],
            [18, 'لما تغير الـ algorithm أو الـ cost، الـ hashes القديمة بتتحدث مع كل login ناجح.', 'When you change algorithm or cost, old hashes are upgraded on each successful login.'],
          ],
          output: `
            $2y$12$Qm9b...k2u (60 chars)
            bool(true)
            bool(false)
            $argon2id$v=19$m=65536,t=4,p=1...
          `,
        }),
        tip(
          "column الـ `password_hash` خليه `VARCHAR(255)` عشان الـ algorithms الجاية ممكن تطلع hashes أطول.",
          'Make the `password_hash` column `VARCHAR(255)` because future algorithms may produce longer hashes.',
        ),
        warn(
          "bcrypt بيقرا أول 72 byte بس من الباسورد. لو بتسمح بباسوردات طويلة جدا، استخدم Argon2id.",
          'bcrypt only uses the first 72 bytes of the password. If you allow very long passwords, use Argon2id.',
        ),
      ]),
      sec('login', t('Login و logout بالـ sessions', 'Login and logout with sessions'), [
        code('php', `
          <?php
          declare(strict_types=1);

          session_start([
              'cookie_httponly' => true,
              'cookie_secure' => true,
              'cookie_samesite' => 'Lax',
              'use_strict_mode' => true,
          ]);

          function attemptLogin(PDO $pdo, string $email, string $password): bool
          {
              $stmt = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = ?');
              $stmt->execute([mb_strtolower(trim($email))]);
              $user = $stmt->fetch();

              // dummy hash keeps timing similar when the user does not exist
              $hash = $user['password_hash'] ?? '$2y$12$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG';
              if (!password_verify($password, $hash) || !$user) {
                  return false;
              }

              session_regenerate_id(true);
              $_SESSION['user_id'] = (int) $user['id'];
              $_SESSION['login_at'] = time();
              return true;
          }

          function logout(): void
          {
              $_SESSION = [];
              $p = session_get_cookie_params();
              setcookie(session_name(), '', time() - 3600, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
              session_destroy();
          }
        `, {
          notes: [
            [5, '`httponly`: الـ JavaScript مش هيقدر يقرا الـ session cookie (حماية من سرقتها بـ XSS).', '`httponly`: JavaScript cannot read the session cookie (protects it from XSS theft).'],
            [6, '`secure`: الـ cookie تتبعت على HTTPS بس.', '`secure`: the cookie is sent only over HTTPS.'],
            [8, '`use_strict_mode`: PHP ترفض session IDs مش هي اللي عملاها.', '`use_strict_mode`: PHP rejects session IDs it did not create.'],
            [18, 'بنعمل verify حتى لو اليوزر مش موجود عشان الوقت ميكشفش أنهي إيميلات مسجلة.', 'Verify even when the user is missing so response time does not reveal which emails exist.'],
            [19, 'نفس الرسالة للإيميل الغلط والباسورد الغلط.', 'Same result for wrong email and wrong password.'],
            [23, '`session_regenerate_id(true)` بعد الـ login = حماية من session fixation.', '`session_regenerate_id(true)` after login prevents session fixation.'],
          ],
        }),
        diagram(`
          sequenceDiagram
            participant A as Attacker
            participant V as Victim
            participant S as Server
            A->>V: link with PHPSESSID=abc
            V->>S: login using session abc
            Note over S: without regenerate, abc becomes authenticated
            A->>S: request with PHPSESSID=abc
            S-->>A: victim's account!
            Note over S: session_regenerate_id gives the victim a new id, abc stays anonymous
        `, t('الـ session fixation وإزاي `session_regenerate_id` بيمنعه.', 'Session fixation and how `session_regenerate_id` prevents it.')),
      ]),
      sec('csrf-xss', t('الـ CSRF والـ XSS', 'CSRF and XSS'), [
        p(
          "**CSRF**: موقع شرير بيخلي browser الضحية يبعت POST لموقعك، والـ browser بيبعت الـ cookies معاه أوتوماتيك. الحل: token عشوائي في الـ session لازم يرجع مع كل form. **XSS**: input المستخدم بيتعرض في الصفحة كـ HTML/JS. الحل: escape عند الـ output.",
          '**CSRF**: a malicious site makes the victim\'s browser POST to your site, and the browser attaches cookies automatically. Fix: a random token stored in the session that must come back with each form. **XSS**: user input rendered as HTML/JS. Fix: escape on output.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          function csrfToken(): string
          {
              return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
          }

          function verifyCsrf(): void
          {
              $sent = $_POST['_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
              if (!is_string($sent) || !hash_equals($_SESSION['csrf'] ?? '', $sent)) {
                  http_response_code(419);
                  exit('CSRF token mismatch');
              }
          }

          function e(?string $value): string
          {
              return htmlspecialchars($value ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
          }

          if ($_SERVER['REQUEST_METHOD'] === 'POST') {
              verifyCsrf();
          }
          $comment = '<script>alert(1)</script>';
          ?>
          <form method="post">
            <input type="hidden" name="_token" value="<?= e(csrfToken()) ?>">
            <textarea name="body"></textarea>
          </form>
          <p><?= e($comment) ?></p>
        `, {
          notes: [
            [6, '`random_bytes` = CSPRNG. متستخدمش `rand()` أو `uniqid()` لأي حاجة أمنية.', '`random_bytes` is a CSPRNG. Never use `rand()` or `uniqid()` for security.'],
            [12, '`hash_equals` = مقارنة constant-time؛ `===` ممكن يسرب معلومات بالتوقيت.', '`hash_equals` compares in constant time; `===` can leak via timing.'],
            [20, '`ENT_QUOTES` مهم عشان الـ attributes بـ single quotes.', '`ENT_QUOTES` matters for single-quoted attributes.'],
            [32, 'هيتعرض كنص: `&lt;script&gt;...`', 'Rendered as text: `&lt;script&gt;...`'],
          ],
          output: '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>',
        }),
        table(
          [t('السياق', 'Context'), t('الـ escaping الصح', 'Correct escaping')],
          [t('HTML body / attribute', 'HTML body / attribute'), '`htmlspecialchars(..., ENT_QUOTES)`'],
          [t('جوه `<script>`', 'Inside `<script>`'), '`json_encode($v, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT)`'],
          ['URL parameter', '`rawurlencode()` / `http_build_query()`'],
          ['`href` من المستخدم', t('اتأكد إن الـ scheme `http`/`https` (امنع `javascript:`)', 'Ensure the scheme is `http`/`https` (block `javascript:`)')],
        ),
        tip(
          "الـ `SameSite=Lax` cookie بيقلل الـ CSRF بشكل كبير، بس مش بديل كامل للـ token (subdomains، GET بيغير state، browsers قديمة).",
          '`SameSite=Lax` cookies greatly reduce CSRF but are not a full replacement for tokens (subdomains, state-changing GETs, old browsers).',
        ),
      ]),
      sec('hardening', t('Rate limiting و security headers', 'Rate limiting and security headers'), [
        code('php', `
          <?php
          declare(strict_types=1);

          // simple fixed-window limiter with APCu (use Redis when you have several servers)
          function tooManyAttempts(string $key, int $max = 5, int $window = 60): bool
          {
              $bucket = 'rl:' . $key . ':' . intdiv(time(), $window);
              apcu_add($bucket, 0, $window);
              return apcu_inc($bucket) > $max;
          }

          $key = 'login:' . ($_SERVER['REMOTE_ADDR'] ?? '') . ':' . strtolower($_POST['email'] ?? '');
          if (tooManyAttempts($key)) {
              http_response_code(429);
              header('Retry-After: 60');
              exit('Too many attempts');
          }

          header('X-Content-Type-Options: nosniff');
          header('X-Frame-Options: DENY');
          header('Referrer-Policy: strict-origin-when-cross-origin');
          header("Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'");
          header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
        `, {
          notes: [
            [7, 'مفتاح لكل window زمنية؛ بيتمسح لوحده بعد الـ TTL.', 'One key per time window; it expires automatically after the TTL.'],
            [12, 'المفتاح = IP + email: بيوقف الـ brute force على حساب واحد ومن IP واحد.', 'Key = IP + email: throttles brute force against one account from one IP.'],
            [22, 'الـ CSP أقوى طبقة ضد XSS: حتى لو فيه injection، الـ inline scripts مش هتشتغل.', 'CSP is the strongest XSS layer: even with an injection, inline scripts will not run.'],
            [23, 'HSTS: الـ browser يستخدم HTTPS دايما للدومين ده.', 'HSTS forces the browser to always use HTTPS for this domain.'],
          ],
        }),
        version(
          "PHP 8.4: الـ bcrypt default cost بقى 12 بدل 10. و `#[\\SensitiveParameter]` (PHP 8.2+) بيخفي الباسورد من الـ stack traces: `function login(string $email, #[\\SensitiveParameter] string $password)`.",
          'PHP 8.4 raised the default bcrypt cost from 10 to 12. `#[\\SensitiveParameter]` (PHP 8.2+) hides passwords from stack traces: `function login(string $email, #[\\SensitiveParameter] string $password)`.',
        ),
      ]),
      sec('checklist', t('Checklist الأمان', 'Security checklist'), [
        table(
          [t('الخطر', 'Threat'), t('الحماية في PHP', 'PHP defense')],
          ['SQL Injection', t('prepared statements دايما ([[php-pdo]])', 'Always prepared statements ([[php-pdo]])')],
          ['XSS', t('`htmlspecialchars` عند الـ output + CSP', '`htmlspecialchars` on output + CSP')],
          ['CSRF', t('token + `SameSite`', 'Token + `SameSite`')],
          ['Session hijacking/fixation', t('cookie flags + `session_regenerate_id`', 'Cookie flags + `session_regenerate_id`')],
          ['Brute force', t('rate limiting + lockout مؤقت', 'Rate limiting + temporary lockout')],
          [t('رفع ملفات خبيثة', 'Malicious uploads'), t('شوف [[php-files-json-http]]', 'See [[php-files-json-http]]')],
          [t('كشف الأخطاء', 'Error disclosure'), t('`display_errors=Off` في production', '`display_errors=Off` in production')],
          ['Object injection', t('ماتعملش `unserialize` على input', 'Never `unserialize` input')],
          [t('Dependencies قديمة', 'Outdated dependencies'), '`composer audit`'],
        ),
        mistake(
          "رسايل زي \"الإيميل ده مش مسجل\" في الـ login أو reset password. ده user enumeration. رجّع رسالة عامة واحدة.",
          'Messages like "this email is not registered" on login or password reset. That is user enumeration. Return one generic message.',
        ),
        mistake(
          "تخزين الـ role أو `is_admin` في cookie عادية. أي حاجة في الـ client ممكن تتعدل؛ خزّن الـ user id في الـ session واقرا الصلاحيات من الـ DB.",
          'Storing the role or `is_admin` in a plain cookie. Anything client-side can be edited; keep only the user id in the session and read permissions from the DB.',
        ),
        best(
          "Defense in depth: كل طبقة تفترض إن اللي قبلها ممكن يفشل. validation على الـ input، escaping على الـ output، least privilege في الـ DB، وlogging للـ security events.",
          'Defense in depth: each layer assumes the previous one may fail. Validate input, escape output, least privilege in the DB, and log security events.',
        ),
        ul(
          ['اعمل reset password بـ token عشوائي، مخزن كـ hash، صالح لمدة قصيرة، ويستخدم مرة واحدة.', 'Password reset: random token, stored hashed, short-lived and single-use.'],
          ['بعد تغيير الباسورد امسح كل الـ sessions التانية لليوزر.', 'After a password change, invalidate the user\'s other sessions.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `sha256($password)` مش كفاية؟', 'Why is `sha256($password)` not enough?'),
        options: [t('سريع جدا، فالـ brute force رخيص، ومن غير salt', 'Too fast, so brute force is cheap, and unsalted'), t('بيطلع hash قصير', 'The hash is too short'), t('مش موجود في PHP', 'Not available in PHP')],
        answer: 0,
        explanation: t('محتاج hash بطيء ومتعمد بـ salt: bcrypt/Argon2id.', 'You need a deliberately slow, salted hash: bcrypt/Argon2id.'),
        difficulty: 'beginner',
      },
      {
        q: t('إمتى تنادي `session_regenerate_id(true)`؟', 'When should you call `session_regenerate_id(true)`?'),
        options: [t('مع كل request', 'On every request'), t('بعد الـ login وأي تغيير في الصلاحيات', 'After login and any privilege change'), t('عند الـ logout بس', 'Only on logout')],
        answer: 1,
        explanation: t('ده بيمنع session fixation.', 'This prevents session fixation.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `hash_equals` بدل `===` للـ tokens؟', 'Why `hash_equals` rather than `===` for tokens?'),
        options: [t('أسرع', 'Faster'), t('constant-time فمش بيسرب معلومات بالتوقيت', 'Constant-time, so it leaks nothing via timing'), t('بيدعم UTF-8', 'Supports UTF-8')],
        answer: 1,
        explanation: t('`===` بيقف عند أول حرف مختلف.', '`===` stops at the first differing byte.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Password reset آمن', 'A secure password reset'),
        difficulty: 'advanced',
        requirements: [
          t('`requestReset(email)`: يولد token عشوائي، يخزن `hash(\'sha256\', token)` و `expires_at` بعد 30 دقيقة', '`requestReset(email)`: generate a random token, store `hash(\'sha256\', token)` and `expires_at` 30 minutes ahead'),
          t('نفس الرد سواء الإيميل موجود أو لأ', 'Same response whether or not the email exists'),
          t('`resetPassword(token, newPassword)`: يتحقق، يغير الباسورد، ويمسح الـ token', '`resetPassword(token, newPassword)`: verify, change the password, delete the token'),
        ],
        hints: [t('الـ token نفسه high-entropy فـ sha256 كفاية له (مش محتاج bcrypt).', 'The token is high-entropy, so sha256 suffices (no bcrypt needed).')],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

function requestReset(PDO $pdo, string $email): string
{
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([mb_strtolower(trim($email))]);
    if ($userId = $stmt->fetchColumn()) {
        $token = bin2hex(random_bytes(32));
        $pdo->prepare('REPLACE INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
            ->execute([$userId, hash('sha256', $token), date('Y-m-d H:i:s', time() + 1800)]);
        // sendMail($email, "https://shop.test/reset?token={$token}");
    }
    return 'If that email exists, a reset link has been sent.';
}

function resetPassword(PDO $pdo, string $token, #[\\SensitiveParameter] string $newPassword): bool
{
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > NOW() FOR UPDATE');
    $stmt->execute([hash('sha256', $token)]);
    $userId = $stmt->fetchColumn();
    if (!$userId) {
        $pdo->rollBack();
        return false;
    }
    $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($newPassword, PASSWORD_DEFAULT), $userId]);
    $pdo->prepare('DELETE FROM password_resets WHERE user_id = ?')->execute([$userId]);
    $pdo->commit();
    return true;
}`,
        },
        explanation: t('لو الـ DB اتسربت، الـ tokens المخزنة hashes مش صالحة للاستخدام. الـ token بيتمسح بعد الاستخدام والرد ثابت يمنع الـ enumeration.', 'If the DB leaks, stored token hashes are unusable. Tokens are deleted after use and a constant response prevents enumeration.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين XSS و CSRF.', 'Explain the difference between XSS and CSRF.'),
        a: t(
          "XSS: الـ attacker بيحقن script بيتنفذ **جوه موقعك** في browser الضحية — يقدر يعمل أي حاجة الضحية تقدر تعملها. الحماية: output escaping و CSP. CSRF: موقع تاني بيخلي browser الضحية يبعت request لموقعك بالـ cookies بتاعتها — بيقدر يعمل actions بس من غير ما يقرا الرد. الحماية: CSRF tokens و SameSite. لو عندك XSS، الـ CSRF tokens مش هتحميك لأن الـ script يقدر يقراها.",
          'XSS: the attacker injects a script that runs **inside your site** in the victim\'s browser and can do anything the victim can. Defense: output escaping and CSP. CSRF: another site makes the victim\'s browser send a request to yours with their cookies; it can trigger actions but not read responses. Defense: CSRF tokens and SameSite. With XSS present, CSRF tokens do not help because the script can read them.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إزاي تغير الـ hashing algorithm لمليون user من غير ما تجبرهم يغيروا الباسورد؟', 'How do you migrate a million users to a new hashing algorithm without forcing password resets?'),
        a: t(
          "مع كل login ناجح: `password_verify` بيشتغل على الـ hash القديم، وبعدين `password_needs_rehash` يقول إنه محتاج تحديث، فتعمل `password_hash` بالـ algorithm الجديد وتحفظه. لو الـ hashes القديمة ضعيفة جدا (md5)، ممكن تلفها: `password_hash(md5(pw))` لحد ما اليوزر يدخل.",
          'On each successful login, `password_verify` checks the old hash, then `password_needs_rehash` signals an upgrade, so you `password_hash` with the new algorithm and save it. If old hashes are very weak (md5), wrap them immediately — `password_hash(md5(pw))` — until the user logs in.',
        ),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['php-forms-sessions', 'php-pdo', 'php-files-json-http', 'php-rest-api', 'security'],
    realWorld: [
      t('Laravel `Hash::make` و `@csrf` و `{{ }}` escaping هي نفس الأدوات دي ملفوفة.', 'Laravel `Hash::make`, `@csrf` and `{{ }}` escaping are these same tools, wrapped.'),
      t('تسريبات كبيرة كتير حصلت بسبب passwords متخزنة بـ md5 أو sha1 من غير salt.', 'Many major breaches involved passwords stored as unsalted md5 or sha1.'),
    ],
  },
];

export default lessons;
