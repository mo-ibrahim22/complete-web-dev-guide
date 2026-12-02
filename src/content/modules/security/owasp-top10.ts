import { t, p, ul, code, diagram, table, tip, info, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-owasp-top10',
  title: t('الـ OWASP Top 10 وتصميم API آمن', 'OWASP Top 10 and Secure API Design'),
  summary: t(
    'جولة على الـ OWASP Top 10 (2021 والتحديث 2025) والـ API Security Top 10، كل بند بمثال ودفاع، وبعدين checklist عملي لتصميم API آمن: headers و secrets و logging و dependencies و security في الـ CI.',
    'A tour of the OWASP Top 10 (2021 and the 2025 update) and the API Security Top 10, each item with an example and a defence, then a practical secure-API checklist: headers, secrets, logging, dependencies and security in CI.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('OWASP Top 10 والـ APIs الآمنة', 'OWASP Top 10 and Secure APIs'),
  prerequisites: ['security-rbac-permissions', 'security-sql-injection', 'security-xss', 'security-csrf-cors'],
  objectives: [
    t('تعرف بنود الـ OWASP Top 10 و API Top 10 وتربطها بالدروس اللي فاتت', 'Know the OWASP Top 10 and API Top 10 items and connect them to earlier lessons'),
    t('تعرف إيه اللي اتغير في 2025', 'Know what changed in 2025'),
    t('تطبق security headers و secret management و secure logging', 'Apply security headers, secret management and secure logging'),
    t('تدخل الأمان في الـ SDLC: threat modeling و SAST و SCA و DAST', 'Integrate security into the SDLC: threat modeling, SAST, SCA and DAST'),
  ],
  sections: [
    sec('top10', t('الـ OWASP Top 10', 'The OWASP Top 10'), [
      p(
        "الـ OWASP Top 10 مش standard ولا checklist كاملة — هي قائمة بأخطر **فئات** المخاطر في الـ web apps مبنية على بيانات من آلاف التطبيقات. مفيدة كلغة مشتركة: لما حد يقول \"A01\" الكل يفهم Broken Access Control.",
        "The OWASP Top 10 is neither a standard nor a complete checklist — it ranks the most critical **categories** of web app risk based on data from thousands of applications. It is useful as a shared language: say \"A01\" and everyone understands Broken Access Control.",
      ),
      table(
        ['#', '2021', t('2025 (أهم التغييرات)', '2025 (key changes)'), t('الدفاع الأساسي', 'Core defence')],
        ['A01', 'Broken Access Control', t('لسه رقم 1، و SSRF اتدمج فيه', 'Still #1; SSRF merged into it'), '[[security-rbac-permissions]]'],
        ['A02', 'Cryptographic Failures', t('Security Misconfiguration طلع للمركز 2', 'Security Misconfiguration rises to #2'), t('hardening + defaults آمنة', 'Hardening + secure defaults')],
        ['A03', 'Injection', t('**Software Supply Chain Failures** (جديد، توسيع لـ Vulnerable Components)', '**Software Supply Chain Failures** (new, broadening Vulnerable Components)'), t('lockfiles + SCA + SBOM', 'Lockfiles + SCA + SBOM')],
        ['A04', 'Insecure Design', 'Cryptographic Failures', '[[security-encryption]]'],
        ['A05', 'Security Misconfiguration', 'Injection', '[[security-sql-injection]], [[security-xss]]'],
        ['A06', 'Vulnerable & Outdated Components', 'Insecure Design', t('threat modeling', 'Threat modeling')],
        ['A07', 'Identification & Authentication Failures', 'Authentication Failures', '[[security-password-hashing]], [[security-rate-limiting]]'],
        ['A08', 'Software & Data Integrity Failures', 'Software or Data Integrity Failures', t('signatures للـ artifacts والـ updates', 'Signed artifacts and updates')],
        ['A09', 'Security Logging & Monitoring Failures', 'Logging & Alerting Failures', t('audit logs + alerts', 'Audit logs + alerts')],
        ['A10', 'SSRF', t('**Mishandling of Exceptional Conditions** (جديد)', '**Mishandling of Exceptional Conditions** (new)'), t('fail closed، errors مش بتسرب', 'Fail closed; errors leak nothing')],
      ),
      version(
        "الـ OWASP Top 10:2025 اتنشر في نوفمبر 2025. أكبر رسالتين: الـ supply chain (packages و CI/CD و build pipeline) بقى فئة لوحده، والتعامل الغلط مع الـ errors والحالات الاستثنائية (fail-open، crash بيكشف stack trace) بقى بند مستقل.",
        "The OWASP Top 10:2025 was published in November 2025. Its two biggest messages: the supply chain (packages, CI/CD and the build pipeline) is now its own category, and mishandling errors and exceptional conditions (failing open, crashes exposing stack traces) became a standalone item.",
      ),
    ]),
    sec('api-top10', t('الـ OWASP API Security Top 10 (2023)', 'The OWASP API Security Top 10 (2023)'), [
      table(
        ['#', t('البند', 'Item'), t('مثال', 'Example')],
        ['API1', 'Broken Object Level Authorization', t('`GET /orders/124` لأوردر حد تاني', '`GET /orders/124` for someone else\'s order')],
        ['API2', 'Broken Authentication', t('JWT بـ `alg: none` أو من غير `aud` check', 'A JWT with `alg: none` or no `aud` check')],
        ['API3', 'Broken Object Property Level Authorization', t('mass assignment لـ `role`، أو response فيه `password_hash`', 'Mass-assigning `role`, or a response containing `password_hash`')],
        ['API4', 'Unrestricted Resource Consumption', t('`?limit=1000000`، مفيش rate limit على SMS', '`?limit=1000000`, no rate limit on SMS')],
        ['API5', 'Broken Function Level Authorization', t('يوزر عادي يكلم `DELETE /admin/users/5`', 'A regular user calling `DELETE /admin/users/5`')],
        ['API6', 'Unrestricted Access to Sensitive Business Flows', t('bot بيشتري كل التذاكر أو يستغل coupon', 'A bot buying all tickets or abusing a coupon')],
        ['API7', 'SSRF', t('webhook URL بيشاور على `localhost:6379`', 'A webhook URL pointing at `localhost:6379`')],
        ['API8', 'Security Misconfiguration', t('CORS `*` مع credentials، debug mode شغال', 'CORS `*` with credentials, debug mode enabled')],
        ['API9', 'Improper Inventory Management', t('`/v1` القديم لسه شغال من غير patches', 'The old `/v1` still live and unpatched')],
        ['API10', 'Unsafe Consumption of APIs', t('بتثق في response من API تالتة من غير validation', 'Trusting a third-party API response without validation')],
      ),
      code('typescript', `
        // API4: always cap pagination server-side
        const Query = z.object({
          limit: z.coerce.number().int().min(1).max(100).default(20),
          cursor: z.string().max(200).optional(),
        });

        // API3: explicit response DTO — never serialize the ORM row
        const toUserDto = (u: User) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl });

        // API10: validate third-party responses like user input
        const Rate = z.object({ base: z.literal('USD'), rates: z.record(z.number().positive()) });
        const rates = Rate.parse(await (await fetch(FX_URL, { signal: AbortSignal.timeout(3000) })).json());
      `),
    ]),
    sec('design', t('Checklist لتصميم API آمن', 'A secure API design checklist'), [
      diagram(`
        flowchart LR
          C["Client"] --> E["Edge: TLS, WAF, rate limit"]
          E --> G["Gateway: authn, quotas, request size"]
          G --> A["App: validation, authz per object, DTOs"]
          A --> D[("DB: least privilege, encryption")]
          A --> L["Audit log + metrics + alerts"]
      `, t('Defence in depth: كل طبقة بتفترض إن اللي قبلها ممكن يفشل.', 'Defence in depth: every layer assumes the previous one may fail.')),
      ul(
        ["**Authentication** على كل endpoint by default، والـ public endpoints استثناء صريح.", "**Authentication** on every endpoint by default; public endpoints are explicit exceptions."],
        ["**Authorization** على مستوى الـ function والـ object والـ property.", "**Authorization** at function, object and property level."],
        ["**Validation** لكل input بـ schema (types، lengths، ranges، enums) ورفض الـ unknown fields.", "**Validation** of every input with a schema (types, lengths, ranges, enums), rejecting unknown fields."],
        ["**Errors**: RFC 9457 problem details من غير stack traces أو SQL ([[api-design]]).", "**Errors**: RFC 9457 problem details without stack traces or SQL ([[api-design]])."],
        ["**Limits**: body size، pagination max، timeouts، rate limits، والـ GraphQL depth/complexity.", "**Limits**: body size, pagination max, timeouts, rate limits, and GraphQL depth/complexity."],
        ["**Inventory**: OpenAPI spec لكل الـ endpoints، وشيل الإصدارات القديمة.", "**Inventory**: an OpenAPI spec for every endpoint, and retire old versions."],
        ["**Idempotency keys** للعمليات المالية عشان الـ retries ماتعملش double charge.", "**Idempotency keys** for financial operations so retries never double-charge."],
      ),
      code('typescript', `
        import helmet from 'helmet';
        app.disable('x-powered-by');
        app.use(helmet());                                     // HSTS, nosniff, frame-ancestors, referrer-policy...
        app.use(express.json({ limit: '100kb' }));             // body size cap

        // Central error handler: log details, return a safe problem+json
        app.use((err, req, res, _next) => {
          const id = req.id;                                   // correlation id from a request-id middleware
          logger.error({ err, reqId: id, userId: req.auth?.userId, path: req.path });
          const status = err.status ?? 500;
          res.status(status).type('application/problem+json').json({
            type: 'about:blank',
            title: status === 500 ? 'Internal Server Error' : err.title,
            status,
            instance: id,
          });
        });
      `, {
        notes: [
          [2, 'مافيش داعي تقول للمهاجم إنك Express وإصدار كام.', 'No need to tell attackers you run Express and which version.'],
          [12, 'الـ 500 مابيرجعش `err.message` — ممكن يكون فيه SQL أو paths.', 'A 500 never returns `err.message` — it may contain SQL or paths.'],
        ],
      }),
    ]),
    sec('ops', t('Secrets و Logging و Supply Chain', 'Secrets, logging and supply chain'), [
      table(
        [t('المجال', 'Area'), t('اعمل', 'Do'), t('ماتعملش', 'Don\'t')],
        ['Secrets', t('secret manager، rotation، least privilege لكل service', 'A secret manager, rotation, least privilege per service'), t('`.env` في Git، keys في الـ frontend bundle', '`.env` in Git, keys in the frontend bundle')],
        ['Logging', t('سجل login/logout/فشل authz/تغيير صلاحيات/تصدير بيانات مع user id و IP و request id', 'Log login/logout/authz failures/permission changes/data exports with user id, IP and request id'), t('تسجل passwords أو tokens أو كروت أو PII كاملة', 'Log passwords, tokens, card numbers or full PII')],
        ['Dependencies', t('lockfile، `npm ci`، Dependabot/Renovate، `npm audit`/`composer audit`، SBOM', 'Lockfile, `npm ci`, Dependabot/Renovate, `npm audit`/`composer audit`, SBOM'), t('`npm install` لـ package اسمه قريب من المشهور (typosquatting)', '`npm install` of a look-alike package (typosquatting)')],
        ['CI/CD', t('pinned action SHAs، OIDC بدل static cloud keys، branch protection', 'Pinned action SHAs, OIDC instead of static cloud keys, branch protection'), t('secrets متاحة لـ PRs من forks', 'Secrets exposed to PRs from forks')],
      ),
      code('yaml', `
        # .github/workflows/security.yml
        name: security
        on: [pull_request]
        jobs:
          scan:
            runs-on: ubuntu-latest
            steps:
              - uses: actions/checkout@v4
              - run: npm ci
              - run: npm audit --audit-level=high          # SCA: known CVEs in dependencies
              - uses: gitleaks/gitleaks-action@v2           # committed secrets
              - uses: returntocorp/semgrep-action@v1        # SAST: injection, XSS sinks, raw SQL
                with: { config: p/owasp-top-ten }
      `),
      info(
        "الأدوات: **SAST** (Semgrep، CodeQL) بيقرا الكود. **SCA** (npm audit، Snyk، Dependabot) بيفحص الـ dependencies. **DAST** (OWASP ZAP، Burp) بيهاجم التطبيق وهو شغال. **Secret scanning** (gitleaks، GitHub push protection). محتاج الأربعة.",
        "Tools: **SAST** (Semgrep, CodeQL) reads code. **SCA** (npm audit, Snyk, Dependabot) checks dependencies. **DAST** (OWASP ZAP, Burp) attacks the running app. **Secret scanning** (gitleaks, GitHub push protection). You need all four.",
      ),
      p(
        "و **threat modeling** قبل ما تكتب كود (ده علاج A06 Insecure Design): ارسم الـ data flow، وحدد الـ trust boundaries، واسأل لكل حاجة بـ **STRIDE**: Spoofing، Tampering، Repudiation، Information disclosure، Denial of service، Elevation of privilege. ساعة واحدة في الـ design review بتوفر أسابيع بعدين.",
        "And **threat modeling** before writing code (the cure for A06 Insecure Design): draw the data flow, mark trust boundaries, and ask **STRIDE** questions of each element: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege. One hour in design review saves weeks later.",
      ),
      mistake(
        "الـ `catch (e) { return next() }` في auth middleware — لو حصل error في التحقق من الـ token الطلب يعدي. ده بالظبط \"Mishandling of Exceptional Conditions\": لازم **fail closed**.",
        "A `catch (e) { return next() }` in auth middleware — if token verification throws, the request passes. This is exactly \"Mishandling of Exceptional Conditions\": you must **fail closed**.",
      ),
      best(
        "اعمل security.txt (`/.well-known/security.txt`) وقناة لاستقبال تقارير الثغرات، وخطة incident response مكتوبة: مين يتصل بمين، إزاي تعمل revoke لكل الـ sessions، وإزاي تعمل rotate لكل الـ secrets في ساعة.",
        "Publish a security.txt (`/.well-known/security.txt`) and a vulnerability reporting channel, plus a written incident response plan: who calls whom, how to revoke all sessions, and how to rotate every secret within an hour.",
      ),
      tip(
        "ابدأ بـ OWASP ASVS (Application Security Verification Standard) Level 1 كـ checklist حقيقية للـ code review — الـ Top 10 للتوعية، والـ ASVS للتحقق.",
        "Use OWASP ASVS (Application Security Verification Standard) Level 1 as a real code-review checklist — the Top 10 is for awareness, ASVS is for verification.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه البند رقم 1 في OWASP Top 10 (2021 و 2025)؟', 'What is #1 in the OWASP Top 10 (2021 and 2025)?'),
      options: ['Injection', 'Broken Access Control', 'XSS', 'Cryptographic Failures'],
      answer: 1,
      explanation: t('الـ IDOR والـ missing authz checks هما الأكثر انتشاراً.', 'IDOR and missing authz checks are the most prevalent.'),
      difficulty: 'beginner',
    },
    {
      q: t('`/api/v1/users` القديم لسه شغال ومن غير rate limit. ده أي بند في API Top 10؟', 'The old `/api/v1/users` is still live without rate limits. Which API Top 10 item?'),
      options: ['API1 BOLA', 'API9 Improper Inventory Management', 'API7 SSRF', 'API2'],
      answer: 1,
      explanation: t('الـ endpoints المنسية مش بتاخد نفس الـ patches.', 'Forgotten endpoints miss the same patches.'),
      difficulty: 'intermediate',
    },
    {
      q: t('auth middleware بيعمل `next()` لو التحقق رمى exception. ده...', 'An auth middleware calls `next()` when verification throws. This is...'),
      options: [t('fail open — ثغرة', 'Failing open — a vulnerability'), t('graceful degradation مقبول', 'Acceptable graceful degradation'), t('performance optimization', 'A performance optimization'), t('آمن لو في logging', 'Safe if logged')],
      answer: 0,
      explanation: t('الـ security controls لازم fail closed.', 'Security controls must fail closed.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أي أداة بتلاقي CVEs في الـ dependencies؟', 'Which tool type finds CVEs in dependencies?'),
      options: ['DAST', 'SCA', 'WAF', 'CSP'],
      answer: 1,
      explanation: t('Software Composition Analysis زي npm audit و Snyk و Dependabot.', 'Software Composition Analysis such as npm audit, Snyk and Dependabot.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Security review لـ endpoint', 'Security-review an endpoint'),
      difficulty: 'advanced',
      requirements: [
        t('لاقي كل المشاكل في الكود ده وصنفها حسب OWASP API Top 10، واكتب النسخة المصلحة:', 'Find every issue in this code, classify each by the OWASP API Top 10, and write the fixed version:'),
        t('الكود: `app.put("/api/users/:id", async (req,res)=>{ try { const u = await db.user.update({where:{id:req.params.id}, data:req.body}); res.json(u) } catch(e){ res.status(500).json({error:e.message, stack:e.stack}) } })`', '`app.put("/api/users/:id", async (req,res)=>{ try { const u = await db.user.update({where:{id:req.params.id}, data:req.body}); res.json(u) } catch(e){ res.status(500).json({error:e.message, stack:e.stack}) } })`'),
      ],
      hints: [t('فيه على الأقل 5 مشاكل: authn و authz و mass assignment و data exposure و error leakage.', 'There are at least 5 issues: authn, authz, mass assignment, data exposure and error leakage.')],
      solution: {
        lang: 'typescript',
        code: `// Issues: no authentication (API2), no ownership check (API1),
// mass assignment of any column incl. role (API3), full row returned incl. password_hash (API3),
// stack trace + DB error leaked (A10:2025 / API8), no body size or rate limit (API4).

const UpdateUser = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  bio: z.string().max(500).optional(),
}).strict();

app.put('/api/users/:id',
  requireAuth,
  rateLimit({ name: 'profile', capacity: 10, perSecond: 0.2, key: (r) => r.auth.userId }),
  async (req, res, next) => {
    try {
      if (req.params.id !== req.auth.userId && !req.auth.perms.has('users.manage'))
        return res.status(404).end();
      const data = UpdateUser.parse(req.body);
      const u = await db.user.update({ where: { id: req.params.id }, data });
      await audit.log('user.updated', { actor: req.auth.userId, target: u.id, fields: Object.keys(data) });
      res.json({ id: u.id, name: u.name, bio: u.bio });
    } catch (err) {
      next(err);   // central handler logs details and returns a generic problem+json
    }
  });`,
      },
      explanation: t('كل سطر في الإصلاح بيقفل بند من الـ API Top 10، والـ errors بتروح للـ central handler.', 'Each line of the fix closes an API Top 10 item, and errors go to the central handler.'),
    },
  ],
  interview: [
    {
      q: t('لو هتعمل security review سريع لـ REST API، هتبص على إيه الأول؟', 'Doing a quick security review of a REST API, what do you check first?'),
      a: t(
        "بالترتيب حسب الخطورة: (1) Object-level authz على كل endpoint فيه id (BOLA). (2) Function-level authz على الـ admin routes. (3) الـ authentication: JWT validation (alg، aud، exp)، الـ session cookies flags. (4) Mass assignment والـ response DTOs. (5) Injection: أي raw SQL أو shell. (6) Limits: pagination، body size، rate limits. (7) CORS والـ error handling. (8) الـ dependencies والـ secrets في الـ repo.",
        "In order of severity: (1) Object-level authz on every endpoint with an id (BOLA). (2) Function-level authz on admin routes. (3) Authentication: JWT validation (alg, aud, exp), session cookie flags. (4) Mass assignment and response DTOs. (5) Injection: any raw SQL or shell. (6) Limits: pagination, body size, rate limits. (7) CORS and error handling. (8) Dependencies and secrets in the repo.",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
    {
      q: t('إيه هو الـ supply chain attack وإزاي تحمي نفسك؟', 'What is a supply chain attack and how do you defend against it?'),
      a: t(
        "المهاجم بيخترق حاجة انت بتثق فيها بدل ما يخترقك مباشرة: npm package (event-stream، الـ `xz` backdoor)، GitHub Action، أو build server. الحماية: lockfiles و `npm ci`، مراجعة الـ dependencies الجديدة، pin للـ actions بالـ SHA، SCA و SBOM، تقليل الـ dependencies، provenance/signatures (npm provenance، Sigstore)، و least privilege للـ CI tokens.",
        "The attacker compromises something you trust instead of you directly: an npm package (event-stream, the `xz` backdoor), a GitHub Action, or a build server. Defences: lockfiles and `npm ci`, reviewing new dependencies, pinning actions by SHA, SCA and SBOMs, fewer dependencies, provenance/signatures (npm provenance, Sigstore), and least-privilege CI tokens.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['security-rbac-permissions', 'security-sql-injection', 'security-xss', 'security-csrf-cors', 'security-rate-limiting', 'security-file-uploads', 'api-design', 'testing'],
  realWorld: [
    t('Equifax (2017): مكون قديم (Apache Struts) مش متحدث سرّب بيانات 147 مليون شخص — A06.', 'Equifax (2017): an unpatched component (Apache Struts) leaked data on 147 million people — A06.'),
    t('الـ `xz-utils` backdoor (2024) اتكشف بالصدفة قبل ما يوصل لكل توزيعات Linux — supply chain.', 'The `xz-utils` backdoor (2024) was caught by chance before reaching every Linux distro — supply chain.'),
    t('Optus (2022): API endpoint من غير authentication سرّب بيانات ملايين العملاء.', 'Optus (2022): an unauthenticated API endpoint leaked millions of customer records.'),
  ],
};
export default lesson;
