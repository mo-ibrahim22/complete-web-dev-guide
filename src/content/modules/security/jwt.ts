import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-jwt',
  title: t('الـ JWT من جوه: التوقيع والتحقق والأخطاء القاتلة — و Sessions مقابل JWT', 'JWT Internals: Signing, Verification, Deadly Pitfalls — and Sessions vs JWT'),
  summary: t(
    'الـ JWT متكون من إيه، HS256 مقابل RS256/EdDSA، إزاي تتحقق منه صح (alg، exp، iss، aud)، هجمات `alg:none` والـ algorithm confusion، تخزينه فين، والمقارنة الكاملة مع الـ sessions.',
    'What a JWT is made of, HS256 vs RS256/EdDSA, how to verify it properly (alg, exp, iss, aud), `alg:none` and algorithm-confusion attacks, where to store it, and the full comparison with sessions.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الـ Authentication', 'Authentication'),
  prerequisites: ['security-sessions-cookies'],
  objectives: [
    t('تفك الـ JWT بإيدك وتفهم كل جزء فيه', 'Decode a JWT by hand and understand each part'),
    t('تختار بين الـ symmetric والـ asymmetric signing حسب الـ architecture', 'Choose between symmetric and asymmetric signing based on the architecture'),
    t('تكتب verification كامل يقفل الـ alg:none والـ algorithm confusion', 'Write complete verification that blocks alg:none and algorithm confusion'),
    t('تقرر بوعي بين الـ sessions والـ JWT', 'Decide consciously between sessions and JWTs'),
  ],
  sections: [
    sec('anatomy', t('الـ JWT متكون من إيه؟', 'Anatomy of a JWT'), [
      p(
        "الـ JWT (JSON Web Token، RFC 7519) هو 3 أجزاء base64url مفصولين بنقط: `header.payload.signature`. خلي بالك: الـ payload **مش متشفر** — أي حد يقدر يقراه. الـ signature بس بتضمن إنه ماتعدلش. يعني هو زي جواب مختوم بختم الشمع: الكل يقدر يقرا الجواب، بس محدش يقدر يغيره من غير ما الختم يبوظ.",
        "A JWT (JSON Web Token, RFC 7519) is three base64url parts separated by dots: `header.payload.signature`. Note: the payload is **not encrypted** — anyone can read it. The signature only guarantees it was not modified. Think of a wax-sealed letter: everyone can read it, but nobody can alter it without breaking the seal.",
      ),
      code('javascript', `
        const token = 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjIwMjYtMTEiLCJ0eXAiOiJKV1QifQ'
          + '.eyJzdWIiOiI3Iiwicm9sZSI6ImVkaXRvciIsImlzcyI6Imh0dHBzOi8vYXV0aC5leGFtcGxlLmNvbSIsImF1ZCI6ImFwaSIsImlhdCI6MTc2NDUwMDAwMCwiZXhwIjoxNzY0NTAwOTAwfQ'
          + '.SIGNATURE';

        const [h, p] = token.split('.');
        const decode = (s) => JSON.parse(Buffer.from(s, 'base64url').toString());
        console.log(decode(h));
        console.log(decode(p));
      `, {
        notes: [
          [6, 'ده **decode** مش verify — أي حد يقدر يعمله من غير أي key.', 'This is **decoding**, not verifying — anyone can do it without any key.'],
        ],
        output: `
          { alg: 'RS256', kid: '2026-11', typ: 'JWT' }
          { sub: '7', role: 'editor', iss: 'https://auth.example.com', aud: 'api', iat: 1764500000, exp: 1764500900 }
        `,
      }),
      table(
        ['Claim', t('معناه', 'Meaning'), t('لازم تتحقق منه؟', 'Must verify?')],
        ['`sub`', t('الـ subject — مين اليوزر (id ثابت مش email)', 'Subject — who the user is (stable id, not email)'), t('بتستخدمه كـ identity', 'Used as the identity')],
        ['`iss`', t('مين اللي أصدر الـ token', 'Who issued the token'), t('أيوه — لازم يساوي الـ issuer المتوقع', 'Yes — must equal the expected issuer')],
        ['`aud`', t('الـ token معمول لمين (أنهي API)', 'Who the token is for (which API)'), t('أيوه — عشان token لـ API تانية مايشتغلش عندك', 'Yes — so a token for another API does not work on yours')],
        ['`exp`', t('وقت الانتهاء (seconds)', 'Expiry (seconds)'), t('أيوه، مع clock skew صغير (30-60 ثانية)', 'Yes, with small clock skew (30–60 s)')],
        ['`nbf` / `iat`', t('مش صالح قبل / اتعمل إمتى', 'Not valid before / issued at'), t('nbf أيوه', 'nbf yes')],
        ['`jti`', t('ID فريد للـ token', 'Unique token id'), t('مفيد للـ denylist والـ replay detection', 'Useful for denylists and replay detection')],
      ),
      warn(
        "ماتحطش أسرار في الـ payload (passwords، أرقام كروت، بيانات شخصية زيادة). الـ payload بيتقري في الـ browser وفي الـ logs وفي أي proxy.",
        "Never put secrets in the payload (passwords, card numbers, unnecessary personal data). It is readable in the browser, in logs and by any proxy.",
      ),
    ]),
    sec('algorithms', t('الـ Signing: HS256 مقابل RS256 مقابل EdDSA', 'Signing: HS256 vs RS256 vs EdDSA'), [
      table(
        [t('الـ alg', 'alg'), t('النوع', 'Type'), t('مين يقدر يعمل sign', 'Who can sign'), t('مين يقدر يعمل verify', 'Who can verify'), t('استخدمه لما', 'Use when')],
        ['HS256', 'HMAC-SHA256 (symmetric)', t('أي حد معاه الـ secret', 'Anyone with the secret'), t('أي حد معاه نفس الـ secret', 'Anyone with the same secret'), t('service واحدة بتعمل sign و verify', 'A single service both signs and verifies')],
        ['RS256', 'RSA-SHA256 (asymmetric)', t('الـ auth server بس (private key)', 'Only the auth server (private key)'), t('أي حد معاه الـ public key', 'Anyone with the public key'), t('services كتير بتتحقق، واحد بس بيصدر', 'Many services verify, one issues')],
        ['ES256 / EdDSA', t('Elliptic curve (asymmetric)', 'Elliptic curve (asymmetric)'), t('private key', 'Private key'), t('public key', 'Public key'), t('نفس RS256 بس keys و signatures أصغر وأسرع', 'Same as RS256 with smaller, faster keys and signatures')],
      ),
      p(
        "في الـ microservices، الـ HS256 خطر: كل service عندها الـ secret يعني أي service مخترقة تقدر **تصدر** tokens لأي يوزر. مع RS256/EdDSA، الـ services عندها public key بس — تقدر تتحقق ومش تقدر تزوّر. الـ auth server بينشر الـ public keys على endpoint اسمه **JWKS** (`/.well-known/jwks.json`) والـ `kid` في الـ header بيقول أنهي key.",
        "In microservices HS256 is dangerous: every service holding the secret means any compromised service can **mint** tokens for any user. With RS256/EdDSA services hold only the public key — they can verify but not forge. The auth server publishes public keys at a **JWKS** endpoint (`/.well-known/jwks.json`) and the header's `kid` says which key to use.",
      ),
      diagram(`
        flowchart LR
          AS["Auth server - private key"] -->|"signs JWT kid=2026-11"| C["Client"]
          C -->|"Bearer JWT"| S1["Orders service"]
          C -->|"Bearer JWT"| S2["Billing service"]
          S1 -->|"GET /.well-known/jwks.json - cached"| AS
          S2 -->|"GET /.well-known/jwks.json - cached"| AS
      `, t('الـ services بتجيب الـ public keys وتعمل cache، ومحدش غير الـ auth server معاه الـ private key.', 'Services fetch and cache public keys; only the auth server holds the private key.')),
    ]),
    sec('verify-right', t('التحقق الصح في Node بـ jose', 'Verifying correctly in Node with jose'), [
      code('typescript', `
        import { createRemoteJWKSet, jwtVerify, SignJWT, importPKCS8 } from 'jose';

        // ---- issuing (auth server only) ----
        const privateKey = await importPKCS8(process.env.JWT_PRIVATE_KEY!, 'EdDSA');

        export async function issueAccessToken(user: { id: number; role: string }) {
          return new SignJWT({ role: user.role })
            .setProtectedHeader({ alg: 'EdDSA', kid: '2026-11', typ: 'at+jwt' })
            .setSubject(String(user.id))
            .setIssuer('https://auth.example.com')
            .setAudience('orders-api')
            .setIssuedAt()
            .setExpirationTime('15m')
            .setJti(crypto.randomUUID())
            .sign(privateKey);
        }

        // ---- verifying (every API) ----
        const JWKS = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));

        export async function requireJwt(req, res, next) {
          const [scheme, token] = (req.headers.authorization ?? '').split(' ');
          if (scheme !== 'Bearer' || !token) return res.status(401).set('WWW-Authenticate', 'Bearer').end();
          try {
            const { payload } = await jwtVerify(token, JWKS, {
              algorithms: ['EdDSA'],                 // allow-list: blocks alg:none & confusion
              issuer: 'https://auth.example.com',
              audience: 'orders-api',
              clockTolerance: 30,
            });
            req.user = { id: payload.sub, role: payload.role };
            next();
          } catch {
            res.status(401).set('WWW-Authenticate', 'Bearer error="invalid_token"').end();
          }
        }
      `, {
        notes: [
          [8, 'الـ `kid` بيخلي الـ key rotation ممكن: تنشر key جديد في الـ JWKS قبل ما تبدأ تمضي بيه.', '`kid` enables key rotation: publish the new key in the JWKS before signing with it.'],
          [13, 'الـ access token عمره قصير (5-15 دقيقة) لأن الـ revocation صعب — الحل الكامل في [[security-refresh-token-rotation]].', 'Access tokens are short-lived (5–15 min) because revocation is hard — the full solution is in [[security-refresh-token-rotation]].'],
          [26, 'أهم سطر: **allow-list** للـ algorithms. ماتسيبش الـ library تصدّق الـ `alg` اللي جاي في الـ header.', 'The key line: an **allow-list** of algorithms. Never let the library trust the `alg` from the header.'],
          [27, 'من غير `issuer` و `audience`، token صالح من tenant أو API تاني هيعدي.', 'Without `issuer` and `audience`, a valid token from another tenant or API would pass.'],
          [33, 'أي فشل ← 401 من غير تفاصيل للـ client (التفاصيل في الـ logs).', 'Any failure → 401 with no details to the client (details go to logs).'],
        ],
      }),
      h2Attacks(),
    ]),
    sec('laravel', t('JWT في Laravel', 'JWT in Laravel'), [
      p(
        "Laravel مافيهوش JWT built-in: الـ **Sanctum** بيستخدم opaque tokens متخزنة hashed في الـ DB (وده كويس جداً لأغلب الـ APIs)، والـ **Passport** بيعمل OAuth 2 server كامل وبيصدر JWT access tokens موقعة بـ RS256. لو محتاج تتحقق من JWT جاي من IdP خارجي (Auth0، Keycloak، Entra ID) استخدم `firebase/php-jwt`:",
        "Laravel has no built-in JWT: **Sanctum** uses opaque tokens stored hashed in the DB (excellent for most APIs), and **Passport** runs a full OAuth 2 server issuing RS256-signed JWT access tokens. To verify a JWT from an external IdP (Auth0, Keycloak, Entra ID) use `firebase/php-jwt`:",
      ),
      code('php', `
        use Firebase\\JWT\\JWT;
        use Firebase\\JWT\\JWK;
        use Illuminate\\Support\\Facades\\Cache;
        use Illuminate\\Support\\Facades\\Http;

        class VerifyIdpJwt
        {
            public function handle(Request $request, Closure $next)
            {
                $token = $request->bearerToken() ?? abort(401);

                $jwks = Cache::remember('idp-jwks', 3600,
                    fn () => Http::get(config('services.idp.jwks_url'))->throw()->json());

                try {
                    JWT::$leeway = 30;
                    // parseKeySet binds every key to its own "alg" from the JWKS => no confusion
                    $claims = JWT::decode($token, JWK::parseKeySet($jwks, 'RS256'));
                } catch (\\Throwable) {
                    abort(401);
                }

                abort_unless($claims->iss === config('services.idp.issuer'), 401);
                abort_unless(in_array(config('services.idp.audience'), (array) $claims->aud, true), 401);

                $request->attributes->set('jwt', $claims);
                return $next($request);
            }
        }
      `, {
        notes: [
          [18, 'في `firebase/php-jwt` v6+ كل key مربوط بـ algorithm واحد، فالـ `alg` اللي في الـ header مش بيقرر لوحده.', 'In `firebase/php-jwt` v6+ every key is bound to one algorithm, so the header `alg` cannot decide on its own.'],
          [23, 'الـ library بتتحقق من `exp` و `nbf` بس — الـ `iss` و `aud` شغلتك انت.', 'The library checks `exp` and `nbf` only — `iss` and `aud` are your job.'],
        ],
      }),
    ]),
    sec('storage', t('أخزن الـ JWT فين في الـ browser؟', 'Where to store a JWT in the browser'), [
      table(
        [t('المكان', 'Location'), t('XSS يقدر يسرقه؟', 'Stealable by XSS?'), t('معرض للـ CSRF؟', 'CSRF-exposed?'), t('الحكم', 'Verdict')],
        ['`localStorage`', t('أيوه، بسطر واحد', 'Yes, with one line'), t('لا', 'No'), t('تجنّبه للـ tokens طويلة العمر', 'Avoid for long-lived tokens')],
        [t('Memory (JS variable)', 'Memory (JS variable)'), t('صعب (بس XSS يقدر يستخدمه وهو شغال)', 'Hard (but XSS can use it while running)'), t('لا', 'No'), t('كويس للـ access token القصير', 'Good for a short access token')],
        ['`HttpOnly` cookie', t('لا', 'No'), t('أيوه ← محتاج SameSite + CSRF defense', 'Yes → needs SameSite + CSRF defense'), t('الأفضل للـ refresh token', 'Best for the refresh token')],
      ),
      best(
        "النمط الشائع للـ SPA: الـ access token قصير في الـ memory، والـ refresh token في `HttpOnly; Secure; SameSite=Strict` cookie مقصورة على `Path=/auth/refresh`. والأحسن من ده كمان: **BFF pattern** — الـ backend-for-frontend يمسك الـ tokens كلها والـ browser ياخد session cookie بس.",
        "The common SPA pattern: a short access token in memory, and the refresh token in an `HttpOnly; Secure; SameSite=Strict` cookie scoped to `Path=/auth/refresh`. Better still: the **BFF pattern** — a backend-for-frontend holds all tokens and the browser only gets a session cookie.",
      ),
      info(
        "مهم: الـ HttpOnly cookie مش بتمنع الـ XSS — الـ script الخبيث يقدر يبعت requests والـ cookie هتروح معاها. هي بس بتمنع **سرقة** الـ token واستخدامه من جهاز المهاجم بعدين. الحل الحقيقي للـ XSS في [[security-xss]].",
        "Important: an HttpOnly cookie does not stop XSS — a malicious script can still send requests that carry the cookie. It only prevents **exfiltrating** the token for later use from the attacker's machine. The real XSS fix is in [[security-xss]].",
      ),
    ]),
    sec('sessions-vs-jwt', t('Sessions مقابل JWT: القرار', 'Sessions vs JWT: the decision'), [
      table(
        [t('المعيار', 'Criterion'), t('Session (opaque id + store)', 'Session (opaque id + store)'), t('JWT (self-contained)', 'JWT (self-contained)')],
        [t('مكان الـ state', 'Where state lives'), t('السيرفر (Redis/DB)', 'Server (Redis/DB)'), t('جوه الـ token نفسه', 'Inside the token itself')],
        [t('الـ revocation', 'Revocation'), t('فوري: امسح الـ record', 'Instant: delete the record'), t('صعب: لازم تستنى `exp` أو denylist', 'Hard: wait for `exp` or keep a denylist')],
        [t('التحقق', 'Verification'), t('lookup في الـ store كل request', 'Store lookup per request'), t('CPU بس (signature) — مفيش network', 'CPU only (signature) — no network')],
        [t('الحجم', 'Size'), t('~32 byte', '~32 bytes'), t('مئات البايتات، بتتبعت كل request', 'Hundreds of bytes on every request')],
        [t('تغيير الـ role', 'Role changes'), t('بيبان فوراً', 'Visible immediately'), t('بعد ما الـ token ينتهي', 'After the token expires')],
        [t('Mobile / third-party / microservices', 'Mobile / third-party / microservices'), t('أصعب', 'Harder'), t('مناسب جداً', 'A natural fit')],
        [t('أنسب لـ', 'Best for'), t('web app على نفس الـ site', 'Same-site web apps'), t('APIs موزعة، OAuth/OIDC، service-to-service', 'Distributed APIs, OAuth/OIDC, service-to-service')],
      ),
      p(
        "الحقيقة إن أغلب الأنظمة الكبيرة **بتجمع الاتنين**: session أو refresh token stateful (عشان الـ revocation) + access JWT قصير (عشان الـ services تتحقق من غير DB). ده بالظبط اللي هنبنيه في الدرس الجاي.",
        "In practice most large systems **combine both**: a stateful session or refresh token (for revocation) plus a short access JWT (so services verify without a DB). That is exactly what we build in the next lesson.",
      ),
      mistake(
        "\"هنستخدم JWT عشان stateless\" وبعدين تعمل DB lookup في كل request عشان تشوف الـ token في الـ denylist واليوزر لسه active. كده انت دفعت تمن الاتنين ومكسبتش ميزة أي واحد فيهم.",
        "\"We use JWT because it is stateless\" — then doing a DB lookup on every request to check a denylist and whether the user is active. You pay the cost of both and get the benefit of neither.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ payload بتاع الـ JWT...', 'A JWT payload is...'),
      options: [
        t('متشفر ومحدش يقدر يقراه', 'Encrypted and unreadable'),
        t('base64url وأي حد يقدر يقراه، بس محمي من التعديل بالـ signature', 'base64url, readable by anyone, but protected from tampering by the signature'),
        t('hashed', 'Hashed'),
        t('متخزن على السيرفر', 'Stored on the server'),
      ],
      answer: 1,
      explanation: t('الـ JWS بيضمن الـ integrity مش الـ confidentiality. لو محتاج تشفير استخدم JWE.', 'JWS guarantees integrity, not confidentiality. Use JWE if you need encryption.'),
      difficulty: 'beginner',
    },
    {
      q: t('هجمة الـ algorithm confusion (RS256 → HS256) بتنجح لما...', 'The algorithm-confusion attack (RS256 → HS256) succeeds when...'),
      options: [
        t('الـ private key يتسرق', 'The private key leaks'),
        t('السيرفر بيصدّق الـ `alg` في الـ header ويستخدم الـ public key كـ HMAC secret', 'The server trusts the header `alg` and uses the public key as an HMAC secret'),
        t('الـ token ينتهي', 'The token expires'),
        t('الـ aud غلط', 'aud is wrong'),
      ],
      answer: 1,
      explanation: t('الـ public key معروف للكل، فالمهاجم يعمل HMAC بيه. الحل: allow-list ثابتة للـ algorithms وربط كل key بـ alg.', 'The public key is public, so the attacker HMACs with it. Fix: a fixed algorithm allow-list and binding each key to one alg.'),
      difficulty: 'advanced',
    },
    {
      q: t('عندك 12 microservice بتتحقق من الـ tokens. أنهي alg أنسب؟', 'Twelve microservices verify tokens. Which alg fits best?'),
      options: ['HS256', 'RS256 / EdDSA', 'none', 'MD5'],
      answer: 1,
      explanation: t('مع asymmetric، الـ services معاها public key بس ومش هتقدر تزوّر tokens لو اتخترقت.', 'With asymmetric signing, services hold only the public key and cannot forge tokens if compromised.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أدمن عمل ban ليوزر، بس اليوزر لسه بيستخدم الـ API لمدة 10 دقايق. ليه؟', 'An admin banned a user, but the user keeps using the API for 10 minutes. Why?'),
      options: [
        t('bug في الـ ban', 'A bug in the ban'),
        t('الـ access JWT لسه ماانتهاش وهو self-contained', 'The access JWT has not expired and is self-contained'),
        t('الـ CORS', 'CORS'),
        t('الـ cache بتاع الـ browser', 'Browser cache'),
      ],
      answer: 1,
      explanation: t('ده التمن الطبيعي للـ JWT. قلّل عمره، وامنع الـ refresh، ولو محتاج فوري استخدم denylist بالـ `jti` أو token version.', 'This is the inherent JWT trade-off. Shorten lifetime, block refresh, and use a `jti` denylist or token version if instant revocation is needed.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Middleware تحقق كامل + denylist', 'Complete verification middleware + denylist'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب Express middleware بيتحقق من JWT بـ `jose` مع algorithms/issuer/audience.', 'Write Express middleware verifying a JWT with `jose` including algorithms/issuer/audience.'),
        t('ضيف check على Redis denylist بالـ `jti` (للـ logout الفوري).', 'Add a Redis denylist check on `jti` (for instant logout).'),
        t('اكتب `logout` بيحط الـ jti في الـ denylist لحد `exp` بس.', 'Write `logout` that denylists the jti only until `exp`.'),
      ],
      hints: [t('الـ TTL في Redis = `exp - now` عشان الـ denylist مايكبرش للأبد.', 'Redis TTL = `exp - now` so the denylist never grows forever.')],
      solution: {
        lang: 'typescript',
        code: `const JWKS = createRemoteJWKSet(new URL(process.env.JWKS_URL!));

export async function auth(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).end();
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      algorithms: ['EdDSA'], issuer: process.env.JWT_ISS, audience: 'orders-api', clockTolerance: 30,
    });
    if (payload.jti && (await redis.exists(\`deny:\${payload.jti}\`))) return res.status(401).end();
    req.user = { id: payload.sub, role: payload.role, jti: payload.jti, exp: payload.exp };
    next();
  } catch {
    res.status(401).end();
  }
}

export async function logout(req, res) {
  const ttl = Math.max(1, req.user.exp - Math.floor(Date.now() / 1000));
  await redis.set(\`deny:\${req.user.jti}\`, '1', { EX: ttl });
  res.status(204).end();
}`,
      },
      explanation: t('الـ denylist صغيرة لأنها بتحتوي بس على tokens لسه ماانتهتش واتعملها logout. لاحظ إن ده بيرجّع lookup في كل request — قرار واعي مقابل الـ revocation الفوري.', 'The denylist stays small because it only holds unexpired logged-out tokens. Note this reintroduces a per-request lookup — a conscious trade-off for instant revocation.'),
    },
  ],
  interview: [
    {
      q: t('امتى تختار JWT وامتى session؟', 'When would you choose JWT over sessions?'),
      a: t(
        "Session لما الـ client browser على نفس الـ site ومحتاج revocation فوري وبساطة. JWT لما عندك verification موزع (microservices، APIs بتتكلم مع بعض، mobile، third parties) ومش عايز كل service تكلم store مركزي. وفي الغالب بنجمع: refresh token/session stateful + access JWT قصير.",
        "Sessions when a browser client shares the site and you need instant revocation and simplicity. JWT when verification is distributed (microservices, service-to-service, mobile, third parties) and you do not want every service to hit a central store. Often you combine them: a stateful refresh token/session plus a short access JWT.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('هتعمل revoke لـ JWT إزاي؟', 'How would you revoke a JWT?')],
      mistakes: [t('القول إن JWT "أأمن" من الـ sessions', 'Claiming JWT is "more secure" than sessions')],
    },
    {
      q: t('إيه اللي لازم تتحقق منه لما تستقبل JWT؟', 'What must you verify when receiving a JWT?'),
      a: t(
        "الـ signature بـ key معروف وalgorithm من allow-list ثابتة (مش من الـ header)، و `exp`/`nbf` مع clock skew صغير، و `iss` = الـ issuer المتوقع، و `aud` فيها اسم الـ API بتاعتك، و `typ` لو بتفرق بين access و id tokens. وبعدين الـ authorization على الـ claims.",
        "The signature with a known key and an algorithm from a fixed allow-list (never from the header), `exp`/`nbf` with small clock skew, `iss` equals the expected issuer, `aud` contains your API, and `typ` if you distinguish access from ID tokens. Then authorization on the claims.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('ليه HS256 خطر في microservices؟', 'Why is HS256 risky in microservices?'),
      a: t(
        "لأن الـ verification والـ signing بنفس الـ secret. أي service عندها الـ secret عشان تتحقق تقدر كمان تصدر tokens لأي يوزر بأي role. الاختراق لأضعف service يبقى اختراق للنظام كله. الحل asymmetric (RS256/ES256/EdDSA) مع JWKS و `kid` للـ rotation.",
        "Because verifying and signing use the same secret. Any service holding the secret to verify can also mint tokens for any user and role, so compromising the weakest service compromises the whole system. Use asymmetric signing (RS256/ES256/EdDSA) with JWKS and `kid` for rotation.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['security-sessions-cookies', 'security-refresh-token-rotation', 'security-oidc', 'security-encryption', 'express', 'laravel'],
  realWorld: [
    t('Auth0 و Keycloak و Microsoft Entra ID بيصدروا JWT access tokens موقعة بـ RS256 ومنشورة على JWKS.', 'Auth0, Keycloak and Microsoft Entra ID issue RS256-signed JWT access tokens with published JWKS.'),
    t('الـ API gateways (Kong، AWS API Gateway، Envoy) بتتحقق من الـ JWT على الـ edge قبل ما الـ request يوصل للـ services.', 'API gateways (Kong, AWS API Gateway, Envoy) verify JWTs at the edge before requests reach services.'),
    t('ثغرات حقيقية في libraries قديمة كانت بتقبل `alg: none` أو بتعمل algorithm confusion.', 'Real vulnerabilities in older libraries accepted `alg: none` or allowed algorithm confusion.'),
  ],
};

function h2Attacks() {
  return warn(
    "هجمتين لازم تعرفهم: (1) **`alg: none`** — المهاجم يشيل الـ signature ويكتب `\"alg\":\"none\"`؛ libraries قديمة كانت بتقبله. (2) **Algorithm confusion** — السيرفر متوقع RS256، المهاجم يبعت `\"alg\":\"HS256\"` ويمضي بالـ *public key* كأنه HMAC secret؛ لو الـ library صدّقت الـ header هتتحقق بنفس الـ public key وتنجح. الحل في الحالتين: `algorithms` allow-list ثابتة في الكود.",
    "Two attacks you must know: (1) **`alg: none`** — the attacker strips the signature and sets `\"alg\":\"none\"`; old libraries accepted it. (2) **Algorithm confusion** — the server expects RS256, the attacker sends `\"alg\":\"HS256\"` signed with the *public key* as an HMAC secret; if the library trusts the header it verifies with that same public key and succeeds. Fix for both: a fixed `algorithms` allow-list in code.",
  );
}

export default lesson;
