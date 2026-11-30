import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-authn-vs-authz',
  title: t('الـ Authentication مقابل الـ Authorization وأساسيات الـ Threat Modeling', 'Authentication vs Authorization and Threat Modeling Basics'),
  summary: t(
    'مين انت (authn) ومسموح لك تعمل إيه (authz)، الفرق بين 401 و 403، الـ identity والـ credentials والـ factors، وإزاي تفكر زي المهاجم قبل ما تكتب سطر كود.',
    'Who you are (authn) versus what you may do (authz), 401 vs 403, identities, credentials and factors, and how to think like an attacker before writing a line of code.',
  ),
  difficulty: 'beginner',
  minutes: 16,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['backend-basics', 'http'],
  objectives: [
    t('تفرّق بوضوح بين الـ Authentication والـ Authorization وتعرف كل واحد بيحصل فين في الـ request', 'Clearly distinguish authentication from authorization and know where each happens in a request'),
    t('تختار بين 401 و 403 و 404 صح لما الطلب يترفض', 'Choose correctly between 401, 403 and 404 when rejecting a request'),
    t('تعرف أنواع الـ authentication factors وليه الـ MFA بيفرق', 'Know the authentication factor types and why MFA matters'),
    t('تعمل threat model بسيط بـ STRIDE لـ feature قبل ما تبنيها', 'Build a simple STRIDE threat model for a feature before building it'),
  ],
  sections: [
    sec('two-questions', t('سؤالين مختلفين خالص', 'Two completely different questions'), [
      p(
        "بص، أي نظام أمان بيسأل سؤالين بالترتيب: **انت مين؟** ده الـ *Authentication* (اختصاره authn). وبعدين **مسموح لك تعمل الحاجة دي؟** ده الـ *Authorization* (authz). تخيل موظف أمن على باب شركة: الأول بيبص على الـ ID card عشان يتأكد إنك فعلاً محمد (authn)، وبعدين بيشوف الكارت بتاعك بيفتح الدور التالت ولا لأ (authz).",
        "Every security system asks two questions in order: **who are you?** — that is *authentication* (authn). Then **are you allowed to do this?** — that is *authorization* (authz). Picture a security guard at an office entrance: first they check your ID card to confirm you really are Mohamed (authn), then they check whether your badge opens the third floor (authz).",
      ),
      table(
        [t('', ''), 'Authentication (authn)', 'Authorization (authz)'],
        [t('السؤال', 'Question'), t('انت مين؟', 'Who are you?'), t('مسموح لك تعمل إيه؟', 'What are you allowed to do?')],
        [t('المدخلات', 'Input'), t('credentials: password، OTP، passkey، token', 'Credentials: password, OTP, passkey, token'), t('الـ identity + الـ resource + الـ action + الـ policy', 'Identity + resource + action + policy')],
        [t('النتيجة', 'Output'), t('identity موثوقة (user id، claims)', 'A trusted identity (user id, claims)'), t('allow / deny', 'Allow / deny')],
        [t('لو فشل', 'On failure'), '401 Unauthorized', '403 Forbidden (or 404)'],
        [t('أمثلة', 'Examples'), t('login، session cookie، JWT verification، OAuth/OIDC', 'Login, session cookie, JWT verification, OAuth/OIDC'), t('RBAC، ownership check، policies، scopes', 'RBAC, ownership checks, policies, scopes')],
      ),
      info(
        "الاسم `401 Unauthorized` اسمه مضلل تاريخياً — هو فعلياً معناه *unauthenticated*: \"معرفش انت مين\". أما `403 Forbidden` فمعناه \"عارف انت مين، بس مش مسموح لك\".",
        "The name `401 Unauthorized` is a historical misnomer — it really means *unauthenticated*: \"I don't know who you are\". `403 Forbidden` means \"I know who you are, but you are not allowed\".",
      ),
    ]),
    sec('in-the-pipeline', t('الاتنين بيحصلوا فين في الـ request؟', 'Where both happen in the request pipeline'), [
      p(
        "في أي backend (Express، NestJS، Laravel) الـ authentication بيحصل بدري جداً في الـ pipeline: middleware بيقرا الـ cookie أو الـ `Authorization` header، يتحقق منه، ويحط الـ user على الـ request. الـ authorization بيحصل متأخر شوية لأنه محتاج يعرف الـ resource نفسه: مش كفاية تعرف إن اليوزر \"editor\"، لازم تعرف الـ article ده بتاعه ولا لأ.",
        "In any backend (Express, NestJS, Laravel) authentication happens very early in the pipeline: a middleware reads the cookie or `Authorization` header, verifies it, and attaches the user to the request. Authorization happens later because it often needs the resource itself: knowing the user is an \"editor\" is not enough — you must know whether *this* article belongs to them.",
      ),
      diagram(t(`
        sequenceDiagram
          participant C as العميل
          participant A as "Auth middleware"
          participant H as "Route handler"
          participant P as "Policy / guard"
          participant DB as Database
          C->>A: "GET /articles/42 + cookie أو Bearer token"
          A->>A: "تحقق من الـ session أو الـ JWT"
          alt "مفيش credentials أو باظت"
            A-->>C: "401 Unauthorized"
          end
          A->>H: "req.user = { id: 7, role: editor }"
          H->>DB: "هات article 42"
          DB-->>H: "article.authorId = 9"
          H->>P: "can(user 7, update, article 42)?"
          P-->>H: "deny"
          H-->>C: "403 Forbidden"
      `, `
        sequenceDiagram
          participant C as Client
          participant A as "Auth middleware"
          participant H as "Route handler"
          participant P as "Policy / guard"
          participant DB as Database
          C->>A: "GET /articles/42 + cookie or Bearer token"
          A->>A: "Verify session or JWT"
          alt "Missing or invalid credentials"
            A-->>C: "401 Unauthorized"
          end
          A->>H: "req.user = { id: 7, role: editor }"
          H->>DB: "Load article 42"
          DB-->>H: "article.authorId = 9"
          H->>P: "can(user 7, update, article 42)?"
          P-->>H: "deny"
          H-->>C: "403 Forbidden"
      `), t('الـ authn في الأول، والـ authz بعد ما نعرف الـ resource.', 'Authn first, authz once the resource is known.')),
      code('typescript', `
        // Express 5 — authentication and authorization are two separate middlewares
        import express from 'express';
        import { verifySession } from './auth.js';

        const app = express();

        // 1) Authentication: who are you?
        async function authenticate(req, res, next) {
          const user = await verifySession(req.cookies?.sid);
          if (!user) return res.status(401).json({ error: 'unauthenticated' });
          req.user = user;               // trusted identity from now on
          next();
        }

        // 2) Authorization: may you do THIS to THAT?
        function canEditArticle(user, article) {
          return user.role === 'admin' || article.authorId === user.id;
        }

        app.put('/articles/:id', authenticate, async (req, res) => {
          const article = await db.article.findById(req.params.id);
          if (!article) return res.status(404).end();
          if (!canEditArticle(req.user, article)) {
            return res.status(403).json({ error: 'forbidden' });
          }
          // ... update
          res.json(await db.article.update(article.id, req.body));
        });
      `, {
        notes: [
          [8, 'الـ middleware ده بيرد على سؤال "انت مين" بس — مش بيعرف حاجة عن الـ article.', 'This middleware only answers "who are you" — it knows nothing about the article.'],
          [10, 'بعد السطر ده كل الكود اللي بعده يقدر يثق في `req.user` لأنه جاي من السيرفر مش من الـ client.', 'After this line all downstream code may trust `req.user` because it came from the server, not the client.'],
          [15, 'الـ authz هنا بيعتمد على الـ role **و** على ملكية الـ resource — ده أهم فرق.', 'Authz here depends on the role **and** resource ownership — the key difference.'],
          [22, 'الترتيب: 404 لو مش موجود، 403 لو موجود ومش بتاعك.', 'Order: 404 if missing, 403 if it exists but is not yours.'],
        ],
      }),
      code('php', `
        // Laravel 12 — the same split: auth middleware + a Policy
        Route::put('/articles/{article}', [ArticleController::class, 'update'])
            ->middleware('auth:sanctum')          // authentication -> 401
            ->can('update', 'article');           // authorization  -> 403

        // app/Policies/ArticlePolicy.php
        class ArticlePolicy
        {
            public function update(User $user, Article $article): bool
            {
                return $user->is_admin || $article->author_id === $user->id;
            }
        }
      `, {
        notes: [
          [3, 'الـ `auth:sanctum` بيرجع 401 لو مفيش user متوثق.', '`auth:sanctum` returns 401 when no authenticated user exists.'],
          [4, 'الـ `can` بيشغّل الـ Policy بعد الـ route model binding ويرجع 403 لو رفضت.', '`can` runs the policy after route model binding and returns 403 on deny.'],
        ],
      }),
    ]),
    sec('status-codes', t('401 ولا 403 ولا 404؟', '401, 403 or 404?'), [
      ul(
        ["**401** — مفيش credentials أو باظت أو انتهت. لازم يتبعت معاها `WWW-Authenticate` header في الـ APIs اللي بتستخدم Bearer.", "**401** — credentials are missing, invalid or expired. APIs using Bearer tokens should send a `WWW-Authenticate` header with it."],
        ["**403** — الـ identity معروفة بس ممنوعة. إعادة المحاولة بنفس الـ credentials مش هتفرق.", "**403** — the identity is known but not permitted. Retrying with the same credentials will not help."],
        ["**404 بدل 403** — لما مجرد وجود الـ resource سر (مثلاً `/invoices/1053` بتاعة شركة تانية). كده المهاجم مايعرفش يعد الـ IDs الموجودة.", "**404 instead of 403** — when the very existence of the resource is secret (e.g. another tenant's `/invoices/1053`). This prevents attackers from enumerating valid ids."],
      ),
      code('http', `
        HTTP/1.1 401 Unauthorized
        WWW-Authenticate: Bearer error="invalid_token", error_description="The access token expired"
        Content-Type: application/problem+json

        {"type":"about:blank","title":"Unauthorized","status":401}
      `, { title: t('الشكل القياسي لـ 401 مع Bearer token (RFC 6750)', 'Standard 401 shape for a Bearer token (RFC 6750)') }),
      mistake(
        "ترجّع 401 لما اليوزر logged in بس مش admin. الـ frontend غالباً بيعمل logout أو refresh تلقائي على أي 401، فهيدخل في loop. الصح 403.",
        "Returning 401 when the user is logged in but not an admin. Frontends usually trigger logout or token refresh on every 401, causing a loop. The correct answer is 403.",
      ),
    ]),
    sec('factors', t('الـ Credentials والـ Factors والـ MFA', 'Credentials, factors and MFA'), [
      p(
        "الـ authentication بيعتمد على *factors*، وكل factor من نوع مختلف: حاجة **انت عارفها** (password، PIN)، حاجة **معاك** (موبايل عليه TOTP app، security key، passkey)، وحاجة **هي انت** (بصمة، وش). الـ MFA معناها تجمع factors من **أنواع مختلفة** — password + سؤال أمان ده مش MFA، الاتنين \"حاجة انت عارفها\".",
        "Authentication relies on *factors* of different kinds: something you **know** (password, PIN), something you **have** (phone with a TOTP app, security key, passkey), and something you **are** (fingerprint, face). MFA means combining factors of **different kinds** — a password plus a security question is not MFA, both are \"something you know\".",
      ),
      table(
        [t('الطريقة', 'Method'), t('ضد الـ phishing؟', 'Phishing-resistant?'), t('ملاحظات', 'Notes')],
        ['Password', t('لا', 'No'), t('لازم hashing قوي + rate limiting — شوف [[security-password-hashing]]', 'Needs strong hashing + rate limiting — see [[security-password-hashing]]')],
        ['SMS OTP', t('لا', 'No'), t('معرض لـ SIM swapping؛ أحسن من مفيش بس الأضعف', 'Vulnerable to SIM swapping; better than nothing but weakest')],
        ['TOTP (Authenticator app)', t('لا', 'No'), t('كود 6 أرقام كل 30 ثانية من secret مشترك (RFC 6238)', '6-digit code every 30s from a shared secret (RFC 6238)')],
        ['Push approval', t('جزئياً', 'Partially'), t('خلي بالك من الـ MFA fatigue — استخدم number matching', 'Beware MFA fatigue — use number matching')],
        ['Passkeys / WebAuthn', t('أيوه', 'Yes'), t('الـ private key مربوط بالـ domain فمستحيل يشتغل على موقع phishing', 'The private key is bound to the origin so it cannot work on a phishing site')],
      ),
      tip(
        "الـ Passkeys (WebAuthn/FIDO2) هي الاتجاه الحالي: مفيش password يتسرق أصلاً، والـ browser بيرفض يمضي challenge لـ domain غير اللي الـ key اتسجل عليه.",
        "Passkeys (WebAuthn/FIDO2) are the current direction: there is no password to steal, and the browser refuses to sign a challenge for any origin other than the one the key was registered on.",
      ),
    ]),
    sec('threat-modeling', t('فكّر زي المهاجم: Threat Modeling بـ STRIDE', 'Think like an attacker: threat modeling with STRIDE'), [
      p(
        "قبل ما تكتب الكود، اسأل أربع أسئلة (Shostack): بنبني إيه؟ إيه اللي ممكن يبوظ؟ هنعمل إيه فيه؟ عملنا شغل كويس؟ الـ STRIDE بيديك checklist للسؤال التاني، وكل حرف بيقابل خاصية أمان بتتكسر:",
        "Before writing code, ask four questions (Shostack): what are we building? what can go wrong? what will we do about it? did we do a good job? STRIDE gives a checklist for the second question; each letter maps to a security property being violated:",
      ),
      table(
        [t('التهديد', 'Threat'), t('الخاصية اللي بتتكسر', 'Property violated'), t('مثال في "reset password"', 'Example in a "reset password" feature')],
        ['**S**poofing', 'Authentication', t('حد يطلب reset لإيميل مش بتاعه', 'Someone requests a reset for an email that is not theirs')],
        ['**T**ampering', 'Integrity', t('يغيّر `userId` في الـ request body', 'Changes `userId` in the request body')],
        ['**R**epudiation', 'Non-repudiation', t('مفيش audit log يثبت مين غيّر الباسورد', 'No audit log proving who changed the password')],
        ['**I**nformation disclosure', 'Confidentiality', t('الرد بيقول "الإيميل ده مش مسجل" ← user enumeration', 'Response says "this email is not registered" → user enumeration')],
        ['**D**enial of service', 'Availability', t('يبعت 10,000 reset email ويغرق الـ mail provider', 'Sends 10,000 reset emails and floods the mail provider')],
        ['**E**levation of privilege', 'Authorization', t('الـ token بتاع الـ reset مش مربوط بيوزر معين فيستخدمه لأي حساب', 'Reset token not bound to a user so it works for any account')],
      ),
      ol(
        ["ارسم الـ data flow: مين بيبعت إيه لمين، وفين الـ **trust boundaries** (الـ browser، الـ API، الـ DB، الـ third parties).", "Draw the data flow: who sends what to whom, and where the **trust boundaries** are (browser, API, DB, third parties)."],
        ["عدّي على كل سهم بيعدّي boundary واسأل أسئلة STRIDE.", "Walk every arrow that crosses a boundary and ask the STRIDE questions."],
        ["لكل تهديد حط mitigation (rate limit، token عشوائي قصير العمر، رد ثابت، audit log).", "Assign a mitigation to each threat (rate limit, short-lived random token, uniform response, audit log)."],
        ["حوّل الـ mitigations لـ tests و acceptance criteria.", "Turn mitigations into tests and acceptance criteria."],
      ),
    ]),
    sec('principles', t('مبادئ هتتكرر في كل الموديول', 'Principles you will see throughout this module'), [
      ul(
        ["**Never trust the client** — أي حاجة جاية من الـ browser (body، headers، cookies، hidden fields، JWT payload قبل التحقق) ممكن تكون متزورة.", "**Never trust the client** — anything from the browser (body, headers, cookies, hidden fields, an unverified JWT payload) may be forged."],
        ["**Least privilege** — كل user و service و DB account ياخد أقل صلاحيات يحتاجها.", "**Least privilege** — every user, service and DB account gets the minimum permissions it needs."],
        ["**Defense in depth** — طبقات: validation + parameterized queries + DB user محدود + WAF. لو طبقة وقعت التانية تلحق.", "**Defense in depth** — layers: validation + parameterized queries + restricted DB user + WAF. If one fails, the next catches it."],
        ["**Deny by default** — أي route جديد مقفول لحد ما تفتحه صراحة، مش العكس.", "**Deny by default** — every new route is closed until explicitly opened, not the other way round."],
        ["**Fail securely** — لو الـ policy service واقع، الرد deny مش allow.", "**Fail securely** — if the policy service is down, the answer is deny, not allow."],
        ["**Don't roll your own crypto/auth** — استخدم libraries ناضجة (Passport، Auth.js، Sanctum، argon2، jose).", "**Don't roll your own crypto/auth** — use mature libraries (Passport, Auth.js, Sanctum, argon2, jose)."],
      ),
      best(
        "اعمل الـ authentication global (على كل الـ routes) واستثني الـ public routes صراحة بـ decorator أو list. كده أي route جديد ينسى حد يحميه يبقى مقفول تلقائي.",
        "Make authentication global (on all routes) and explicitly exempt public routes via a decorator or list. A newly added route that someone forgets to protect is then closed by default.",
      ),
      warn(
        "إخفاء زرار في الـ UI مش authorization. الـ Angular route guard أو الـ React conditional rendering بيحسنوا الـ UX بس؛ الحماية الحقيقية لازم تكون على السيرفر.",
        "Hiding a button in the UI is not authorization. An Angular route guard or React conditional rendering only improves UX; the real protection must live on the server.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('يوزر عامل login كـ "viewer" وبعت DELETE على resource. الرد الصح؟', 'A user logged in as "viewer" sends DELETE on a resource. The correct response?'),
      options: ['401 Unauthorized', '403 Forbidden', '400 Bad Request', '500 Internal Server Error'],
      answer: 1,
      explanation: t('الـ identity معروفة (authn نجح) بس الـ action ممنوع (authz فشل) ← 403.', 'The identity is known (authn succeeded) but the action is not allowed (authz failed) → 403.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي تركيبة تعتبر MFA حقيقي؟', 'Which combination is true MFA?'),
      options: [
        t('Password + PIN', 'Password + PIN'),
        t('Password + سؤال أمان', 'Password + security question'),
        t('Password + كود من Authenticator app', 'Password + code from an authenticator app'),
        t('باسوردين مختلفين', 'Two different passwords'),
      ],
      answer: 2,
      explanation: t('الـ MFA محتاج factors من أنواع مختلفة: حاجة تعرفها (password) + حاجة معاك (الموبايل اللي عليه الـ TOTP secret).', 'MFA needs factors of different kinds: something you know (password) + something you have (the phone holding the TOTP secret).'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه ممكن ترجّع 404 بدل 403 على `/invoices/1053`؟', 'Why might you return 404 instead of 403 for `/invoices/1053`?'),
      options: [
        t('عشان الـ 404 أسرع', 'Because 404 is faster'),
        t('عشان ماتكشفش إن الـ invoice دي موجودة أصلاً', 'To avoid revealing that the invoice exists at all'),
        t('عشان الـ browsers بتعمل cache للـ 403', 'Because browsers cache 403'),
        t('مفيش سبب، دايماً 403', 'No reason, always use 403'),
      ],
      answer: 1,
      explanation: t('لو الـ 403 بيقول "موجودة بس مش بتاعتك"، المهاجم يقدر يعمل enumeration للـ IDs. الـ 404 بيخفي ده.', 'A 403 says "it exists but is not yours", letting attackers enumerate ids. A 404 hides that.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في STRIDE، رسالة "الإيميل ده مش مسجل عندنا" في صفحة forgot password تبع أنهي تهديد؟', 'In STRIDE, a "this email is not registered" message on the forgot-password page falls under which threat?'),
      options: ['Spoofing', 'Tampering', 'Information disclosure', 'Denial of service'],
      answer: 2,
      explanation: t('بتسرّب معلومة (مين عنده حساب) — user enumeration. الحل: رد ثابت "لو الإيميل موجود هيوصلك لينك".', 'It leaks information (who has an account) — user enumeration. Fix: a uniform "if the email exists you will receive a link" response.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Threat model لـ "دعوة عضو للـ workspace"', 'Threat-model an "invite member to workspace" feature'),
      difficulty: 'intermediate',
      requirements: [
        t('الـ feature: owner يبعت دعوة بالإيميل، والمدعو يدوس على لينك وينضم بـ role معين.', 'Feature: an owner emails an invite; the invitee clicks a link and joins with a given role.'),
        t('اكتب تهديد واحد على الأقل لكل حرف في STRIDE مع الـ mitigation.', 'Write at least one threat per STRIDE letter with its mitigation.'),
        t('حدد الـ status code لكل حالة رفض.', 'Specify the status code for each rejection case.'),
      ],
      hints: [
        t('فكّر: مين يقدر يبعت دعوة؟ ينفع حد يغيّر الـ role في اللينك؟ اللينك بينتهي إمتى؟', 'Think: who may send invites? Can someone change the role in the link? When does the link expire?'),
      ],
      expected: t('جدول من 6 صفوف على الأقل مع mitigations قابلة للتنفيذ.', 'A table of at least 6 rows with actionable mitigations.'),
      solution: {
        lang: 'text',
        code: `S  Attacker accepts an invite meant for someone else
   -> invite bound to the invited email; accepting requires being logged in as that email (else 403)
T  Attacker edits ?role=admin in the invite URL
   -> role stored server-side with the invite; URL carries only an opaque random token
R  Owner later denies having invited a user
   -> audit log: inviter id, invitee email, role, timestamp, IP
I  Invite endpoint reveals whether an email already has an account
   -> uniform response "invitation sent"
D  Owner script sends 50k invites (email bombing / cost)
   -> rate limit per workspace + per inviter (429)
E  A "member" calls POST /invites with role=owner
   -> policy: only owners invite; nobody may grant a role higher than their own (403)
Extra: token = 32 random bytes, stored hashed, single-use, expires in 72h (expired -> 410 Gone or 400)`,
      },
      explanation: t('الفكرة إن كل تهديد يتحول لـ requirement ملموس وتقدر تكتب له test، مش كلام عام زي "نخليها آمنة".', 'Each threat becomes a concrete, testable requirement rather than a vague "make it secure".'),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين الـ authentication والـ authorization بمثال من مشروع اشتغلت عليه.', 'Explain authentication vs authorization with an example from a project you worked on.'),
      a: t(
        "الـ authn بيثبت الـ identity (مثلاً middleware بيتحقق من الـ JWT ويحط `req.user`)، والـ authz بيقرر الـ identity دي تعمل إيه على resource معين (policy بتتأكد إن الـ order بتاع اليوزر أو إنه admin). الـ authn فشله 401، والـ authz فشله 403. والـ authz لازم يحصل على السيرفر لكل request حتى لو الـ UI مخبي الزرار.",
        "Authn proves identity (e.g. middleware verifying a JWT and setting `req.user`); authz decides what that identity may do on a specific resource (a policy checking the order belongs to the user or they are an admin). Authn failure is 401, authz failure is 403. Authz must run on the server for every request even if the UI hides the button.",
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إمتى ترجّع 404 بدل 403؟', 'When would you return 404 instead of 403?')],
      mistakes: [t('الخلط بين 401 و 403', 'Confusing 401 and 403'), t('اعتبار الـ frontend guards حماية', 'Treating frontend guards as protection')],
    },
    {
      q: t('ليه الـ Passkeys ضد الـ phishing والـ TOTP لأ؟', 'Why are passkeys phishing-resistant while TOTP is not?'),
      a: t(
        "الـ TOTP كود بيكتبه اليوزر بإيده، فلو موقع مزيف طلبه، اليوزر هيكتبه والمهاجم يعمل relay للموقع الحقيقي خلال الـ 30 ثانية. الـ passkey بيعمل signature على challenge، والـ browser بيضمّن الـ origin في الـ signed data وبيرفض يستخدم الـ key مع origin غير المسجل — فالموقع المزيف مايقدرش ياخد signature صالحة.",
        "TOTP is a code the user types, so a fake site can ask for it and relay it to the real site within the 30-second window. A passkey signs a challenge, and the browser includes the origin in the signed data and refuses to use the key for any other origin — so a phishing site cannot obtain a valid signature.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('هتعمل threat modeling لـ feature جديدة إزاي في sprint عادي؟', 'How would you threat-model a new feature within a normal sprint?'),
      a: t(
        "جلسة 30-60 دقيقة مع الفريق: نرسم data flow diagram بالـ trust boundaries، نعدي بـ STRIDE على كل boundary crossing، نكتب التهديدات في الـ ticket كـ acceptance criteria (rate limit، audit log، ownership check)، ونحول المهم منها لـ automated tests. ونرجع له لما الـ design يتغير.",
        "A 30–60 minute session with the team: draw a data-flow diagram with trust boundaries, walk STRIDE over each boundary crossing, record threats in the ticket as acceptance criteria (rate limit, audit log, ownership check), and turn the important ones into automated tests. Revisit when the design changes.",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['security-sessions-cookies', 'security-rbac-permissions', 'backend-basics', 'http'],
  realWorld: [
    t('كل SaaS متعدد الـ tenants بيفصل الـ authn (SSO عن طريق OIDC) عن الـ authz (roles جوه كل workspace).', 'Every multi-tenant SaaS separates authn (SSO via OIDC) from authz (roles inside each workspace).'),
    t('GitHub بيرجّع 404 على الـ private repos اللي مالكش access عليها بدل 403 عشان مايكشفش وجودها.', 'GitHub returns 404 for private repositories you cannot access instead of 403, so their existence is not revealed.'),
    t('Google و Microsoft و Apple بيدعموا الـ passkeys كبديل للـ passwords.', 'Google, Microsoft and Apple support passkeys as a password replacement.'),
  ],
};
export default lesson;
