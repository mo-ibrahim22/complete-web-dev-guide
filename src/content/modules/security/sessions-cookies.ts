import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-sessions-cookies',
  title: t('الـ Sessions والـ Cookies الآمنة', 'Server-Side Sessions and Secure Cookies'),
  summary: t(
    'إزاي الـ stateful session بتشتغل، كل attribute في الـ cookie بيحمي من إيه (HttpOnly، Secure، SameSite، __Host-)، الـ session fixation، الـ logout الصح، وتخزين الـ sessions في Redis — في Express و Laravel.',
    'How stateful sessions work, what each cookie attribute protects against (HttpOnly, Secure, SameSite, __Host-), session fixation, correct logout, and Redis-backed session stores — in Express and Laravel.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  group: t('الـ Authentication', 'Authentication'),
  prerequisites: ['security-authn-vs-authz'],
  objectives: [
    t('تشرح دورة حياة الـ session من الـ login لحد الـ logout', 'Explain the session lifecycle from login to logout'),
    t('تختار attributes الـ cookie الصح وتعرف كل واحد بيقفل أنهي هجمة', 'Pick the right cookie attributes and know which attack each one blocks'),
    t('تمنع الـ session fixation بـ regenerate الـ session id بعد الـ login', 'Prevent session fixation by regenerating the session id after login'),
    t('تعمل session store مشترك (Redis) عشان الـ horizontal scaling', 'Use a shared session store (Redis) for horizontal scaling'),
  ],
  sections: [
    sec('how-it-works', t('الـ Session بتشتغل إزاي؟', 'How a session works'), [
      p(
        "الـ HTTP نفسه stateless: كل request مالوش ذاكرة باللي قبله. الـ session بتحل ده: بعد ما اليوزر يعمل login، السيرفر بيعمل record عنده (في memory أو Redis أو DB) فيه `userId` وأي بيانات تانية، ويدي الـ browser **ID عشوائي** بس في cookie. زي تذكرة الجاكيت في الفرح: التذكرة فيها رقم بس، والجاكيت نفسه عند الراجل اللي في الـ coat check.",
        "HTTP itself is stateless: each request has no memory of the previous one. Sessions fix that: after login the server creates a record (in memory, Redis or a DB) holding `userId` and other data, and gives the browser only a **random id** in a cookie. Like a coat-check ticket: the ticket has a number, the coat stays behind the counter.",
      ),
      diagram(t(`
        sequenceDiagram
          participant B as Browser
          participant S as Server
          participant R as "Session store - Redis"
          B->>S: "POST /login {email, password}"
          S->>S: "تحقق من الـ password hash"
          S->>R: "SET sess:9f2c... = {userId: 7} EX 1800"
          S-->>B: "Set-Cookie: __Host-sid=9f2c...; HttpOnly; Secure; SameSite=Lax"
          B->>S: "GET /orders + Cookie: __Host-sid=9f2c..."
          S->>R: "GET sess:9f2c..."
          R-->>S: "{userId: 7}"
          S-->>B: "200 الأوردرات بتاعة يوزر 7"
          B->>S: "POST /logout"
          S->>R: "DEL sess:9f2c..."
          S-->>B: "Set-Cookie: __Host-sid=; Max-Age=0"
      `, `
        sequenceDiagram
          participant B as Browser
          participant S as Server
          participant R as "Session store - Redis"
          B->>S: "POST /login {email, password}"
          S->>S: "Verify password hash"
          S->>R: "SET sess:9f2c... = {userId: 7} EX 1800"
          S-->>B: "Set-Cookie: __Host-sid=9f2c...; HttpOnly; Secure; SameSite=Lax"
          B->>S: "GET /orders + Cookie: __Host-sid=9f2c..."
          S->>R: "GET sess:9f2c..."
          R-->>S: "{userId: 7}"
          S-->>B: "200 orders of user 7"
          B->>S: "POST /logout"
          S->>R: "DEL sess:9f2c..."
          S-->>B: "Set-Cookie: __Host-sid=; Max-Age=0"
      `)),
      ul(
        ["الـ session id لازم يكون **عشوائي بقوة** (128 bit entropy على الأقل من CSPRNG) — مش `userId` ولا timestamp.", "The session id must be **strongly random** (at least 128 bits of entropy from a CSPRNG) — never a `userId` or timestamp."],
        ["الـ state عند السيرفر ← تقدر تعمل **revoke فوري**: امسح الـ record واليوزر برة.", "State lives on the server → **instant revocation**: delete the record and the user is out."],
        ["التمن: كل request محتاج lookup في الـ store، ولو عندك أكتر من instance لازم store مشترك.", "The cost: every request needs a store lookup, and multiple instances need a shared store."],
      ),
    ]),
    sec('cookie-attributes', t('كل Cookie attribute بيحمي من إيه', 'What each cookie attribute protects against'), [
      code('http', `
        Set-Cookie: __Host-sid=k3Jx9fQ2...; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=1800
      `, { title: t('الـ session cookie المثالية', 'The ideal session cookie') }),
      table(
        ['Attribute', t('بيعمل إيه', 'What it does'), t('بيقفل أنهي هجمة', 'Attack it blocks')],
        ['`HttpOnly`', t('الـ JavaScript مايقدرش يقراها (`document.cookie`)', 'JavaScript cannot read it (`document.cookie`)'), t('سرقة الـ session بـ XSS', 'Session theft via XSS')],
        ['`Secure`', t('بتتبعت على HTTPS بس', 'Only sent over HTTPS'), t('التجسس على الشبكة (Wi-Fi عام)', 'Network sniffing (public Wi-Fi)')],
        ['`SameSite=Lax`', t('مش بتتبعت مع cross-site POST/iframe/fetch، بس بتتبعت مع top-level GET navigation', 'Not sent on cross-site POST/iframe/fetch, but sent on top-level GET navigation'), t('أغلب الـ CSRF', 'Most CSRF')],
        ['`SameSite=Strict`', t('مش بتتبعت مع أي request جاي من موقع تاني ولا حتى لينك', 'Never sent on any request originating from another site, even links'), t('CSRF بالكامل، بس اليوزر يظهر logged out لما يدخل من لينك خارجي', 'All CSRF, but users appear logged out when arriving via external links')],
        ['`SameSite=None`', t('بتتبعت cross-site (لازم معاها `Secure`)', 'Sent cross-site (requires `Secure`)'), t('ولا حاجة — استخدمها بس لو محتاج embed', 'Nothing — use only when embedding is required')],
        ['`Max-Age` / `Expires`', t('من غيرهم الـ cookie بتبقى session cookie وبتتمسح لما الـ browser يقفل', 'Without them it is a session cookie removed when the browser closes'), t('تقليل عمر الـ cookie المسروقة', 'Limits the lifetime of a stolen cookie')],
        ['`Domain`', t('لو حطيته، الـ subdomains كلها بتشوفها', 'If set, all subdomains receive it'), t('سيبه فاضي عشان الـ cookie تبقى host-only', 'Leave it unset to keep the cookie host-only')],
        ['`__Host-` prefix', t('الـ browser بيرفضها إلا لو `Secure` و `Path=/` ومفيش `Domain`', 'Browser rejects it unless `Secure`, `Path=/` and no `Domain`'), t('subdomain مخترق يكتب فوق الـ cookie (cookie tossing)', 'A compromised subdomain overwriting the cookie (cookie tossing)')],
      ),
      info(
        "الـ browsers الحديثة بتعتبر أي cookie من غير `SameSite` كأنها `Lax` افتراضياً. بس ماتعتمدش على الـ default — اكتبها صريحة.",
        "Modern browsers treat a cookie without `SameSite` as `Lax` by default. Do not rely on the default — set it explicitly.",
      ),
      tip(
        "\"Same-site\" مش زي \"same-origin\": `app.example.com` و `api.example.com` نفس الـ *site* (نفس الـ registrable domain) بس origins مختلفة. ده بيأثر على الـ CSRF والـ CORS — هنرجع له في [[security-csrf-cors]].",
        "\"Same-site\" is not \"same-origin\": `app.example.com` and `api.example.com` are the same *site* (same registrable domain) but different origins. This matters for CSRF and CORS — see [[security-csrf-cors]].",
      ),
    ]),
    sec('express', t('Sessions في Express مع Redis', 'Sessions in Express with Redis'), [
      code('typescript', `
        import express from 'express';
        import session from 'express-session';
        import { RedisStore } from 'connect-redis';
        import { createClient } from 'redis';

        const redis = createClient({ url: process.env.REDIS_URL });
        await redis.connect();

        const app = express();
        app.set('trust proxy', 1);                 // behind Nginx / load balancer

        app.use(session({
          store: new RedisStore({ client: redis, prefix: 'sess:' }),
          name: '__Host-sid',                      // not the default "connect.sid"
          secret: process.env.SESSION_SECRETS!.split(','), // rotate: newest first
          resave: false,
          saveUninitialized: false,                // no session until login
          rolling: true,                           // idle timeout slides on activity
          cookie: { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 30 * 60_000 },
        }));

        app.post('/login', async (req, res, next) => {
          const user = await verifyCredentials(req.body.email, req.body.password);
          if (!user) return res.status(401).json({ error: 'invalid credentials' });

          req.session.regenerate((err) => {        // NEW id => kills fixation
            if (err) return next(err);
            req.session.userId = user.id;
            req.session.authAt = Date.now();       // for absolute timeout / step-up
            req.session.save((err2) => (err2 ? next(err2) : res.json({ ok: true })));
          });
        });

        app.post('/logout', (req, res, next) => {
          req.session.destroy((err) => {           // delete from Redis
            if (err) return next(err);
            res.clearCookie('__Host-sid', { path: '/', secure: true, httpOnly: true, sameSite: 'lax' });
            res.status(204).end();
          });
        });
      `, {
        notes: [
          [10, 'من غيرها الـ Express مش هيعرف إن الـ request كان HTTPS ورا الـ proxy ومش هيبعت `Secure` cookie.', 'Without it Express does not know the request was HTTPS behind the proxy and will not set a `Secure` cookie.'],
          [14, 'الاسم الافتراضي `connect.sid` بيكشف إنك بتستخدم Express — غيّره.', 'The default name `connect.sid` reveals Express — change it.'],
          [15, 'الـ secret بيعمل sign للـ cookie. array بيسمح بالـ rotation: أول واحد للـ signing والباقي للـ verification.', 'The secret signs the cookie. An array enables rotation: the first signs, the rest still verify.'],
          [18, '`saveUninitialized: false` بيمنع إنك تعمل sessions فاضية لكل bot.', '`saveUninitialized: false` avoids creating empty sessions for every bot.'],
          [27, '`regenerate` بيمسح الـ session القديمة ويعمل id جديد — ده الـ fix الأساسي للـ session fixation.', '`regenerate` discards the old session and issues a new id — the core fix for session fixation.'],
          [36, 'الـ logout لازم يمسح الـ record من السيرفر، مش يمسح الـ cookie بس.', 'Logout must delete the server-side record, not just the cookie.'],
        ],
      }),
    ]),
    sec('laravel', t('Sessions في Laravel', 'Sessions in Laravel'), [
      code('php', `
        // config/session.php (driven by .env)
        'driver'          => env('SESSION_DRIVER', 'database'),   // redis in production
        'lifetime'        => env('SESSION_LIFETIME', 120),        // idle minutes
        'expire_on_close' => false,
        'encrypt'         => true,
        'cookie'          => env('SESSION_COOKIE', '__Host-app_session'),
        'secure'          => env('SESSION_SECURE_COOKIE', true),
        'http_only'       => true,
        'same_site'       => 'lax',
        'domain'          => env('SESSION_DOMAIN'),               // keep null => host-only

        // LoginController
        public function store(Request $request)
        {
            $credentials = $request->validate(['email' => 'required|email', 'password' => 'required']);

            if (! Auth::attempt($credentials, $request->boolean('remember'))) {
                throw ValidationException::withMessages(['email' => __('auth.failed')]);
            }

            $request->session()->regenerate();     // prevent fixation
            return redirect()->intended('/dashboard');
        }

        public function destroy(Request $request)
        {
            Auth::guard('web')->logout();
            $request->session()->invalidate();     // wipe data + new id
            $request->session()->regenerateToken(); // new CSRF token
            return redirect('/');
        }
      `, {
        notes: [
          [2, 'الـ default في Laravel 11+ بقى `database`؛ في الـ production مع أكتر من server استخدم `redis`.', 'Laravel 11+ defaults to `database`; with several servers in production use `redis`.'],
          [5, 'Laravel بيعمل encrypt للـ cookies كلها أصلاً عن طريق `EncryptCookies` middleware، والخيار ده بيعمل encrypt لبيانات الـ session في الـ store كمان.', 'Laravel already encrypts all cookies via `EncryptCookies`; this option also encrypts session payloads in the store.'],
          [21, '`regenerate()` بعد الـ login بالظبط زي `req.session.regenerate` في Express.', '`regenerate()` after login is the equivalent of `req.session.regenerate` in Express.'],
          [28, '`invalidate()` بيمسح البيانات ويغيّر الـ id، و `regenerateToken()` بيغيّر الـ CSRF token.', '`invalidate()` flushes data and rotates the id; `regenerateToken()` rotates the CSRF token.'],
        ],
      }),
      version("Laravel 11+: الـ session defaults بقت في `.env` (`SESSION_DRIVER=database`) والـ middleware بتتظبط في `bootstrap/app.php` بدل `Kernel.php`.", "Laravel 11+: session defaults live in `.env` (`SESSION_DRIVER=database`) and middleware is configured in `bootstrap/app.php` instead of `Kernel.php`."),
    ]),
    sec('session-attacks', t('هجمات على الـ Sessions وإزاي تقفلها', 'Session attacks and how to stop them'), [
      ol(
        ["**Session fixation**: المهاجم يدّي الضحية session id هو عارفه (مثلاً عن طريق subdomain أو URL)، الضحية تعمل login بنفس الـ id، فالمهاجم بقى logged in. الحل: `regenerate` بعد أي تغيير في مستوى الصلاحيات (login، sudo mode، تغيير الـ role).", "**Session fixation**: the attacker plants a known session id in the victim's browser (e.g. via a subdomain or URL); the victim logs in with that id and the attacker is now logged in. Fix: `regenerate` on every privilege change (login, sudo mode, role change)."],
        ["**Session hijacking**: سرقة الـ cookie بـ XSS أو sniffing. الحل: `HttpOnly` + `Secure` + HSTS + CSP.", "**Session hijacking**: stealing the cookie via XSS or sniffing. Fix: `HttpOnly` + `Secure` + HSTS + CSP."],
        ["**Session riding (CSRF)**: موقع تاني يخلي الـ browser يبعت request ومعاه الـ cookie. الحل: `SameSite` + CSRF tokens.", "**Session riding (CSRF)**: another site makes the browser send a request carrying the cookie. Fix: `SameSite` + CSRF tokens."],
        ["**Sessions مابتموتش**: الحل: idle timeout (مثلاً 30 دقيقة) + absolute timeout (مثلاً 12 ساعة) حتى لو اليوزر شغال.", "**Never-ending sessions**: fix with an idle timeout (e.g. 30 min) plus an absolute timeout (e.g. 12 h) even for active users."],
      ),
      code('typescript', `
        // Absolute timeout + "log out other devices" with a per-user session index
        const ABSOLUTE_MS = 12 * 60 * 60_000;

        app.use((req, res, next) => {
          if (req.session.userId && Date.now() - req.session.authAt > ABSOLUTE_MS) {
            return req.session.destroy(() => res.status(401).json({ error: 'session expired' }));
          }
          next();
        });

        // on login: remember which session ids belong to the user
        await redis.sAdd(\`user-sessions:\${user.id}\`, req.session.id);

        // "sign out everywhere" (e.g. after password change)
        async function revokeAll(userId) {
          const ids = await redis.sMembers(\`user-sessions:\${userId}\`);
          if (ids.length) await redis.del(ids.map((id) => \`sess:\${id}\`));
          await redis.del(\`user-sessions:\${userId}\`);
        }
      `, {
        notes: [
          [5, 'الـ `authAt` اتحط وقت الـ login ومابيتغيرش، عكس الـ cookie maxAge اللي بيتجدد مع `rolling`.', '`authAt` is set at login and never changes, unlike the cookie maxAge that slides with `rolling`.'],
          [15, 'بعد تغيير الـ password لازم تعمل revoke لكل الـ sessions التانية — ده سهل جداً في الـ stateful sessions.', 'After a password change revoke all other sessions — trivial with stateful sessions.'],
        ],
      }),
      mistake(
        "تخزين بيانات حساسة أو الـ role في cookie عادية (`role=admin`) وتصدقها. أي حاجة في الـ cookie اليوزر يقدر يغيرها إلا لو signed أو encrypted، والأحسن تخليها على السيرفر أصلاً.",
        "Storing sensitive data or the role in a plain cookie (`role=admin`) and trusting it. Users can edit any cookie unless it is signed or encrypted — better to keep it server-side entirely.",
      ),
      warn(
        "الـ `MemoryStore` الافتراضي في express-session بيسرّب memory ومش بيتشارك بين الـ instances. ماينفعش في الـ production أبداً.",
        "express-session's default `MemoryStore` leaks memory and is not shared across instances. Never use it in production.",
      ),
    ]),
    sec('when', t('إمتى الـ Sessions هي الاختيار الصح؟', 'When sessions are the right choice'), [
      p(
        "لو الـ frontend والـ API على نفس الـ site (مثلاً `example.com` و `api.example.com`، أو Next.js/Laravel monolith)، الـ session cookie غالباً هي الاختيار الأبسط والأأمن: revocation فوري، مفيش token في JavaScript، والـ browser بيتعامل مع كل حاجة. الـ JWT بيكسب لما يكون عندك mobile apps أو services كتير محتاجة تتحقق من غير ما تكلم store مركزي — هنقارن بالتفصيل في [[security-jwt]].",
        "If the frontend and API share a site (e.g. `example.com` and `api.example.com`, or a Next.js/Laravel monolith), a session cookie is usually the simplest and safest choice: instant revocation, no token in JavaScript, and the browser handles everything. JWTs win with mobile apps or many services that must verify without calling a central store — compared in detail in [[security-jwt]].",
      ),
      best(
        "للـ SPA على نفس الـ site: استخدم Laravel Sanctum SPA mode أو express-session بـ cookie `HttpOnly`، مش JWT في `localStorage`.",
        "For a same-site SPA: use Laravel Sanctum SPA mode or express-session with an `HttpOnly` cookie, not a JWT in `localStorage`.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ attribute اللي بيمنع JavaScript من قراية الـ cookie؟', 'Which attribute stops JavaScript from reading a cookie?'),
      options: ['Secure', 'HttpOnly', 'SameSite=Strict', 'Path=/'],
      answer: 1,
      explanation: t('الـ `HttpOnly` بيخفي الـ cookie عن `document.cookie`، فـ XSS مايقدرش يسرقها (بس لسه يقدر يبعت requests بيها).', '`HttpOnly` hides the cookie from `document.cookie`, so XSS cannot exfiltrate it (though it can still send requests with it).'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه الـ fix الأساسي للـ session fixation؟', 'What is the core fix for session fixation?'),
      options: [
        t('تطويل الـ session id', 'Make the session id longer'),
        t('تغيير الـ session id بعد الـ login', 'Regenerate the session id after login'),
        t('استخدام SameSite=None', 'Use SameSite=None'),
        t('تخزين الـ session في الـ DB', 'Store sessions in the DB'),
      ],
      answer: 1,
      explanation: t('المهاجم عارف الـ id القديم؛ لو اتغير بعد الـ login الـ id اللي معاه يبقى مالوش لازمة.', 'The attacker knows the old id; rotating it at login makes that id worthless.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه الـ `__Host-` prefix مفيد؟', 'Why is the `__Host-` prefix useful?'),
      options: [
        t('بيعمل encrypt للـ cookie', 'It encrypts the cookie'),
        t('بيضمن إن الـ cookie Secure و host-only و Path=/ فمايقدرش subdomain يكتب فوقها', 'It guarantees the cookie is Secure, host-only and Path=/, so subdomains cannot overwrite it'),
        t('بيخليها HttpOnly تلقائي', 'It makes it HttpOnly automatically'),
        t('بيطوّل عمرها', 'It extends its lifetime'),
      ],
      answer: 1,
      explanation: t('الـ browser بيرفض أي `Set-Cookie` بالـ prefix ده لو مش مستوفي الشروط، فمحدش من subdomain يقدر يزرع cookie بنفس الاسم.', 'The browser rejects any `Set-Cookie` with that prefix unless the conditions hold, so no subdomain can plant a cookie with that name.'),
      difficulty: 'advanced',
    },
    {
      q: t('عندك 4 instances ورا load balancer ومستخدم MemoryStore. إيه اللي هيحصل؟', 'You run 4 instances behind a load balancer with MemoryStore. What happens?'),
      options: [
        t('كل حاجة تمام', 'Everything works'),
        t('اليوزرز هيتعملهم logout عشوائي لما الـ request يروح instance تانية', 'Users get randomly logged out when a request hits another instance'),
        t('الـ cookies هتتمسح', 'Cookies get deleted'),
        t('الـ CSRF هيبطل يشتغل بس', 'Only CSRF breaks'),
      ],
      answer: 1,
      explanation: t('كل instance عندها memory منفصلة. الحل: store مشترك زي Redis (أو sticky sessions كحل مؤقت).', 'Each instance has its own memory. Fix: a shared store like Redis (or sticky sessions as a stopgap).'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صلّح إعدادات session ضعيفة', 'Fix a weak session setup'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك: `app.use(session({ secret: "keyboard cat", cookie: {} }))` والـ login بيعمل `req.session.userId = user.id` بس.', 'Given: `app.use(session({ secret: "keyboard cat", cookie: {} }))` and login only does `req.session.userId = user.id`.'),
        t('اكتب الإعداد الآمن مع Redis store والـ cookie attributes الصح.', 'Write a secure configuration with a Redis store and correct cookie attributes.'),
        t('صلّح الـ login والـ logout.', 'Fix login and logout.'),
      ],
      hints: [t('افتكر: secret من env، regenerate، destroy، trust proxy.', 'Remember: secret from env, regenerate, destroy, trust proxy.')],
      solution: {
        lang: 'typescript',
        code: `app.set('trust proxy', 1);
app.use(session({
  store: new RedisStore({ client: redis }),
  name: '__Host-sid',
  secret: process.env.SESSION_SECRETS!.split(','),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 30 * 60_000 },
}));

app.post('/login', async (req, res, next) => {
  const user = await verifyCredentials(req.body.email, req.body.password);
  if (!user) return res.status(401).json({ error: 'invalid credentials' });
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user.id;
    req.session.authAt = Date.now();
    req.session.save((e) => (e ? next(e) : res.json({ ok: true })));
  });
});

app.post('/logout', (req, res, next) =>
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('__Host-sid', { path: '/', secure: true, httpOnly: true, sameSite: 'lax' });
    res.status(204).end();
  }));`,
      },
      explanation: t('الـ secret الضعيف بيسمح بتزوير الـ signature، والـ MemoryStore مش للـ production، ومن غير regenerate في fixation، ومن غير destroy الـ session بتفضل صالحة بعد الـ logout.', 'A weak secret allows forging signatures, MemoryStore is not for production, no regenerate means fixation, and no destroy leaves the session valid after logout.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ session fixation وإزاي تمنعها.', 'Explain session fixation and how to prevent it.'),
      a: t(
        "المهاجم بيخلي الضحية تستخدم session id هو عارفه قبل الـ login. لو السيرفر فضل مستخدم نفس الـ id بعد الـ login، المهاجم بيبقى معاه session متوثقة. الحل: regenerate للـ id بعد الـ login وأي privilege change، وماتقبلش session ids من الـ URL، واستخدم `__Host-` عشان subdomain مايزرعش cookie.",
        "The attacker makes the victim use a session id the attacker knows before login. If the server keeps that id after login, the attacker holds an authenticated session. Fix: regenerate the id on login and any privilege change, never accept session ids from URLs, and use `__Host-` so subdomains cannot plant cookies.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('Laravel بيعمل ده إزاي؟', 'How does Laravel do it?')],
    },
    {
      q: t('`SameSite=Lax` كفاية ضد الـ CSRF؟', 'Is `SameSite=Lax` enough against CSRF?'),
      a: t(
        "بيقفل أغلبه (cross-site POST مش بيبعت الـ cookie)، بس مش كله: GET اللي بيغيّر state لسه معرض، والـ subdomains اللي على نفس الـ site (زي `evil.example.com` لو اتاخد) تعتبر same-site، والـ browsers القديمة مش بتدعمه. عشان كده الـ defense in depth: Lax + CSRF token أو check على الـ `Origin` header + ماتغيرش state بـ GET.",
        "It blocks most (cross-site POSTs do not carry the cookie) but not all: state-changing GETs are still exposed, sibling subdomains on the same site (e.g. a taken-over `evil.example.com`) count as same-site, and old browsers ignore it. Hence defense in depth: Lax + a CSRF token or `Origin` header check + never change state on GET.",
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['security-jwt', 'security-csrf-cors', 'security-xss', 'http', 'express', 'laravel'],
  realWorld: [
    t('GitHub و Stripe Dashboard بيستخدموا session cookies مع `__Host-` prefix و `SameSite`.', 'GitHub and the Stripe Dashboard use session cookies with the `__Host-` prefix and `SameSite`.'),
    t('البنوك بتستخدم idle timeout قصير (5-15 دقيقة) و absolute timeout بسبب الـ compliance.', 'Banks use short idle timeouts (5–15 min) plus absolute timeouts for compliance.'),
    t('"Sign out of all devices" في Google و Facebook مبني على revoke لكل الـ sessions بتاعة اليوزر في الـ store.', '"Sign out of all devices" in Google and Facebook revokes every session record belonging to the user.'),
  ],
};
export default lesson;
