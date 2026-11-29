import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'projects-task-manager',
    title: t('مشروع 3: تطبيق إدارة مهام Full-Stack', 'Project 3: Full-Stack Task Management App'),
    summary: t(
      'تطبيق مهام فيه workspaces وأعضاء: frontend بـ Angular أو React، backend بـ Node و Express (أو NestJS)، MongoDB، و authentication كامل.',
      'A task app with workspaces and members: Angular or React frontend, Node + Express (or NestJS) backend, MongoDB, and complete authentication.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: t('مشاريع Full-Stack', 'Full-Stack Projects'),
    prerequisites: ['projects-dashboard', 'node', 'express', 'mongodb'],
    objectives: [
      t('تصمم MongoDB schema مبني على access patterns', 'Design a MongoDB schema driven by access patterns'),
      t('تبني auth بـ access token قصير و refresh token في httpOnly cookie', 'Build auth with a short-lived access token and a refresh token in an httpOnly cookie'),
      t('تطبّق authorization على مستوى الـ workspace (مين يشوف إيه)', 'Enforce workspace-level authorization (who can see what)'),
      t('تنظّم الـ backend لطبقات routes / services / repositories وتعرف إمتى NestJS يبقى اختيار أحسن', 'Structure the backend into routes / services / repositories and know when NestJS is a better choice'),
    ],
    sections: [
      sec('requirements', t('المتطلبات', 'Requirements'), [
        ul(
          ['تسجيل ودخول وخروج، مع refresh للـ session', 'Register, login, logout, with session refresh'],
          ['Workspaces: المستخدم يعمل workspace ويعزم أعضاء بأدوار owner / member', 'Workspaces: users create a workspace and invite members as owner / member'],
          ['Tasks: title، description، status (todo/doing/done)، priority، due date، assignee', 'Tasks: title, description, status (todo/doing/done), priority, due date, assignee'],
          ['Kanban board بـ drag & drop لتغيير الـ status والترتيب', 'Kanban board with drag & drop to change status and order'],
          ['فلترة: "مهامي"، المتأخرة، حسب الأولوية + بحث نصي', 'Filters: "my tasks", overdue, by priority + text search'],
        ),
        table(
          [t('غير وظيفي', 'Non-functional'), t('الهدف', 'Target')],
          [t('الأمان', 'Security'), t('bcrypt/argon2، rate limit على login، مفيش tokens في localStorage', 'bcrypt/argon2, login rate limiting, no tokens in localStorage')],
          [t('العزل', 'Isolation'), t('مستخدم ما يقدرش يوصل لـ task في workspace مش عضو فيه', 'A user can never access a task in a workspace they do not belong to')],
          [t('الأداء', 'Performance'), t('list endpoint < 150ms لـ 10k task بـ indexes', 'List endpoint < 150ms for 10k tasks with indexes')],
          [t('الجودة', 'Quality'), t('integration tests للـ API', 'API integration tests')],
        ),
      ]),
      sec('architecture', t('الـ Architecture واختيار الـ backend', 'Architecture and backend choice'), [
        diagram(`
          flowchart LR
            SPA["SPA - Angular or React"] -->|"HTTPS JSON + cookie"| API["Node API - Express or NestJS"]
            API --> MW["Middleware: helmet, cors, rate limit, auth"]
            MW --> R["Routes / Controllers"]
            R --> S["Services - business rules"]
            S --> REPO["Repositories - Mongoose"]
            REPO --> DB[("MongoDB")]
        `),
        p(
          'الـ backend بيتقسم لطبقات: **routes/controllers** بتقرا الـ request وتعمل validation، **services** فيها قواعد البيزنس (مين يقدر يعدل task)، و**repositories** بتكلم الـ DB. الفصل ده بيخليك تختبر الـ services من غير HTTP.',
          'The backend is layered: **routes/controllers** read the request and validate, **services** hold business rules (who may edit a task), and **repositories** talk to the database. This separation lets you test services without HTTP.',
        ),
        table(
          [t('الاختيار', 'Option'), t('مناسب لما', 'Good when'), t('التكلفة', 'Cost')],
          ['Express', t('فريق صغير، API بسيط، عايز تفهم كل سطر', 'Small team, simple API, you want to understand every line'), t('أنت اللي بتفرض الـ structure', 'You must enforce structure yourself')],
          ['[[nestjs|NestJS]]', t('فريق بيكبر، modules كتير، محتاج DI و guards و pipes جاهزين', 'Growing team, many modules, need built-in DI, guards and pipes'), t('learning curve و decorators كتير', 'Learning curve and many decorators')],
        ),
        info(
          'نفس الطبقات بالظبط موجودة في NestJS: `Controller` ↔ route، `@Injectable() Service` ↔ service، والـ `AuthGuard` ↔ auth middleware، والـ `ValidationPipe` ↔ zod middleware. لو بنيت المشروع بـ Express صح، النقل لـ NestJS بيبقى سهل.',
          'The same layers exist in NestJS: `Controller` ↔ route, `@Injectable() Service` ↔ service, `AuthGuard` ↔ auth middleware, `ValidationPipe` ↔ zod middleware. If you build the Express version cleanly, moving to NestJS is straightforward.',
        ),
        code('text', `
          server/src/
          ├── app.ts                 # express app (no listen) → testable
          ├── server.ts              # listen + db connect + graceful shutdown
          ├── config/env.ts          # zod-validated env vars
          ├── middleware/ (auth.ts, error.ts, validate.ts)
          ├── modules/
          │   ├── auth/ (auth.routes.ts, auth.service.ts)
          │   ├── workspaces/ (...routes, ...service, workspace.model.ts)
          │   └── tasks/ (task.routes.ts, task.service.ts, task.model.ts, task.schema.ts)
          └── tests/
          client/src/ (core/auth, features/board, features/tasks, shared/ui)
        `, {
          notes: [[2, 'فصل الـ app عن الـ listen بيخلي supertest يشغله من غير port.', 'Separating the app from listen lets supertest run it without a port.']],
        }),
      ]),
      sec('db-design', t('تصميم الـ Database', 'Database design'), [
        p(
          'في MongoDB بنصمم حسب **access patterns** مش حسب الـ entities. أهم query: "هات tasks الـ workspace ده بالـ status والترتيب". عشان كده الـ task document فيه `workspaceId` مباشرة، والـ index مركّب.',
          'In MongoDB we design around **access patterns**, not entities. The hottest query is "get this workspace\'s tasks by status and order". So the task document holds `workspaceId` directly, with a compound index.',
        ),
        code('typescript', `
          // task.model.ts
          const taskSchema = new Schema({
            workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
            title:       { type: String, required: true, trim: true, maxlength: 200 },
            description: { type: String, maxlength: 5000 },
            status:      { type: String, enum: ['todo', 'doing', 'done'], default: 'todo' },
            priority:    { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
            position:    { type: Number, required: true },       // ordering inside a column
            assigneeId:  { type: Schema.Types.ObjectId, ref: 'User' },
            dueDate:     Date,
            createdBy:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
          }, { timestamps: true });

          taskSchema.index({ workspaceId: 1, status: 1, position: 1 });
          taskSchema.index({ workspaceId: 1, assigneeId: 1, dueDate: 1 });
          taskSchema.index({ title: 'text', description: 'text' });

          // workspace.model.ts — members embedded (bounded, read together)
          const workspaceSchema = new Schema({
            name: String,
            members: [{ userId: { type: Schema.Types.ObjectId, ref: 'User' }, role: { type: String, enum: ['owner', 'member'] } }],
          });
          workspaceSchema.index({ 'members.userId': 1 });
        `, {
          notes: [
            [8, 'الـ `position` رقم (float أو spaced integers) عشان نغير الترتيب بتعديل document واحد.', '`position` is a number (float or spaced integers) so reordering updates a single document.'],
            [14, 'الـ index ده بيخدم الـ Kanban board بالظبط: equality ثم sort.', 'This index serves the Kanban board exactly: equality fields, then sort.'],
            [15, 'ده لـ "مهامي المتأخرة".', 'This one serves "my overdue tasks".'],
            [21, 'الأعضاء embedded لأنهم عددهم محدود وبيتقروا مع الـ workspace دايمًا.', 'Members are embedded because they are bounded and always read with the workspace.'],
          ],
        }),
        tip(
          'ليه الـ tasks مش embedded جوه الـ workspace؟ لأنها unbounded (ممكن آلاف)، والـ document limit 16MB، وكمان كل تعديل task كان هيعمل lock وكتابة على document ضخم.',
          'Why are tasks not embedded in the workspace? They are unbounded (thousands), the document limit is 16MB, and every task edit would rewrite one huge document.',
        ),
      ]),
      sec('auth', t('الـ Authentication والـ Authorization', 'Authentication and authorization'), [
        diagram(`
          sequenceDiagram
            participant C as Client
            participant A as API
            C->>A: POST /auth/login {email, password}
            A-->>C: 200 {accessToken} + Set-Cookie refresh (httpOnly, Secure, SameSite=Strict, Path=/auth)
            C->>A: GET /tasks Authorization: Bearer access
            A-->>C: 200
            Note over C,A: access token expires after 15 min
            C->>A: GET /tasks -> 401
            C->>A: POST /auth/refresh (cookie sent automatically)
            A-->>C: 200 new accessToken + rotated refresh cookie
        `),
        code('typescript', `
          // middleware/auth.ts
          export const requireAuth: RequestHandler = (req, res, next) => {
            const header = req.headers.authorization ?? '';
            const token = header.startsWith('Bearer ') ? header.slice(7) : null;
            if (!token) return res.status(401).json({ error: 'Unauthenticated' });
            try {
              const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as { sub: string };
              req.userId = payload.sub;
              next();
            } catch {
              res.status(401).json({ error: 'Invalid or expired token' });
            }
          };

          // tasks/task.service.ts — authorization lives in the service
          export async function updateTask(userId: string, taskId: string, patch: TaskPatch) {
            const task = await Task.findById(taskId);
            if (!task) throw new NotFoundError('Task');
            const ws = await Workspace.exists({ _id: task.workspaceId, 'members.userId': userId });
            if (!ws) throw new NotFoundError('Task'); // 404, not 403: do not leak existence
            Object.assign(task, patch);
            return task.save();
          }
        `, {
          notes: [
            [7, 'حدد الـ algorithm صراحة عشان تمنع هجمات `alg: none` أو algorithm confusion.', 'Pin the algorithm explicitly to prevent `alg: none` or algorithm-confusion attacks.'],
            [19, 'كل operation بتتأكد من العضوية. ده بيمنع IDOR (تغيير الـ id في الـ URL).', 'Every operation checks membership. This prevents IDOR (changing an id in the URL).'],
            [20, 'بنرجع 404 بدل 403 عشان ما نكشفش إن الـ task موجودة.', 'Return 404 instead of 403 to avoid revealing that the task exists.'],
          ],
        }),
        warn(
          'ما تحطش الـ access token في `localStorage`: أي XSS يقدر يسرقه. خليه في memory، والـ refresh في httpOnly cookie. ولما الصفحة تعمل reload، اعمل `/auth/refresh` عشان تجيب access جديد.',
          'Do not store the access token in `localStorage`: any XSS can steal it. Keep it in memory and the refresh token in an httpOnly cookie. On page reload, call `/auth/refresh` to obtain a new access token.',
        ),
      ]),
      sec('implementation', t('خطوات التنفيذ والكود المهم', 'Implementation steps and key code'), [
        ol(
          ['جهّز الـ monorepo (`client/`، `server/`) و docker-compose لـ MongoDB.', 'Set up the monorepo (`client/`, `server/`) and docker-compose for MongoDB.'],
          ['ابني الـ auth الأول بالـ tests بتاعته، لأن كل حاجة بعده بتعتمد عليه.', 'Build auth first with its tests, since everything depends on it.'],
          ['الـ Workspaces مع فحص العضوية.', 'Workspaces + membership checks.'],
          ['Tasks CRUD + validation بـ zod + الفلاتر.', 'Tasks CRUD + zod validation + filters.'],
          ['الـ frontend: auth interceptor، ثم board، ثم drag & drop مع optimistic update.', 'Frontend: auth interceptor, then board, then drag & drop with optimistic updates.'],
          ['Error handling موحد + logging.', 'Unified error handling + logging.'],
        ),
        code('typescript', `
          // tasks/task.routes.ts
          const listQuery = z.object({
            status: z.enum(['todo', 'doing', 'done']).optional(),
            assignee: z.literal('me').optional(),
            q: z.string().max(100).optional(),
          });

          router.get('/workspaces/:wsId/tasks', requireAuth, validate({ query: listQuery }), async (req, res) => {
            await assertMember(req.userId, req.params.wsId);
            const { status, assignee, q } = req.query as z.infer<typeof listQuery>;
            const filter: FilterQuery<TaskDoc> = { workspaceId: req.params.wsId };
            if (status) filter.status = status;
            if (assignee === 'me') filter.assigneeId = req.userId;
            if (q) filter.$text = { $search: q };
            const tasks = await Task.find(filter).sort({ status: 1, position: 1 }).limit(500).lean();
            res.json({ data: tasks });
          });
        `, {
          notes: [
            ['2-6', 'الـ query string بيتعمله validation زي الـ body بالظبط. بيمنع NoSQL injection زي `?status[$ne]=x`.', 'The query string is validated just like the body, blocking NoSQL injection such as `?status[$ne]=x`.'],
            [15, 'الـ `lean()` بيرجع plain objects أسرع لما مش هتعمل save.', '`lean()` returns faster plain objects when you will not save.'],
          ],
        }),
        code('typescript', `
          // client: optimistic move on drag & drop (TanStack Query)
          const move = useMutation({
            mutationFn: (v: { id: string; status: Status; position: number }) => api.patchTask(v),
            onMutate: async (v) => {
              await qc.cancelQueries({ queryKey: ['tasks', wsId] });
              const prev = qc.getQueryData<Task[]>(['tasks', wsId]);
              qc.setQueryData<Task[]>(['tasks', wsId], (old = []) => old.map((t) => (t._id === v.id ? { ...t, ...v } : t)));
              return { prev };
            },
            onError: (_e, _v, ctx) => qc.setQueryData(['tasks', wsId], ctx?.prev),
            onSettled: () => qc.invalidateQueries({ queryKey: ['tasks', wsId] }),
          });
        `, {
          notes: [
            [7, 'الـ UI بيتحدث فورًا قبل رد السيرفر.', 'The UI updates immediately, before the server responds.'],
            [10, 'لو فشل، نرجع الـ snapshot القديم.', 'On failure, roll back to the snapshot.'],
          ],
        }),
        mistake(
          'غلطة: إنك تعمل authorization في الـ frontend بس (تخفي زرار Delete). الـ frontend للـ UX بس؛ أي حد يقدر يبعت request بـ curl. القرار الحقيقي في الـ backend.',
          'Mistake: enforcing authorization only in the frontend (hiding the Delete button). The frontend is UX only; anyone can send a request with curl. The real decision lives in the backend.',
        ),
      ]),
      sec('testing-deploy', t('الاختبار والـ Deployment', 'Testing and deployment'), [
        code('typescript', `
          // tests/tasks.test.ts — Vitest + supertest + mongodb-memory-server
          it('does not leak tasks across workspaces', async () => {
            const alice = await signup('alice@x.io');
            const bob = await signup('bob@x.io');
            const ws = await createWorkspace(alice.token, 'Alice WS');
            const task = await createTask(alice.token, ws._id, { title: 'Secret' });

            const res = await request(app)
              .patch(\`/tasks/\${task._id}\`)
              .set('Authorization', \`Bearer \${bob.token}\`)
              .send({ title: 'hacked' });

            expect(res.status).toBe(404);
          });
        `, {
          notes: [[2, 'أهم test في المشروع: بيثبت إن العزل بين الـ workspaces شغال.', 'The most important test: it proves cross-workspace isolation.']],
        }),
        ul(
          ['Backend: Docker image، على Render / Fly.io / ECS، مع health check على `/healthz`', 'Backend: a Docker image on Render / Fly.io / ECS with a `/healthz` health check'],
          ['DB: MongoDB Atlas مع IP allowlist ومستخدم بصلاحيات محدودة', 'DB: MongoDB Atlas with an IP allowlist and a least-privilege user'],
          ['Frontend: static hosting، والأفضل على نفس الـ domain (`app.x.com` و `api.x.com`) عشان cookies الـ SameSite', 'Frontend: static hosting, ideally on the same site (`app.x.com`, `api.x.com`) for SameSite cookies'],
          ['CI: lint + typecheck + tests على كل PR', 'CI: lint + typecheck + tests on every PR'],
        ),
        best(
          'اعمل graceful shutdown: على `SIGTERM` وقّف استقبال connections جديدة، خلّص الـ requests الحالية، واقفل اتصال Mongo. ده بيمنع أخطاء وقت الـ deploy.',
          'Implement graceful shutdown: on `SIGTERM` stop accepting connections, finish in-flight requests and close the Mongo connection. This prevents errors during deploys.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه الـ tasks في collection منفصلة مش embedded في الـ workspace؟', 'Why are tasks a separate collection instead of embedded in the workspace?'),
        options: [t('عشان MongoDB ما بيدعمش arrays', 'MongoDB does not support arrays'), t('لأنها unbounded وبتتعدل كتير بشكل مستقل', 'They are unbounded and updated independently and often'), t('عشان الـ joins أسرع', 'Joins are faster'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('Embed للحاجات المحدودة اللي بتتقري مع الأب؛ reference للحاجات اللي بتكبر من غير حد.', 'Embed bounded data read with its parent; reference data that grows without limit.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه هو IDOR وإزاي منعناه؟', 'What is IDOR and how did we prevent it?'),
        options: [t('هجوم CSS', 'A CSS attack'), t('الوصول لـ resource بتغيير الـ id؛ منعناه بفحص العضوية في كل operation', 'Accessing a resource by changing its id; prevented by checking membership on every operation'), t('مشكلة في الـ indexes', 'An index problem'), t('نوع من الـ caching', 'A kind of caching')],
        answer: 1,
        explanation: t('الـ authentication لوحده مش كفاية؛ لازم authorization على كل resource.', 'Authentication alone is not enough; authorization is required for each resource.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فين أأمن مكان للـ refresh token في الـ browser؟', 'Where is the safest place for the refresh token in the browser?'),
        options: [t('localStorage', 'localStorage'), t('sessionStorage', 'sessionStorage'), t('httpOnly Secure SameSite cookie', 'httpOnly Secure SameSite cookie'), t('في الـ URL', 'In the URL')],
        answer: 2,
        explanation: t('الـ JavaScript ما يقدرش يقرا httpOnly cookie، فالـ XSS ما يسرقوش.', 'JavaScript cannot read an httpOnly cookie, so XSS cannot steal it.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ضيف activity log', 'Add an activity log'),
        difficulty: 'intermediate',
        requirements: [
          t('سجّل كل تغيير على task (مين، إمتى، إيه اللي اتغير)', 'Record every task change (who, when, what changed)'),
          t('endpoint يرجع آخر 50 activity للـ workspace', 'An endpoint returning the latest 50 activities for a workspace'),
          t('ما تعطلش الـ request الأصلي لو التسجيل فشل', 'Do not fail the original request if logging fails'),
        ],
        hints: [t('collection منفصلة `activities` مع index على `{ workspaceId: 1, createdAt: -1 }`', 'A separate `activities` collection with an index on `{ workspaceId: 1, createdAt: -1 }`')],
        solution: {
          lang: 'typescript',
          code: `const activitySchema = new Schema({
  workspaceId: { type: Schema.Types.ObjectId, index: true },
  taskId: Schema.Types.ObjectId,
  actorId: Schema.Types.ObjectId,
  changes: [{ field: String, from: Schema.Types.Mixed, to: Schema.Types.Mixed }],
}, { timestamps: { createdAt: true, updatedAt: false } });
activitySchema.index({ workspaceId: 1, createdAt: -1 });

function diff(before: Record<string, unknown>, patch: Record<string, unknown>) {
  return Object.keys(patch).filter((k) => before[k] !== patch[k]).map((k) => ({ field: k, from: before[k], to: patch[k] }));
}

// inside updateTask, after save:
Activity.create({ workspaceId: task.workspaceId, taskId: task._id, actorId: userId, changes: diff(before, patch) })
  .catch((err) => logger.warn({ err }, 'activity log failed'));`,
        },
        explanation: t('الـ log append-only في collection منفصلة، والكتابة fire-and-forget مع logging للخطأ. في نظام أكبر هتحطها في queue.', 'The log is append-only in its own collection, written fire-and-forget with error logging. In a larger system you would push it to a queue.'),
      },
    ],
    interview: [
      {
        q: t('ليه اخترت MongoDB للمشروع ده؟ وإمتى كنت هتختار PostgreSQL؟', 'Why MongoDB for this project, and when would you choose PostgreSQL?'),
        a: t('الـ tasks شكلها مرن (custom fields ممكن تتضاف)، والـ access patterns واضحة ومتمركزة حول الـ workspace. لو عندي reporting معقد وعلاقات many-to-many كتير ومحتاج transactions عبر entities كتير، PostgreSQL أنسب.', 'Tasks have a flexible shape (custom fields may be added) and access patterns are clear and workspace-centric. With complex reporting, many many-to-many relations and multi-entity transactions, PostgreSQL fits better.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('إمتى تنقل من Express لـ NestJS؟', 'When would you move from Express to NestJS?'),
        a: t('لما الفريق يكبر وكل واحد يبدأ يبني structure مختلف، أو لما أحتاج DI و modules و guards و interceptors بشكل موحد. NestJS بيفرض conventions بتسهّل الـ onboarding. لو الـ API صغير وفريق واحد، Express كفاية.', 'When the team grows and everyone invents a different structure, or when I need DI, modules, guards and interceptors uniformly. NestJS enforces conventions that ease onboarding. For a small API and a single team, Express is enough.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي Nest بيستخدمه تحت الغطا؟', 'What does Nest use under the hood?')],
      },
    ],
    related: ['projects-dashboard', 'projects-ecommerce', 'express', 'nestjs', 'mongodb', 'security'],
    realWorld: [
      t('Trello و Jira و Asana كلهم مبنيين على نفس الأفكار: workspaces، عزل الـ tenants، ordering، و optimistic UI.', 'Trello, Jira and Asana rely on the same ideas: workspaces, tenant isolation, ordering and optimistic UI.'),
      t('أي SaaS multi-tenant محتاج نفس فحص العضوية في كل request.', 'Every multi-tenant SaaS needs the same membership check on every request.'),
    ],
  },
];
export default lessons;
