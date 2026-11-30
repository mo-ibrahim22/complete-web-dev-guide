import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-password-hashing',
  title: t('تخزين الـ Passwords: الـ Hashing والـ Salt والـ Argon2id', 'Storing Passwords: Hashing, Salts and Argon2id'),
  summary: t(
    'ليه الـ password مايتخزنش plain ولا encrypted ولا SHA-256، إزاي الـ salt والـ slow hashing بيوقفوا الـ GPU cracking، اختيار Argon2id/bcrypt وparameters بتاعتهم، الـ rehash، الـ pepper، وسياسة passwords حديثة حسب NIST.',
    'Why passwords must not be stored plain, encrypted, or as SHA-256, how salts and slow hashing stop GPU cracking, choosing Argon2id/bcrypt and their parameters, rehashing, peppers, and a modern NIST-aligned password policy.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الـ Authentication', 'Authentication'),
  prerequisites: ['security-authn-vs-authz'],
  objectives: [
    t('تفرق بين الـ hashing والـ encryption وتعرف ليه الـ passwords لازم تتعمل hash', 'Distinguish hashing from encryption and know why passwords must be hashed'),
    t('تشرح الـ salt والـ rainbow tables والـ GPU cracking', 'Explain salts, rainbow tables and GPU cracking'),
    t('تستخدم Argon2id أو bcrypt بـ parameters صح في Node و PHP/Laravel', 'Use Argon2id or bcrypt with correct parameters in Node and PHP/Laravel'),
    t('تعمل migration لـ hashes قديمة (MD5/SHA1) من غير ما تجبر اليوزرز يغيروا الـ password', 'Migrate legacy hashes (MD5/SHA1) without forcing users to reset'),
    t('تكتب password policy حديثة وتمنع الـ user enumeration بالـ timing', 'Write a modern password policy and prevent timing-based user enumeration'),
  ],
  sections: [
    sec('the-problem', t('المشكلة: الـ DB هتتسرب في يوم من الأيام', 'The problem: your DB will leak one day'), [
      p(
        "بص، افترض دايماً إن الـ database بتاعتك هتتسرب: SQL injection، backup منسي على S3، موظف زعلان، أو dump في laptop اتسرق. السؤال مش \"هل\" لكن \"لما يحصل، المهاجم هيعمل إيه بالـ passwords؟\". والمشكلة أكبر من موقعك: الناس بتكرر نفس الـ password في الـ email والبنك، فالتسريب عندك = **credential stuffing** عند غيرك.",
        "Always assume your database will leak: SQL injection, a forgotten backup on S3, a disgruntled employee, or a dump on a stolen laptop. The question is not \"if\" but \"when it happens, what can the attacker do with the passwords?\". And the damage extends beyond your site: people reuse passwords for email and banking, so your leak becomes **credential stuffing** elsewhere.",
      ),
      table(
        [t('طريقة التخزين', 'Storage method'), t('لو الـ DB اتسربت', 'If the DB leaks'), t('الحكم', 'Verdict')],
        [t('Plain text', 'Plain text'), t('كل الـ passwords مكشوفة فوراً', 'Every password exposed instantly'), t('❌ كارثة', '❌ Disaster')],
        [t('Encryption (AES)', 'Encryption (AES)'), t('الـ key غالباً على نفس السيرفر ← فك كل حاجة', 'The key usually sits on the same server → decrypt everything'), t('❌ قابل للعكس', '❌ Reversible')],
        [t('MD5 / SHA-256 من غير salt', 'Unsalted MD5 / SHA-256'), t('rainbow tables + نفس الـ password = نفس الـ hash', 'Rainbow tables + identical passwords share a hash'), t('❌', '❌')],
        [t('SHA-256 + salt', 'SHA-256 + salt'), t('GPU بيجرب مليارات في الثانية', 'A GPU tries billions per second'), t('❌ سريع زيادة', '❌ Too fast')],
        [t('Argon2id / bcrypt / scrypt', 'Argon2id / bcrypt / scrypt'), t('كل تخمين بياخد وقت وميموري ← الـ cracking بطيء جداً', 'Each guess costs time and memory → cracking is very slow'), t('✅', '✅')],
      ),
      p(
        "الفرق المهم: الـ **encryption** two-way (في key بيرجع الأصل)، والـ **hashing** one-way. إحنا مش محتاجين نعرف الـ password الأصلي أبداً — محتاجين بس نتأكد إن اللي اليوزر كتبه دلوقتي هو نفس اللي كتبه وقت التسجيل. فبنعمل hash للاتنين ونقارن. التفاصيل الكاملة للـ encryption في [[security-encryption]].",
        "The key distinction: **encryption** is two-way (a key recovers the original), **hashing** is one-way. We never need the original password — we only need to check that what the user typed now matches what they typed at sign-up. So we hash both and compare. Encryption is covered fully in [[security-encryption]].",
      ),
    ]),
    sec('attacks', t('المهاجم بيكسر الـ hashes إزاي؟', 'How attackers crack hashes'), [
      p(
        "الـ hash مش بيتعكس رياضياً، بس المهاجم مش محتاج يعكسه: بياخد list فيها مليارات passwords محتملة (من تسريبات قديمة زي RockYou + قواعد تعديل زي `Password1!`)، ويعمل hash لكل واحدة، ويقارن. ده اسمه **offline dictionary attack**، ومفيش rate limiting يوقفه لأنه شغال على جهازه.",
        "A hash cannot be mathematically reversed, but the attacker does not need to reverse it: they take a list of billions of candidate passwords (from old leaks like RockYou plus mangling rules like `Password1!`), hash each, and compare. This is an **offline dictionary attack**, and no rate limiting can stop it because it runs on their machine.",
      ),
      ul(
        ["**Rainbow tables**: hashes محسوبة مسبقاً لملايين الـ passwords. لو مفيش salt، lookup واحد يكسر الـ hash.", "**Rainbow tables**: precomputed hashes for millions of passwords. Without a salt, one lookup cracks a hash."],
        ["**الـ Salt**: قيمة عشوائية (16 byte مثلاً) unique لكل يوزر بتتحط مع الـ password قبل الـ hash. بتقتل الـ rainbow tables، وبتخلي اتنين بنفس الـ password ليهم hashes مختلفة، فالمهاجم لازم يهاجم كل يوزر لوحده. الـ salt **مش سر** — بيتخزن جنب الـ hash.", "**Salt**: a random value (e.g. 16 bytes) unique per user, combined with the password before hashing. It defeats rainbow tables and makes identical passwords hash differently, so each user must be attacked separately. The salt is **not secret** — it is stored next to the hash."],
        ["**الـ GPU/ASIC**: الـ SHA-256 معمول عشان يبقى سريع. كارت RTX واحد بيعمل عشرات المليارات SHA-256 في الثانية. password من 8 حروف lowercase (~200 مليار احتمال) بتتكسر في ثواني.", "**GPUs/ASICs**: SHA-256 is designed to be fast. A single RTX card computes tens of billions of SHA-256 hashes per second. An 8-character lowercase password (~200 billion candidates) falls in seconds."],
        ["**الحل — Slow, memory-hard hashing**: لو كل hash بياخد 50ms و 19 MiB ميموري، الـ GPU مش هيقدر يشغل آلاف منهم بالتوازي (الميموري محدودة)، فالسرعة بتقع من مليارات لآلاف في الثانية.", "**The fix — slow, memory-hard hashing**: if each hash takes 50 ms and 19 MiB of memory, a GPU cannot run thousands in parallel (memory is limited), so throughput drops from billions to thousands per second."],
      ),
      diagram(t(`
        flowchart LR
          PW["password اليوزر"] --> C["hash function بطيئة<br/>Argon2id"]
          S["salt عشوائي 16 byte"] --> C
          PR["parameters: m, t, p"] --> C
          C --> H["$argon2id$v=19$m=19456,t=2,p=1$salt$hash"]
          H --> DB[("users.password_hash")]
      `, `
        flowchart LR
          PW["user password"] --> C["slow hash function<br/>Argon2id"]
          S["random 16-byte salt"] --> C
          PR["parameters: m, t, p"] --> C
          C --> H["$argon2id$v=19$m=19456,t=2,p=1$salt$hash"]
          H --> DB[("users.password_hash")]
      `), t('الـ algorithm والـ parameters والـ salt كلهم بيتخزنوا في string واحد (PHC format)، فالـ verify مش محتاج أي حاجة تانية.', 'The algorithm, parameters and salt all live in one string (PHC format), so verification needs nothing else.')),
    ]),
    sec('algorithms', t('أي algorithm تختار؟', 'Which algorithm to choose'), [
      table(
        ['Algorithm', t('النوع', 'Type'), t('الـ parameters الموصى بيها (OWASP)', 'Recommended parameters (OWASP)'), t('ملاحظات', 'Notes')],
        ['Argon2id', t('memory-hard', 'Memory-hard'), 'm=19 MiB, t=2, p=1  (or m=46 MiB, t=1)', t('الاختيار الأول. كسب Password Hashing Competition 2015.', 'First choice. Won the 2015 Password Hashing Competition.')],
        ['scrypt', t('memory-hard', 'Memory-hard'), 'N=2^17, r=8, p=1', t('كويس، موجود built-in في `node:crypto`.', 'Good; built into `node:crypto`.')],
        ['bcrypt', t('CPU-hard', 'CPU-hard'), t('cost ≥ 10 (Laravel default 12)', 'cost ≥ 10 (Laravel defaults to 12)'), t('مقبول للأنظمة الموجودة. بيقص أي input بعد 72 byte.', 'Acceptable for existing systems. Truncates input after 72 bytes.')],
        ['PBKDF2-HMAC-SHA256', t('CPU فقط', 'CPU only'), t('600,000 iteration', '600,000 iterations'), t('لو محتاج FIPS-140 compliance بس. ضعيف قدام الـ GPUs.', 'Only when FIPS-140 compliance is required. Weak against GPUs.')],
        ['MD5 / SHA-1 / SHA-256', t('fast hash', 'Fast hash'), '—', t('❌ مش للـ passwords أبداً', '❌ Never for passwords')],
      ),
      tip(
        "اظبط الـ parameters على السيرفر بتاعك: الهدف إن الـ hash ياخد حوالي 50-250ms. أقل من كده سهل على المهاجم، وأكتر من كده الـ login endpoint نفسه يبقى DoS vector (كل request بياكل CPU وميموري).",
        "Tune parameters on your own hardware: aim for roughly 50–250 ms per hash. Less is easy for attackers; more turns the login endpoint itself into a DoS vector (each request burns CPU and memory).",
      ),
      warn(
        "الـ bcrypt بيتجاهل أي حاجة بعد أول 72 byte. passphrase طويلة بالعربي (كل حرف 2 byte في UTF-8) ممكن تتقص بدري. ماتعملش pre-hash بـ SHA-256 وتديه الـ raw bytes (فيها null bytes بتقص الـ input)؛ لو لازم، اعمل base64 للـ digest — أو الأحسن استخدم Argon2id.",
        "bcrypt ignores everything after the first 72 bytes. A long Arabic passphrase (2 bytes per character in UTF-8) can be truncated early. Do not pre-hash with SHA-256 and feed raw bytes (null bytes truncate input); if you must, base64-encode the digest — or better, use Argon2id.",
      ),
    ]),
    sec('node', t('في Node.js', 'In Node.js'), [
      code('typescript', `
        import argon2 from 'argon2';

        const OPTS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

        export async function hashPassword(plain: string): Promise<string> {
          return argon2.hash(plain.normalize('NFKC'), OPTS);
        }

        // A real hash of a random string, used when the user does not exist
        const DUMMY_HASH = await argon2.hash(crypto.randomUUID(), OPTS);

        export async function login(email: string, plain: string) {
          const user = await db.users.findByEmail(email.toLowerCase());
          const ok = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, plain.normalize('NFKC'));
          if (!user || !ok) throw new InvalidCredentials();          // same error either way

          if (argon2.needsRehash(user.passwordHash, OPTS)) {          // parameters were upgraded
            await db.users.update(user.id, { passwordHash: await hashPassword(plain) });
          }
          return user;
        }
      `, {
        notes: [
          [3, '`memoryCost` بالـ KiB: 19456 = 19 MiB. ده الـ baseline بتاع OWASP.', '`memoryCost` is in KiB: 19456 = 19 MiB. This is the OWASP baseline.'],
          [6, 'الـ `normalize` بيخلي "é" المكتوبة بطريقتين Unicode مختلفتين تعمل نفس الـ hash.', '`normalize` makes an "é" typed as two different Unicode sequences produce the same hash.'],
          [10, 'لو اليوزر مش موجود ورجعنا فوراً، الـ response هيبقى أسرع بـ 50ms ← المهاجم يعرف مين عنده account (user enumeration). فبنعمل verify وهمي.', 'If we returned immediately for unknown users, the response would be ~50 ms faster → attackers learn who has an account (user enumeration). So we run a dummy verify.'],
          [15, 'نفس الرسالة "email أو password غلط" في الحالتين.', 'The same "invalid email or password" message in both cases.'],
          [17, 'وقت الـ login بس معانا الـ plain password، فده الوقت الوحيد اللي نقدر نرفع فيه الـ parameters.', 'Login is the only time we hold the plain password, so it is the only moment we can upgrade the parameters.'],
        ],
      }),
      code('typescript', `
        // No native dependency? scrypt is built into node:crypto
        import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
        import { promisify } from 'node:util';
        const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number, o: object) => Promise<Buffer>;

        const P = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

        export async function hash(pw: string) {
          const salt = randomBytes(16);
          const key = await scryptAsync(pw, salt, 32, P);
          return \`scrypt$\${P.N}$\${P.r}$\${P.p}$\${salt.toString('base64')}$\${key.toString('base64')}\`;
        }

        export async function verify(stored: string, pw: string) {
          const [, N, r, p, salt, key] = stored.split('$');
          const expected = Buffer.from(key, 'base64');
          const actual = await scryptAsync(pw, Buffer.from(salt, 'base64'), expected.length,
            { N: +N, r: +r, p: +p, maxmem: 256 * 1024 * 1024 });
          return timingSafeEqual(actual, expected);
        }
      `, {
        notes: [
          [6, 'N=2^17 و r=8 محتاجين 128 MiB ميموري، أكتر من الـ default `maxmem` (32 MiB)، فلازم نرفعه.', 'N=2^17 with r=8 needs 128 MiB, more than the default `maxmem` (32 MiB), so we raise it.'],
          [11, 'بنخزن الـ parameters والـ salt مع الـ hash عشان نقدر نغيرهم بعدين.', 'Store parameters and salt with the hash so they can change later.'],
          [19, '`timingSafeEqual` بيقارن في وقت ثابت؛ `===` بيقف عند أول byte مختلف.', '`timingSafeEqual` compares in constant time; `===` stops at the first differing byte.'],
        ],
      }),
      version(
        "الـ Node 24.7+ ضاف `crypto.argon2()` كـ API experimental. لحد ما يبقى stable، الـ package `argon2` (native binding) أو `@node-rs/argon2` هما الاختيار العملي.",
        "Node 24.7+ added `crypto.argon2()` as an experimental API. Until it is stable, the `argon2` package (native binding) or `@node-rs/argon2` remain the practical choice.",
      ),
    ]),
    sec('php-laravel', t('في PHP و Laravel', 'In PHP and Laravel'), [
      code('php', `
        // Core PHP — the password_* API handles salt, format and comparison for you
        $hash = password_hash($plain, PASSWORD_ARGON2ID, [
            'memory_cost' => 19456, 'time_cost' => 2, 'threads' => 1,
        ]);

        if (password_verify($plain, $user['password_hash'])) {
            if (password_needs_rehash($user['password_hash'], PASSWORD_ARGON2ID, ['memory_cost' => 19456, 'time_cost' => 2])) {
                $repo->updateHash($user['id'], password_hash($plain, PASSWORD_ARGON2ID));
            }
        }
      `, {
        notes: [
          [2, '`password_hash` بيولد salt عشوائي لوحده. الـ `salt` option اتشال من PHP 8.0 — ماتحاولش تحطه بإيدك.', '`password_hash` generates a random salt itself. The `salt` option was removed in PHP 8.0 — never supply your own.'],
          [6, '`password_verify` بيقرا الـ algorithm من الـ hash نفسه وبيقارن constant-time.', '`password_verify` reads the algorithm from the hash itself and compares in constant time.'],
        ],
      }),
      code('php', `
        // Laravel — the Hash facade wraps the same API, driven by config/hashing.php
        use Illuminate\\Support\\Facades\\Hash;

        $user->password = Hash::make($request->password);   // or rely on the 'hashed' cast

        // app/Models/User.php
        protected function casts(): array
        {
            return ['password' => 'hashed'];                  // assigning plain text hashes automatically
        }

        Hash::check($plain, $user->password);                // verify
        Hash::needsRehash($user->password);                  // compare with current config
      `, {
        notes: [
          [9, 'الـ `hashed` cast (Laravel 10+) بيعمل hash لما تعمل assign، ومش بيعمل hash مرتين لو القيمة already hashed.', 'The `hashed` cast (Laravel 10+) hashes on assignment and will not double-hash an already-hashed value.'],
          [13, 'مش محتاج تناديها بنفسك في Laravel 11+ لأن الـ framework بيعمل rehash تلقائي وقت الـ login.', 'You rarely call this yourself in Laravel 11+, since the framework rehashes automatically on login.'],
        ],
      }),
      version(
        "Laravel 11+: الـ default bcrypt rounds بقى 12، وفي **automatic password rehashing** وقت الـ authentication (`'rehash_on_login' => true` في `config/hashing.php`). لو عايز Argon2id غيّر `HASH_DRIVER=argon2id` في الـ `.env`.",
        "Laravel 11+: the default bcrypt cost is 12, and **automatic password rehashing** happens during authentication (`'rehash_on_login' => true` in `config/hashing.php`). For Argon2id set `HASH_DRIVER=argon2id` in `.env`.",
      ),
    ]),
    sec('migration-pepper', t('ترحيل hashes قديمة والـ Pepper', 'Migrating legacy hashes and peppers'), [
      p(
        "ورثت system قديم فيه MD5؟ مش لازم تستنى كل يوزر يعمل login. اعمل **hash wrapping**: خد الـ MD5 الموجود واعمله Argon2id دلوقتي حالاً لكل الـ rows، وعلّمه إنه wrapped. وقت الـ login احسب `argon2id(md5(input))` للـ rows دي، ولو نجح، اعمل rehash لـ `argon2id(input)` على طول.",
        "Inherited a legacy system with MD5? You do not have to wait for every user to log in. Do **hash wrapping**: take each existing MD5 and Argon2id it right now for every row, flagging it as wrapped. At login compute `argon2id(md5(input))` for those rows and, on success, immediately rehash to `argon2id(input)`.",
      ),
      code('typescript', `
        // One-off migration script: protects ALL users today, not only active ones
        for await (const u of db.users.stream({ where: { hashAlgo: 'md5' } })) {
          await db.users.update(u.id, { passwordHash: await argon2.hash(u.passwordHash, OPTS), hashAlgo: 'argon2id(md5)' });
        }

        // Login path
        async function verifyAny(u: User, plain: string) {
          if (u.hashAlgo === 'argon2id(md5)') {
            const ok = await argon2.verify(u.passwordHash, md5Hex(plain));
            if (ok) await db.users.update(u.id, { passwordHash: await hashPassword(plain), hashAlgo: 'argon2id' });
            return ok;
          }
          return argon2.verify(u.passwordHash, plain);
        }
      `),
      p(
        "الـ **Pepper** هو secret واحد لكل التطبيق (مش لكل يوزر) متخزن **بره** الـ DB — في secret manager أو HSM. الأفضل تستخدمه كـ HMAC key: `argon2id(HMAC-SHA256(pepper, password))`، أو تعمل encrypt للـ hash النهائي بيه. الفايدة: لو الـ DB بس اتسربت (SQL injection) من غير السيرفر، الـ hashes عديمة القيمة. العيب: لو ضاع الـ pepper، كل اليوزرز يعملوا reset، وتغييره صعب.",
        "A **pepper** is one application-wide secret (not per-user) stored **outside** the DB — in a secret manager or HSM. Use it as an HMAC key: `argon2id(HMAC-SHA256(pepper, password))`, or encrypt the final hash with it. The benefit: if only the DB leaks (SQL injection) without the server, the hashes are worthless. The cost: lose the pepper and every user must reset; rotating it is hard.",
      ),
      info(
        "الـ pepper طبقة إضافية \"nice to have\"، مش بديل للـ salt ولا للـ slow hash.",
        "A pepper is an optional extra layer, never a replacement for salts or slow hashing.",
      ),
    ]),
    sec('policy', t('سياسة الـ Passwords الحديثة (NIST 800-63B)', 'Modern password policy (NIST 800-63B)'), [
      ol(
        ["**الطول أهم من التعقيد**: NIST SP 800-63B-4 بيطلب 15 حرف على الأقل لو الـ password هو الـ factor الوحيد، و 8 لو في MFA. واسمح لحد 64 حرف على الأقل.", "**Length beats complexity**: NIST SP 800-63B-4 requires at least 15 characters when the password is the only factor, and 8 with MFA. Allow at least 64 characters."],
        ["**مفيش composition rules**: \"لازم حرف كبير ورقم ورمز\" بتخلي الناس تكتب `Password1!`. ممنوع حسب NIST.", "**No composition rules**: \"must contain uppercase, a digit and a symbol\" leads to `Password1!`. NIST prohibits them."],
        ["**افحص قصاد passwords متسربة**: استخدم Have I Been Pwned بـ k-anonymity (بتبعت أول 5 حروف من الـ SHA-1 بس).", "**Check against breached passwords**: use Have I Been Pwned with k-anonymity (you send only the first 5 hex chars of the SHA-1)."],
        ["**مفيش expiry دوري**: غيّر الـ password بس لو في دليل على compromise.", "**No periodic expiry**: force a change only on evidence of compromise."],
        ["**اسمح بالـ paste و password managers**، وكل حروف الـ Unicode والمسافات.", "**Allow paste and password managers**, and all Unicode characters including spaces."],
        ["**Rate limiting و lockout ذكي** على الـ login (شوف [[security-rate-limiting]]) + MFA.", "**Rate limiting and smart lockout** on login (see [[security-rate-limiting]]) plus MFA."],
      ),
      code('php', `
        // Laravel's Password rule implements most of this in one line
        use Illuminate\\Validation\\Rules\\Password;

        $request->validate([
            'password' => ['required', 'confirmed', Password::min(15)->max(128)->uncompromised()],
        ]);
      `, {
        notes: [[5, 'الـ `uncompromised()` بيكلم HIBP بـ k-anonymity — الـ password نفسه مابيخرجش من السيرفر.', '`uncompromised()` queries HIBP with k-anonymity — the password itself never leaves the server.']],
      }),
      mistake(
        "Login form بتقول \"الـ email ده مش مسجل\" ورسالة تانية \"الـ password غلط\". كده انت بتدي المهاجم list بالـ emails المسجلة. نفس الكلام في الـ forgot-password: رد دايماً بـ \"لو الـ email موجود هيوصلك link\".",
        "A login form that says \"this email is not registered\" vs \"wrong password\". You just gave the attacker a list of registered emails. Same for forgot-password: always reply \"if the email exists, a link has been sent\".",
      ),
      best(
        "الـ password reset tokens: 32 byte عشوائي من CSPRNG، متخزن hashed (SHA-256 كفاية)، one-time use، بيعيش 15-60 دقيقة، وبعد الـ reset الغي كل الـ sessions والـ refresh tokens.",
        "Password reset tokens: 32 random bytes from a CSPRNG, stored hashed (SHA-256 is fine), single-use, valid for 15–60 minutes, and revoke every session and refresh token after the reset.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه SHA-256 + salt مش كفاية للـ passwords؟', 'Why is SHA-256 plus a salt not enough for passwords?'),
      options: [
        t('لأن SHA-256 اتكسر', 'Because SHA-256 is broken'),
        t('لأنه سريع جداً، فالـ GPU بيجرب مليارات تخمينات في الثانية', 'Because it is extremely fast, so GPUs try billions of guesses per second'),
        t('لأن الـ salt بيتسرب', 'Because the salt leaks'),
        t('لأنه بيطلع hash طويل', 'Because it outputs a long hash'),
      ],
      answer: 1,
      explanation: t('الـ salt بيمنع الـ precomputation بس، لكن السرعة لسه مشكلة. الـ slow/memory-hard hashes بتحل ده.', 'The salt only prevents precomputation; speed is still the problem. Slow, memory-hard hashes solve that.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ salt لازم يكون...', 'A salt must be...'),
      options: [
        t('سري ومتخزن في secret manager', 'Secret and kept in a secret manager'),
        t('نفس القيمة لكل اليوزرز', 'The same for every user'),
        t('عشوائي و unique لكل password، ومش سري', 'Random and unique per password, but not secret'),
        t('الـ email بتاع اليوزر', 'The user\'s email'),
      ],
      answer: 2,
      explanation: t('الـ secret المشترك ده الـ pepper. الـ salt وظيفته الـ uniqueness، وبيتخزن جوه الـ hash string.', 'A shared secret is a pepper. A salt\'s job is uniqueness, and it is stored inside the hash string.'),
      difficulty: 'beginner',
    },
    {
      q: t('امتى تقدر ترفع الـ Argon2 parameters لـ user موجود؟', 'When can you upgrade Argon2 parameters for an existing user?'),
      options: [
        t('في أي وقت بـ migration', 'Any time via a migration'),
        t('لما يعمل login بنجاح، لأن ساعتها معاك الـ plain password', 'On successful login, because only then do you hold the plain password'),
        t('مستحيل', 'Never'),
        t('لما يغير الـ email', 'When they change their email'),
      ],
      answer: 1,
      explanation: t('ده اللي بيعمله `needsRehash` / `password_needs_rehash` و Laravel 11 rehash on login.', 'That is exactly what `needsRehash` / `password_needs_rehash` and Laravel 11\'s rehash-on-login do.'),
      difficulty: 'intermediate',
    },
    {
      q: t('حسب NIST الحديث، أي سياسة صح؟', 'According to modern NIST guidance, which policy is correct?'),
      options: [
        t('تغيير الـ password كل 90 يوم', 'Change passwords every 90 days'),
        t('لازم رمز ورقم وحرف كبير', 'Require a symbol, a digit and an uppercase letter'),
        t('طول أدنى كبير + فحص ضد passwords متسربة + السماح بالـ paste', 'A long minimum length + breached-password check + allow paste'),
        t('أقصى طول 16 حرف', 'Maximum length of 16 characters'),
      ],
      answer: 2,
      explanation: t('NIST بيمنع الـ composition rules والـ periodic rotation وبيشجع الطول والـ blocklists.', 'NIST prohibits composition rules and periodic rotation, and favors length and blocklists.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Login آمن ضد الـ enumeration', 'Enumeration-safe login'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب `register` و `login` في Express بـ Argon2id.', 'Write `register` and `login` in Express using Argon2id.'),
        t('الـ login يرجع نفس الرسالة ونفس الوقت تقريباً سواء الـ email موجود أو لأ.', 'Login returns the same message and roughly the same timing whether or not the email exists.'),
        t('اعمل rehash لو الـ parameters اتغيرت.', 'Rehash when parameters change.'),
      ],
      hints: [t('محتاج dummy hash تعمل عليه verify.', 'You need a dummy hash to verify against.')],
      solution: {
        lang: 'typescript',
        code: `import express from 'express';
import argon2 from 'argon2';

const OPTS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;
const DUMMY = await argon2.hash('dummy-' + crypto.randomUUID(), OPTS);
const app = express().use(express.json());

app.post('/register', async (req, res) => {
  const { email, password } = req.body;
  if (typeof password !== 'string' || password.length < 15 || password.length > 128)
    return res.status(422).json({ error: 'Password must be 15-128 characters' });
  await db.users.insert({ email: email.toLowerCase(), passwordHash: await argon2.hash(password, OPTS) });
  res.status(201).end();
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await db.users.findByEmail(String(email).toLowerCase());
  const ok = await argon2.verify(user?.passwordHash ?? DUMMY, String(password));
  if (!user || !ok) return res.status(401).json({ error: 'Invalid email or password' });
  if (argon2.needsRehash(user.passwordHash, OPTS))
    await db.users.update(user.id, { passwordHash: await argon2.hash(password, OPTS) });
  startSession(req, user);
  res.json({ ok: true });
});`,
      },
      explanation: t('الـ verify بيشتغل في الحالتين فالوقت متقارب، والرسالة واحدة. الـ rehash بيحصل بس بعد verify ناجح.', 'Verification runs in both branches so timing is similar, and the message is identical. Rehashing only happens after a successful verify.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تخزن الـ passwords؟ واشرح ليه.', 'How do you store passwords, and why?'),
      a: t(
        "بـ Argon2id (أو bcrypt لو legacy) بـ salt عشوائي لكل يوزر، والـ parameters مظبوطة بحيث الـ hash ياخد ~50-250ms. الـ hashing one-way فمفيش key يتسرق. الـ salt بيمنع الـ rainbow tables ويخلي كل يوزر هدف لوحده، والـ memory-hardness بتقتل ميزة الـ GPU. بخزن الـ PHC string كامل عشان أقدر أعمل rehash على الـ login لما أرفع الـ parameters، وممكن أضيف pepper في secret manager.",
        "With Argon2id (or bcrypt for legacy) using a random per-user salt, with parameters tuned so a hash takes ~50–250 ms. Hashing is one-way, so there is no key to steal. The salt defeats rainbow tables and forces per-user attacks; memory-hardness removes the GPU advantage. I store the full PHC string so I can rehash at login when I raise parameters, and optionally add a pepper held in a secret manager.",
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إيه الفرق بين salt و pepper؟', 'What is the difference between a salt and a pepper?'), t('ليه الـ refresh tokens بنعملها SHA-256 عادي؟', 'Why are refresh tokens fine with plain SHA-256?')],
      mistakes: [t('يقول "بعمل encrypt للـ password بـ AES".', 'Saying "I encrypt passwords with AES".')],
    },
    {
      q: t('ورثت DB فيها 2 مليون user بـ MD5. هتعمل إيه؟', 'You inherit a DB with 2 million users hashed with MD5. What do you do?'),
      a: t(
        "فوراً: wrap كل الـ hashes الموجودة في Argon2id (`argon2id(md5)`) بـ migration، فكل اليوزرز يتحموا النهارده حتى اللي مش بيعملوا login. وقت الـ login اعمل verify بالـ wrapped scheme ولو نجح اعمل rehash لـ `argon2id(password)`. بعد فترة، اللي لسه wrapped ممكن تجبرهم على reset. ولو في شك إن الـ MD5 القديم اتسرب قبل كده، اعمل forced reset + notify.",
        "Immediately: wrap every existing hash in Argon2id (`argon2id(md5)`) via a migration so all users are protected today, including inactive ones. At login, verify with the wrapped scheme and on success rehash to `argon2id(password)`. After a while, force a reset for those still wrapped. If the old MD5s may already have leaked, force a reset and notify users.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إزاي الـ login endpoint ممكن يكشف إن email معين مسجل؟', 'How can a login endpoint reveal that an email is registered?'),
      a: t(
        "برسائل خطأ مختلفة، أو بـ status codes مختلفة، أو بالـ timing: لو اليوزر مش موجود والكود رجع من غير ما يعمل hash، الـ response أسرع بشكل ملحوظ. الحل: رسالة واحدة وverify على dummy hash. وكمان الـ register والـ forgot-password ممكن يسربوا نفس المعلومة.",
        "Via different error messages, different status codes, or timing: if the user does not exist and the code returns without hashing, the response is noticeably faster. Fix: one message and verify against a dummy hash. Registration and forgot-password flows can leak the same information.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['security-authn-vs-authz', 'security-encryption', 'security-rate-limiting', 'security-refresh-token-rotation', 'express', 'laravel', 'php'],
  realWorld: [
    t('تسريب LinkedIn 2012: 6.5 مليون SHA-1 من غير salt اتكسر أغلبهم في أيام.', 'The 2012 LinkedIn breach: 6.5 million unsalted SHA-1 hashes, most cracked within days.'),
    t('Dropbox بيعمل bcrypt للـ SHA-512 وبعدين AES بـ pepper في HSM — layered hashing.', 'Dropbox applies bcrypt to a SHA-512 and then AES with a pepper in an HSM — layered hashing.'),
    t('Laravel و Django و Spring Security كلهم بيخزنوا الـ algorithm مع الـ hash وبيعملوا rehash تلقائي.', 'Laravel, Django and Spring Security all store the algorithm with the hash and rehash automatically.'),
  ],
};
export default lesson;
