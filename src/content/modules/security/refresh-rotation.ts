import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-refresh-token-rotation',
  title: t('الـ Access و Refresh Tokens والـ Rotation مع Reuse Detection', 'Access and Refresh Tokens: Rotation with Reuse Detection'),
  summary: t(
    'ليه بنقسم الـ token لاتنين، إزاي الـ refresh token rotation بتكشف السرقة عن طريق الـ token families، تخزين الـ refresh tokens hashed، الـ race conditions في الـ frontend، وتطبيق كامل في Node و Laravel.',
    'Why we split tokens in two, how refresh-token rotation detects theft via token families, storing refresh tokens hashed, frontend race conditions, and a full implementation in Node and Laravel.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الـ Authentication', 'Authentication'),
  prerequisites: ['security-jwt'],
  objectives: [
    t('تشرح ليه الـ access token قصير والـ refresh token طويل وكل واحد بيتبعت لمين', 'Explain why the access token is short, the refresh token long, and where each is sent'),
    t('تطبق rotation مع reuse detection بالـ token families', 'Implement rotation with reuse detection using token families'),
    t('تتعامل مع الـ concurrent refresh في الـ frontend من غير ما تعمل logout غلط', 'Handle concurrent refreshes in the frontend without false logouts'),
    t('تعمل logout و "logout everywhere" صح', 'Implement logout and "log out everywhere" correctly'),
  ],
  sections: [
    sec('why-two', t('ليه token اتنين؟', 'Why two tokens?'), [
      p(
        "من الدرس اللي فات: الـ JWT صعب تعمله revoke. لو خليته يعيش 30 يوم، أي token يتسرق يفضل شغال 30 يوم. لو خليته 5 دقايق، اليوزر هيعمل login كل 5 دقايق. الحل: **اتنين tokens بأدوار مختلفة**.",
        "From the previous lesson: JWTs are hard to revoke. If one lives 30 days, a stolen token works for 30 days. If it lives 5 minutes, users log in every 5 minutes. The fix: **two tokens with different roles**.",
      ),
      table(
        ['', 'Access token', 'Refresh token'],
        [t('العمر', 'Lifetime'), t('5-15 دقيقة', '5–15 minutes'), t('أيام لأسابيع (مع idle و absolute limit)', 'Days to weeks (with idle and absolute limits)')],
        [t('بيتبعت لـ', 'Sent to'), t('كل الـ APIs (resource servers)', 'Every API (resource servers)'), t('الـ auth endpoint بس (`/auth/refresh`)', 'Only the auth endpoint (`/auth/refresh`)')],
        [t('الشكل', 'Format'), t('غالباً JWT (verify من غير DB)', 'Usually a JWT (verified without a DB)'), t('opaque random string، متخزن hashed في الـ DB', 'Opaque random string, stored hashed in the DB')],
        [t('الـ revocation', 'Revocation'), t('بيموت لوحده بسرعة', 'Dies quickly by itself'), t('فوري — امسحه من الـ DB', 'Instant — delete it from the DB')],
        [t('لو اتسرق', 'If stolen'), t('ضرر محدود بالدقايق', 'Damage limited to minutes'), t('خطير — عشان كده الـ rotation', 'Dangerous — hence rotation')],
      ),
      info(
        "الـ refresh token **stateful عن قصد**. ده المكان الوحيد اللي بنكلم فيه الـ DB، ومرة كل 15 دقيقة بدل كل request.",
        "The refresh token is **stateful on purpose**. It is the only place we hit the DB, once every 15 minutes instead of every request.",
      ),
    ]),
    sec('rotation', t('الـ Rotation والـ Reuse Detection', 'Rotation and reuse detection'), [
      p(
        "**Rotation** معناها كل مرة تستخدم الـ refresh token بتاخد refresh token **جديد** والقديم بيتلغي. طب إيه الفايدة؟ لو المهاجم سرق `RT1` واليوزر الحقيقي عمل refresh قبله، اليوزر خد `RT2` و `RT1` بقى مستخدم. لما المهاجم يجرب `RT1` السيرفر يقول: \"الـ token ده اتستخدم قبل كده! في حد معاه نسخة\" — فيلغي **العيلة كلها** (`RT1`، `RT2`، وأي حاجة اتولدت منهم) ويجبر الطرفين يعملوا login. وفي الحالة العكس (المهاجم سبق)، اليوزر الحقيقي هو اللي هيكشف الـ reuse.",
        "**Rotation** means every use of a refresh token returns a **new** refresh token and invalidates the old one. Why? If an attacker steals `RT1` and the real user refreshes first, the user gets `RT2` and `RT1` is now used. When the attacker presents `RT1` the server says: \"this token was already used — someone has a copy\" and revokes the **whole family** (`RT1`, `RT2`, and descendants), forcing both parties to log in again. In the reverse case (the attacker refreshes first), the real user's next refresh triggers the detection.",
      ),
      diagram(t(`
        sequenceDiagram
          participant U as "اليوزر الحقيقي"
          participant A as "المهاجم"
          participant S as "Auth server"
          Note over U,A: "المهاجم سرق RT1"
          U->>S: "POST /auth/refresh RT1"
          S->>S: "RT1 صالح؛ علّمه used؛ اعمل RT2 في نفس العيلة F"
          S-->>U: "AT2 + RT2"
          A->>S: "POST /auth/refresh RT1"
          S->>S: "RT1 متعلم used = reuse!"
          S->>S: "الغي العيلة F كلها"
          S-->>A: "401"
          U->>S: "POST /auth/refresh RT2"
          S-->>U: "401 - اعمل login تاني"
      `, `
        sequenceDiagram
          participant U as "Legitimate user"
          participant A as "Attacker"
          participant S as "Auth server"
          Note over U,A: "Attacker stole RT1"
          U->>S: "POST /auth/refresh RT1"
          S->>S: "RT1 valid; mark used; issue RT2 in family F"
          S-->>U: "AT2 + RT2"
          A->>S: "POST /auth/refresh RT1"
          S->>S: "RT1 already used = reuse!"
          S->>S: "Revoke entire family F"
          S-->>A: "401"
          U->>S: "POST /auth/refresh RT2"
          S-->>U: "401 - log in again"
      `), t('الـ reuse detection بيحوّل السرقة الصامتة لـ logout ظاهر.', 'Reuse detection turns silent theft into a visible logout.')),
    ]),
    sec('schema', t('الـ Schema والتخزين', 'Schema and storage'), [
      code('sql', `
        CREATE TABLE refresh_tokens (
          id           UUID PRIMARY KEY,
          user_id      BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          family_id    UUID        NOT NULL,          -- one family per login / device
          token_hash   CHAR(64)    NOT NULL UNIQUE,   -- SHA-256 of the token, never the token
          parent_id    UUID        NULL,
          used_at      TIMESTAMPTZ NULL,
          revoked_at   TIMESTAMPTZ NULL,
          expires_at   TIMESTAMPTZ NOT NULL,          -- idle limit (sliding)
          family_expires_at TIMESTAMPTZ NOT NULL,     -- absolute limit (fixed at login)
          user_agent   TEXT, ip INET,
          created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX ON refresh_tokens (family_id);
        CREATE INDEX ON refresh_tokens (user_id);
      `, {
        notes: [
          [4, 'الـ family = جلسة login واحدة على جهاز واحد. "Logout من الجهاز ده" = الغي الـ family.', 'A family = one login on one device. "Log out this device" = revoke the family.'],
          [5, 'بنخزن hash بس: لو الـ DB اتسربت، الـ tokens مش هتنفع. SHA-256 كفاية هنا لأن الـ token عشوائي 256 bit (مش password).', 'Store only a hash: a DB leak yields unusable tokens. SHA-256 suffices because the token is 256 random bits (not a password).'],
          [10, 'اتنين limits: الـ idle بيتجدد مع كل refresh، والـ absolute بيجبر re-login بعد مثلاً 30 يوم مهما حصل.', 'Two limits: idle slides with each refresh; absolute forces re-login after e.g. 30 days regardless.'],
        ],
      }),
    ]),
    sec('node', t('التطبيق في Node', 'Node implementation'), [
      code('typescript', `
        import { randomBytes, createHash } from 'node:crypto';

        const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
        const IDLE_MS = 7 * 864e5, ABSOLUTE_MS = 30 * 864e5;

        async function issuePair(userId: number, familyId: string, familyExpiresAt: Date, parentId: string | null) {
          const refresh = randomBytes(32).toString('base64url');
          await db.refreshTokens.insert({
            id: crypto.randomUUID(), userId, familyId, parentId,
            tokenHash: sha256(refresh),
            expiresAt: new Date(Math.min(Date.now() + IDLE_MS, familyExpiresAt.getTime())),
            familyExpiresAt,
          });
          const access = await issueAccessToken(await db.users.find(userId)); // 15m JWT
          return { access, refresh };
        }

        export async function onLogin(res, user) {
          const pair = await issuePair(user.id, crypto.randomUUID(), new Date(Date.now() + ABSOLUTE_MS), null);
          setRefreshCookie(res, pair.refresh);
          return { accessToken: pair.access };
        }

        export async function refresh(req, res) {
          const presented = req.cookies['__Host-rt'];
          if (!presented) return res.status(401).end();

          const result = await db.transaction(async (tx) => {
            const row = await tx.refreshTokens.findByHash(sha256(presented), { forUpdate: true });
            if (!row || row.revokedAt) return null;

            if (row.usedAt) {                                       // REUSE DETECTED
              await tx.refreshTokens.revokeFamily(row.familyId);
              audit('refresh_token_reuse', { userId: row.userId, familyId: row.familyId, ip: req.ip });
              return null;
            }
            if (row.expiresAt < new Date()) return null;

            await tx.refreshTokens.markUsed(row.id);
            return issuePair(row.userId, row.familyId, row.familyExpiresAt, row.id);
          });

          if (!result) { clearRefreshCookie(res); return res.status(401).end(); }
          setRefreshCookie(res, result.refresh);
          res.json({ accessToken: result.access });
        }

        function setRefreshCookie(res, value) {
          res.cookie('__Host-rt', value, {
            httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: IDLE_MS,
          });
        }
      `, {
        notes: [
          [7, '32 byte من CSPRNG = 256 bit — مستحيل تخمينها.', '32 bytes from a CSPRNG = 256 bits — infeasible to guess.'],
          [28, '`FOR UPDATE` بيقفل الـ row عشان لو جه request-ين بنفس الـ token في نفس اللحظة واحد بس يكسب.', '`FOR UPDATE` locks the row so that if two requests present the same token simultaneously, only one wins.'],
          [31, 'لو الـ token متعلم used يبقى حد بيعيد استخدامه ← الغي العيلة كلها وسجّل security event.', 'A used token being presented again means replay → revoke the whole family and log a security event.'],
          [39, 'الـ child بياخد نفس الـ family ونفس الـ absolute expiry.', 'The child inherits the same family and absolute expiry.'],
          [49, 'الـ `__Host-` prefix بيفرض `Path=/`؛ لو عايز تقصر الـ cookie على `/auth` استخدم اسم من غير prefix مع `Path=/auth`.', 'The `__Host-` prefix forces `Path=/`; to scope the cookie to `/auth` use a non-prefixed name with `Path=/auth`.'],
        ],
      }),
      tip(
        "بعض الأنظمة بتدي **grace period** صغير (مثلاً 10-30 ثانية): لو الـ token القديم اتقدم تاني خلال الفترة دي من نفس الجهاز، بيرجعوا نفس الـ child بدل ما يعتبروه reuse. ده بيقلل الـ false positives من شبكة ضعيفة (الرد ماوصلش فالـ client بيعيد المحاولة).",
        "Some systems allow a small **grace period** (e.g. 10–30 s): if the old token is presented again within it from the same device, they return the same child instead of flagging reuse. This reduces false positives on flaky networks (response lost, client retries).",
      ),
    ]),
    sec('frontend', t('الـ Frontend: refresh واحد بس في نفس الوقت', 'Frontend: only one refresh at a time'), [
      p(
        "مشكلة حقيقية: الـ dashboard بيبعت 5 requests مع بعض، الخمسة رجعوا 401 لأن الـ access token انتهى، والخمسة عملوا refresh بنفس الـ `RT1`. أول واحد نجح، والباقي = **reuse** ← logout! الحل: *single-flight* — refresh واحد مشترك والباقي يستنوه.",
        "A real problem: the dashboard fires 5 requests at once, all get 401 because the access token expired, and all 5 refresh with the same `RT1`. The first succeeds and the rest look like **reuse** → logout! The fix: *single-flight* — one shared refresh that the others await.",
      ),
      code('typescript', `
        let accessToken: string | null = null;
        let refreshing: Promise<string> | null = null;

        function refreshOnce(): Promise<string> {
          refreshing ??= fetch('/auth/refresh', { method: 'POST', credentials: 'include' })
            .then(async (r) => {
              if (!r.ok) throw new Error('session ended');
              return (accessToken = (await r.json()).accessToken);
            })
            .finally(() => { refreshing = null; });
          return refreshing;
        }

        export async function api(input: string, init: RequestInit = {}, retried = false): Promise<Response> {
          const res = await fetch(input, {
            ...init,
            headers: { ...init.headers, Authorization: \`Bearer \${accessToken}\` },
          });
          if (res.status !== 401 || retried) return res;
          try {
            await refreshOnce();
          } catch {
            location.assign('/login');
            throw new Error('redirecting');
          }
          return api(input, init, true);
        }
      `, {
        notes: [
          [5, 'الـ `??=` بيضمن إن أي call تانية في نفس الوقت تاخد نفس الـ Promise بدل ما تبدأ refresh جديد.', '`??=` ensures concurrent callers share the same Promise instead of starting a new refresh.'],
          [10, 'بنفضّي الـ promise بعد ما يخلص عشان الـ refresh الجاي (بعد 15 دقيقة) يبدأ من جديد.', 'Clear the promise when done so the next refresh (15 minutes later) starts fresh.'],
          [19, 'الـ `retried` بيمنع infinite loop لو الـ API بترجع 401 لسبب تاني.', '`retried` prevents an infinite loop if the API returns 401 for another reason.'],
        ],
      }),
      info(
        "في Angular نفس الفكرة بتتعمل في `HttpInterceptorFn` مع `shareReplay(1)` على الـ refresh observable، وفي Axios بـ response interceptor. لو عندك tabs كتير، استخدم `BroadcastChannel` أو Web Locks API (`navigator.locks.request`) عشان tab واحدة بس تعمل refresh.",
        "In Angular the same idea lives in an `HttpInterceptorFn` with `shareReplay(1)` on the refresh observable; in Axios in a response interceptor. With many tabs, use `BroadcastChannel` or the Web Locks API (`navigator.locks.request`) so only one tab refreshes.",
      ),
    ]),
    sec('laravel', t('Laravel: Sanctum و Passport', 'Laravel: Sanctum and Passport'), [
      p(
        "الـ **Passport** (OAuth 2 server) بيعمل refresh tokens ومعاها rotation جاهزة: كل `grant_type=refresh_token` بيلغي الـ refresh token القديم. الـ **Sanctum** API tokens مافيهاش refresh مدمج، بس تقدر تبني rotation بسيطة بـ token abilities و `expires_at`:",
        "**Passport** (an OAuth 2 server) ships refresh tokens with rotation: every `grant_type=refresh_token` revokes the old refresh token. **Sanctum** API tokens have no built-in refresh, but you can build simple rotation with token abilities and `expires_at`:",
      ),
      code('php', `
        // Login: short access token + long refresh token (both Sanctum personal access tokens)
        public function login(LoginRequest $request)
        {
            $user = $request->authenticate();
            return $this->issuePair($user, family: (string) Str::uuid());
        }

        private function issuePair(User $user, string $family): array
        {
            $access  = $user->createToken("access:$family",  ['api'],     now()->addMinutes(15));
            $refresh = $user->createToken("refresh:$family", ['refresh'], now()->addDays(7));
            return ['access_token' => $access->plainTextToken, 'refresh_token' => $refresh->plainTextToken];
        }

        // POST /auth/refresh  (route uses auth:sanctum + ability:refresh middleware)
        public function refresh(Request $request)
        {
            $current = $request->user()->currentAccessToken();
            [, $family] = explode(':', $current->name, 2);

            return DB::transaction(function () use ($request, $current, $family) {
                $locked = PersonalAccessToken::whereKey($current->id)->lockForUpdate()->first();
                if (! $locked) {                                     // already rotated => reuse
                    $request->user()->tokens()->where('name', 'like', "%:$family")->delete();
                    abort(401);
                }
                $request->user()->tokens()->where('name', "access:$family")->delete();
                $locked->delete();                                   // one-time use
                return $this->issuePair($request->user(), $family);
            });
        }
      `, {
        notes: [
          [10, 'الـ third argument في `createToken` هو `expiresAt` — متاح في Sanctum 3+.', 'The third `createToken` argument is `expiresAt` — available since Sanctum 3.'],
          [11, 'الـ ability `refresh` بتمنع إن الـ refresh token يتستخدم على باقي الـ API، والـ `api` بتمنع العكس.', 'The `refresh` ability stops the refresh token being used on the rest of the API; `api` prevents the reverse.'],
          [22, 'Sanctum بيخزن SHA-256 للـ token في `personal_access_tokens` — نفس فكرة الـ hash اللي عملناها في Node.', 'Sanctum stores a SHA-256 of the token in `personal_access_tokens` — the same hashing idea as in Node.'],
        ],
      }),
      warn(
        "في التطبيق البسيط ده، الـ token القديم بيتمسح فـ reuse detection الكاملة مش موجودة (الـ middleware هيرجع 401 قبل ما الـ controller يشتغل). لو محتاج detection حقيقي، اعمل soft-revoke (`used_at`) زي الـ Node schema، أو استخدم Passport.",
        "In this simple version the old token is deleted, so full reuse detection is absent (the middleware returns 401 before the controller runs). For real detection soft-revoke (`used_at`) like the Node schema, or use Passport.",
      ),
    ]),
    sec('logout', t('الـ Logout بأنواعه', 'Logout variants'), [
      ol(
        ["**Logout من الجهاز ده**: الغي الـ family بتاعة الـ refresh token الحالي وامسح الـ cookie. الـ access token هيموت لوحده خلال دقايق.", "**Log out this device**: revoke the current refresh token's family and clear the cookie. The access token dies within minutes."],
        ["**Logout من كل الأجهزة**: الغي كل الـ families بتاعة اليوزر. لو محتاج الـ access tokens تموت فوراً، زوّد `token_version` في الـ users table وحطه في الـ JWT claim واتحقق منه (مع cache).", "**Log out everywhere**: revoke all of the user's families. For instant access-token death, bump a `token_version` on the user, embed it as a JWT claim and check it (with caching)."],
        ["**بعد تغيير الـ password أو الـ email أو الـ MFA**: اعمل \"logout everywhere\" تلقائي ما عدا الجهاز الحالي.", "**After changing password, email or MFA**: automatically log out everywhere except the current device."],
      ),
      mistake(
        "الـ logout يمسح الـ token من الـ `localStorage` بس. الـ refresh token لسه صالح في الـ DB ولو حد كان واخد نسخة يقدر يكمل عادي.",
        "Logout that only deletes the token from `localStorage`. The refresh token remains valid in the DB, and anyone holding a copy can carry on.",
      ),
      best(
        "اعرض لليوزر صفحة \"الأجهزة النشطة\" من الـ families (user agent، IP تقريبي، آخر استخدام) مع زرار revoke لكل واحد.",
        "Show users an \"active devices\" page built from families (user agent, approximate IP, last used) with a revoke button for each.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه بنخزن SHA-256 للـ refresh token بدل bcrypt؟', 'Why store a SHA-256 of the refresh token instead of bcrypt?'),
      options: [
        t('عشان SHA-256 أأمن من bcrypt', 'Because SHA-256 is more secure than bcrypt'),
        t('عشان الـ token عشوائي 256 bit فمفيش brute force عملي، ومحتاجين lookup سريع بالـ hash', 'The token is 256 random bits so brute force is infeasible, and we need fast lookup by hash'),
        t('عشان bcrypt مش بيشتغل في Node', 'bcrypt does not work in Node'),
        t('مش لازم نعمل hash أصلاً', 'No hashing is needed'),
      ],
      answer: 1,
      explanation: t('الـ slow hashing مهم للـ passwords لأنها low-entropy. الـ tokens العشوائية high-entropy فـ fast hash كفاية ويسمح بـ unique index.', 'Slow hashing matters for low-entropy passwords. Random tokens are high-entropy, so a fast hash suffices and allows a unique index.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه اللي بيحصل لما refresh token مستخدم قبل كده يتقدم تاني؟', 'What happens when an already-used refresh token is presented again?'),
      options: [
        t('بيرجع نفس الـ access token', 'Returns the same access token'),
        t('بيتلغي الـ token ده بس', 'Only that token is revoked'),
        t('بتتلغي العيلة كلها والطرفين يعملوا login', 'The whole family is revoked and both parties must log in'),
        t('بيتجاهله', 'It is ignored'),
      ],
      answer: 2,
      explanation: t('السيرفر مايعرفش مين الحقيقي ومين المهاجم، فبيلغي الكل.', 'The server cannot tell who is legitimate, so it revokes everything.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ dashboard بيعمل logout عشوائي بعد إضافة rotation. السبب الأرجح؟', 'The dashboard logs out randomly after adding rotation. Most likely cause?'),
      options: [
        t('الـ CORS', 'CORS'),
        t('requests متوازية بتعمل refresh بنفس الـ token فبيتعتبر reuse', 'Parallel requests refresh with the same token, flagged as reuse'),
        t('الـ JWT كبير', 'The JWT is too large'),
        t('الـ cookie مش HttpOnly', 'The cookie is not HttpOnly'),
      ],
      answer: 1,
      explanation: t('الحل single-flight refresh في الـ client + grace period صغير على السيرفر.', 'Fix with a single-flight refresh on the client plus a small grace period on the server.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('صفحة الأجهزة النشطة', 'Active devices page'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب `GET /auth/sessions` يرجع الـ families النشطة لليوزر (آخر token في كل family).', 'Write `GET /auth/sessions` returning the user\'s active families (latest token per family).'),
        t('اكتب `DELETE /auth/sessions/:familyId` يلغي family — بس لو بتاعة نفس اليوزر.', 'Write `DELETE /auth/sessions/:familyId` revoking a family — only if it belongs to the same user.'),
      ],
      hints: [t('افتكر الـ authorization: الـ familyId جاي من الـ URL، يعني من اليوزر.', 'Remember authorization: familyId comes from the URL, i.e. from the user.')],
      solution: {
        lang: 'sql',
        code: `-- GET /auth/sessions
SELECT DISTINCT ON (family_id) family_id, user_agent, ip, created_at AS last_used
FROM refresh_tokens
WHERE user_id = $1 AND revoked_at IS NULL AND used_at IS NULL
  AND expires_at > now() AND family_expires_at > now()
ORDER BY family_id, created_at DESC;

-- DELETE /auth/sessions/:familyId  (user_id in WHERE = ownership check; 0 rows => 404)
UPDATE refresh_tokens SET revoked_at = now()
WHERE family_id = $2 AND user_id = $1 AND revoked_at IS NULL;`,
      },
      explanation: t('شرط `user_id = $1` في الـ UPDATE هو الـ authorization: من غيره أي يوزر يقدر يعمل logout لأي حد يعرف الـ familyId بتاعه (IDOR).', 'The `user_id = $1` condition in the UPDATE is the authorization: without it any user could log out anyone whose familyId they know (IDOR).'),
    },
  ],
  interview: [
    {
      q: t('صمم access/refresh token flow لـ SPA و mobile app.', 'Design an access/refresh token flow for an SPA and a mobile app.'),
      a: t(
        "Access JWT قصير (15 دقيقة) بـ EdDSA و `aud` للـ API. Refresh token opaque 256 bit متخزن SHA-256 في الـ DB مع family و idle/absolute expiry، ومع rotation و reuse detection. في الـ SPA الـ refresh في `HttpOnly; Secure; SameSite=Strict` cookie والـ access في الـ memory (أو BFF). في الـ mobile الـ refresh في Keychain/Keystore. Single-flight refresh في الـ client، و logout = revoke family، وتغيير الـ password = revoke all.",
        "A short access JWT (15 min) signed with EdDSA with the API as `aud`. An opaque 256-bit refresh token stored as SHA-256 in the DB with a family and idle/absolute expiry, rotated with reuse detection. In the SPA the refresh token sits in an `HttpOnly; Secure; SameSite=Strict` cookie and the access token in memory (or use a BFF). On mobile the refresh token lives in Keychain/Keystore. Single-flight refresh on the client; logout revokes the family; password change revokes all.",
      ),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('هتتعامل مع الـ race condition بين tabs كتير إزاي؟', 'How do you handle races across many tabs?')],
    },
    {
      q: t('ليه الـ refresh token rotation بتكشف السرقة؟', 'Why does refresh-token rotation detect theft?'),
      a: t(
        "لأن كل refresh token one-time use. بعد السرقة في نسختين، وأول ما الاتنين يستخدموها، التانية هتبقى reuse لـ token مستخدم — إشارة أكيدة إن في نسخة تانية. ساعتها بنلغي الـ family كلها.",
        "Because each refresh token is single-use. After theft two copies exist; once both are used, the second is a reuse of a spent token — a definite signal of a duplicate. The family is then revoked.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['security-jwt', 'security-oauth2-pkce', 'security-sessions-cookies', 'laravel', 'angular', 'react'],
  realWorld: [
    t('Auth0 و Okta بيدعموا "Refresh Token Rotation" مع "Automatic Reuse Detection" بنفس فكرة الـ families.', 'Auth0 and Okta offer "Refresh Token Rotation" with "Automatic Reuse Detection" using the same family idea.'),
    t('OAuth 2.0 Security BCP (RFC 9700) بيطلب rotation أو sender-constrained refresh tokens للـ public clients.', 'The OAuth 2.0 Security BCP (RFC 9700) requires rotation or sender-constrained refresh tokens for public clients.'),
    t('Laravel Passport بيلغي الـ refresh token القديم مع كل refresh تلقائي.', 'Laravel Passport revokes the old refresh token on every refresh automatically.'),
  ],
};
export default lesson;
