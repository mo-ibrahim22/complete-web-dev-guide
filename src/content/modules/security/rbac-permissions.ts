import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-rbac-permissions',
  title: t('الـ RBAC والـ Permissions والـ Object-Level Authorization', 'RBAC, Permissions and Object-Level Authorization'),
  summary: t(
    'تصميم الـ authorization صح: roles و permissions و ownership، الفرق بين RBAC و ABAC و ReBAC، الـ IDOR/BOLA، والتطبيق في Express و Laravel Policies و Angular/React guards.',
    'Designing authorization properly: roles, permissions and ownership, RBAC vs ABAC vs ReBAC, IDOR/BOLA, and implementation in Express, Laravel Policies and Angular/React guards.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الـ Authorization والـ Identity', 'Authorization and Identity'),
  prerequisites: ['security-authn-vs-authz'],
  objectives: [
    t('تصمم schema للـ roles والـ permissions', 'Design a roles and permissions schema'),
    t('تفرق بين function-level و object-level authorization', 'Distinguish function-level from object-level authorization'),
    t('تكتشف وتصلح الـ IDOR (BOLA)', 'Detect and fix IDOR (BOLA)'),
    t('تختار بين RBAC و ABAC و ReBAC', 'Choose between RBAC, ABAC and ReBAC'),
    t('تطبق الـ authorization في Express و Laravel وتعرف حدود الـ frontend guards', 'Apply authorization in Express and Laravel and know the limits of frontend guards'),
  ],
  sections: [
    sec('levels', t('مستويين من الـ authorization', 'Two levels of authorization'), [
      p(
        "بص، بعد ما عرفنا مين اليوزر ([[security-authn-vs-authz]])، لازم نجاوب سؤالين مختلفين: (1) **Function-level**: هل اليوزر ده مسموحله يعمل *النوع ده* من العمليات؟ (\"هل يقدر يمسح فواتير؟\"). (2) **Object-level**: هل مسموحله يعملها على *الـ object ده بالذات*؟ (\"هل الفاتورة 1234 بتاعته أو بتاعة الـ company بتاعته؟\"). أغلب الـ breaches الحقيقية في الـ APIs بتيجي من نسيان التاني.",
        "Once we know who the user is ([[security-authn-vs-authz]]), we must answer two different questions: (1) **Function-level**: may this user perform *this kind* of operation? (\"can they delete invoices?\"). (2) **Object-level**: may they do it on *this specific object*? (\"does invoice 1234 belong to them or their company?\"). Most real API breaches come from forgetting the second.",
      ),
      table(
        [t('الموديل', 'Model'), t('القرار مبني على', 'Decision based on'), t('مثال', 'Example'), t('امتى', 'When')],
        ['RBAC', t('الـ role بتاع اليوزر', 'The user\'s role'), t('admin, editor, viewer', 'admin, editor, viewer'), t('أغلب التطبيقات، بداية كويسة', 'Most apps; a good start')],
        ['ABAC', t('attributes لليوزر والـ resource والـ context', 'Attributes of user, resource and context'), t('"مدير القسم يوافق على مصاريف قسمه لحد 10,000 جنيه في ساعات العمل"', '"A department manager may approve their department\'s expenses up to 10,000 EGP during business hours"'), t('قواعد بيزنس معقدة', 'Complex business rules')],
        ['ReBAC', t('العلاقات في graph', 'Relationships in a graph'), t('"اللي ليه access على الـ folder يشوف الـ documents اللي جواه"', '"Anyone with access to a folder can view the documents inside"'), t('Google Drive، sharing متداخل', 'Google Drive-style nested sharing')],
      ),
    ]),
    sec('schema', t('تصميم الـ Schema', 'Schema design'), [
      p(
        "الغلطة الأولى إنك تكتب `if (user.role === 'admin')` في كل حتة. لما البيزنس يطلب role جديد \"support\" يقدر يشوف الطلبات بس، هتدور على 80 if. الأحسن: الكود بيسأل عن **permission** (`orders.refund`)، والـ roles مجرد مجموعات من الـ permissions متخزنة في الـ DB.",
        "The first mistake is writing `if (user.role === 'admin')` everywhere. When the business asks for a new \"support\" role that can only view orders, you hunt down 80 ifs. Better: code checks a **permission** (`orders.refund`), and roles are just bundles of permissions stored in the DB.",
      ),
      diagram(`
        erDiagram
          USERS ||--o{ MEMBERSHIPS : has
          ORGANIZATIONS ||--o{ MEMBERSHIPS : has
          ROLES ||--o{ MEMBERSHIPS : assigned
          ROLES ||--o{ ROLE_PERMISSIONS : grants
          PERMISSIONS ||--o{ ROLE_PERMISSIONS : in
          MEMBERSHIPS {
            bigint user_id
            bigint organization_id
            bigint role_id
          }
          PERMISSIONS {
            text name "orders.refund"
          }
      `, t('الـ role مربوط بالـ membership في organization معينة، مش باليوزر globally — ده مهم في الـ multi-tenant SaaS.', 'The role belongs to a membership in a specific organization, not to the user globally — essential in multi-tenant SaaS.')),
      code('sql', `
        -- Effective permissions for user 42 in organization 7
        SELECT DISTINCT p.name
        FROM memberships m
        JOIN role_permissions rp ON rp.role_id = m.role_id
        JOIN permissions p       ON p.id = rp.permission_id
        WHERE m.user_id = 42 AND m.organization_id = 7;
      `, { output: 'orders.view\norders.refund\ncustomers.view' }),
      tip(
        "اعمل cache للـ permissions بتاعة اليوزر في الـ session أو Redis لمدة قصيرة، وامسح الـ cache لما الـ role يتغير. ماتحطهاش كلها جوه JWT طويل العمر — لو شلت صلاحية من حد، هيفضل معاه لحد ما الـ token يخلص.",
        "Cache a user's permissions in the session or Redis briefly and invalidate on role changes. Do not embed them all in a long-lived JWT — a revoked permission would persist until the token expires.",
      ),
    ]),
    sec('idor', t('الـ IDOR / BOLA: أخطر ثغرة في الـ APIs', 'IDOR / BOLA: the top API vulnerability'), [
      p(
        "الـ **IDOR** (Insecure Direct Object Reference)، واسمها في OWASP API Top 10 **BOLA** (Broken Object Level Authorization، رقم 1). السيناريو: `GET /api/invoices/1234` شغال. اليوزر يغير الرقم لـ 1235 ويشوف فاتورة شركة تانية. الـ endpoint عمل authentication بس، ونسي يسأل \"الفاتورة دي بتاعة مين؟\".",
        "**IDOR** (Insecure Direct Object Reference), called **BOLA** (Broken Object Level Authorization, #1) in the OWASP API Top 10. Scenario: `GET /api/invoices/1234` works. The user changes it to 1235 and sees another company's invoice. The endpoint authenticated the user but never asked \"who owns this invoice?\".",
      ),
      code('typescript', `
        // ❌ Vulnerable: any logged-in user can read any invoice
        app.get('/api/invoices/:id', requireAuth, async (req, res) => {
          const invoice = await db.invoice.findUnique({ where: { id: req.params.id } });
          res.json(invoice);
        });

        // ✅ Scope every query by the tenant, and return 404 for "not yours"
        app.get('/api/invoices/:id', requireAuth, can('invoices.view'), async (req, res) => {
          const invoice = await db.invoice.findFirst({
            where: { id: req.params.id, organizationId: req.auth.orgId },
          });
          if (!invoice) return res.status(404).json({ title: 'Not Found' });
          res.json(invoice);
        });
      `, {
        notes: [
          [10, 'الشرط على الـ `organizationId` جوه الـ query نفسها، مش check بعدها ممكن يتنسي.', 'The `organizationId` condition is inside the query itself, not a separate check that can be forgotten.'],
          [12, '404 بدل 403 عشان مانأكدش إن الـ id ده موجود أصلاً.', '404 instead of 403 so we do not confirm the id exists at all.'],
        ],
      }),
      warn(
        "الـ UUIDs بدل الأرقام المتسلسلة بتصعّب التخمين، لكنها **مش** authorization. الـ ids بتتسرب في URLs و emails و logs. لازم الـ ownership check برضه.",
        "UUIDs instead of sequential ids make guessing harder, but they are **not** authorization. Ids leak through URLs, emails and logs. You still need the ownership check.",
      ),
      ul(
        ["**Mass assignment** (BOPLA): `PATCH /users/me` بـ body فيه `{\"role\":\"admin\"}`. استخدم allow-list للـ fields (DTO / `$fillable` / Zod schema).", "**Mass assignment** (BOPLA): `PATCH /users/me` with a body containing `{\"role\":\"admin\"}`. Use an allow-list of fields (DTO / `$fillable` / Zod schema)."],
        ["**Excessive data exposure**: رجّع DTO فيه الـ fields المسموحة بس، مش الـ row كله بالـ `password_hash`.", "**Excessive data exposure**: return a DTO with permitted fields only, not the whole row including `password_hash`."],
      ),
    ]),
    sec('express', t('في Express / Node', 'In Express / Node'), [
      code('typescript', `
        type Perm = 'invoices.view' | 'invoices.refund' | 'users.manage';

        export const can = (perm: Perm) => async (req, res, next) => {
          const perms = await permissionsFor(req.auth.userId, req.auth.orgId);   // cached
          if (!perms.has(perm)) return res.status(403).json({ title: 'Forbidden', detail: \`Missing \${perm}\` });
          next();
        };

        // Object-level rule kept next to the domain, reusable from HTTP, jobs and GraphQL
        export const invoicePolicy = {
          refund(user: AuthUser, inv: Invoice) {
            return user.orgId === inv.organizationId
              && user.perms.has('invoices.refund')
              && inv.status === 'paid'
              && (inv.total <= 10_000 || user.perms.has('invoices.refund.large'));
          },
        };

        app.post('/api/invoices/:id/refund', requireAuth, can('invoices.refund'), async (req, res) => {
          const inv = await invoices.get(req.params.id, req.auth.orgId);
          if (!inv) return res.status(404).end();
          if (!invoicePolicy.refund(req.user, inv)) return res.status(403).end();
          res.json(await invoices.refund(inv, req.auth.userId));
        });
      `, {
        notes: [
          [1, 'الـ union type بيمنع typos زي `invoice.veiw`.', 'The union type prevents typos such as `invoice.veiw`.'],
          [14, 'ده جزء ABAC: القرار بيعتمد على attributes للـ resource (الحالة والمبلغ).', 'This is the ABAC part: the decision depends on resource attributes (status and amount).'],
        ],
      }),
    ]),
    sec('laravel', t('في Laravel: Gates و Policies', 'In Laravel: Gates and Policies'), [
      code('php', `
        // app/Policies/InvoicePolicy.php  (auto-discovered for App\\Models\\Invoice)
        class InvoicePolicy
        {
            public function before(User $user): ?bool
            {
                return $user->isSuperAdmin() ? true : null;   // null = continue to the method
            }

            public function view(User $user, Invoice $invoice): bool
            {
                return $user->current_organization_id === $invoice->organization_id;
            }

            public function refund(User $user, Invoice $invoice): Response
            {
                if ($invoice->status !== 'paid') {
                    return Response::deny('Only paid invoices can be refunded.');
                }
                return $user->hasPermission('invoices.refund') && $this->view($user, $invoice)
                    ? Response::allow()
                    : Response::denyAsNotFound();
            }
        }

        // Controller
        public function refund(Invoice $invoice)
        {
            Gate::authorize('refund', $invoice);     // throws 403/404 automatically
            return new InvoiceResource($this->billing->refund($invoice));
        }

        // Route-level
        Route::get('/invoices/{invoice}', [InvoiceController::class, 'show'])->can('view', 'invoice');
      `, {
        notes: [
          [6, 'الـ `before` بيرجع `null` عشان يكمل للـ method. لو رجع `false` هيرفض كل حاجة.', '`before` returns `null` to fall through to the method. Returning `false` would deny everything.'],
          [22, '`denyAsNotFound()` بيرجع 404 بدل 403، زي ما شرحنا في الـ IDOR.', '`denyAsNotFound()` returns 404 instead of 403, as explained for IDOR.'],
          [29, '`Gate::authorize` (Laravel 11+) بديل `$this->authorize` من غير الـ trait.', '`Gate::authorize` (Laravel 11+) replaces `$this->authorize` without needing the trait.'],
        ],
      }),
      tip(
        "للـ roles/permissions في Laravel، package `spatie/laravel-permission` هو الـ standard: `$user->givePermissionTo('invoices.refund')`، `$user->can('invoices.refund')`، ومعاه teams للـ multi-tenancy.",
        "For roles/permissions in Laravel, `spatie/laravel-permission` is the standard: `$user->givePermissionTo('invoices.refund')`, `$user->can('invoices.refund')`, with teams support for multi-tenancy.",
      ),
    ]),
    sec('frontend', t('الـ Frontend Guards: UX مش security', 'Frontend guards: UX, not security'), [
      p(
        "الـ Angular `CanActivateFn` أو `<ProtectedRoute>` في React بيخفوا زراير وصفحات عشان التجربة تبقى نضيفة، لكن أي حد يقدر يفتح DevTools ويبعت الـ request بنفسه. **كل قرار authorization لازم يتكرر على السيرفر.** الـ frontend بياخد الـ permissions من endpoint زي `/api/me` ويستخدمها للعرض بس.",
        "An Angular `CanActivateFn` or a React `<ProtectedRoute>` hides buttons and pages for a clean experience, but anyone can open DevTools and send the request themselves. **Every authorization decision must be repeated on the server.** The frontend fetches permissions from an endpoint like `/api/me` and uses them for display only.",
      ),
      code('typescript', `
        // Angular 17+: functional guard driven by permissions from the API
        export const canRefund: CanActivateFn = () => {
          const auth = inject(AuthStore);
          return auth.permissions().includes('invoices.refund') || inject(Router).parseUrl('/forbidden');
        };

        // React: hide the button, the API still enforces it
        function RefundButton({ invoice }: { invoice: Invoice }) {
          const { can } = usePermissions();
          if (!can('invoices.refund') || invoice.status !== 'paid') return null;
          return <button onClick={() => refund(invoice.id)}>Refund</button>;
        }
      `),
      mistake(
        "تعتمد على `isAdmin: true` جاية من الـ client في الـ request body أو في claim مش موقّع. أي input من الـ client ممكن يتعدل.",
        "Trusting `isAdmin: true` sent by the client in the request body or in an unsigned claim. Every client input can be tampered with.",
      ),
      best(
        "Deny by default: أي endpoint جديد يبقى مقفول لحد ما تحدد الـ permission بتاعته. واكتب tests لكل policy: \"يوزر من organization تانية ياخد 404\" (شوف [[testing]]).",
        "Deny by default: every new endpoint is closed until you assign its permission. And write tests for every policy: \"a user from another organization gets 404\" (see [[testing]]).",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`GET /orders/77` بيرجع order بتاع يوزر تاني. ده اسمه إيه؟', '`GET /orders/77` returns another user\'s order. What is this called?'),
      options: ['XSS', 'CSRF', 'IDOR / BOLA', 'SQL Injection'],
      answer: 2,
      explanation: t('الـ authentication شغال لكن مفيش object-level check.', 'Authentication works but there is no object-level check.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه الأفضل الكود يسأل عن permission مش role؟', 'Why should code check permissions rather than roles?'),
      options: [
        t('أسرع في الـ DB', 'It is faster in the DB'),
        t('عشان تضيف أو تعدل roles من غير ما تغير الكود', 'So roles can be added or changed without code changes'),
        t('عشان الـ JWT يبقى أصغر', 'To keep the JWT smaller'),
        t('مفيش فرق', 'No difference'),
      ],
      answer: 1,
      explanation: t('الـ role مجرد bundle؛ الكود يعرف العمليات بس.', 'A role is just a bundle; code only knows operations.'),
      difficulty: 'intermediate',
    },
    {
      q: t('حطيت guard في Angular يمنع صفحة الـ admin. ده كفاية؟', 'You added an Angular guard blocking the admin page. Is that enough?'),
      options: [t('أيوه', 'Yes'), t('لأ، لازم الـ API نفسها تتحقق', 'No, the API itself must enforce it'), t('أيوه لو الـ app فيه SSR', 'Yes if the app uses SSR'), t('أيوه لو الـ route lazy', 'Yes if the route is lazy')],
      answer: 1,
      explanation: t('الـ frontend تحت سيطرة اليوزر بالكامل.', 'The frontend is fully under the user\'s control.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صلّح endpoint فيه BOLA و mass assignment', 'Fix an endpoint with BOLA and mass assignment'),
      difficulty: 'intermediate',
      requirements: [
        t('الـ endpoint: `PATCH /api/projects/:id` بيعمل `db.project.update({ where: { id }, data: req.body })`.', 'The endpoint: `PATCH /api/projects/:id` does `db.project.update({ where: { id }, data: req.body })`.'),
        t('خليه يعدل بس projects الـ organization بتاعة اليوزر.', 'Restrict it to projects in the user\'s organization.'),
        t('اسمح بتعديل `name` و `description` بس.', 'Allow only `name` and `description` to change.'),
      ],
      hints: [t('Zod `.strict()` بيرفض أي key زيادة.', 'Zod `.strict()` rejects unknown keys.')],
      solution: {
        lang: 'typescript',
        code: `import { z } from 'zod';
const UpdateProject = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).optional(),
}).strict();

app.patch('/api/projects/:id', requireAuth, can('projects.edit'), async (req, res) => {
  const parsed = UpdateProject.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ errors: parsed.error.flatten() });
  const result = await db.project.updateMany({
    where: { id: req.params.id, organizationId: req.auth.orgId },
    data: parsed.data,
  });
  if (result.count === 0) return res.status(404).end();
  res.json(await db.project.findUnique({ where: { id: req.params.id }, select: { id: true, name: true, description: true } }));
});`,
      },
      explanation: t('الـ `updateMany` بشرط الـ organization بيعمل الـ ownership check والـ update في query واحدة، والـ schema بيقفل الـ fields.', '`updateMany` with the organization condition combines the ownership check and update in one query, and the schema locks down the fields.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تمنع IDOR في API كبيرة فيها 200 endpoint؟', 'How do you prevent IDOR across a large API with 200 endpoints?'),
      a: t(
        "مش بالاعتماد على إن كل developer يفتكر. (1) Repository/ORM layer بيعمل tenant scoping تلقائي (Laravel global scope، Prisma extension، أو Postgres Row-Level Security). (2) Policies مركزية لكل model. (3) Deny by default. (4) Integration tests أوتوماتيك: لكل endpoint بـ `:id`، يوزر من tenant تاني لازم ياخد 404. (5) Code review checklist و DAST.",
        "Not by relying on each developer remembering. (1) A repository/ORM layer that scopes by tenant automatically (Laravel global scopes, a Prisma extension, or Postgres Row-Level Security). (2) Central policies per model. (3) Deny by default. (4) Automated integration tests: for every endpoint with `:id`, a user from another tenant must get 404. (5) Code review checklists and DAST.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('RBAC ولا ABAC؟', 'RBAC or ABAC?'),
      a: t(
        "ابدأ بـ RBAC (roles → permissions) لأنه بسيط ومفهوم للـ admins. لما القواعد تعتمد على خصائص الـ resource أو الـ context (المبلغ، القسم، الوقت، الحالة) ضيف checks ABAC جوه الـ policies. لو في sharing متداخل (folders، teams) فكر في ReBAC زي OpenFGA/SpiceDB المبني على Google Zanzibar.",
        "Start with RBAC (roles → permissions) because it is simple and admins understand it. When rules depend on resource or context attributes (amount, department, time, status), add ABAC checks inside policies. For nested sharing (folders, teams) consider ReBAC such as OpenFGA/SpiceDB, based on Google Zanzibar.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['security-authn-vs-authz', 'security-jwt', 'security-oauth2-pkce', 'security-owasp-top10', 'laravel', 'angular', 'react'],
  realWorld: [
    t('ثغرات BOLA في APIs بتاعة شركات اتصالات وبنوك سربت بيانات ملايين عملاء بمجرد تغيير رقم في الـ URL.', 'BOLA flaws in telecom and banking APIs have leaked millions of customer records by simply changing a number in the URL.'),
    t('الـ GitHub عنده roles على مستوى org و team و repo — مثال حي على RBAC متداخل.', 'GitHub has roles at org, team and repo level — a live example of layered RBAC.'),
    t('Google Drive بيستخدم Zanzibar (ReBAC) لكل قرارات الـ sharing.', 'Google Drive uses Zanzibar (ReBAC) for all sharing decisions.'),
  ],
};
export default lesson;
