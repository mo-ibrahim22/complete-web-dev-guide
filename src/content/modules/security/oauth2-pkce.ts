import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-oauth2-pkce',
  title: t('الـ OAuth 2.0: الـ Authorization Code مع PKCE', 'OAuth 2.0: Authorization Code with PKCE'),
  summary: t(
    'الـ OAuth 2.0 بيحل مشكلة إيه، الأدوار الأربعة، الـ scopes، ليه الـ Implicit flow اتلغى، وإزاي الـ Authorization Code + PKCE بيشتغل خطوة بخطوة في SPA وفي backend.',
    'What problem OAuth 2.0 solves, its four roles, scopes, why the Implicit flow is gone, and how Authorization Code + PKCE works step by step for SPAs and backends.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('OAuth 2.0 و OpenID Connect والـ SSO', 'OAuth 2.0, OpenID Connect and SSO'),
  prerequisites: ['security-jwt', 'security-refresh-token-rotation'],
  objectives: [
    t('تشرح الـ OAuth 2.0 كـ delegated authorization مش كـ login', 'Explain OAuth 2.0 as delegated authorization, not login'),
    t('تعرف الأدوار: Resource Owner و Client و Authorization Server و Resource Server', 'Name the roles: Resource Owner, Client, Authorization Server, Resource Server'),
    t('ترسم الـ Authorization Code + PKCE flow وتشرح كل parameter', 'Draw the Authorization Code + PKCE flow and explain each parameter'),
    t('تختار الـ grant الصح: Client Credentials و Device Code و Refresh Token', 'Pick the right grant: Client Credentials, Device Code, Refresh Token'),
    t('تتجنب الأخطاء الشائعة: الـ state الناقص، الـ redirect URI المفتوح، الـ tokens في الـ localStorage', 'Avoid classic mistakes: missing state, open redirect URIs, tokens in localStorage'),
  ],
  sections: [
    sec('what', t('الـ OAuth بيحل مشكلة إيه؟', 'What problem does OAuth solve?'), [
      p(
        "بص، زمان لو تطبيق طباعة صور عايز يوصل لصورك على Google Photos، كان بيطلب منك الـ **password** بتاع Google نفسه. كارثة: التطبيق بقى معاه صلاحية كاملة على كل حاجة، ومش هتقدر تسحبها غير لو غيرت الـ password. الـ **OAuth 2.0** (RFC 6749) حل ده: التطبيق بياخد **access token** محدود بـ scopes (\"اقرا الصور بس\")، ومدته قصيرة، وتقدر تلغيه من غير ما تغير حاجة تانية. يعني زي ما تدي الـ valet مفتاح العربية اللي بيشغلها بس ومابيفتحش الشنطة.",
        "In the old days, if a photo-printing app wanted your Google Photos, it asked for your actual Google **password**. A disaster: the app gained full access to everything, revocable only by changing your password. **OAuth 2.0** (RFC 6749) fixes this: the app gets an **access token** limited by scopes (\"read photos only\"), short-lived, and revocable independently. Like giving a valet a key that starts the car but cannot open the trunk.",
      ),
      table(
        [t('الدور', 'Role'), t('مين هو', 'Who it is'), t('مثال', 'Example')],
        ['Resource Owner', t('اليوزر صاحب البيانات', 'The user who owns the data'), t('انت', 'You')],
        ['Client', t('التطبيق اللي عايز يوصل', 'The app requesting access'), t('تطبيق الطباعة (SPA أو mobile أو backend)', 'The printing app (SPA, mobile or backend)')],
        ['Authorization Server', t('بيعمل login لليوزر ويطلع tokens', 'Authenticates the user and issues tokens'), 'accounts.google.com, Keycloak, Auth0, Entra ID'],
        ['Resource Server', t('الـ API اللي بيقبل الـ access token', 'The API that accepts access tokens'), 'photoslibrary.googleapis.com'],
      ),
      warn(
        "الـ OAuth 2.0 بروتوكول **authorization** (تفويض صلاحيات)، مش **authentication**. الـ access token مابيقولش للـ client \"مين اليوزر\" بشكل standard. لو عايز login بـ Google، ده شغل [[security-oidc]] اللي مبني فوق OAuth.",
        "OAuth 2.0 is an **authorization** (delegation) protocol, not **authentication**. An access token does not tell the client \"who the user is\" in a standard way. For \"Sign in with Google\" you need [[security-oidc]], which is built on top of OAuth.",
      ),
    ]),
    sec('flow', t('الـ Authorization Code + PKCE خطوة بخطوة', 'Authorization Code + PKCE step by step'), [
      p(
        "الفكرة الأساسية: الـ browser مابيشوفش الـ token أبداً في الـ URL. بيرجع بس **code** قصير العمر (ثواني) ويستخدم مرة واحدة، والـ client بيبدله بـ tokens في request مباشر (back-channel) للـ token endpoint. الـ **PKCE** (RFC 7636، بيتنطق \"pixy\") بيضمن إن اللي بيبدل الـ code هو نفس اللي بدأ الـ flow، حتى لو الـ code اتسرق من الـ URL أو من app تاني على الموبايل سجل نفس الـ custom scheme.",
        "The core idea: the browser never sees a token in the URL. It only receives a short-lived (seconds), single-use **code**, which the client exchanges for tokens in a direct back-channel request to the token endpoint. **PKCE** (RFC 7636, pronounced \"pixy\") guarantees that whoever redeems the code is the same party that started the flow, even if the code is stolen from the URL or by another mobile app registered for the same custom scheme.",
      ),
      diagram(`
        sequenceDiagram
          participant U as User Browser
          participant C as Client App
          participant AS as Authorization Server
          participant RS as Resource Server API
          C->>C: verifier = random 43-128 chars, challenge = BASE64URL of SHA256 of verifier
          C->>U: redirect to /authorize?response_type=code&client_id&redirect_uri&scope&state&code_challenge&code_challenge_method=S256
          U->>AS: GET /authorize
          AS->>U: login + consent screen
          U->>AS: credentials + approve
          AS->>U: 302 redirect_uri?code=abc&state=xyz
          U->>C: GET /callback?code=abc&state=xyz
          C->>C: check state matches
          C->>AS: POST /token code + code_verifier + redirect_uri + client auth
          AS->>AS: SHA256 of verifier == stored challenge?
          AS->>C: access_token + refresh_token + expires_in
          C->>RS: GET /photos  Authorization: Bearer access_token
          RS->>C: 200 data
      `, t('الـ code بيعدي من الـ browser، لكن الـ tokens بتيجي في back-channel وبتحتاج الـ verifier اللي مافيش غير الـ client يعرفه.', 'The code travels through the browser, but tokens arrive over the back channel and require a verifier only the client knows.')),
      table(
        ['Parameter', t('وظيفته', 'Purpose')],
        ['response_type=code', t('عايزين authorization code', 'Request an authorization code')],
        ['redirect_uri', t('لازم يطابق **بالظبط** واحد متسجل مسبقاً (exact string match)', 'Must **exactly** match a pre-registered URI (exact string match)')],
        ['scope', t('الصلاحيات المطلوبة، مثلاً `photos.read`', 'Requested permissions, e.g. `photos.read`')],
        ['state', t('قيمة عشوائية مربوطة بالـ session ← بتمنع CSRF على الـ callback', 'Random value bound to the session → prevents CSRF on the callback')],
        ['code_challenge', t('`BASE64URL(SHA256(verifier))`', '`BASE64URL(SHA256(verifier))`')],
        ['code_verifier', t('بيتبعت بس في الـ token request — السر اللي بيثبت إنك صاحب الـ flow', 'Sent only in the token request — the secret proving you started the flow')],
      ),
    ]),
    sec('code', t('التنفيذ في الكود', 'Implementing it'), [
      code('typescript', `
        // 1) Start the flow (works in a browser or Node 20+: Web Crypto is global)
        function base64url(bytes: ArrayBuffer | Uint8Array) {
          return btoa(String.fromCharCode(...new Uint8Array(bytes)))
            .replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
        }

        export async function startLogin() {
          const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
          const challenge = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
          const state = crypto.randomUUID();
          sessionStorage.setItem('pkce', JSON.stringify({ verifier, state }));

          const url = new URL('https://auth.example.com/authorize');
          url.search = new URLSearchParams({
            response_type: 'code',
            client_id: 'web-app',
            redirect_uri: 'https://app.example.com/callback',
            scope: 'openid profile orders:read',
            state,
            code_challenge: challenge,
            code_challenge_method: 'S256',
          }).toString();
          location.assign(url);
        }
      `, {
        notes: [
          [8, '32 byte عشوائي ← 43 حرف base64url، ده أقل طول مسموح للـ verifier.', '32 random bytes → 43 base64url chars, the minimum allowed verifier length.'],
          [9, 'دايماً `S256`. الـ `plain` method موجود بس للأجهزة اللي ماعندهاش SHA-256 ومايتستخدمش.', 'Always `S256`. The `plain` method exists only for devices without SHA-256 and should not be used.'],
          [11, 'الـ verifier بيتخزن مؤقتاً لحد ما نرجع من الـ redirect.', 'The verifier is stored temporarily until we return from the redirect.'],
        ],
      }),
      code('typescript', `
        // 2) Callback: verify state, then exchange the code (ideally on YOUR backend — the BFF pattern)
        app.get('/callback', async (req, res) => {
          const { code, state } = req.query as Record<string, string>;
          const saved = req.session.pkce;
          if (!saved || state !== saved.state) return res.status(400).send('Invalid state');
          delete req.session.pkce;

          const r = await fetch('https://auth.example.com/token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              Authorization: 'Basic ' + Buffer.from(\`\${CLIENT_ID}:\${CLIENT_SECRET}\`).toString('base64'),
            },
            body: new URLSearchParams({
              grant_type: 'authorization_code',
              code,
              redirect_uri: 'https://app.example.com/callback',
              code_verifier: saved.verifier,
            }),
          });
          if (!r.ok) return res.status(502).send('Token exchange failed');
          const tokens = await r.json(); // { access_token, refresh_token, expires_in, id_token? }

          req.session.tokens = tokens;     // tokens stay server-side
          res.redirect('/');               // browser only holds an HttpOnly session cookie
        });
      `, {
        notes: [
          [5, 'لو الـ state مش مطابق، حد بيحاول يحقن code بتاعه في الـ session بتاعتك (login CSRF).', 'A state mismatch means someone may be injecting their own code into your session (login CSRF).'],
          [11, 'الـ confidential client (backend) بيعمل authenticate بـ secret. الـ SPA public client مالوش secret، فالـ PKCE هو الحماية الوحيدة.', 'A confidential client (backend) authenticates with a secret. A public SPA client has none, so PKCE is its only protection.'],
          [24, 'ده الـ **BFF** (Backend for Frontend): الـ JavaScript مايلمسش الـ tokens خالص، فالـ XSS مايقدرش يسرقها.', 'This is the **BFF** (Backend for Frontend) pattern: JavaScript never touches tokens, so XSS cannot steal them.'],
        ],
      }),
      tip(
        "في الـ production ماتكتبش ده بإيدك: استخدم library معتمدة زي `openid-client` في Node، أو `oidc-client-ts` في الـ SPA، أو Laravel Socialite / Passport. الكود فوق للفهم.",
        "In production do not hand-roll this: use a certified library such as `openid-client` in Node, `oidc-client-ts` in an SPA, or Laravel Socialite / Passport. The code above is for understanding.",
      ),
    ]),
    sec('grants', t('الـ Grants التانية وامتى تستخدم كل واحد', 'Other grants and when to use each'), [
      table(
        ['Grant', t('امتى', 'When'), t('الحالة', 'Status')],
        ['Authorization Code + PKCE', t('أي يوزر بشري: web و SPA و mobile و desktop', 'Any human user: web, SPA, mobile, desktop'), t('✅ الـ default', '✅ The default')],
        ['Client Credentials', t('machine-to-machine: service بيكلم service من غير يوزر', 'Machine-to-machine: a service calling a service with no user'), '✅'],
        ['Device Authorization (RFC 8628)', t('Smart TV أو CLI مالهوش browser مريح: \"ادخل على link واكتب الكود ده\"', 'Smart TVs or CLIs without a convenient browser: \"visit this link and enter this code\"'), '✅'],
        ['Refresh Token', t('تجديد الـ access token (شوف [[security-refresh-token-rotation]])', 'Renew access tokens (see [[security-refresh-token-rotation]])'), '✅'],
        ['Implicit', t('كان للـ SPAs: الـ token بيرجع في الـ URL fragment', 'Was for SPAs: token returned in the URL fragment'), t('❌ اتلغى في OAuth 2.1', '❌ Removed in OAuth 2.1')],
        ['Resource Owner Password', t('الـ client بياخد الـ password مباشرة', 'Client collects the password directly'), t('❌ اتلغى — بيرجعنا للمشكلة الأصلية', '❌ Removed — recreates the original problem')],
      ),
      version(
        "الـ OAuth 2.1 (draft بيجمع best practices من RFC 9700 — OAuth Security BCP، 2025): الـ PKCE إجباري لكل الـ clients حتى الـ confidential، الـ redirect URI exact match، والـ Implicit والـ Password grants اتشالوا، والـ refresh tokens للـ public clients لازم تكون sender-constrained أو rotated.",
        "OAuth 2.1 (a draft consolidating the best practices of RFC 9700 — the OAuth Security BCP, 2025): PKCE is mandatory for every client including confidential ones, redirect URIs use exact matching, Implicit and Password grants are removed, and refresh tokens for public clients must be sender-constrained or rotated.",
      ),
      code('bash', `
        # Client Credentials: a reporting job calling the billing API
        curl -s -X POST https://auth.example.com/token \\
          -u "report-job:$CLIENT_SECRET" \\
          -d grant_type=client_credentials \\
          -d scope=billing:read
      `, { output: '{"access_token":"eyJhbGciOi...","token_type":"Bearer","expires_in":300,"scope":"billing:read"}' }),
    ]),
    sec('resource-server', t('الـ Resource Server بيتحقق من الـ token إزاي؟', 'How the resource server validates tokens'), [
      ol(
        ["لو الـ token JWT: اتحقق من الـ signature بالـ public keys من `jwks_uri`، وبعدين `iss` و `aud` و `exp` (التفاصيل في [[security-jwt]]).", "If the token is a JWT: verify the signature with public keys from `jwks_uri`, then `iss`, `aud` and `exp` (details in [[security-jwt]])."],
        ["لو الـ token opaque: اسأل الـ Authorization Server بـ **token introspection** (RFC 7662).", "If the token is opaque: ask the Authorization Server via **token introspection** (RFC 7662)."],
        ["اتحقق من الـ **scope** المطلوب للـ endpoint ده بالذات — `orders:read` مش بيدي `orders:write`.", "Check the **scope** required by this particular endpoint — `orders:read` does not grant `orders:write`."],
        ["الـ scope بيحدد اللي **التطبيق** مسموحله، مش اللي **اليوزر** مسموحله. لسه لازم تعمل الـ authorization بتاعتك (شوف [[security-rbac-permissions]]).", "Scopes limit what the **app** may do, not what the **user** may do. You still need your own authorization checks (see [[security-rbac-permissions]])."],
      ),
      code('typescript', `
        import { createRemoteJWKSet, jwtVerify } from 'jose';
        const JWKS = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));

        export function requireScope(scope: string) {
          return async (req, res, next) => {
            const token = req.headers.authorization?.replace(/^Bearer /, '');
            if (!token) return res.status(401).set('WWW-Authenticate', 'Bearer').end();
            try {
              const { payload } = await jwtVerify(token, JWKS, {
                issuer: 'https://auth.example.com', audience: 'orders-api', algorithms: ['RS256', 'ES256'],
              });
              const scopes = String(payload.scope ?? '').split(' ');
              if (!scopes.includes(scope)) return res.status(403).json({ error: 'insufficient_scope' });
              req.auth = payload;
              next();
            } catch { res.status(401).set('WWW-Authenticate', 'Bearer error="invalid_token"').end(); }
          };
        }
        app.get('/orders', requireScope('orders:read'), listOrders);
      `, {
        notes: [
          [2, 'الـ JWKS بيتعمله cache وبيتجدد لوحده لما الـ `kid` يتغير (key rotation).', 'The JWKS is cached and refreshed automatically when a new `kid` appears (key rotation).'],
          [10, 'الـ `audience` مهم جداً: token معمول لـ API تاني ماينفعش يتقبل هنا.', '`audience` is crucial: a token minted for another API must not be accepted here.'],
          [13, '401 = مش authenticated، 403 = authenticated بس الـ scope مش كفاية.', '401 = not authenticated; 403 = authenticated but insufficient scope.'],
        ],
      }),
    ]),
    sec('mistakes', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "Redirect URI بـ wildcard أو prefix match (`https://app.example.com/*`). المهاجم يلاقي open redirect في أي صفحة ويخلي الـ code يروحله. لازم exact match.",
        "Redirect URIs with wildcards or prefix matching (`https://app.example.com/*`). An attacker finds an open redirect on any page and has the code delivered to them. Use exact matching.",
      ),
      mistake(
        "تخزين الـ access و refresh tokens في `localStorage` في SPA. أي XSS يسحبهم. الأفضل BFF بـ HttpOnly cookie، أو على الأقل tokens في memory + refresh token rotation.",
        "Storing access and refresh tokens in `localStorage` in an SPA. Any XSS exfiltrates them. Prefer a BFF with an HttpOnly cookie, or at least in-memory tokens with refresh token rotation.",
      ),
      mistake(
        "استخدام الـ access token كإثبات هوية (\"معايا token من Google يبقى ده اليوزر ده\"). token لـ app تاني ممكن يتحقن عندك. للـ login استخدم الـ ID token وتحقق من الـ `aud`.",
        "Treating an access token as proof of identity (\"I have a Google token, so this is that user\"). A token issued to another app can be injected. For login use the ID token and verify its `aud`.",
      ),
      best(
        "اطلب أقل scopes ممكنة، وخلي الـ access tokens قصيرة (5-15 دقيقة)، وعرض شاشة consent واضحة، ووفر صفحة لليوزر يشوف ويلغي التطبيقات المتصلة.",
        "Request the minimum scopes, keep access tokens short (5–15 minutes), show a clear consent screen, and give users a page to review and revoke connected apps.",
      ),
      info(
        "الـ DPoP (RFC 9449) بيربط الـ token بـ key خاص بالـ client، فلو اتسرق مايتستخدمش من جهاز تاني. ده مستوى متقدم مفيد للـ APIs الحساسة (بنوك، Open Banking).",
        "DPoP (RFC 9449) binds a token to a client-held key, so a stolen token cannot be replayed from another device. An advanced layer useful for sensitive APIs (banking, Open Banking).",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ PKCE بيحمي من إيه بالظبط؟', 'What exactly does PKCE protect against?'),
      options: [
        t('سرقة الـ password', 'Password theft'),
        t('إن حد يسرق الـ authorization code ويبدله بـ tokens', 'An attacker stealing the authorization code and redeeming it'),
        t('الـ SQL injection', 'SQL injection'),
        t('انتهاء الـ access token', 'Access token expiry'),
      ],
      answer: 1,
      explanation: t('من غير الـ verifier الأصلي، الـ token endpoint هيرفض الـ code حتى لو اتسرق.', 'Without the original verifier, the token endpoint rejects the code even if it was stolen.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه وظيفة الـ `state` parameter؟', 'What is the `state` parameter for?'),
      options: [
        t('بيخزن الـ access token', 'It stores the access token'),
        t('بيحدد الـ scopes', 'It defines scopes'),
        t('بيربط الـ callback بالـ session اللي بدأت الـ flow ويمنع CSRF', 'It ties the callback to the session that started the flow, preventing CSRF'),
        t('بيحدد مدة الـ token', 'It sets token lifetime'),
      ],
      answer: 2,
      explanation: t('لو الـ state اللي راجع مش هو اللي بعتناه، الـ callback ده مش من flow احنا بدأناه.', 'If the returned state is not the one we sent, the callback did not come from a flow we started.'),
      difficulty: 'intermediate',
    },
    {
      q: t('service بيكلم service تاني بالليل من غير يوزر. أي grant؟', 'A nightly job calls another service with no user involved. Which grant?'),
      options: ['Implicit', 'Authorization Code + PKCE', 'Client Credentials', 'Resource Owner Password'],
      answer: 2,
      explanation: t('مفيش resource owner بشري، فالـ client بيعمل authenticate بنفسه.', 'There is no human resource owner, so the client authenticates as itself.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه الـ Implicit flow اتلغى؟', 'Why was the Implicit flow removed?'),
      options: [
        t('لأنه بطيء', 'It was slow'),
        t('لأن الـ access token بيرجع في الـ URL فبيتسرب في الـ history والـ logs والـ Referer، ومفيش طريقة تربطه بالـ client', 'The token is returned in the URL, leaking via history, logs and Referer, with no way to bind it to the client'),
        t('لأنه مابيدعمش JWT', 'It did not support JWT'),
        t('لأنه بيحتاج backend', 'It required a backend'),
      ],
      answer: 1,
      explanation: t('الـ Code + PKCE بيدي نفس التجربة للـ SPA بأمان أكتر، والـ CORS بقى مدعوم في كل الـ browsers.', 'Code + PKCE gives SPAs the same experience more safely, now that CORS is universally supported.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Login بـ GitHub في Express بـ PKCE', 'GitHub login in Express with PKCE'),
      difficulty: 'advanced',
      requirements: [
        t('route `/login` يولد verifier و state ويخزنهم في الـ session ويعمل redirect.', 'A `/login` route that generates verifier and state, stores them in the session and redirects.'),
        t('route `/callback` يتحقق من الـ state ويبدل الـ code ويخزن الـ token في الـ session.', 'A `/callback` route that checks state, exchanges the code and stores the token in the session.'),
        t('route `/me` يستخدم الـ token يجيب `https://api.github.com/user`.', 'A `/me` route that uses the token to call `https://api.github.com/user`.'),
      ],
      hints: [
        t('استخدم `node:crypto` لـ `randomBytes` و `createHash`، و `toString(\'base64url\')`.', 'Use `node:crypto` `randomBytes` and `createHash`, and `toString(\'base64url\')`.'),
        t('GitHub بيرجع JSON لو بعت `Accept: application/json`.', 'GitHub returns JSON when you send `Accept: application/json`.'),
      ],
      solution: {
        lang: 'typescript',
        code: `import express from 'express';
import session from 'express-session';
import { randomBytes, createHash } from 'node:crypto';

const app = express();
app.use(session({ secret: process.env.SESSION_SECRET!, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, secure: true, sameSite: 'lax' } }));

const REDIRECT = 'http://localhost:3000/callback';

app.get('/login', (req, res) => {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const state = randomBytes(16).toString('base64url');
  req.session.pkce = { verifier, state };
  const q = new URLSearchParams({ client_id: process.env.GH_ID!, redirect_uri: REDIRECT, scope: 'read:user',
    state, code_challenge: challenge, code_challenge_method: 'S256' });
  res.redirect('https://github.com/login/oauth/authorize?' + q);
});

app.get('/callback', async (req, res) => {
  const saved = req.session.pkce;
  if (!saved || req.query.state !== saved.state) return res.status(400).send('Bad state');
  delete req.session.pkce;
  const r = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: process.env.GH_ID, client_secret: process.env.GH_SECRET,
      code: req.query.code, redirect_uri: REDIRECT, code_verifier: saved.verifier }),
  });
  const data = await r.json();
  if (!data.access_token) return res.status(502).send('Exchange failed');
  req.session.regenerate(() => { req.session.ghToken = data.access_token; res.redirect('/me'); });
});

app.get('/me', async (req, res) => {
  if (!req.session.ghToken) return res.redirect('/login');
  const r = await fetch('https://api.github.com/user', { headers: { Authorization: 'Bearer ' + req.session.ghToken } });
  res.json(await r.json());
});
app.listen(3000);`,
      },
      explanation: t('الـ token مابيوصلش للـ browser خالص، والـ session بتتعمل regenerate بعد الـ login عشان نمنع session fixation.', 'The token never reaches the browser, and the session is regenerated after login to prevent session fixation.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ Authorization Code flow مع PKCE.', 'Explain the Authorization Code flow with PKCE.'),
      a: t(
        "الـ client بيولد code_verifier عشوائي ويحسب challenge = SHA-256 ليه. بيعمل redirect لليوزر للـ /authorize ومعاه client_id و redirect_uri و scope و state و challenge. اليوزر يعمل login ويوافق، والـ AS يرجع code و state للـ redirect_uri. الـ client يتأكد من الـ state ويبعت الـ code مع الـ verifier للـ /token. الـ AS يحسب hash الـ verifier ويقارنه بالـ challenge، ولو تمام يرجع access و refresh tokens. كده الـ code لوحده مالوش قيمة لو اتسرق.",
        "The client generates a random code_verifier and computes challenge = SHA-256 of it. It redirects the user to /authorize with client_id, redirect_uri, scope, state and the challenge. The user logs in and consents; the AS redirects back with code and state. The client checks state and posts the code plus the verifier to /token. The AS hashes the verifier, compares it with the challenge and, if they match, returns access and refresh tokens. A stolen code alone is useless.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('ليه مانبعتش الـ verifier في الـ /authorize على طول؟', 'Why not send the verifier to /authorize directly?'), t('الفرق بين public و confidential client؟', 'Public vs confidential client?')],
    },
    {
      q: t('هل OAuth 2.0 بروتوكول authentication؟', 'Is OAuth 2.0 an authentication protocol?'),
      a: t(
        "لأ. هو delegated authorization: بيدي التطبيق صلاحية يوصل لـ resources. مفيش طريقة standard تعرف بيها مين اليوزر من الـ access token، والـ token ممكن يكون معمول لـ client تاني. الـ OpenID Connect بيضيف ID token (JWT فيه `sub` و `aud`) و userinfo endpoint عشان يبقى authentication.",
        "No. It is delegated authorization: it grants an app access to resources. There is no standard way to learn who the user is from an access token, and the token may have been issued to another client. OpenID Connect adds an ID token (a JWT with `sub` and `aud`) and a userinfo endpoint to make it authentication.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('هتصمم الـ auth لـ SPA على React بتكلم API بتاعتك. الـ tokens هتتخزن فين؟', 'You are designing auth for a React SPA calling your API. Where do tokens live?'),
      a: t(
        "الأفضل BFF: backend صغير على نفس الـ domain بيعمل الـ OAuth flow كـ confidential client ويخزن الـ tokens server-side ويدي الـ browser HttpOnly Secure SameSite cookie. الـ BFF بيعمل proxy للـ API ويحط الـ Bearer token. كده XSS مايقدرش يسرق tokens. لو مفيش backend: Code + PKCE في الـ SPA، access token في memory، refresh token rotation مع reuse detection.",
        "Preferably a BFF: a small same-site backend runs the OAuth flow as a confidential client, keeps tokens server-side and gives the browser an HttpOnly, Secure, SameSite cookie. The BFF proxies API calls and attaches the Bearer token, so XSS cannot steal tokens. Without a backend: Code + PKCE in the SPA, access token in memory, refresh token rotation with reuse detection.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['security-oidc', 'security-jwt', 'security-refresh-token-rotation', 'security-csrf-cors', 'security-rbac-permissions', 'api-design'],
  realWorld: [
    t('"Sign in with GitHub" و "Connect Google Drive" في أي SaaS هما Authorization Code + PKCE.', '"Sign in with GitHub" and "Connect Google Drive" in any SaaS are Authorization Code + PKCE.'),
    t('الـ `gh auth login` و Azure CLI بيستخدموا Device Authorization grant.', '`gh auth login` and the Azure CLI use the Device Authorization grant.'),
    t('الـ Open Banking APIs في أوروبا بتفرض OAuth مع PKCE و mTLS أو DPoP.', 'European Open Banking APIs mandate OAuth with PKCE plus mTLS or DPoP.'),
  ],
};
export default lesson;
