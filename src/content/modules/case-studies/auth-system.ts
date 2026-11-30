import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-auth-system',
    title: t('تصميم نظام Authentication مركزي (زي Auth0)', 'Designing a Central Authentication System (like Auth0)'),
    summary: t(
      'تصميم identity service لـ 20 مليون مستخدم: تخزين الباسوردات، access/refresh tokens مع rotation، الـ MFA، الـ SSO بـ OAuth 2.0/OIDC، الـ session revocation، والحماية من credential stuffing.',
      'Designing an identity service for 20M users: password storage, access/refresh tokens with rotation, MFA, SSO via OAuth 2.0/OIDC, session revocation and credential-stuffing defense.',
    ),
    difficulty: 'advanced',
    minutes: 30,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['security', 'case-studies-url-shortener'],
    objectives: [
      t('تصمم token model يوازن بين الـ stateless verification وإمكانية الـ revocation', 'Design a token model balancing stateless verification and revocability'),
      t('تطبق refresh token rotation مع اكتشاف إعادة الاستخدام', 'Implement refresh-token rotation with reuse detection'),
      t('تحسب تكلفة الـ password hashing وتأثيرها على الـ capacity', 'Account for password-hashing cost in capacity planning'),
      t('تحمي الـ login من brute force و credential stuffing', 'Protect login against brute force and credential stuffing'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          "شركة عندها 6 تطبيقات (موبايل، web، لوحة تحكم للتجار، API للشركاء...) وكل واحد عامل login بتاعه. النتيجة: باسوردات متخزنة بطرق مختلفة (واحد فيهم MD5!)، المستخدم بيعمل login 6 مرات، ومفيش طريقة تقفل حساب مسروق من كل حتة مرة واحدة. المطلوب **identity service مركزي** — كل التطبيقات تثق فيه.",
          "A company has six apps (mobile, web, merchant dashboard, partner API...) each with its own login. Result: passwords stored inconsistently (one uses MD5!), users log in six times, and there is no way to lock a stolen account everywhere at once. We need a **central identity service** that every app trusts.",
        ),
        p(
          "الـ auth system غريب شوية في الـ system design: الـ traffic مش ضخم، بس **كل request في الشركة بيعتمد عليه**، وأي غلطة فيه = تسريب بيانات. يعني الـ availability والـ security أهم من الـ throughput.",
          "An auth system is unusual: its traffic is not huge, but **every request in the company depends on it**, and any mistake means a data breach. Availability and security matter more than raw throughput.",
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ["Sign up / login بالإيميل والباسورد، و social login (Google, Apple).", "Sign up / log in with email and password, plus social login (Google, Apple)."],
          ["MFA: TOTP (Google Authenticator) و WebAuthn/passkeys، و SMS OTP كـ fallback.", "MFA: TOTP (Google Authenticator) and WebAuthn/passkeys, with SMS OTP as a fallback."],
          ["SSO: login مرة واحدة يشتغل على كل تطبيقات الشركة (OIDC).", "SSO: one login works across all company apps (OIDC)."],
          ["Password reset بإيميل، و email verification.", "Password reset by email and email verification."],
          ["إدارة الـ sessions: المستخدم يشوف أجهزته ويعمل logout لأي جهاز.", "Session management: users see their devices and can log any of them out."],
          ["Roles/permissions أساسية في الـ token (الـ authorization التفصيلية عند كل service).", "Basic roles/permissions in the token (fine-grained authorization stays in each service)."],
          ["Audit log لكل عمليات الـ login والتغييرات الحساسة.", "Audit log for every login and sensitive change."],
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          [t('المستخدمين', 'Users'), t('20M مسجلين، 5M DAU', '20M registered, 5M DAU'), t('افتراض', 'Assumption')],
          [t('Token verification', 'Token verification'), t('< 1ms، من غير network call', '< 1ms, no network call'), t('بيحصل في كل request في كل service', 'Happens on every request in every service')],
          [t('Login latency', 'Login latency'), 'p99 < 400ms', t('بيشمل الـ hashing اللي مقصود يبقى بطيء', 'Includes deliberately slow hashing')],
          ['Availability', '99.99%', t('لو وقع، الشركة كلها وقعت', 'If it is down, the whole company is down')],
          [t('الـ revocation', 'Revocation'), t('خلال 60 ثانية', 'Within 60 seconds'), t('حساب مسروق لازم يتقفل بسرعة', 'A stolen account must be locked quickly')],
          [t('الامتثال', 'Compliance'), 'OWASP ASVS L2, GDPR', t('بيانات شخصية حساسة', 'Sensitive personal data')],
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Logins: 5M DAU * 1.5 logins/day ≈ 7.5M/day ≈ 90/s avg, peak (8–10 AM) x10 ≈ 900/s
          Token refresh: access token = 15 min → active user refreshes ~4/h
            1M concurrent active * 4/h ≈ 1,100 refresh/s
          Token verifications: ALL API traffic, e.g. 200k req/s → done locally with the public key, 0 load on auth
          Password hashing: Argon2id (m=64MB, t=3, p=1) ≈ 50ms CPU per hash on one core
            900 logins/s * 50ms = 45 CPU-seconds/s → ~45 cores just for hashing at peak (plus attackers!)
            Memory: 900/s * 64MB * 0.05s ≈ 3 GB in flight
          Storage: 20M users * ~1 KB = 20 GB; sessions 10M * 300B = 3 GB; audit log ~50M events/day * 300B = 15 GB/day
        `),
        tip(
          "لاحظ الرقم المهم: الـ hashing بياكل CPU بجد. Attacker بيعمل credential stuffing بـ 10k محاولة/ثانية ممكن يعمل DoS للـ auth service لوحده. عشان كده الـ rate limiting **قبل** الـ hashing مش بعده.",
          "Note the key number: hashing consumes real CPU. An attacker doing credential stuffing at 10k attempts/s could DoS the auth service by itself. That is why rate limiting happens **before** hashing, not after.",
        ),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart LR
            APP["Client apps - web, mobile, partner"] --> EDGE["API Gateway + WAF + bot detection"]
            EDGE --> AUTH["Auth Service - OIDC provider"]
            AUTH --> RL[("Redis - rate limits, OTP, revocation list")]
            AUTH --> UDB[("Postgres - users, credentials, sessions")]
            AUTH --> KMS["KMS / HSM - signing keys"]
            AUTH -- "events" --> K[["Kafka - auth events"]]
            K --> AUD[("Audit store - append only")]
            K --> RISK["Risk engine - anomaly detection"]
            K --> NOTIF["Notification Service - emails, SMS"]
            AUTH --> JWKS["/.well-known/jwks.json - cached on CDN"]
            SVC1["Orders service"] -. "fetch public keys once, verify locally" .-> JWKS
            SVC2["Payments service"] -. "verify locally" .-> JWKS
            EDGE --> SVC1
            EDGE --> SVC2
        `, t('الـ services مابتكلمش الـ Auth Service في كل request — بتعمل verify للـ JWT محلياً بالـ public key.', 'Services do not call the Auth Service per request — they verify JWTs locally with the public key.')),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility'), t('ملاحظات', 'Notes')],
          ['API Gateway + WAF', t('TLS، rate limit لكل IP، bot detection، CAPTCHA challenge', 'TLS, per-IP rate limits, bot detection, CAPTCHA challenge'), t('أول خط دفاع', 'First line of defense')],
          ['Auth Service', t('login، register، MFA، إصدار tokens، OIDC endpoints', 'Login, register, MFA, token issuance, OIDC endpoints'), t('stateless؛ الـ state في Postgres/Redis', 'Stateless; state lives in Postgres/Redis')],
          ['KMS/HSM', t('مسك الـ private signing key ومايطلعوش أبداً', 'Holds the private signing key and never exports it'), t('أو key في memory بيتعمل rotate كل 30 يوم', 'Or an in-memory key rotated every 30 days')],
          ['Postgres', t('users، credentials، refresh token families', 'Users, credentials, refresh-token families'), t('primary + 2 sync/async replicas', 'Primary + 2 replicas')],
          ['Redis', t('rate-limit counters، OTP codes، الـ revocation denylist', 'Rate-limit counters, OTP codes, revocation denylist'), t('كل حاجة فيه ليها TTL', 'Everything has a TTL')],
          ['Risk engine', t('يكتشف login من دولة جديدة، impossible travel، أعداد فاشلة', 'Detects new-country logins, impossible travel, failure spikes'), t('يطلب step-up MFA أو يقفل الحساب', 'Triggers step-up MFA or locks the account')],
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        diagram(`
          erDiagram
            USERS ||--o{ CREDENTIALS : has
            USERS ||--o{ MFA_FACTORS : has
            USERS ||--o{ SESSIONS : opens
            SESSIONS ||--o{ REFRESH_TOKENS : rotates
            USERS ||--o{ USER_ROLES : granted
            USERS {
              uuid id PK
              citext email UK
              bool email_verified
              string status
              timestamptz created_at
            }
            CREDENTIALS {
              uuid id PK
              uuid user_id FK
              string type
              text secret_hash
              timestamptz updated_at
            }
            SESSIONS {
              uuid id PK
              uuid user_id FK
              string device_name
              inet ip
              timestamptz last_seen_at
              timestamptz revoked_at
            }
            REFRESH_TOKENS {
              bytea token_hash PK
              uuid session_id FK
              uuid family_id
              timestamptz expires_at
              timestamptz used_at
            }
        `),
        code('sql', `
          CREATE TABLE credentials (
            id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            type        text NOT NULL CHECK (type IN ('password','google','apple','webauthn')),
            secret_hash text,           -- '$argon2id$v=19$m=65536,t=3,p=1$...' for passwords
            provider_sub text,          -- 'sub' claim for social logins
            UNIQUE (type, provider_sub)
          );

          CREATE TABLE refresh_tokens (
            token_hash  bytea PRIMARY KEY,      -- SHA-256 of the opaque token, never the token itself
            session_id  uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
            family_id   uuid NOT NULL,          -- all rotations of one login share a family
            expires_at  timestamptz NOT NULL,
            used_at     timestamptz             -- set when rotated; reuse after this = theft
          );
          CREATE INDEX ON refresh_tokens (family_id);
        `, {
          notes: [
            [5, "الـ Argon2 string فيه الـ salt والـ parameters جواه — نقدر نرفع الـ cost بعدين ونعمل rehash عند الـ login.", "The Argon2 string embeds the salt and parameters — we can raise the cost later and rehash on login."],
            [11, "بنخزن hash للـ refresh token زي الباسورد بالظبط: لو الـ DB اتسربت، التوكنز مش قابلة للاستخدام.", "We store a hash of the refresh token, just like a password: if the DB leaks, tokens are unusable."],
            [15, "الـ used_at هو أساس الـ reuse detection.", "used_at is the basis of reuse detection."],
          ],
        }),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        p(
          "بنمشي على OAuth 2.1 / OIDC standard endpoints بدل ما نخترع API — كل المكتبات (Passport, Spring Security, NextAuth) هتشتغل معانا على طول.",
          "We follow standard OAuth 2.1 / OIDC endpoints instead of inventing an API — every library (Passport, Spring Security, NextAuth) works with us out of the box.",
        ),
        code('http', `
          POST /oauth/token
          Content-Type: application/x-www-form-urlencoded

          grant_type=authorization_code&code=SplxlOBeZQQYbYS6WxSbIA&redirect_uri=https%3A%2F%2Fshop.example.com%2Fcb
          &client_id=shop-web&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk

          HTTP/1.1 200 OK
          Cache-Control: no-store
          {
            "access_token": "eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjYtMTEifQ...",
            "token_type": "Bearer",
            "expires_in": 900,
            "refresh_token": "rt_8xLq2...opaque...",
            "id_token": "eyJhbGciOiJFUzI1NiJ9..."
          }
        `),
        code('http', `
          POST /oauth/token
          grant_type=refresh_token&refresh_token=rt_8xLq2...&client_id=shop-web

          HTTP/1.1 200 OK
          { "access_token": "eyJ...new", "expires_in": 900, "refresh_token": "rt_Zk91...new" }

          GET /.well-known/jwks.json
          HTTP/1.1 200 OK
          Cache-Control: public, max-age=3600
          { "keys": [ { "kty": "EC", "crv": "P-256", "kid": "2026-11", "x": "...", "y": "..." } ] }

          DELETE /api/v1/me/sessions/4b1e...   → 204 No Content (logout that device)
          POST   /api/v1/login/mfa              { "mfaToken": "...", "code": "492871" }
        `),
        info(
          "الـ `code_verifier` ده PKCE: بيمنع حد يسرق الـ authorization code من الـ redirect ويستخدمه. في OAuth 2.1 الـ PKCE إجباري لكل الـ clients حتى الـ web.",
          "The `code_verifier` is PKCE: it stops anyone who steals the authorization code from the redirect from redeeming it. OAuth 2.1 makes PKCE mandatory for all clients, including web apps.",
        ),
      ]),
      sec('data-flow', t('مسار الـ login', 'Login data flow'), [
        diagram(`
          sequenceDiagram
            participant U as Browser
            participant A as Shop app
            participant S as Auth Service
            participant R as Redis
            participant D as Postgres
            U->>A: click Login
            A-->>U: 302 to auth with code_challenge
            U->>S: POST /login email + password
            S->>R: INCR fail counters ip and email
            R-->>S: under limit
            S->>D: SELECT credential by email
            S->>S: argon2id verify about 50ms
            S->>S: risk check - new device, MFA required
            S-->>U: MFA prompt
            U->>S: TOTP code
            S->>D: INSERT session + refresh token family
            S-->>U: 302 back to app with auth code
            U->>A: /cb?code=...
            A->>S: POST /oauth/token code + verifier
            S-->>A: access 15m, refresh 30d, id_token
        `),
        ol(
          ["الـ rate limit بيتشيك **قبل** أي DB أو hashing — على IP وعلى الإيميل.", "Rate limits are checked **before** any DB access or hashing — per IP and per email."],
          ["لو الإيميل مش موجود، بنعمل hash لـ dummy password برضو عشان الـ timing يبقى ثابت (منع user enumeration).", "If the email does not exist, we still hash a dummy password so timing stays constant (prevents user enumeration)."],
          ["الرسالة واحدة دايماً: «الإيميل أو الباسورد غلط».", "The message is always the same: “Invalid email or password.”"],
          ["الـ risk engine بيقرر: جهاز معروف؟ دولة معتادة؟ لو لأ → MFA.", "The risk engine decides: known device? usual country? If not → MFA."],
        ),
      ]),
      sec('tokens', t('تصميم الـ tokens (قلب النظام)', 'Token design (the heart of the system)'), [
        table(
          [t('النوع', 'Type'), t('الشكل', 'Format'), t('العمر', 'Lifetime'), t('بيتعمله verify إزاي', 'Verified how')],
          ['Access token', t('JWT موقّع ES256', 'JWT signed with ES256'), t('15 دقيقة', '15 minutes'), t('محلياً في كل service بالـ public key', 'Locally in each service with the public key')],
          ['Refresh token', t('opaque random 256-bit', 'Opaque random 256-bit'), t('30 يوم، sliding', '30 days, sliding'), t('في الـ DB عند الـ Auth Service بس', 'In the DB, by the Auth Service only')],
          ['ID token', 'JWT (OIDC)', t('5 دقائق', '5 minutes'), t('الـ client app بس يقراه لمعلومات المستخدم', 'Only the client app reads it for profile info')],
        ),
        h("المعضلة: stateless ولا revocable؟", "The dilemma: stateless or revocable?"),
        p(
          "الـ JWT ميزته إنه stateless — أي service تعمل verify من غير ما تسأل حد. عيبه إنك مش تقدر تلغيه قبل ما يخلص. الحل الوسط: **access token قصير (15 دقيقة)** + **denylist صغيرة في Redis** للحالات الطارئة (حساب مسروق): بنحط `jti` أو `sub` بـ TTL = الوقت الباقي من التوكن. الـ services بتعمل subscribe على الـ revocation events (Redis pub/sub) وتخزنها local في memory — فالـ check لسه من غير network call. القائمة دي صغيرة جداً لأن كل entry بتموت بعد 15 دقيقة على الأكتر.",
          "A JWT's strength is statelessness — any service verifies it without asking anyone. Its weakness is that it cannot be revoked before expiry. The compromise: **short access tokens (15 min)** + **a tiny Redis denylist** for emergencies (compromised account): we store the `jti` or `sub` with TTL = the token's remaining lifetime. Services subscribe to revocation events (Redis pub/sub) and keep them in local memory — so the check still needs no network call. The list stays tiny because every entry dies within 15 minutes.",
        ),
        h("Refresh token rotation مع reuse detection", "Refresh-token rotation with reuse detection"),
        code('typescript', `
          async function refresh(presented: string, clientId: string) {
            const hash = sha256(presented);
            return db.tx(async (tx) => {
              const rt = await tx.oneOrNone(
                'SELECT * FROM refresh_tokens WHERE token_hash = $1 FOR UPDATE', [hash]);
              if (!rt || rt.expires_at < new Date()) throw new AuthError('invalid_grant');

              if (rt.used_at) {
                // Token was already rotated → someone replayed an old token. Assume theft.
                await tx.none('UPDATE sessions SET revoked_at = now() WHERE id = $1', [rt.session_id]);
                await tx.none('DELETE FROM refresh_tokens WHERE family_id = $1', [rt.family_id]);
                await events.publish('session.revoked', { sessionId: rt.session_id, reason: 'refresh_reuse' });
                throw new AuthError('invalid_grant');
              }

              await tx.none('UPDATE refresh_tokens SET used_at = now() WHERE token_hash = $1', [hash]);
              const next = randomToken(32);
              await tx.none(
                'INSERT INTO refresh_tokens (token_hash, session_id, family_id, expires_at) VALUES ($1,$2,$3,$4)',
                [sha256(next), rt.session_id, rt.family_id, addDays(new Date(), 30)]);
              const access = await signAccessToken(rt.session_id, clientId); // ES256 via KMS-held key
              return { access, refresh: next };
            });
          }
        `, {
          notes: [
            [5, "`FOR UPDATE` بيقفل الـ row؛ طلبين refresh بنفس التوكن في نفس اللحظة مش هيعدوا الاتنين.", "`FOR UPDATE` locks the row; two concurrent refreshes with the same token cannot both pass."],
            [8, "لو توكن مستخدم قبل كده اتقدم تاني، يا إما المستخدم الأصلي يا إما الحرامي — مش عارفين مين، فبنقفل الـ family كلها.", "If an already-used token is presented again, it is either the real user or the thief — we cannot tell, so we kill the whole family."],
            [17, "كل refresh بيطلع token جديد والقديم مايشتغلش تاني.", "Every refresh issues a new token and the old one stops working."],
          ],
        }),
        warn(
          "في الـ SPA متخزنش الـ refresh token في `localStorage` — أي XSS هيسرقه. استخدم BFF pattern: الـ backend بتاع الـ SPA يمسك التوكنز ويدي البراوزر cookie `HttpOnly; Secure; SameSite=Lax`.",
          "In a SPA, never store the refresh token in `localStorage` — any XSS steals it. Use the BFF pattern: the SPA's backend holds the tokens and gives the browser an `HttpOnly; Secure; SameSite=Lax` cookie.",
        ),
      ]),
      sec('auth', t('حماية الـ Authentication نفسه', 'Securing authentication itself'), [
        ul(
          ["**Password storage**: Argon2id (أو bcrypt cost 12 لو legacy). مش SHA-256 لوحده أبداً — GPU بيعمل مليارات SHA في الثانية.", "**Password storage**: Argon2id (or bcrypt cost 12 for legacy). Never plain SHA-256 — a GPU computes billions per second."],
          ["**Breached passwords**: نشيك الباسورد الجديد على Have I Been Pwned بـ k-anonymity (بنبعت أول 5 حروف من الـ SHA-1 بس).", "**Breached passwords**: check new passwords against Have I Been Pwned with k-anonymity (send only the first 5 hex chars of the SHA-1)."],
          ["**Rate limiting**: 5 محاولات فاشلة للإيميل في 15 دقيقة → delay متزايد؛ 100 لكل IP في الدقيقة؛ وعلى مستوى global لو نسبة الفشل عدت 30% نفعّل CAPTCHA.", "**Rate limiting**: 5 failures per email in 15 min → increasing delay; 100 per IP per minute; globally, if the failure ratio exceeds 30% we enable CAPTCHA."],
          ["**Signing keys**: ES256، key rotation كل 30 يوم، الـ JWKS فيه المفتاح الحالي والقديم (عشان التوكنز اللي لسه شغالة).", "**Signing keys**: ES256, rotated every 30 days; JWKS lists current and previous keys (for tokens still valid)."],
          ["**Password reset tokens**: random 256-bit، hash في الـ DB، صالح 30 دقيقة، استخدام واحد، وبيعمل revoke لكل الـ sessions بعد التغيير.", "**Password reset tokens**: random 256-bit, hashed in the DB, valid 30 minutes, single use, and revoke all sessions after the change."],
        ),
        mistake(
          "إنك تقفل الحساب نهائياً بعد 5 محاولات فاشلة. ده بيدي أي حد القدرة يقفل حساب أي حد (DoS). الأحسن: delay متزايد + CAPTCHA + إشعار للمستخدم.",
          "Hard-locking an account after 5 failures. That lets anyone lock out anyone (DoS). Better: increasing delay + CAPTCHA + notify the user.",
        ),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        table(
          [t('الداتا', 'Data'), t('فين', 'Where'), 'TTL', t('ملاحظة', 'Note')],
          ['JWKS public keys', t('memory في كل service + CDN', 'Memory in each service + CDN'), '1h', t('لو جه `kid` مش معروف → refetch مرة واحدة (مع rate limit)', 'Unknown `kid` → refetch once (rate limited)')],
          [t('Revocation denylist', 'Revocation denylist'), t('Redis + memory محلي', 'Redis + local memory'), t('= عمر التوكن الباقي', '= remaining token life'), t('بيتوزع بـ pub/sub', 'Distributed via pub/sub')],
          [t('OTP codes', 'OTP codes'), 'Redis', t('5 دقائق', '5 minutes'), t('hash للكود + عداد محاولات (3 max)', 'Hash of code + attempt counter (max 3)')],
          [t('بيانات المستخدم للـ login', 'User record for login'), t('مفيش cache', 'No cache'), '-', t('الـ consistency أهم (باسورد اتغير حالاً)', 'Consistency matters more (password just changed)')],
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ["الـ Auth Service stateless → horizontal scaling. الـ bottleneck هو CPU الـ hashing، فبنعمل autoscale على CPU مع instances compute-optimized.", "The Auth Service is stateless → horizontal scaling. The bottleneck is hashing CPU, so we autoscale on CPU with compute-optimized instances."],
          ["Postgres: 20M user صغيرة؛ primary واحد + replicas كفاية لسنين. الـ refresh tokens بتتكتب كتير (1,100/s) — partition بالشهر ونعمل drop للقديم بدل DELETE.", "Postgres: 20M users is small; one primary + replicas lasts for years. Refresh tokens are write-heavy (1,100/s) — partition by month and drop old partitions instead of DELETE."],
          ["الـ verification بيعمل scale لوحده لأنه موزع على كل الـ services — ده أكبر مكسب من الـ JWT.", "Verification scales by itself because it is spread across all services — the biggest win of JWTs."],
          ["Multi-region: الـ login يشتغل من أي region (الـ users table replicated)، بس الكتابات الحساسة (تغيير باسورد) بتروح الـ primary region.", "Multi-region: login works from any region (users table replicated), but sensitive writes (password change) go to the primary region."],
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ["ES256 بدل RS256: التوقيع أسرع ~10x والتوكن أصغر (signature 64 byte بدل 256).", "ES256 instead of RS256: signing is ~10x faster and tokens are smaller (64-byte signature instead of 256)."],
          ["خلي الـ JWT صغير: `sub`, `sid`, `scope`, `exp`, `iat`, `kid`. مش كل permissions المستخدم — التوكن بيتبعت في كل request.", "Keep JWTs small: `sub`, `sid`, `scope`, `exp`, `iat`, `kid`. Not every permission — the token travels on every request."],
          ["الـ hashing في worker thread pool (في Node: `argon2` بيستخدم libuv threadpool) عشان مايوقفش الـ event loop.", "Run hashing in a worker thread pool (in Node, `argon2` uses the libuv threadpool) so it does not block the event loop."],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        table(
          [t('Bottleneck', 'Bottleneck'), t('الحل', 'Mitigation')],
          [t('CPU الـ hashing وقت الذروة أو الهجوم', 'Hashing CPU at peak or under attack'), t('rate limit قبل الـ hash، CAPTCHA، autoscale، و queue محدود للـ hash jobs', 'Rate limit before hashing, CAPTCHA, autoscale, bounded hash-job queue')],
          [t('Postgres primary لكتابات الـ refresh', 'Postgres primary under refresh writes'), t('access token أطول شوية (15→30 دقيقة) يقلل الـ refresh للنص', 'Slightly longer access tokens (15→30 min) halve refresh load')],
          [t('مزود SMS للـ OTP', 'SMS provider for OTP'), t('أكتر من provider مع failover، وتشجيع الـ TOTP/passkeys', 'Multiple providers with failover; push TOTP/passkeys')],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        ul(
          ["**Auth Service واقع**: المستخدمين اللي معاهم access token لسه شغالين لحد 15 دقيقة (graceful degradation). الـ logins الجديدة بتفشل — عشان كده 3 AZs على الأقل.", "**Auth Service down**: users with access tokens keep working up to 15 minutes (graceful degradation). New logins fail — hence at least 3 AZs."],
          ["**الـ signing key اتسرب**: rotate فوراً، شيل الـ kid القديم من الـ JWKS — كل التوكنز القديمة بتبطل فوراً والكل يعمل refresh.", "**Signing key leaked**: rotate immediately and remove the old kid from JWKS — all old tokens die at once and everyone refreshes."],
          ["**Redis واقع**: الـ rate limiting يقع لـ in-memory local limits (أقل دقة بس لسه حماية). الـ revocation list المحلية في الـ services لسه موجودة.", "**Redis down**: rate limiting falls back to local in-memory limits (less precise but still protective). Local revocation lists in services remain."],
          ["**Google OAuth واقع**: المستخدمين اللي عندهم باسورد يدخلوا بيه؛ اللي social فقط نعرض لهم magic link بالإيميل.", "**Google OAuth down**: users with passwords use them; social-only users get an email magic link."],
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'Chosen'), t('البديل', 'Alternative'), t('ليه', 'Why')],
          [t('شكل الـ session', 'Session form'), t('JWT قصير + refresh opaque', 'Short JWT + opaque refresh'), t('session id في Redis لكل request', 'Session id in Redis per request'), t('مفيش network hop في كل request؛ بنستحمل 15 دقيقة تأخير في الـ revocation (مع denylist للطوارئ)', 'No network hop per request; we accept up to 15 min revocation lag (denylist for emergencies)')],
          [t('Build vs buy', 'Build vs buy'), t('بناء على مكتبة OIDC معروفة (Ory, Keycloak)', 'Build on a proven OIDC library (Ory, Keycloak)'), 'Auth0/Cognito', t('تحكم وتكلفة أقل على 20M مستخدم؛ الـ SaaS أحسن لو الفريق صغير', 'Control and lower cost at 20M users; SaaS wins for small teams')],
          [t('خوارزمية التوقيع', 'Signing algorithm'), 'ES256', 'HS256', t('HS256 = secret مشترك مع كل service؛ لو واحدة اتخترقت تقدر تزوّر توكنز', 'HS256 shares a secret with every service; one breach can forge tokens')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ["Passkeys كطريقة أساسية وإلغاء الباسوردات تدريجياً.", "Passkeys as the primary method, gradually removing passwords."],
          ["DPoP أو mTLS-bound tokens: التوكن مربوط بمفتاح الجهاز فلو اتسرق مايشتغلش.", "DPoP or mTLS-bound tokens: the token is bound to a device key, so stolen tokens are useless."],
          ["Continuous Access Evaluation: الـ services تاخد events فورية (تغيير باسورد، IP جديد) بدل ما تستنى انتهاء التوكن.", "Continuous Access Evaluation: services receive instant events (password change, new IP) instead of waiting for expiry."],
          ["Fine-grained authorization service (زي Google Zanzibar / OpenFGA).", "A fine-grained authorization service (like Google Zanzibar / OpenFGA)."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t("ليه الـ access token عمره 15 دقيقة بس؟", "Why do access tokens live only 15 minutes?"),
        options: [
          t("عشان الـ JWT مش بيستحمل أكتر", "JWTs cannot last longer"),
          t("عشان مش بنقدر نلغيه بسهولة، فقِصر عمره بيحدد أقصى ضرر لو اتسرق", "They are hard to revoke, so a short life bounds the damage if stolen"),
          t("عشان الـ CPU", "For CPU reasons"),
          t("عشان الـ GDPR", "Because of GDPR"),
        ],
        answer: 1,
        explanation: t("الـ JWT stateless؛ الـ services بتصدقه لحد الـ exp. العمر القصير = نافذة ضرر صغيرة.", "JWTs are stateless; services trust them until exp. A short lifetime means a small damage window."),
        difficulty: 'beginner',
      },
      {
        q: t("Refresh token اتقدم وهو `used_at` مش null. إيه الصح؟", "A refresh token is presented whose `used_at` is not null. What is correct?"),
        options: [
          t("نرجع نفس التوكنز تاني", "Return the same tokens again"),
          t("نتجاهل ونطلع توكن جديد", "Ignore it and issue a new token"),
          t("نلغي الـ family كلها والـ session لأن ده دليل سرقة", "Revoke the whole family and session as evidence of theft"),
          t("نقفل الحساب للأبد", "Permanently lock the account"),
        ],
        answer: 2,
        explanation: t("إعادة استخدام توكن اتعمله rotate معناه إن نسختين موجودين — واحدة منهم مسروقة.", "Reusing a rotated token means two copies exist — one of them is stolen."),
        difficulty: 'intermediate',
      },
      {
        q: t("ليه بنعمل hash لـ dummy password لو الإيميل مش موجود؟", "Why hash a dummy password when the email does not exist?"),
        options: [
          t("عشان الـ response time يبقى زي بعضه فالمهاجم مايعرفش الإيميلات المسجلة", "So response time is identical and attackers cannot enumerate registered emails"),
          t("عشان نسخن الـ cache", "To warm the cache"),
          t("مش لازم", "It is unnecessary"),
          t("عشان الـ audit log", "For the audit log"),
        ],
        answer: 0,
        explanation: t("من غيره: إيميل مش موجود يرد في 2ms، وموجود في 50ms — timing side channel.", "Without it, a missing email responds in 2ms and an existing one in 50ms — a timing side channel."),
        difficulty: 'intermediate',
      },
      {
        q: t("ليه ES256 أحسن من HS256 في نظام فيه services كتير؟", "Why is ES256 better than HS256 with many services?"),
        options: [
          t("أسرع في الـ verify", "Faster to verify"),
          t("الـ services بتاخد public key بس، فمحدش غير الـ Auth Service يقدر يوقّع", "Services hold only the public key, so only the Auth Service can sign"),
          t("أصغر من HS256", "Smaller than HS256"),
          t("مفيش فرق", "No difference"),
        ],
        answer: 1,
        explanation: t("مع HS256 أي service معاها الـ secret تقدر تطلع توكن admin.", "With HS256 any service holding the secret could mint an admin token."),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Login rate limiter بطبقتين', 'Two-layer login rate limiter'),
        difficulty: 'intermediate',
        requirements: [
          t("اكتب `checkLoginAllowed(ip, email)` بـ Redis.", "Write `checkLoginAllowed(ip, email)` using Redis."),
          t("حد 100 محاولة لكل IP في الدقيقة، و 5 فشل لكل إيميل في 15 دقيقة.", "Limit 100 attempts per IP per minute and 5 failures per email per 15 minutes."),
          t("اكتب `recordFailure(email)` و `recordSuccess(email)` (النجاح يصفر العداد).", "Write `recordFailure(email)` and `recordSuccess(email)` (success resets the counter)."),
        ],
        hints: [t("INCR ثم EXPIRE لو القيمة 1، في MULTI.", "INCR then EXPIRE when the value is 1, inside MULTI.")],
        solution: {
          lang: 'typescript',
          code: `import Redis from 'ioredis';
const redis = new Redis();

export async function checkLoginAllowed(ip: string, email: string) {
  const ipKey = 'rl:login:ip:' + ip;
  const [[, ipCount]] = (await redis.multi().incr(ipKey).expire(ipKey, 60, 'NX').exec()) as [[null, number]];
  if (ipCount > 100) return { allowed: false, retryAfter: await redis.ttl(ipKey) };

  const fails = Number(await redis.get('rl:login:fail:' + email.toLowerCase())) || 0;
  if (fails >= 5) return { allowed: false, retryAfter: await redis.ttl('rl:login:fail:' + email.toLowerCase()) };
  return { allowed: true };
}

export async function recordFailure(email: string) {
  const key = 'rl:login:fail:' + email.toLowerCase();
  await redis.multi().incr(key).expire(key, 900, 'NX').exec();
}

export async function recordSuccess(email: string) {
  await redis.del('rl:login:fail:' + email.toLowerCase());
}`,
        },
        explanation: t(
          "الـ IP limit بيوقف الـ brute force من مصدر واحد، والـ email limit بيوقف الـ distributed attack على حساب واحد. `EXPIRE ... NX` بيحط الـ TTL بس أول مرة فالنافذة مابتتمددش مع كل محاولة. الاتنين بيتشيكوا قبل الـ Argon2 عشان نحمي الـ CPU.",
          "The IP limit stops brute force from one source; the email limit stops distributed attacks on one account. `EXPIRE ... NX` sets the TTL only the first time so the window does not slide with each attempt. Both run before Argon2 to protect CPU.",
        ),
      },
    ],
    interview: [
      {
        q: t("JWT ولا server-side sessions؟", "JWT or server-side sessions?"),
        a: t(
          "مش اختيار واحد. لـ monolith بسيط: session cookie + Redis أبسط وأأمن والـ revocation فوري. لـ microservices كتير: JWT قصير العمر عشان كل service تعمل verify محلياً، مع refresh token opaque في الـ DB عشان نقدر نلغي الـ session. والـ revocation الفوري بـ denylist صغيرة بتتوزع بـ pub/sub. وفي البراوزر التوكنز تفضل في الـ backend (BFF) والبراوزر ياخد HttpOnly cookie.",
          "It is not either/or. For a simple monolith: a session cookie + Redis is simpler, safer, and revocation is instant. For many microservices: short-lived JWTs so each service verifies locally, plus an opaque refresh token in the DB so sessions are revocable. Instant revocation via a tiny denylist distributed by pub/sub. In browsers, tokens stay in the backend (BFF) and the browser gets an HttpOnly cookie.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t("إزاي تعمل logout من كل الأجهزة فوراً؟", "How do you log out of all devices instantly?")],
        mistakes: [t("«JWT مش ممكن يتلغي خالص» — ممكن بـ denylist أو عمر قصير.", "“JWTs cannot be revoked at all” — they can, via denylist or short lifetime.")],
      },
      {
        q: t("الـ login endpoint عليه 20 ألف request/ثانية من آلاف IPs مختلفة بباسوردات مسربة. تعمل إيه؟", "The login endpoint receives 20k req/s from thousands of IPs using leaked passwords. What do you do?"),
        a: t(
          "ده credential stuffing. الـ per-IP limits مش كفاية لأنه موزع. (1) global anomaly: نسبة الفشل عدت المعتاد → CAPTCHA/proof-of-work لكل الـ logins من أجهزة مش معروفة. (2) device fingerprint و IP reputation في الـ WAF. (3) نحمي الـ CPU: rate limit قبل الـ Argon2 وqueue محدود — الزيادة ترجع 429 بدل ما توقع الخدمة. (4) الحسابات اللي login نجح فيها من الهجوم: step-up MFA وإجبار تغيير الباسورد. (5) breached-password check وقت التسجيل يقلل الضحايا من الأساس.",
          "That is credential stuffing. Per-IP limits fail because it is distributed. (1) Global anomaly: failure ratio above normal → CAPTCHA/proof-of-work for logins from unknown devices. (2) Device fingerprinting and IP reputation at the WAF. (3) Protect CPU: rate limit before Argon2 with a bounded queue — overflow returns 429 instead of crashing the service. (4) Accounts that succeeded during the attack: step-up MFA and forced password reset. (5) Breached-password checks at signup reduce victims upfront.",
        ),
        level: 'advanced',
        kind: 'scenario',
        mistakes: [t("قفل الحسابات المستهدفة — ده بيكمّل الـ DoS للمهاجم.", "Locking targeted accounts — that completes the attacker's DoS.")],
      },
      {
        q: t("إزاي تعمل rotate للـ signing key من غير downtime؟", "How do you rotate the signing key without downtime?"),
        a: t(
          "(1) طلع key جديد وحطه في الـ JWKS **قبل** ما تبدأ توقع بيه (بفارق أكبر من الـ cache TTL للـ JWKS، يعني ساعة). (2) ابدأ توقع بالجديد بـ `kid` جديد. (3) سيب القديم في الـ JWKS لحد ما آخر توكن موقع بيه يخلص (15 دقيقة + هامش). (4) شيله. الـ services اللي تلاقي kid مش معروف تعمل refetch للـ JWKS.",
          "(1) Generate the new key and publish it in JWKS **before** signing with it (lead time greater than the JWKS cache TTL, i.e. one hour). (2) Start signing with the new `kid`. (3) Keep the old key in JWKS until the last token it signed expires (15 min + margin). (4) Remove it. Services encountering an unknown kid refetch JWKS.",
        ),
        level: 'advanced',
        kind: 'system-design',
      },
    ],
    related: ['case-studies-chat', 'case-studies-ecommerce', 'sd-interview-rate-limiter', 'sd-interview-kv-store', 'security', 'api-design', 'backend-arch'],
    realWorld: [
      t("Auth0 و Okta و AWS Cognito و Keycloak كلهم OIDC providers بنفس الـ endpoints دي.", "Auth0, Okta, AWS Cognito and Keycloak are all OIDC providers exposing these same endpoints."),
      t("Google بيستخدم refresh token rotation وبيلغي الـ sessions لما يكتشف reuse.", "Google uses refresh-token rotation and revokes sessions on detected reuse."),
      t("البنوك وتطبيقات المحافظ الإلكترونية بتعتمد على step-up MFA للعمليات الحساسة زي التحويل.", "Banks and mobile wallets rely on step-up MFA for sensitive operations such as transfers."),
    ],
  },
];
export default lessons;
