import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const advanced = t('PHP المتقدم', 'Advanced PHP');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-forms-sessions
  {
    id: 'php-forms-sessions',
    title: t('الـ Forms والـ Sessions والـ Cookies', 'Forms, Sessions and Cookies'),
    summary: t(
      'إزاي تستقبل form بـ `$_POST`، تعمل validation و CSRF protection و Post/Redirect/Get، وإزاي الـ sessions والـ cookies بيفتكروا المستخدم بين الـ requests بشكل آمن.',
      'Receiving a form via `$_POST`, validating it with CSRF protection and Post/Redirect/Get, and how sessions and cookies safely remember a user between requests.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: advanced,
    prerequisites: ['php-errors-exceptions'],
    objectives: [
      t('تقرا `$_GET` و `$_POST` و `$_SERVER` وتعمل validation صح', 'Read `$_GET`, `$_POST` and `$_SERVER` and validate correctly'),
      t('تطبق Post/Redirect/Get و flash messages', 'Apply Post/Redirect/Get and flash messages'),
      t('تفهم الـ session بتشتغل إزاي (cookie + ملف على السيرفر)', 'Understand how sessions work (a cookie + server-side storage)'),
      t('تأمّن الـ cookies والـ sessions: HttpOnly و Secure و SameSite و regenerate و CSRF', 'Secure cookies and sessions: HttpOnly, Secure, SameSite, regeneration and CSRF'),
    ],
    sections: [
      sec('form', t('استقبال form', 'Receiving a form'), [
        p(
          "لما form يتبعت بـ `method=\"post\"`، PHP بتعمل parse للـ body (لو `application/x-www-form-urlencoded` أو `multipart/form-data`) وتحطه في `$_POST`. الـ query string دايما في `$_GET`. والـ method والـ headers في `$_SERVER`. أي حاجة في الـ superglobals دي **input مش موثوق**.",
          'When a form is submitted with `method="post"`, PHP parses the body (for `application/x-www-form-urlencoded` or `multipart/form-data`) into `$_POST`. The query string always lands in `$_GET`; the method and headers in `$_SERVER`. Everything in these superglobals is **untrusted input**.',
        ),
        code('php', `
          <?php
          // contact.php
          declare(strict_types=1);
          session_start();

          $errors = [];
          $old = ['name' => '', 'email' => '', 'message' => ''];

          if ($_SERVER['REQUEST_METHOD'] === 'POST') {
              $old = [
                  'name' => trim((string) ($_POST['name'] ?? '')),
                  'email' => trim((string) ($_POST['email'] ?? '')),
                  'message' => trim((string) ($_POST['message'] ?? '')),
              ];

              if (!hash_equals($_SESSION['csrf'] ?? '', (string) ($_POST['_token'] ?? ''))) {
                  http_response_code(419);
                  exit('Session expired, reload the page.');
              }
              if (mb_strlen($old['name']) < 2) $errors['name'] = 'Name is too short';
              if (!filter_var($old['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Invalid email';
              if (mb_strlen($old['message']) > 2000) $errors['message'] = 'Message too long';

              if (!$errors) {
                  // save to DB / send email ...
                  $_SESSION['flash'] = 'Thanks! We will reply soon.';
                  header('Location: /contact.php', true, 303);
                  exit;
              }
          }

          $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
          $flash = $_SESSION['flash'] ?? null;
          unset($_SESSION['flash']);
          $e = fn(string $v): string => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
          ?>
          <?php if ($flash): ?><p class="ok"><?= $e($flash) ?></p><?php endif; ?>
          <form method="post" action="/contact.php">
            <input type="hidden" name="_token" value="<?= $e($_SESSION['csrf']) ?>">
            <input name="name" value="<?= $e($old['name']) ?>"> <?= $e($errors['name'] ?? '') ?>
            <input name="email" type="email" value="<?= $e($old['email']) ?>"> <?= $e($errors['email'] ?? '') ?>
            <textarea name="message"><?= $e($old['message']) ?></textarea>
            <button>Send</button>
          </form>
        `, {
          notes: [
            [9, 'نفس الملف بيعرض الـ form (GET) ويعالجه (POST).', 'The same file renders the form (GET) and handles it (POST).'],
            [11, 'الـ cast لـ `string` بيحمي لو حد بعت `name[]=x` (array).', 'Casting to `string` guards against someone sending `name[]=x` (an array).'],
            [16, 'CSRF check بـ `hash_equals` (constant-time).', 'CSRF check with `hash_equals` (constant time).'],
            [27, 'Post/Redirect/Get: بعد النجاح redirect بـ 303 عشان الـ refresh مايبعتش الـ form تاني.', 'Post/Redirect/Get: redirect with 303 on success so a refresh does not resubmit.'],
            [32, 'token عشوائي لكل session بـ `random_bytes` (CSPRNG).', 'A random per-session token via `random_bytes` (a CSPRNG).'],
            [34, 'الـ flash message بتتعرض مرة واحدة وتتمسح.', 'The flash message displays once and is removed.'],
            [35, 'helper للـ escaping — أي output من المستخدم لازم يعدي منه (XSS).', 'An escaping helper — all user-originated output must pass through it (XSS).'],
          ],
        }),
        diagram(`
          sequenceDiagram
            participant U as Browser
            participant S as contact.php
            U->>S: GET /contact.php
            S-->>U: form + hidden _token
            U->>S: POST name, email, _token
            alt invalid
              S-->>U: 200 form again with errors and old values
            else valid
              S->>S: save, set flash in session
              S-->>U: 303 See Other, Location /contact.php
              U->>S: GET /contact.php
              S-->>U: page with flash message
            end
        `, t('Post/Redirect/Get', 'Post/Redirect/Get')),
      ]),
      sec('cookies', t('الـ Cookies', 'Cookies'), [
        p(
          "الـ cookie قيمة صغيرة (~4KB) السيرفر بيطلب من الـ browser يخزنها عن طريق header `Set-Cookie`، والـ browser بيرجعها مع كل request لنفس الـ domain. يعني الـ cookie **عند المستخدم** وهو يقدر يقراها ويعدّلها — ماتحطش فيها حاجة حساسة أو حاجة بتثق فيها من غير توقيع.",
          'A cookie is a small value (~4KB) the server asks the browser to store via a `Set-Cookie` header; the browser sends it back on every request to that domain. The cookie lives **with the user**, who can read and edit it — never put sensitive or trusted data in it without a signature.',
        ),
        code('php', `
          <?php
          setcookie('theme', 'dark', [
              'expires' => time() + 60 * 60 * 24 * 365,
              'path' => '/',
              'secure' => true,
              'httponly' => true,
              'samesite' => 'Lax',
          ]);

          $theme = $_COOKIE['theme'] ?? 'light';
          $theme = in_array($theme, ['light', 'dark'], true) ? $theme : 'light';

          // delete: same name/path, expiry in the past
          setcookie('theme', '', ['expires' => time() - 3600, 'path' => '/']);
        `, {
          notes: [
            [2, 'لازم قبل أي output، لأنها header.', 'Must be called before any output, since it is a header.'],
            [5, '`secure`: بتتبعت على HTTPS بس.', '`secure`: sent over HTTPS only.'],
            [6, '`httponly`: الـ JavaScript مايقدرش يقراها — بيقلل ضرر الـ XSS.', '`httponly`: JavaScript cannot read it — limits XSS damage.'],
            [7, '`samesite=Lax`: مابتتبعتش مع POST requests من مواقع تانية — حماية CSRF أساسية.', '`samesite=Lax`: not sent on cross-site POSTs — baseline CSRF protection.'],
            [11, 'القيمة جاية من المستخدم: whitelist.', 'The value comes from the user: whitelist it.'],
          ],
        }),
        tip(
          "تفاصيل الـ cookie attributes والـ headers على مستوى HTTP في [[http]].",
          'Cookie attributes and headers at the HTTP level are covered in [[http]].',
        ),
      ]),
      sec('sessions', t('الـ Sessions', 'Sessions'), [
        p(
          "الـ session بتحل مشكلة الـ shared-nothing: الداتا بتتخزن **على السيرفر** (ملفات افتراضيا، أو Redis)، والـ browser معاه cookie فيها ID عشوائي بس (`PHPSESSID`). كل request، `session_start()` بيقرا الـ ID، يحمل الداتا في `$_SESSION`، وفي آخر الـ request بيكتبها تاني.",
          'Sessions solve the shared-nothing problem: data is stored **on the server** (files by default, or Redis) and the browser holds only a cookie with a random ID (`PHPSESSID`). On each request `session_start()` reads the ID, loads data into `$_SESSION`, and writes it back at the end of the request.',
        ),
        diagram(`
          flowchart LR
            B["Browser cookie: PHPSESSID=a8f3..."] -->|"every request"| P["session_start()"]
            P --> St[("Session store: files or Redis")]
            St -->|"sess_a8f3...: user_id=7, cart=[...]"| P
            P --> G["$_SESSION array"]
            G -->|"end of request: write back"| St
        `),
        code('php', `
          <?php
          // login.php (after verifying the password - see the auth lesson)
          session_start([
              'cookie_httponly' => true,
              'cookie_secure' => true,
              'cookie_samesite' => 'Lax',
              'use_strict_mode' => true,
          ]);

          session_regenerate_id(true);
          $_SESSION['user_id'] = $user['id'];
          $_SESSION['login_at'] = time();

          // anywhere else
          session_start();
          $userId = $_SESSION['user_id'] ?? null;
          if ($userId === null) {
              header('Location: /login.php');
              exit;
          }
          session_write_close();   // release the lock early if you only read

          // logout.php
          session_start();
          $_SESSION = [];
          session_destroy();
          setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => '/']);
        `, {
          notes: [
            [7, '`use_strict_mode` بيرفض session IDs مااتعملتش من السيرفر.', '`use_strict_mode` rejects session IDs the server did not create.'],
            [10, '**مهم جدا**: ID جديد بعد الـ login يمنع session fixation.', '**Critical**: a new ID after login prevents session fixation.'],
            [21, 'الـ file sessions بتعمل lock: requests متوازية لنفس اليوزر بتستنى بعض. اقفلها بدري لو مش هتكتب.', 'File sessions lock: parallel requests from one user wait on each other. Close early if not writing.'],
            [26, 'الـ logout الكامل: امسح الداتا، الملف، والـ cookie.', 'Full logout: clear data, the file and the cookie.'],
          ],
        }),
        table(
          ['', 'Cookie', 'Session'],
          [t('الداتا فين', 'Data lives'), t('في الـ browser', 'In the browser'), t('على السيرفر', 'On the server')],
          [t('الحجم', 'Size'), '~4KB', t('مفتوح (بس خليه صغير)', 'Open-ended (keep it small)')],
          [t('المستخدم يعدّلها؟', 'User can edit?'), t('أيوه', 'Yes'), t('لأ (بيشوف الـ ID بس)', 'No (sees only the ID)')],
          [t('الاستخدام', 'Use for'), t('تفضيلات، remember-me token', 'Preferences, remember-me token'), t('الـ login، الـ cart، الـ flash، الـ CSRF token', 'Login, cart, flash, CSRF token')],
          ['Scaling', t('مفيش مشكلة', 'No issue'), t('محتاج shared store (Redis) مع أكتر من سيرفر', 'Needs a shared store (Redis) across servers')],
        ),
        warn(
          "مع أكتر من سيرفر ورا load balancer، الـ file sessions مش هتشتغل (كل سيرفر عنده ملفاته). استخدم `session.save_handler = redis` أو sticky sessions.",
          'Behind a load balancer with several servers, file sessions break (each server has its own files). Use `session.save_handler = redis` or sticky sessions.',
        ),
        mistake(
          "إنك تحط `is_admin=1` في cookie وتثق فيها. المستخدم يفتح DevTools ويغيرها. الصلاحيات مكانها الـ session أو الـ DB.",
          'Storing `is_admin=1` in a cookie and trusting it. The user opens DevTools and changes it. Permissions belong in the session or the DB.',
        ),
        best(
          "regenerate الـ ID بعد الـ login وتغيير الصلاحيات، cookie flags (`HttpOnly`، `Secure`، `SameSite`)، idle timeout، CSRF token لكل form بيعدّل حاجة، و PRG بعد كل POST ناجح.",
          'Regenerate the ID after login and privilege changes, set cookie flags (`HttpOnly`, `Secure`, `SameSite`), use an idle timeout, a CSRF token on every state-changing form, and PRG after every successful POST.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `session_regenerate_id(true)` بعد الـ login؟', 'Why call `session_regenerate_id(true)` after login?'),
        options: [t('performance', 'Performance'), t('يمنع session fixation', 'Prevents session fixation'), t('يمسح الـ cart', 'Clears the cart'), t('يمد الـ session', 'Extends the session')],
        answer: 1,
        explanation: t('الـ attacker مش هيقدر يستخدم ID كان زرعه قبل الـ login.', 'An attacker cannot reuse an ID planted before login.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ flag اللي بيمنع JavaScript يقرا الـ cookie؟', 'Which flag stops JavaScript from reading a cookie?'),
        options: ['Secure', 'HttpOnly', 'SameSite', 'Path'],
        answer: 1,
        explanation: t('`document.cookie` مش هيشوفها.', '`document.cookie` will not see it.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه فايدة الـ redirect بـ 303 بعد POST ناجح؟', 'What does a 303 redirect after a successful POST achieve?'),
        options: [t('SEO', 'SEO'), t('الـ refresh مايبعتش الـ form تاني', 'Refreshing does not resubmit the form'), t('أمان الـ cookies', 'Cookie security'), t('caching', 'Caching')],
        answer: 1,
        explanation: t('ده الـ Post/Redirect/Get pattern.', 'That is the Post/Redirect/Get pattern.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ session data بتتخزن فين افتراضيا؟', 'Where is session data stored by default?'),
        options: [t('في الـ cookie', 'In the cookie'), t('ملفات على السيرفر', 'Files on the server'), t('localStorage', 'localStorage'), t('MySQL', 'MySQL')],
        answer: 1,
        explanation: t('`session.save_path`، وممكن تغيرها لـ Redis.', '`session.save_path`; switchable to Redis.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Session cart بسيط', 'A simple session cart'),
        difficulty: 'intermediate',
        requirements: [
          t('`cart.php` بيقبل POST بـ `action=add|remove` و `sku` و `qty`', '`cart.php` accepts POST with `action=add|remove`, `sku` and `qty`'),
          t('يتحقق من CSRF token و qty بين 1 و 10 و sku من whitelist', 'Validates a CSRF token, qty between 1 and 10, and a whitelisted sku'),
          t('يخزن الـ cart في `$_SESSION[\'cart\']` ويعمل PRG', "Stores the cart in `$_SESSION['cart']` and applies PRG"),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);
session_start();

const PRODUCTS = ['LAP-15' => 25000, 'MOU-01' => 350];
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$_SESSION['cart'] ??= [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($_SESSION['csrf'], (string) ($_POST['_token'] ?? ''))) {
        http_response_code(419);
        exit;
    }
    $sku = (string) ($_POST['sku'] ?? '');
    $qty = filter_var($_POST['qty'] ?? 1, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 10]]);
    if (!array_key_exists($sku, PRODUCTS) || $qty === false) {
        http_response_code(422);
        exit('Invalid item');
    }

    match ($_POST['action'] ?? '') {
        'add' => $_SESSION['cart'][$sku] = min(10, ($_SESSION['cart'][$sku] ?? 0) + $qty),
        'remove' => (function () use ($sku) { unset($_SESSION['cart'][$sku]); })(),
        default => null,
    };

    header('Location: /cart.php', true, 303);
    exit;
}

$total = 0;
foreach ($_SESSION['cart'] as $sku => $qty) {
    $total += PRODUCTS[$sku] * $qty;
}
echo json_encode(['cart' => $_SESSION['cart'], 'total' => $total]);`,
        },
        explanation: t(
          'السعر بييجي من الـ whitelist على السيرفر — عمرك ما تاخد السعر من الـ form. الـ cart بيخزن sku و qty بس، والإجمالي بيتحسب كل مرة.',
          'Prices come from the server-side whitelist — never take the price from the form. The cart stores only sku and qty, and the total is recomputed each time.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ session بتشتغل إزاي في PHP، وإيه اللي يتغير لما يبقى عندك 3 سيرفرات.', 'Explain how PHP sessions work, and what changes with three servers.'),
        a: t(
          '`session_start()` بيقرا الـ session ID من cookie `PHPSESSID` (أو يعمل واحد جديد)، يحمل الداتا المتخزنة (ملف `sess_<id>` افتراضيا) في `$_SESSION` ويعمل lock، وفي آخر الـ request بيعمل serialize ويكتب. مع 3 سيرفرات كل واحد عنده ملفاته، فالمستخدم ممكن يتعمله logout لما الـ LB يوديه لسيرفر تاني. الحل shared store (Redis/Memcached) أو sticky sessions (أضعف)، أو stateless tokens.',
          '`session_start()` reads the ID from the `PHPSESSID` cookie (or creates one), loads stored data (a `sess_<id>` file by default) into `$_SESSION` with a lock, and serializes it back at the end of the request. With three servers each has its own files, so users appear logged out when the LB routes elsewhere. Fix: a shared store (Redis/Memcached), sticky sessions (weaker), or stateless tokens.',
        ),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('إزاي تحمي form من CSRF في PHP من غير framework؟', 'How do you protect a form from CSRF in plain PHP?'),
        a: t(
          'token عشوائي (`random_bytes(32)`) في الـ session، يتحط hidden field في كل form بيعدّل state، ويتقارن بـ `hash_equals` في الـ POST. ومعاه `SameSite=Lax` على الـ session cookie كطبقة تانية. الـ GET requests ماتعدّلش state أبدا.',
          'A random token (`random_bytes(32)`) stored in the session, emitted as a hidden field in every state-changing form, and compared with `hash_equals` on POST. Add `SameSite=Lax` on the session cookie as a second layer. GET requests must never change state.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['php-security-auth', 'http', 'security'],
    realWorld: [
      t('Laravel بيعمل نفس الحاجات دي أوتوماتيك: `@csrf`، `old()`، flash sessions، و `redirect()->back()->withErrors()`.', 'Laravel automates all of this: `@csrf`, `old()`, flash sessions and `redirect()->back()->withErrors()`.'),
      t('المتاجر الكبيرة بتخزن الـ sessions في Redis عشان الـ horizontal scaling.', 'Large stores keep sessions in Redis for horizontal scaling.'),
    ],
  },
];

export default lessons;
