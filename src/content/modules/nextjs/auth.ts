import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 11. nextjs-authentication
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-authentication',
    title: t('الـ Authentication والـ Authorization في Next.js', 'Authentication and Authorization in Next.js'),
    summary: t(
      'إزاي تبني login بـ Server Actions، وتخزن الـ session في cookie آمنة (stateless JWT أو database session)، وتعمل Data Access Layer بيتحقق من المستخدم جنب الداتا، وإمتى تستخدم Auth.js أو Better Auth.',
      'How to build login with Server Actions, store the session in a secure cookie (stateless JWT or database session), build a Data Access Layer that verifies the user next to the data, and when to use Auth.js or Better Auth.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group: t('الإنتاج', 'Production'),
    prerequisites: ['nextjs-server-actions', 'nextjs-route-handlers-proxy'],
    objectives: [
      t('تفرق بين authentication و session management و authorization', 'Distinguish authentication, session management and authorization'),
      t('تعمل signup/login بـ Server Action و `useActionState` مع validation', 'Implement signup/login with a Server Action and `useActionState` with validation'),
      t('تخزن session في cookie بـ `httpOnly` و `secure` و `sameSite` وتختار stateless ولا database', 'Store a session in an `httpOnly`, `secure`, `sameSite` cookie and choose stateless vs database'),
      t('تبني Data Access Layer وتحمي Server Components و Server Actions و Route Handlers', 'Build a Data Access Layer and protect Server Components, Server Actions and Route Handlers'),
    ],
    sections: [
      sec('three-parts', t('الـ Auth تلات حاجات مش حاجة واحدة', 'Auth is three things, not one'), [
        p(
          "بص، لما حد يقول \"اعمل auth\" هو قصده تلات حاجات منفصلة: **Authentication** — إنت مين؟ (email + password، أو Google). **Session management** — إزاي نفتكرك في الـ requests الجاية؟ (cookie). **Authorization** — مسموحلك تعمل إيه؟ (admin بس يحذف مطعم). زي الفندق: الريسبشن بيتأكد من البطاقة (authentication)، بيديك كارت الأوضة (session)، والكارت بيفتح أوضتك والجيم بس مش أوض الناس (authorization).",
          "When someone says \"add auth\" they mean three separate things: **Authentication** — who are you? (email + password, or Google). **Session management** — how do we remember you on later requests? (a cookie). **Authorization** — what are you allowed to do? (only admins delete restaurants). Like a hotel: reception checks your ID (authentication), hands you a key card (session), and the card opens your room and the gym but not other guests' rooms (authorization).",
        ),
        diagram(`
          flowchart LR
            U["User"] -->|"1. email + password"| SA["login Server Action"]
            SA -->|"verify hash"| DB[("Users DB")]
            SA -->|"2. Set-Cookie: session=..."| U
            U -->|"3. next request + cookie"| P["proxy.ts: cookie exists?"]
            P -->|"optimistic"| RSC["Server Component / Action"]
            RSC -->|"4. verifySession() in DAL"| DAL["Data Access Layer"]
            DAL -->|"5. role check, then query"| DB
        `, t('رحلة الـ request المحمي من الـ login للداتا', 'A protected request\'s journey from login to data')),
        info(
          "في Next.js مفيش \"backend\" منفصل بيحمي كل حاجة. كل Server Component وكل Server Action وكل Route Handler هو entry point للسيرفر لوحده، ولازم يتحمى لوحده. ده أهم مفهوم في الدرس.",
          "In Next.js there is no separate \"backend\" guarding everything. Every Server Component, Server Action and Route Handler is its own server entry point and must be protected on its own. This is the key idea of this lesson.",
        ),
      ]),
      sec('login-action', t('الـ Login بـ Server Action', 'Login with a Server Action'), [
        code('tsx', `
          // app/actions/auth.ts
          'use server';
          import { z } from 'zod';
          import bcrypt from 'bcryptjs';
          import { redirect } from 'next/navigation';
          import { db } from '@/lib/db';
          import { createSession } from '@/lib/session';

          const LoginSchema = z.object({
            email: z.string().email(),
            password: z.string().min(8),
          });

          export type LoginState = { error?: string; fields?: { email?: string } } | undefined;

          export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
            const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
            if (!parsed.success) return { error: 'Invalid email or password' };

            const user = await db.user.findUnique({ where: { email: parsed.data.email } });
            const ok = user && (await bcrypt.compare(parsed.data.password, user.passwordHash));
            if (!ok) return { error: 'Invalid email or password', fields: { email: parsed.data.email } };

            await createSession(user.id, user.role);
            redirect('/dashboard');
          }
        `, {
          notes: [
            [17, '`Object.fromEntries(formData)` بيحول الـ FormData لـ object للـ validation.', '`Object.fromEntries(formData)` turns FormData into an object for validation.'],
            [21, '`bcrypt.compare` — الـ passwords بتتخزن hashed دايما، مش encrypted ومش plain.', '`bcrypt.compare` — passwords are always stored hashed, never encrypted or plain.'],
            [22, 'نفس رسالة الخطأ لو الـ email غلط أو الـ password غلط — عشان مانكشفش مين عنده حساب.', 'The same error whether email or password is wrong — so we do not reveal who has an account.'],
            [25, '`redirect` بيرمي exception داخلي، فلازم يبقى **برا** أي `try/catch`.', '`redirect` throws internally, so it must be **outside** any `try/catch`.'],
          ],
        }),
        code('tsx', `
          // app/login/login-form.tsx
          'use client';
          import { useActionState } from 'react';
          import { login } from '@/app/actions/auth';

          export function LoginForm() {
            const [state, action, pending] = useActionState(login, undefined);
            return (
              <form action={action}>
                <input name="email" type="email" defaultValue={state?.fields?.email} required />
                <input name="password" type="password" required minLength={8} />
                {state?.error && <p role="alert">{state.error}</p>}
                <button disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
              </form>
            );
          }
        `, {
          notes: [[7, '`useActionState` (React 19) بيرجع آخر state من الـ action و `pending` — مفيش `useState` يدوي.', '`useActionState` (React 19) returns the last action state and `pending` — no manual `useState`.']],
        }),
        warn(
          "Rate limiting إجباري على الـ login (مثلا 5 محاولات في 15 دقيقة لكل IP + email) — وإلا brute force. الـ Server Actions مش بتعمل ده لوحدها.",
          "Rate limiting on login is mandatory (e.g. 5 attempts per 15 minutes per IP + email) — otherwise brute force. Server Actions do not do this for you.",
        ),
      ]),
      sec('sessions', t('الـ Session: stateless ولا database؟', 'Sessions: stateless or database?'), [
        table(
          ['', t('Stateless (JWT في cookie)', 'Stateless (JWT in cookie)'), t('Database session', 'Database session')],
          [t('الـ cookie فيها', 'Cookie holds'), t('الداتا نفسها موقعة ومشفرة (userId، role، expiry)', 'Signed/encrypted data itself (userId, role, expiry)'), t('session id عشوائي بس', 'Only a random session id')],
          [t('كل request', 'Each request'), t('verify signature — مفيش DB', 'Verify the signature — no DB'), t('lookup في DB أو Redis', 'A DB or Redis lookup')],
          [t('Logout من كل الأجهزة / ban', 'Logout everywhere / ban'), t('صعب لحد ما الـ token يخلص', 'Hard until the token expires'), t('امسح الـ row وخلاص', 'Delete the row, done')],
          [t('مناسب لـ', 'Good for'), t('تطبيقات بسيطة، scale عالي', 'Simple apps, high scale'), t('بنوك، admin panels، \"الأجهزة المتصلة\"', 'Banking, admin panels, \"active devices\" lists')],
        ),
        code('typescript', `
          // lib/session.ts
          import 'server-only';
          import { SignJWT, jwtVerify } from 'jose';
          import { cookies } from 'next/headers';

          const key = new TextEncoder().encode(process.env.SESSION_SECRET);
          type Payload = { userId: string; role: 'customer' | 'admin'; expiresAt: string };

          export async function encrypt(payload: Payload) {
            return new SignJWT(payload).setProtectedHeader({ alg: 'HS256' })
              .setIssuedAt().setExpirationTime('7d').sign(key);
          }

          export async function decrypt(token: string | undefined) {
            if (!token) return null;
            try {
              const { payload } = await jwtVerify<Payload>(token, key, { algorithms: ['HS256'] });
              return payload;
            } catch {
              return null;
            }
          }

          export async function createSession(userId: string, role: Payload['role']) {
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            const token = await encrypt({ userId, role, expiresAt: expiresAt.toISOString() });
            (await cookies()).set('session', token, {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax',
              path: '/',
              expires: expiresAt,
            });
          }

          export async function deleteSession() {
            (await cookies()).delete('session');
          }
        `, {
          notes: [
            [2, '`server-only` بيخلي الـ build يفشل لو حد import الملف ده من Client Component — الـ secret مايتسربش.', '`server-only` fails the build if a Client Component imports this file — the secret cannot leak.'],
            [17, '`algorithms` صريحة عشان تمنع هجمات `alg: none` أو تبديل الـ algorithm.', 'Explicit `algorithms` prevents `alg: none` or algorithm-switching attacks.'],
            [28, '`httpOnly`: الـ JavaScript مايقدرش يقرا الـ cookie، فـ XSS مش هيسرق الـ session.', '`httpOnly`: JavaScript cannot read the cookie, so XSS cannot steal the session.'],
            [30, '`lax`: الـ cookie مش بتتبعت في POST جاي من موقع تاني — حماية من CSRF.', '`lax`: the cookie is not sent on cross-site POSTs — CSRF protection.'],
          ],
        }),
        version(
          "Next.js 15: `cookies()` و `headers()` بقوا async — لازم `await cookies()`. والكتابة في الـ cookies مسموحة بس في Server Actions و Route Handlers (مش في Server Components أثناء الـ render).",
          "Next.js 15: `cookies()` and `headers()` are async — you must `await cookies()`. Writing cookies is only allowed in Server Actions and Route Handlers (not in Server Components during render).",
        ),
        mistake(
          "تخزن الـ JWT في `localStorage` عشان \"تبعته في الـ Authorization header\". أي XSS يقدر يقراه. في تطبيق Next.js اللي السيرفر والـ UI فيه نفس الـ origin، الـ `httpOnly` cookie هي الاختيار الصح.",
          "Storing the JWT in `localStorage` to \"send it in the Authorization header\". Any XSS can read it. In a Next.js app where server and UI share an origin, an `httpOnly` cookie is the right choice.",
        ),
      ]),
      sec('dal', t('الـ Data Access Layer: التحقق جنب الداتا', 'The Data Access Layer: verify next to the data'), [
        p(
          "الفكرة اللي Next.js بيوصي بيها: بدل ما تتحقق من المستخدم في الـ layout أو الـ proxy وتفترض إن كل حاجة تحته آمنة، اعمل طبقة واحدة (DAL) كل الوصول للداتا بيعدي منها، وكل function فيها بتتحقق من الـ session بنفسها. كده مهما كان الـ entry point (page، action، route handler) الحماية موجودة.",
          "The approach Next.js recommends: instead of checking the user in a layout or the proxy and assuming everything beneath is safe, build one layer (the DAL) through which all data access flows, where every function verifies the session itself. Whatever the entry point (page, action, route handler), protection is there.",
        ),
        code('typescript', `
          // lib/dal.ts
          import 'server-only';
          import { cache } from 'react';
          import { cookies } from 'next/headers';
          import { redirect, forbidden } from 'next/navigation';
          import { decrypt } from '@/lib/session';
          import { db } from '@/lib/db';

          export const verifySession = cache(async () => {
            const session = await decrypt((await cookies()).get('session')?.value);
            if (!session?.userId) redirect('/login');
            return { userId: session.userId, role: session.role };
          });

          export async function getMyOrders() {
            const { userId } = await verifySession();
            return db.order.findMany({
              where: { userId },
              select: { id: true, total: true, status: true, createdAt: true },
            });
          }

          export async function deleteRestaurant(id: string) {
            const { role } = await verifySession();
            if (role !== 'admin') forbidden();
            await db.restaurant.delete({ where: { id } });
          }
        `, {
          notes: [
            [9, '`cache` بيخلي التحقق يحصل مرة واحدة في الـ request حتى لو 10 components نادوه.', '`cache` runs the check once per request even if 10 components call it.'],
            [17, '`where: { userId }` — المستخدم يشوف طلباته هو بس (يمنع IDOR).', '`where: { userId }` — users see only their own orders (prevents IDOR).'],
            [18, '`select` = DTO: مانرجعش أعمدة حساسة لـ Client Components بالغلط.', '`select` = a DTO: we never accidentally pass sensitive columns to Client Components.'],
            [25, '`forbidden()` بيرجع 403 ويعرض `forbidden.tsx` (experimental `authInterrupts`).', '`forbidden()` returns 403 and renders `forbidden.tsx` (experimental `authInterrupts`).'],
          ],
        }),
        code('tsx', `
          // app/dashboard/orders/page.tsx  (Server Component)
          import { getMyOrders } from '@/lib/dal';
          export default async function OrdersPage() {
            const orders = await getMyOrders();
            return <ul>{orders.map((o) => <li key={o.id}>{o.total} EGP — {o.status}</li>)}</ul>;
          }

          // app/admin/actions.ts  (Server Action)
          'use server';
          import { deleteRestaurant } from '@/lib/dal';
          import { revalidatePath } from 'next/cache';
          export async function removeRestaurant(id: string) {
            await deleteRestaurant(id);
            revalidatePath('/admin/restaurants');
          }
        `, {
          notes: [[13, 'حتى لو حد نادى الـ action مباشرة بـ curl، الـ DAL هيتحقق من الـ role.', 'Even if someone calls the action directly with curl, the DAL checks the role.']],
        }),
        mistake(
          "تتحقق من الـ session في `app/admin/layout.tsx` بس. الـ layouts مش بتعمل re-render في الـ client navigation، والـ Server Actions والـ Route Handlers تحت `/admin` مش بيعدوا على الـ layout أصلا.",
          "Checking the session only in `app/admin/layout.tsx`. Layouts do not re-render on client navigation, and Server Actions and Route Handlers under `/admin` never pass through the layout at all.",
        ),
        best(
          "خلي الـ proxy يعمل optimistic redirect (الـ cookie موجودة؟) لتجربة مستخدم أحسن، والـ DAL يعمل التحقق الحقيقي. وفي الـ Client Components ماتعتمدش على إخفاء زرار كـ \"حماية\" — ده UX بس.",
          "Let the proxy do an optimistic redirect (does the cookie exist?) for better UX, and let the DAL do the real verification. In Client Components, hiding a button is UX only — never \"protection\".",
        ),
      ]),
      sec('libraries', t('تكتبها بنفسك ولا تستخدم library؟', 'Build it yourself or use a library?'), [
        p(
          "اللي فات بيعلمك إزاي الحاجة شغالة. في الإنتاج غالبا هتستخدم library بتتعامل مع OAuth (Google، Apple، GitHub)، email verification، password reset، 2FA، و session rotation.",
          "The above teaches you how it works. In production you will usually use a library that handles OAuth (Google, Apple, GitHub), email verification, password reset, 2FA and session rotation.",
        ),
        table(
          ['Library', t('النوع', 'Type'), t('ملاحظات', 'Notes')],
          ['Auth.js (NextAuth v5)', 'Open source', t('providers كتير، `auth()` في أي server code، adapters للـ DBs', 'Many providers, `auth()` in any server code, DB adapters')],
          ['Better Auth', 'Open source', t('TypeScript-first، plugins لـ 2FA و organizations و passkeys', 'TypeScript-first, plugins for 2FA, organizations and passkeys')],
          ['Clerk / Auth0 / WorkOS', 'Hosted', t('UI جاهز و user management؛ بتدفع حسب عدد المستخدمين', 'Ready UI and user management; priced per user')],
          ['Supabase Auth / Firebase Auth', 'BaaS', t('مناسب لو الـ DB نفسها من نفس الـ provider', 'Good if your DB is from the same provider')],
        ),
        code('typescript', `
          // auth.ts — Auth.js v5
          import NextAuth from 'next-auth';
          import Google from 'next-auth/providers/google';

          export const { handlers, auth, signIn, signOut } = NextAuth({
            providers: [Google],
            session: { strategy: 'jwt' },
            callbacks: {
              jwt({ token, user }) {
                if (user) token.role = (user as { role?: string }).role ?? 'customer';
                return token;
              },
            },
          });

          // app/api/auth/[...nextauth]/route.ts
          import { handlers } from '@/auth';
          export const { GET, POST } = handlers;
        `, {
          notes: [
            [5, '`auth()` بتنادى في Server Components و Actions و Route Handlers وترجع الـ session.', '`auth()` is called in Server Components, Actions and Route Handlers and returns the session.'],
            [9, 'الـ callback بيضيف الـ role جوه الـ JWT عشان الـ authorization.', 'The callback adds the role inside the JWT for authorization.'],
          ],
        }),
        tip(
          "حتى مع library، المبدأ نفسه: اعمل DAL بينادي `auth()` بدل ما تنثر `auth()` في كل الـ components.",
          "Even with a library the principle holds: build a DAL that calls `auth()` rather than scattering `auth()` across components.",
        ),
        ol(
          ["الـ cookie تبقى `httpOnly` + `secure` + `sameSite=lax`.", "`httpOnly` + `secure` + `sameSite=lax` cookie."],
          ["Passwords بـ bcrypt أو argon2، ورسالة خطأ واحدة.", "Passwords with bcrypt or argon2, and one generic error message."],
          ["Rate limit على login و signup و password reset.", "Rate limits on login, signup and password reset."],
          ["التحقق في الـ DAL جنب كل query وكل mutation.", "Verification in the DAL next to every query and mutation."],
          ["DTOs: رجّع الأعمدة اللي محتاجها بس.", "DTOs: return only the columns you need."],
          ["الـ proxy optimistic بس، مش خط الدفاع الوحيد.", "The proxy is optimistic only, never the sole defense."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه الـ session cookie لازم تبقى `httpOnly`؟', 'Why must the session cookie be `httpOnly`?'),
        options: [t('عشان تبقى أسرع', 'To be faster'), t('عشان JavaScript مايقدرش يقراها فـ XSS مايسرقهاش', 'So JavaScript cannot read it and XSS cannot steal it'), t('عشان تشتغل على HTTP', 'So it works over HTTP'), t('عشان الـ SEO', 'For SEO')],
        answer: 1,
        explanation: t('`httpOnly` بيمنع `document.cookie` من الوصول ليها.', '`httpOnly` blocks `document.cookie` access.'),
        difficulty: 'beginner',
      },
      {
        q: t('عملت auth check في `app/admin/layout.tsx` بس. إيه اللي لسه مكشوف؟', 'You put the auth check only in `app/admin/layout.tsx`. What is still exposed?'),
        options: [t('مفيش', 'Nothing'), t('الـ Server Actions والـ Route Handlers تحت `/admin`', 'Server Actions and Route Handlers under `/admin`'), t('الـ CSS', 'The CSS'), t('الصور', 'Images')],
        answer: 1,
        explanation: t('دول entry points مستقلة مش بتعدي على الـ layout.', 'They are independent entry points that never pass through the layout.'),
        difficulty: 'intermediate',
      },
      {
        q: t('محتاج تعمل \"تسجيل خروج من كل الأجهزة\" فورا. أنسب نوع session؟', 'You need instant \"log out from all devices\". Best session type?'),
        options: [t('Stateless JWT', 'Stateless JWT'), t('Database session', 'Database session'), t('localStorage', 'localStorage'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('بتمسح الـ sessions من الـ DB فتبطل فورا؛ الـ JWT بيفضل صالح لحد الـ expiry.', 'Deleting DB sessions revokes them instantly; a JWT stays valid until expiry.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فايدة `cache` حوالين `verifySession`؟', 'Why wrap `verifySession` in `cache`?'),
        options: [t('بيخزن الـ session بين المستخدمين', 'Shares the session across users'), t('بيخلي التحقق يحصل مرة واحدة لكل request مهما اتنادى', 'Runs the check once per request however often it is called'), t('بيعمل cache في الـ browser', 'Caches in the browser'), t('مالوش لازمة', 'No benefit')],
        answer: 1,
        explanation: t('React `cache` scope بتاعه الـ request الواحد بس.', 'React `cache` is scoped to a single request.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Logout وحماية صفحة الأدمن', 'Logout and an admin-only page'),
        difficulty: 'advanced',
        requirements: [
          t('Server Action `logout` بتمسح الـ cookie وتعمل redirect لـ `/login`', 'A `logout` Server Action that deletes the cookie and redirects to `/login`'),
          t('`getAllUsers()` في الـ DAL للأدمن بس، بترجع `id` و `email` و `role` بس', '`getAllUsers()` in the DAL, admin-only, returning only `id`, `email` and `role`'),
          t('صفحة `/admin/users` بتستخدمها، و customer يدخلها ياخد 403', 'An `/admin/users` page using it; a customer gets 403'),
          t('`proxy.ts` بيعمل redirect لـ `/login` لو مفيش cookie على `/admin/*`', '`proxy.ts` redirects to `/login` when there is no cookie on `/admin/*`'),
        ],
        hints: [t('فعل `experimental.authInterrupts` في `next.config.ts` عشان `forbidden()`.', 'Enable `experimental.authInterrupts` in `next.config.ts` for `forbidden()`.')],
        expected: t('Customer مسجل دخول يشوف صفحة 403، زائر يتحول لـ login، والأدمن يشوف القائمة من غير password hashes.', 'A logged-in customer sees a 403 page, a visitor is sent to login, and the admin sees the list without password hashes.'),
        solution: {
          lang: 'tsx',
          code: `// app/actions/auth.ts
'use server';
import { redirect } from 'next/navigation';
import { deleteSession } from '@/lib/session';
export async function logout() {
  await deleteSession();
  redirect('/login');
}

// lib/dal.ts (addition)
export async function getAllUsers() {
  const { role } = await verifySession();
  if (role !== 'admin') forbidden();
  return db.user.findMany({ select: { id: true, email: true, role: true } });
}

// app/admin/users/page.tsx
import { getAllUsers } from '@/lib/dal';
import { logout } from '@/app/actions/auth';
export default async function UsersPage() {
  const users = await getAllUsers();
  return (
    <main>
      <form action={logout}><button>Log out</button></form>
      <ul>{users.map((u) => <li key={u.id}>{u.email} ({u.role})</li>)}</ul>
    </main>
  );
}

// app/forbidden.tsx
export default function Forbidden() {
  return <h1>403 — You do not have access to this page</h1>;
}

// proxy.ts
import { NextResponse, type NextRequest } from 'next/server';
export function proxy(req: NextRequest) {
  if (!req.cookies.has('session')) {
    return NextResponse.redirect(new URL(\`/login?next=\${req.nextUrl.pathname}\`, req.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ['/admin/:path*'] };

// next.config.ts
// const config: NextConfig = { experimental: { authInterrupts: true } };`,
        },
        explanation: t(
          'الـ proxy بيحول الزوار بسرعة من غير DB، بس الحماية الحقيقية في `getAllUsers` اللي بتتحقق من الـ role و بترجع DTO من غير الـ hash. الـ logout Server Action بتعمل الكتابة في الـ cookie في المكان المسموح.',
          'The proxy redirects visitors quickly without the DB, but real protection is in `getAllUsers`, which checks the role and returns a DTO without the hash. The logout Server Action writes the cookie where that is allowed.',
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي تحمي تطبيق Next.js App Router؟ فين بتحط الـ auth checks؟', 'How do you secure a Next.js App Router app? Where do auth checks go?'),
        a: t(
          'Defense in depth: الـ proxy بيعمل optimistic check على وجود الـ cookie للـ UX. التحقق الحقيقي في Data Access Layer (`server-only`) كل function فيه بتنادي `verifySession()` المعمولة `cache`، وبتعمل authorization (role/ownership) وبترجع DTOs. كل Server Action و Route Handler بيعدي على الـ DAL لأنهم public endpoints. الـ layouts مش مكان للحماية لأنها مش بتعمل re-render ومش بتغطي الـ actions.',
          'Defense in depth: the proxy does an optimistic cookie-presence check for UX. Real verification lives in a `server-only` Data Access Layer whose functions call a `cache`d `verifySession()`, perform authorization (role/ownership) and return DTOs. Every Server Action and Route Handler goes through the DAL because they are public endpoints. Layouts are not a protection point since they do not re-render and do not cover actions.',
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [t('إيه هي CVE-2025-29927 وعلمتنا إيه؟', 'What was CVE-2025-29927 and what did it teach us?')],
      },
      {
        q: t('JWT في cookie ولا database sessions؟', 'JWT in a cookie or database sessions?'),
        a: t(
          'الـ JWT stateless: مفيش DB lookup فبيـscale كويس، بس الـ revocation صعب (ban أو logout everywhere) إلا بـ expiry قصير + refresh أو denylist. الـ database sessions: lookup كل request (ممكن Redis)، بس الـ revocation فوري وتقدر تعرض \"الأجهزة المتصلة\". للبنوك والـ admin panels أفضل database؛ لتطبيق content بسيط JWT كفاية. في الحالتين: `httpOnly`، `secure`، `sameSite`.',
          'JWT is stateless: no DB lookup so it scales well, but revocation (bans, logout everywhere) is hard without short expiry + refresh or a denylist. Database sessions need a lookup per request (Redis works), but revocation is instant and you can show \"active devices\". Banking and admin panels favor database sessions; a simple content app is fine with JWT. Either way: `httpOnly`, `secure`, `sameSite`.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('Client Component بيخفي زرار \"Delete\" عن غير الأدمن. كده آمن؟', 'A Client Component hides the "Delete" button from non-admins. Is that secure?'),
        a: t(
          'لأ، ده UX بس. الـ Server Action الخاص بالحذف ليه ID ممكن يتنادى مباشرة بـ POST. لازم الـ action نفسه (أو الـ DAL اللي بينادي عليه) يتحقق من الـ session والـ role قبل الحذف.',
          'No, that is UX only. The delete Server Action has an ID that can be invoked directly via POST. The action itself (or the DAL it calls) must verify session and role before deleting.',
        ),
        level: 'junior',
        kind: 'scenario',
      },
    ],
    related: ['nextjs-server-actions', 'nextjs-route-handlers-proxy', 'nextjs-special-files', 'security', 'backend-basics'],
    realWorld: [
      t('تطبيقات SaaS بتستخدم Better Auth أو Auth.js مع Google login و database sessions في Postgres.', 'SaaS apps use Better Auth or Auth.js with Google login and database sessions in Postgres.'),
      t('لوحات الأدمن بتعتمد على `forbidden()` و DAL بيتحقق من الـ role في كل mutation.', 'Admin panels rely on `forbidden()` and a DAL that checks the role on every mutation.'),
      t('بعد CVE-2025-29927 فرق كتير نقلت التحقق من الـ middleware لطبقة الداتا.', 'After CVE-2025-29927 many teams moved verification from middleware into the data layer.'),
    ],
  },
];
