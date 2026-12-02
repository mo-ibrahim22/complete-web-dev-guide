import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-oidc',
  title: t('الـ OpenID Connect و Social Login و SSO', 'OpenID Connect, Social Login and SSO'),
  summary: t(
    'إزاي الـ OIDC بيحول OAuth 2.0 لبروتوكول login: الـ ID token والـ claims والـ nonce والـ discovery، التحقق الصح من الـ ID token، ربط الحسابات، الـ logout، و SSO في الشركات.',
    'How OIDC turns OAuth 2.0 into a login protocol: ID tokens, claims, nonce, discovery, correct ID token validation, account linking, logout, and enterprise SSO.',
  ),
  difficulty: 'advanced',
  minutes: 18,
  group: t('OAuth 2.0 و OpenID Connect والـ SSO', 'OAuth 2.0, OpenID Connect and SSO'),
  prerequisites: ['security-oauth2-pkce', 'security-jwt'],
  objectives: [
    t('تفرق بين الـ ID token والـ access token', 'Distinguish the ID token from the access token'),
    t('تتحقق من الـ ID token صح: signature و iss و aud و exp و nonce', 'Validate an ID token correctly: signature, iss, aud, exp, nonce'),
    t('تستخدم الـ discovery document والـ JWKS', 'Use the discovery document and JWKS'),
    t('تصمم ربط حسابات آمن بالـ `sub` مش بالـ email', 'Design safe account linking by `sub`, not email'),
    t('تفهم SSO و OIDC vs SAML في الشركات', 'Understand SSO and OIDC vs SAML in enterprises'),
  ],
  sections: [
    sec('what', t('الـ OIDC بيضيف إيه على OAuth؟', 'What OIDC adds on top of OAuth'), [
      p(
        "زي ما شفنا في [[security-oauth2-pkce]]، الـ OAuth بيقولك \"التطبيق ده مسموحله يقرا الصور\"، لكن مابيقولكش \"اليوزر ده هو أحمد\". الـ **OpenID Connect** طبقة identity فوق OAuth 2.0: لو حطيت `openid` في الـ scope، الـ Authorization Server (اسمه هنا **OpenID Provider** أو OP) بيرجع جنب الـ access token حاجة اسمها **ID token** — JWT موقّع بيقول مين اليوزر، ومين اللي عمله (`iss`)، ولمين (`aud` = الـ client_id بتاعك)، وامتى عمل login.",
        "As we saw in [[security-oauth2-pkce]], OAuth says \"this app may read photos\" but not \"this user is Ahmed\". **OpenID Connect** is an identity layer on OAuth 2.0: include `openid` in the scope and the Authorization Server (here called the **OpenID Provider**, OP) returns, alongside the access token, an **ID token** — a signed JWT stating who the user is, who issued it (`iss`), for whom (`aud` = your client_id), and when they authenticated.",
      ),
      table(
        ['', 'ID token', 'Access token'],
        [t('الجمهور', 'Audience'), t('الـ client (تطبيقك)', 'The client (your app)'), t('الـ Resource Server (API)', 'The Resource Server (API)')],
        [t('الغرض', 'Purpose'), t('إثبات إن اليوزر عمل login', 'Prove the user authenticated'), t('الوصول لـ resources', 'Access resources')],
        [t('الشكل', 'Format'), t('JWT دايماً', 'Always a JWT'), t('JWT أو opaque', 'JWT or opaque')],
        [t('يتبعت للـ API؟', 'Sent to APIs?'), t('❌ لأ', '❌ No'), t('✅ في `Authorization: Bearer`', '✅ In `Authorization: Bearer`')],
      ),
      code('json', `
        {
          "iss": "https://accounts.google.com",
          "sub": "110248495921238986420",
          "aud": "1234-web.apps.googleusercontent.com",
          "exp": 1764500000,
          "iat": 1764496400,
          "auth_time": 1764496390,
          "nonce": "n-0S6_WzA2Mj",
          "email": "mona@example.com",
          "email_verified": true,
          "name": "Mona Adel",
          "amr": ["pwd", "mfa"]
        }
      `, {
        notes: [
          [3, 'الـ `sub` هو الـ identifier الثابت والـ unique جوه الـ issuer ده. ده اللي تربط بيه الحساب.', '`sub` is the stable, unique identifier within this issuer. Link accounts by it.'],
          [8, 'الـ `nonce` اللي انت بعته في الـ /authorize، بيرجع هنا عشان تتأكد إن الـ token ده للـ request بتاعك.', 'The `nonce` you sent to /authorize comes back here to prove the token belongs to your request.'],
          [12, 'الـ `amr` بيقولك اليوزر عمل login إزاي (مثلاً عمل MFA ولا لأ).', '`amr` tells you how the user authenticated (e.g. whether MFA was used).'],
        ],
      }),
    ]),
    sec('discovery', t('الـ Discovery والـ Endpoints', 'Discovery and endpoints'), [
      p(
        "كل OP بينشر document على `/.well-known/openid-configuration` فيه كل حاجة: الـ endpoints، الـ algorithms المدعومة، والـ `jwks_uri` اللي فيه الـ public keys. الـ libraries بتقراه لوحدها، فانت محتاج بس الـ issuer URL و client_id و secret.",
        "Every OP publishes a document at `/.well-known/openid-configuration` containing everything: endpoints, supported algorithms, and the `jwks_uri` holding public keys. Libraries read it automatically, so you only need the issuer URL, client_id and secret.",
      ),
      code('bash', `
        curl -s https://accounts.google.com/.well-known/openid-configuration | jq '{issuer, authorization_endpoint, token_endpoint, userinfo_endpoint, jwks_uri}'
      `, {
        output: `
          {
            "issuer": "https://accounts.google.com",
            "authorization_endpoint": "https://accounts.google.com/o/oauth2/v2/auth",
            "token_endpoint": "https://oauth2.googleapis.com/token",
            "userinfo_endpoint": "https://openidconnect.googleapis.com/v1/userinfo",
            "jwks_uri": "https://www.googleapis.com/oauth2/v3/certs"
          }
        `,
      }),
      ul(
        ["**Scopes standard**: `openid` (إجباري)، `profile`، `email`، `address`، `phone`، و `offline_access` (عشان refresh token).", "**Standard scopes**: `openid` (required), `profile`, `email`, `address`, `phone`, and `offline_access` (for a refresh token)."],
        ["**UserInfo endpoint**: بتكلمه بالـ access token عشان تجيب claims زيادة.", "**UserInfo endpoint**: call it with the access token for additional claims."],
        ["**Parameters مفيدة**: `prompt=login` (اجبر re-login)، `max_age=300`، `acr_values` (اطلب مستوى authentication معين زي MFA)، `login_hint`.", "**Useful parameters**: `prompt=login` (force re-login), `max_age=300`, `acr_values` (request an authentication level such as MFA), `login_hint`."],
      ),
    ]),
    sec('validate', t('التحقق من الـ ID token', 'Validating the ID token'), [
      ol(
        ["الـ signature بالـ key من الـ JWKS (حسب الـ `kid`)، و algorithm من allow-list (مش `none` أبداً).", "Signature with the JWKS key matching `kid`, algorithm from an allow-list (never `none`)."],
        ["`iss` = الـ issuer بالظبط.", "`iss` equals the issuer exactly."],
        ["`aud` فيه الـ client_id بتاعك. ده أهم check: بيمنع إن token معمول لتطبيق تاني يتقبل عندك.", "`aud` contains your client_id. The most important check: it stops tokens issued to another app from being accepted."],
        ["`exp` لسه ماعداش، و `iat` معقول (اسمح بـ clock skew دقيقة أو اتنين).", "`exp` has not passed and `iat` is reasonable (allow a minute or two of clock skew)."],
        ["`nonce` = اللي انت خزنته في الـ session قبل الـ redirect ← بيمنع الـ replay.", "`nonce` equals the value you stored in the session before redirecting → prevents replay."],
        ["لو هتعتمد على الـ email: `email_verified === true`.", "If you rely on email: `email_verified === true`."],
      ),
      code('typescript', `
        import * as client from 'openid-client'; // v6

        const config = await client.discovery(new URL('https://accounts.google.com'), GOOGLE_ID, GOOGLE_SECRET);

        // /login
        const verifier = client.randomPKCECodeVerifier();
        const nonce = client.randomNonce();
        req.session.oidc = { verifier, nonce };
        res.redirect(client.buildAuthorizationUrl(config, {
          redirect_uri: REDIRECT, scope: 'openid email profile', nonce,
          code_challenge: await client.calculatePKCECodeChallenge(verifier), code_challenge_method: 'S256',
        }).href);

        // /callback
        const tokens = await client.authorizationCodeGrant(config, new URL(req.originalUrl, BASE_URL), {
          pkceCodeVerifier: req.session.oidc.verifier,
          expectedNonce: req.session.oidc.nonce,
          idTokenExpected: true,
        });
        const claims = tokens.claims()!;   // already validated: signature, iss, aud, exp, nonce
        const user = await linkOrCreateUser('google', claims);
      `, {
        notes: [
          [3, 'الـ `discovery` بيقرا الـ openid-configuration والـ JWKS ويعملهم cache.', '`discovery` reads the openid-configuration and JWKS and caches them.'],
          [16, 'الـ library بتتحقق من كل الـ checks اللي فوق. ماتعملش `jwt.decode` وتثق في النتيجة.', 'The library performs every check listed above. Never just `jwt.decode` and trust the result.'],
        ],
      }),
      warn(
        "ID token جه من الـ token endpoint مباشرة على TLS ممكن تعتبر الـ signature check فيه خط دفاع تاني، لكن ID token جه من الـ frontend (مثلاً Google One Tap بيبعتلك `credential`) **لازم** يتعمله verify كامل على الـ backend.",
        "An ID token received directly from the token endpoint over TLS makes the signature check a second line of defence, but an ID token arriving from the frontend (e.g. Google One Tap posting a `credential`) **must** be fully verified on the backend.",
      ),
    ]),
    sec('linking', t('ربط الحسابات بأمان', 'Safe account linking'), [
      p(
        "الغلطة الكلاسيكية: \"جالي ID token فيه email = mona@example.com، يبقى ادخله على حساب mona الموجود\". لو provider ما (أو tenant في Microsoft Entra) سمح بـ email مش verified أو بيتغير، المهاجم يعمل account بالـ email بتاعها ويستولى على حسابها. القاعدة: **الهوية = (`iss`, `sub`)**، مش الـ email.",
        "The classic mistake: \"the ID token says email = mona@example.com, so log them into Mona's existing account\". If a provider (or a Microsoft Entra tenant) allows unverified or mutable emails, an attacker creates an account with her email and takes over hers. The rule: **identity = (`iss`, `sub`)**, not email.",
      ),
      code('sql', `
        CREATE TABLE user_identities (
          id         BIGSERIAL PRIMARY KEY,
          user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          issuer     TEXT   NOT NULL,          -- https://accounts.google.com
          subject    TEXT   NOT NULL,          -- claims.sub
          email      TEXT,                     -- informational only
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          UNIQUE (issuer, subject)
        );
      `),
      code('typescript', `
        async function linkOrCreateUser(provider: string, c: IdClaims) {
          const identity = await db.identities.find({ issuer: c.iss, subject: c.sub });
          if (identity) return db.users.get(identity.userId);                 // returning user

          const existing = c.email ? await db.users.findByEmail(c.email) : null;
          if (existing) {
            // Do NOT auto-merge. Ask the user to sign in with their existing method first,
            // then link from their account settings.
            throw new NeedsExplicitLink(existing.id, provider);
          }
          if (!c.email_verified) throw new EmailNotVerified();
          return db.transaction(async (tx) => {
            const u = await tx.users.insert({ email: c.email, name: c.name });
            await tx.identities.insert({ userId: u.id, issuer: c.iss, subject: c.sub, email: c.email });
            return u;
          });
        }
      `, {
        notes: [[6, 'الـ auto-merge بالـ email هو أشهر سبب للـ account takeover في الـ social login.', 'Auto-merging by email is the most common cause of account takeover in social login.']],
      }),
    ]),
    sec('sso', t('SSO و Logout و SAML', 'SSO, logout and SAML'), [
      p(
        "الـ **SSO**: لما اليوزر يعمل login مرة على الـ OP (مثلاً Keycloak بتاع الشركة)، الـ OP بيحتفظ بـ session خاصة بيه. أي تطبيق تاني يعمل redirect للـ /authorize هيرجع على طول من غير ما يطلب password. كل تطبيق عنده **session محلية** بتاعته كمان، فالـ logout فيه مستويين.",
        "**SSO**: once the user logs in at the OP (say, the company Keycloak), the OP keeps its own session. Any other app redirecting to /authorize gets an immediate response without a password prompt. Each app also has its own **local session**, so logout has two levels.",
      ),
      diagram(`
        flowchart LR
          U["User"] --> A["App A local session"]
          U --> B["App B local session"]
          A -- redirect --> OP["OpenID Provider session"]
          B -- redirect --> OP
          OP -- "back-channel logout POST" --> A
          OP -- "back-channel logout POST" --> B
      `),
      ul(
        ["**RP-Initiated Logout**: امسح الـ session المحلية وبعدين redirect لـ `end_session_endpoint` بـ `id_token_hint`.", "**RP-Initiated Logout**: clear your local session, then redirect to `end_session_endpoint` with `id_token_hint`."],
        ["**Back-Channel Logout**: الـ OP بيبعت `logout_token` (JWT فيه `sid`) لكل التطبيقات server-to-server. الأمتن.", "**Back-Channel Logout**: the OP POSTs a `logout_token` (a JWT with `sid`) to every app server-to-server. The most robust option."],
      ),
      table(
        ['', 'OIDC', 'SAML 2.0'],
        [t('الشكل', 'Format'), 'JSON / JWT', 'XML + XML Signature'],
        [t('مناسب لـ', 'Fits'), t('web و SPA و mobile و APIs', 'Web, SPA, mobile, APIs'), t('web apps للشركات القديمة', 'Legacy enterprise web apps')],
        [t('التعقيد', 'Complexity'), t('أبسط', 'Simpler'), t('XML parsing خطير (XXE و signature wrapping)', 'Risky XML parsing (XXE, signature wrapping)')],
        [t('امتى', 'When'), t('أي مشروع جديد', 'Any new project'), t('لما العميل enterprise مايدعمش غيره', 'When an enterprise customer supports nothing else')],
      ),
      tip(
        "لو بتبني B2B SaaS، العملاء الكبار هيطلبوا \"SSO with our Okta/Entra\". خطط من الأول إن كل tenant ليه OIDC config خاص (issuer و client_id)، وفكر في managed service زي Auth0 أو WorkOS أو Keycloak بدل ما تكتب SAML بإيدك.",
        "If you build B2B SaaS, large customers will ask for \"SSO with our Okta/Entra\". Plan from day one for a per-tenant OIDC config (issuer and client_id), and consider a managed service like Auth0, WorkOS or Keycloak instead of hand-writing SAML.",
      ),
      mistake(
        "تبعت الـ ID token للـ API بتاعك كـ Bearer. الـ ID token الـ `aud` بتاعه الـ client، مش الـ API، والـ API المفروض يرفضه. استخدم الـ access token.",
        "Sending the ID token to your API as a Bearer token. Its `aud` is the client, not the API, and the API should reject it. Use the access token.",
      ),
      best(
        "بعد الـ OIDC login اعمل session عادية بتاعتك ([[security-sessions-cookies]]) واعمل `regenerate` للـ session id. ماتخليش الـ ID token هو الـ session.",
        "After an OIDC login, create your own normal session ([[security-sessions-cookies]]) and regenerate the session id. Do not use the ID token itself as the session.",
      ),
      info(
        "في Laravel: `Socialite::driver('google')->user()` بيعمل الـ flow ويديك `getId()` (الـ sub) و `getEmail()`. خزن `provider` + `getId()` في جدول identities.",
        "In Laravel: `Socialite::driver('google')->user()` runs the flow and gives you `getId()` (the sub) and `getEmail()`. Store `provider` + `getId()` in an identities table.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الـ claim اللي لازم تربط بيه حساب اليوزر من الـ OIDC provider؟', 'Which claim should you use to link a user account from an OIDC provider?'),
      options: ['email', 'name', t('`iss` + `sub`', '`iss` + `sub`'), 'nonce'],
      answer: 2,
      explanation: t('الـ sub ثابت و unique جوه الـ issuer، والـ email ممكن يتغير أو مايبقاش verified.', 'sub is stable and unique within an issuer; email can change or be unverified.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ `aud` في الـ ID token المفروض يساوي إيه؟', 'What should `aud` in an ID token equal?'),
      options: [t('الـ API URL', 'The API URL'), t('الـ client_id بتاع تطبيقك', 'Your app\'s client_id'), t('الـ issuer', 'The issuer'), t('الـ user id', 'The user id')],
      answer: 1,
      explanation: t('الـ ID token معمول للـ client اللي طلبه.', 'The ID token is issued to the client that requested it.'),
      difficulty: 'beginner',
    },
    {
      q: t('الـ `nonce` بيمنع إيه؟', 'What does `nonce` prevent?'),
      options: [t('الـ XSS', 'XSS'), t('replay لـ ID token قديم أو مسروق', 'Replay of an old or stolen ID token'), t('الـ SQL injection', 'SQL injection'), t('الـ rate limiting', 'Rate limiting')],
      answer: 1,
      explanation: t('الـ nonce مربوط بالـ session، فـ token من flow تاني مش هيعدي.', 'The nonce is bound to the session, so a token from another flow fails.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صمم جدول identities ومنطق الربط', 'Design an identities table and linking logic'),
      difficulty: 'intermediate',
      requirements: [
        t('يوزر واحد يقدر يعمل login بـ Google و GitHub و password.', 'One user can log in with Google, GitHub and a password.'),
        t('ماتعملش auto-merge بالـ email.', 'Do not auto-merge by email.'),
        t('اكتب الـ endpoint اللي بيربط provider جديد لـ يوزر logged in.', 'Write the endpoint that links a new provider to a logged-in user.'),
      ],
      hints: [t('الربط بيحصل والـ user already authenticated، فانت متأكد إنه صاحب الحساب.', 'Linking happens while the user is already authenticated, so you know they own the account.')],
      solution: {
        lang: 'typescript',
        code: `// GET /settings/link/google -> starts OIDC flow with state.mode = 'link'
// GET /callback
app.get('/callback', async (req, res) => {
  const tokens = await client.authorizationCodeGrant(config, currentUrl(req), {
    pkceCodeVerifier: req.session.oidc.verifier, expectedNonce: req.session.oidc.nonce,
    expectedState: req.session.oidc.state,
  });
  const c = tokens.claims()!;
  const found = await db.identities.find({ issuer: c.iss, subject: c.sub });

  if (req.session.oidc.mode === 'link') {
    if (!req.session.userId) return res.status(401).end();
    if (found && found.userId !== req.session.userId) return res.status(409).send('Already linked to another account');
    if (!found) await db.identities.insert({ userId: req.session.userId, issuer: c.iss, subject: c.sub, email: c.email });
    return res.redirect('/settings/security');
  }

  if (found) return startSession(req, res, found.userId);
  if (c.email && await db.users.findByEmail(c.email))
    return res.redirect('/login?hint=existing-account');   // sign in first, then link
  const user = await createUserWithIdentity(c);
  return startSession(req, res, user.id);
});`,
      },
      explanation: t('الربط بيحصل بس من جوه session موجودة، والـ login العادي بيدور بـ (iss, sub) بس.', 'Linking only happens from an existing session; normal login looks up (iss, sub) only.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين OAuth 2.0 و OpenID Connect؟', 'What is the difference between OAuth 2.0 and OpenID Connect?'),
      a: t(
        "الـ OAuth للـ authorization: بيدي access token للـ API. الـ OIDC طبقة فوقه للـ authentication: scope `openid` بيرجع ID token (JWT) فيه `sub` و `iss` و `aud` و `nonce` و `auth_time`، ومعاه discovery و userinfo و logout standards. الـ client بيتحقق من الـ ID token، والـ API بتتحقق من الـ access token.",
        "OAuth is for authorization: it issues access tokens for APIs. OIDC is a layer on top for authentication: the `openid` scope returns an ID token (JWT) with `sub`, `iss`, `aud`, `nonce` and `auth_time`, plus discovery, userinfo and logout standards. The client validates the ID token; the API validates the access token.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('يوزر عمل "Sign in with Microsoft" ودخل على حساب شخص تاني. إيه اللي حصل غالباً؟', 'A user did "Sign in with Microsoft" and landed in someone else\'s account. What likely happened?'),
      a: t(
        "التطبيق بيربط الحسابات بالـ email claim. في Entra multi-tenant، الـ email ممكن يكون مش verified أو admin في tenant تاني يحطه زي ما هو عايز. الحل: الربط بـ (iss, sub) — أو `tid` + `oid` في Entra — ورفض الـ auto-merge، والتحقق من `email_verified` لو هتستخدم الـ email أصلاً.",
        "The app links accounts by the email claim. In multi-tenant Entra, the email may be unverified or set arbitrarily by an admin of another tenant. Fix: link by (iss, sub) — or `tid` + `oid` in Entra — refuse auto-merge, and check `email_verified` if you use email at all.",
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['security-oauth2-pkce', 'security-jwt', 'security-sessions-cookies', 'security-authn-vs-authz', 'laravel', 'express'],
  realWorld: [
    t('"Sign in with Google/Apple/Microsoft" كلها OIDC.', '"Sign in with Google/Apple/Microsoft" are all OIDC.'),
    t('الشركات بتستخدم Keycloak أو Okta أو Entra ID كـ OP واحد لكل الـ internal tools (SSO).', 'Companies use Keycloak, Okta or Entra ID as a single OP for all internal tools (SSO).'),
    t('الـ GitHub Actions بتدي كل workflow ID token (OIDC) تبدله بـ AWS credentials قصيرة من غير secrets متخزنة.', 'GitHub Actions gives each workflow an OIDC ID token it exchanges for short-lived AWS credentials without stored secrets.'),
  ],
};
export default lesson;
