import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'projects-ecommerce',
    title: t('مشروع 4: منصة E-commerce', 'Project 4: E-commerce Platform'),
    summary: t(
      'متجر كامل: كتالوج و categories و cart و orders ودفع بـ Stripe test mode و admin dashboard، بـ backend Express أو NestJS أو Laravel.',
      'A complete store: catalog, categories, cart, orders, Stripe test-mode payments and an admin dashboard, with an Express, NestJS or Laravel backend.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: t('مشاريع Full-Stack', 'Full-Stack Projects'),
    prerequisites: ['projects-task-manager', 'sql', 'db-design'],
    objectives: [
      t('تصمم relational schema للـ orders بيحافظ على السعر وقت الشراء', 'Design a relational order schema that preserves the price at purchase time'),
      t('تعمل checkout آمن: السعر يتحسب على السيرفر، والمخزون ما يتباعش مرتين', 'Build a safe checkout: prices computed server-side, stock never oversold'),
      t('تدمج Stripe بـ Checkout Session و webhooks متحقق منها و idempotent', 'Integrate Stripe with Checkout Sessions and verified, idempotent webhooks'),
      t('تختار بين Express و NestJS و Laravel للـ backend بأسباب واضحة', 'Choose between Express, NestJS and Laravel with clear reasons'),
    ],
    sections: [
      sec('requirements', t('المتطلبات', 'Requirements'), [
        h('العميل', 'Customer'),
        ul(
          ['تصفح المنتجات بـ categories وفلاتر (سعر، brand) وبحث و pagination', 'Browse products by category with filters (price, brand), search and pagination'],
          ['Cart للزائر (guest) بيتدمج مع cart الحساب بعد الـ login', 'Guest cart that merges into the account cart after login'],
          ['Checkout بـ Stripe، وصفحة طلباتي بحالة كل طلب', 'Checkout with Stripe and a "my orders" page with each status'],
        ),
        h('الأدمن', 'Admin'),
        ul(
          ['CRUD للمنتجات والـ categories ورفع صور', 'Product and category CRUD with image upload'],
          ['إدارة الطلبات: تغيير الحالة (paid → shipped → delivered)، refund', 'Order management: status transitions (paid → shipped → delivered), refunds'],
          ['Dashboard: مبيعات اليوم، أكتر المنتجات مبيعًا، مخزون قليل', 'Dashboard: today\'s sales, best sellers, low stock'],
        ),
        table(
          [t('غير وظيفي', 'Non-functional'), t('الهدف', 'Target')],
          [t('صحة البيانات', 'Correctness'), t('مفيش oversell، ومفيش طلب مدفوع من غير order', 'No overselling and no paid payment without an order')],
          [t('الأمان', 'Security'), t('PCI: بيانات الكارت ما تلمسش السيرفر بتاعنا خالص', 'PCI: card data never touches our servers')],
          [t('الأداء', 'Performance'), t('صفحة المنتجات cached، p95 < 300ms', 'Product listing cached, p95 < 300ms')],
          ['SEO', t('صفحات المنتجات SSR/SSG (Next.js أو Angular SSR)', 'Product pages SSR/SSG (Next.js or Angular SSR)')],
        ),
      ]),
      sec('architecture', t('الـ Architecture واختيار الـ stack', 'Architecture and stack choice'), [
        diagram(`
          flowchart LR
            WEB["Storefront - Next.js or Angular SSR"] --> API["Backend API"]
            ADMIN["Admin SPA"] --> API
            API --> DB[("PostgreSQL / MySQL")]
            API --> R[("Redis - cache, sessions")]
            API --> S3["Object storage - images"]
            API -->|"create Checkout Session"| STRIPE["Stripe"]
            STRIPE -->|"webhook checkout.session.completed"| API
            API --> Q["Queue - emails, invoices"]
        `),
        table(
          [t('الـ Backend', 'Backend'), t('نقاط القوة هنا', 'Strengths here'), t('خلي بالك من', 'Watch out for')],
          ['Express', t('مرونة كاملة وخفيف', 'Full flexibility, lightweight'), t('لازم تختار ORM و validation و structure بنفسك', 'You pick ORM, validation and structure yourself')],
          ['[[nestjs|NestJS]]', t('Modules (catalog, cart, orders, payments) و DI و Guards للأدمن و TypeORM/Prisma integration', 'Modules (catalog, cart, orders, payments), DI, Guards for admin, TypeORM/Prisma integration'), t('boilerplate أكتر', 'More boilerplate')],
          ['[[laravel|Laravel]]', t('Eloquent و Policies و Queues و Cashier للـ Stripe جاهزين', 'Eloquent, Policies, Queues and Cashier for Stripe out of the box'), t('فريق محتاج يعرف PHP', 'Team needs PHP skills')],
        ),
        p(
          'اختيار الـ backend ده قرار فريق مش قرار تقني بحت. لو الفريق TypeScript من الأول للآخر، NestJS بيدي structure قوي مع shared types مع الـ frontend. لو الفريق PHP، Laravel هيخلّص أسرع بكتير. الـ schema وقواعد الـ checkout نفسها ثابتة في الحالتين.',
          'The backend choice is a team decision more than a purely technical one. A TypeScript-everywhere team gets strong structure and shared types with NestJS. A PHP team will ship much faster with Laravel. The schema and checkout rules are identical either way.',
        ),
        info(
          'هنا SQL أنسب من MongoDB: الطلبات والمخزون والدفع محتاجين transactions و constraints و joins للتقارير.',
          'SQL fits better than MongoDB here: orders, stock and payments need transactions, constraints and joins for reporting.',
        ),
      ]),
      sec('db-design', t('تصميم الـ Database', 'Database design'), [
        diagram(`
          erDiagram
            USERS ||--o{ ORDERS : places
            USERS ||--o| CARTS : owns
            CARTS ||--o{ CART_ITEMS : contains
            CATEGORIES ||--o{ PRODUCTS : groups
            CATEGORIES ||--o{ CATEGORIES : parent
            PRODUCTS ||--o{ CART_ITEMS : in
            PRODUCTS ||--o{ ORDER_ITEMS : sold_as
            ORDERS ||--|{ ORDER_ITEMS : has
            ORDERS ||--o{ PAYMENTS : paid_by
        `),
        code('sql', `
          CREATE TABLE products (
            id           BIGSERIAL PRIMARY KEY,
            category_id  BIGINT NOT NULL REFERENCES categories(id),
            name         TEXT NOT NULL,
            slug         TEXT NOT NULL UNIQUE,
            price_cents  INTEGER NOT NULL CHECK (price_cents >= 0),
            stock        INTEGER NOT NULL CHECK (stock >= 0),
            is_active    BOOLEAN NOT NULL DEFAULT true,
            created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
          );
          CREATE INDEX ON products (category_id, is_active, price_cents);

          CREATE TABLE orders (
            id             BIGSERIAL PRIMARY KEY,
            user_id        BIGINT NOT NULL REFERENCES users(id),
            status         TEXT NOT NULL CHECK (status IN ('pending','paid','shipped','delivered','cancelled','refunded')),
            total_cents    INTEGER NOT NULL,
            currency       CHAR(3) NOT NULL DEFAULT 'EGP',
            stripe_session_id TEXT UNIQUE,
            shipping_address JSONB NOT NULL,
            created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
          );

          CREATE TABLE order_items (
            order_id         BIGINT REFERENCES orders(id) ON DELETE CASCADE,
            product_id       BIGINT REFERENCES products(id),
            product_name     TEXT NOT NULL,        -- snapshot
            unit_price_cents INTEGER NOT NULL,     -- snapshot
            quantity         INTEGER NOT NULL CHECK (quantity > 0),
            PRIMARY KEY (order_id, product_id)
          );
        `, {
          notes: [
            [7, 'الـ `CHECK (stock >= 0)` شبكة أمان أخيرة: حتى لو الكود غلط، الـ DB هترفض مخزون سالب.', '`CHECK (stock >= 0)` is the last safety net: even buggy code cannot make stock negative.'],
            [19, 'الـ `UNIQUE` على session id بيخلي معالجة الـ webhook idempotent.', 'The `UNIQUE` session id makes webhook handling idempotent.'],
            [20, 'العنوان snapshot في JSONB، لأن العميل ممكن يغير عنوانه بعدين.', 'The address is a JSONB snapshot because the customer may edit their address later.'],
            ['26-27', 'الاسم والسعر snapshot: لو السعر اتغير بكرة، الفاتورة القديمة ما تتغيرش.', 'Name and price are snapshots: a price change tomorrow must not alter old invoices.'],
          ],
        }),
      ]),
      sec('checkout', t('الـ Checkout والـ Stripe', 'Checkout and Stripe'), [
        diagram(`
          sequenceDiagram
            participant C as Customer
            participant API as Backend
            participant DB as Database
            participant S as Stripe
            C->>API: POST /checkout
            API->>DB: BEGIN; lock products; check stock; reserve; insert order (pending)
            API->>S: create Checkout Session (line items from DB prices, metadata orderId)
            S-->>API: session.url
            API-->>C: redirect to session.url
            C->>S: pays with test card 4242...
            S->>API: webhook checkout.session.completed (signed)
            API->>API: verify signature
            API->>DB: UPDATE orders SET status='paid' WHERE id=? AND status='pending'
            API-->>S: 200
        `),
        code('typescript', `
          // NestJS / Express service — same logic
          async createCheckout(userId: number, items: { productId: number; qty: number }[]) {
            return this.db.transaction(async (tx) => {
              const ids = items.map((i) => i.productId);
              const products = await tx.query(
                'SELECT id, name, price_cents, stock FROM products WHERE id = ANY($1) AND is_active FOR UPDATE',
                [ids],
              );
              for (const item of items) {
                const p = products.find((x) => x.id === item.productId);
                if (!p || p.stock < item.qty) throw new ConflictException(\`Out of stock: \${item.productId}\`);
              }
              for (const item of items)
                await tx.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [item.qty, item.productId]);

              const total = items.reduce((s, i) => s + products.find((p) => p.id === i.productId)!.price_cents * i.qty, 0);
              const order = await tx.insertOrder({ userId, status: 'pending', total, items, products });

              const session = await this.stripe.checkout.sessions.create({
                mode: 'payment',
                line_items: items.map((i) => {
                  const p = products.find((x) => x.id === i.productId)!;
                  return { quantity: i.qty, price_data: { currency: 'egp', unit_amount: p.price_cents, product_data: { name: p.name } } };
                }),
                metadata: { orderId: String(order.id) },
                success_url: \`\${env.APP_URL}/orders/\${order.id}?paid=1\`,
                cancel_url: \`\${env.APP_URL}/cart\`,
                expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
              }, { idempotencyKey: \`order-\${order.id}\` });

              await tx.query('UPDATE orders SET stripe_session_id = $1 WHERE id = $2', [session.id, order.id]);
              return { url: session.url };
            });
          }
        `, {
          notes: [
            [6, 'الـ `FOR UPDATE` بيعمل row lock، فاتنين بيشتروا آخر قطعة في نفس اللحظة ما ينفعش الاتنين ينجحوا.', '`FOR UPDATE` row-locks the products, so two buyers of the last item cannot both succeed.'],
            [16, 'السعر من الـ DB، مش من الـ request. أي سعر جاي من العميل ممكن يتلعب فيه.', 'Prices come from the DB, never from the request; client-sent prices can be tampered with.'],
            [28, 'الـ reservation بتنتهي بعد 30 دقيقة؛ job بيرجع المخزون للطلبات اللي expired.', 'The reservation expires after 30 minutes; a job restores stock for expired orders.'],
            [29, 'الـ idempotency key بيمنع إنشاء session مكررة لو حصل retry.', 'The idempotency key prevents duplicate sessions on retry.'],
          ],
        }),
        code('typescript', `
          // Webhook — needs the RAW body for signature verification
          app.post('/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
            let event: Stripe.Event;
            try {
              event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature']!, env.STRIPE_WEBHOOK_SECRET);
            } catch {
              return res.status(400).send('Bad signature');
            }
            if (event.type === 'checkout.session.completed') {
              const s = event.data.object as Stripe.Checkout.Session;
              await db.query(
                "UPDATE orders SET status = 'paid' WHERE id = $1 AND status = 'pending'",
                [Number(s.metadata!.orderId)],
              );
              await queue.add('send-receipt', { orderId: s.metadata!.orderId });
            }
            res.sendStatus(200);
          });
        `, {
          notes: [
            [2, 'لازم raw body: لو `express.json()` عمل parse قبلها، الـ signature هتفشل.', 'Raw body is required: if `express.json()` parsed it first, the signature check fails.'],
            [12, 'الشرط `status = pending` بيخلي الـ webhook المكرر ما يعملش حاجة (idempotent).', 'The `status = pending` condition makes a duplicate webhook a no-op (idempotent).'],
            [15, 'الإيميل في queue عشان نرد على Stripe بسرعة.', 'Email goes to a queue so we answer Stripe quickly.'],
          ],
        }),
        warn(
          'ما تعتبرش الطلب مدفوع لمجرد إن العميل رجع على `success_url`. ممكن يفتح اللينك ده بإيده. مصدر الحقيقة الوحيد هو الـ webhook الموقّع.',
          'Never mark an order paid just because the customer landed on `success_url`; they can open that URL manually. The only source of truth is the signed webhook.',
        ),
        tip(
          'في التطوير استخدم `stripe listen --forward-to localhost:3000/webhooks/stripe` وكروت الاختبار (`4242 4242 4242 4242` للنجاح، `4000 0000 0000 9995` للرفض). مفيش فلوس حقيقية في test mode.',
          'In development use `stripe listen --forward-to localhost:3000/webhooks/stripe` and test cards (`4242 4242 4242 4242` succeeds, `4000 0000 0000 9995` declines). No real money moves in test mode.',
        ),
      ]),
      sec('cart-admin', t('الـ Cart والـ Admin', 'Cart and admin'), [
        ul(
          ['**Guest cart**: في cookie فيها cart id (مش المحتوى)، والمحتوى في Redis/DB', '**Guest cart**: a cookie holding a cart id (not the contents), contents in Redis/DB'],
          ['**Merge بعد login**: نجمع الكميات ونحترم المخزون المتاح', '**Merge after login**: sum quantities while respecting available stock'],
          ['**الأسعار في الـ cart** دايمًا بتتعرض من الـ DB، مش محفوظة في الـ cart', '**Cart prices** are always read from the DB, never stored in the cart'],
          ['**Admin**: role-based guard (NestJS `@Roles(\'admin\')` + `RolesGuard`، أو Laravel Policy)', '**Admin**: role-based guard (NestJS `@Roles(\'admin\')` + `RolesGuard`, or a Laravel Policy)'],
          ['**تغيير الحالة**: state machine: ما ينفعش `delivered → pending`', '**Status changes**: a state machine; `delivered → pending` is not allowed'],
        ),
        code('typescript', `
          const transitions: Record<OrderStatus, OrderStatus[]> = {
            pending:   ['paid', 'cancelled'],
            paid:      ['shipped', 'refunded'],
            shipped:   ['delivered'],
            delivered: ['refunded'],
            cancelled: [],
            refunded:  [],
          };
          export function assertTransition(from: OrderStatus, to: OrderStatus) {
            if (!transitions[from].includes(to)) throw new BadRequestException(\`Cannot move order from \${from} to \${to}\`);
          }
        `),
        mistake(
          'غلطة متكررة: الأدمن بيعدل `products.price` والطلبات القديمة تتغير قيمتها. ده بيحصل لما `order_items` ما فيهاش snapshot للسعر. دايمًا خزن السعر وقت الشراء.',
          'A recurring mistake: an admin edits `products.price` and old orders change value. That happens when `order_items` lacks a price snapshot. Always store the price at purchase time.',
        ),
      ]),
      sec('testing-deploy', t('الاختبار والـ Deployment والقرارات', 'Testing, deployment and decisions'), [
        ul(
          ['**Concurrency test**: 20 request متوازيين على منتج مخزونه 5 → 5 بس ينجحوا', '**Concurrency test**: 20 parallel requests on a product with stock 5 → exactly 5 succeed'],
          ['**Webhook test**: نفس الـ event مرتين → order واحد paid وإيميل واحد', '**Webhook test**: the same event twice → one paid order and one email'],
          ['**Price tampering test**: request فيه `price` → متجاهل', '**Price tampering test**: a request containing `price` → ignored'],
          ['**E2E**: Playwright للـ flow: إضافة للـ cart → checkout → Stripe test card → صفحة الطلب', '**E2E**: Playwright for add to cart → checkout → Stripe test card → order page'],
        ),
        code('typescript', `
          it('never oversells under concurrency', async () => {
            const product = await seedProduct({ stock: 5 });
            const results = await Promise.allSettled(
              Array.from({ length: 20 }, (_, i) => checkout(userToken(i), [{ productId: product.id, qty: 1 }])),
            );
            expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(5);
            expect((await getProduct(product.id)).stock).toBe(0);
          });
        `),
        p(
          'الـ deployment: الـ storefront على Vercel أو أي Node host، الـ API في container، Postgres managed (RDS / Neon / Supabase)، الصور على S3 + CDN، و secrets (`STRIPE_SECRET_KEY`، `STRIPE_WEBHOOK_SECRET`) في secret manager مش في الكود.',
          'Deployment: storefront on Vercel or any Node host, the API in a container, managed Postgres (RDS / Neon / Supabase), images on S3 + CDN, and secrets (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) in a secret manager, never in code.',
        ),
        best(
          'وثّق في الـ README الـ "money invariants": الفلوس integers، السعر من السيرفر، المخزون بـ lock، الدفع بالـ webhook بس. دي أكتر حاجة بتبين إنك فاهم e-commerce بجد.',
          'Document the "money invariants" in your README: integer money, server-side prices, locked stock, payment confirmed only by webhook. This shows you truly understand e-commerce.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنخزن `unit_price_cents` في `order_items`؟', 'Why store `unit_price_cents` in `order_items`?'),
        options: [t('عشان الـ performance', 'Performance'), t('عشان الطلب القديم يفضل بسعره وقت الشراء', 'So old orders keep their purchase-time price'), t('Stripe بيطلبه', 'Stripe requires it'), t('غلط، ما ينفعش', 'It is wrong to do so')],
        answer: 1,
        explanation: t('ده denormalization مقصود: snapshot تاريخي.', 'This is deliberate denormalization: a historical snapshot.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه مصدر الحقيقة إن الدفع تم؟', 'What is the source of truth that a payment succeeded?'),
        options: [t('رجوع العميل على success_url', 'The customer reaching success_url'), t('الـ webhook الموقّع من Stripe', 'The signed Stripe webhook'), t('رسالة في الـ console', 'A console message'), t('الـ frontend', 'The frontend')],
        answer: 1,
        explanation: t('الـ redirect ممكن يتزور أو ما يحصلش؛ الـ webhook موقّع ومضمون يوصل مع retries.', 'The redirect can be forged or skipped; the webhook is signed and retried until delivered.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي منعنا الـ oversell؟', 'How did we prevent overselling?'),
        options: [t('بفحص المخزون في الـ frontend', 'By checking stock in the frontend'), t('بـ transaction و `SELECT ... FOR UPDATE` و CHECK constraint', 'With a transaction, `SELECT ... FOR UPDATE` and a CHECK constraint'), t('بالـ caching', 'With caching'), t('بـ setTimeout', 'With setTimeout')],
        answer: 1,
        explanation: t('الـ row lock بيخلي الطلبات المتزامنة تستنى بعض، والـ constraint شبكة أمان.', 'The row lock serializes concurrent buyers and the constraint is a safety net.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('ضيف كوبونات خصم', 'Add discount coupons'),
        difficulty: 'advanced',
        requirements: [
          t('كوبون بنسبة أو مبلغ ثابت، بتاريخ انتهاء وحد أقصى للاستخدام', 'Percentage or fixed coupons with expiry and max uses'),
          t('ما ينفعش الكوبون يتستخدم أكتر من الحد حتى مع requests متزامنة', 'A coupon must never exceed its limit, even under concurrent requests'),
          t('الخصم يتخزن في الطلب', 'The discount is stored on the order'),
        ],
        hints: [t('atomic UPDATE بشرط بدل SELECT ثم UPDATE', 'Use a conditional atomic UPDATE instead of SELECT then UPDATE')],
        solution: {
          lang: 'sql',
          code: `CREATE TABLE coupons (
  code TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('percent','fixed')),
  value INTEGER NOT NULL,
  max_uses INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE orders ADD COLUMN coupon_code TEXT REFERENCES coupons(code),
                   ADD COLUMN discount_cents INTEGER NOT NULL DEFAULT 0;

-- inside the checkout transaction: claim one use atomically
UPDATE coupons SET used = used + 1
WHERE code = $1 AND used < max_uses AND expires_at > now()
RETURNING kind, value;
-- 0 rows returned  => coupon invalid / exhausted => abort the transaction`,
        },
        explanation: t('الـ UPDATE المشروط atomic: الـ DB بيضمن إن شرط `used < max_uses` بيتفحص ويتعدل في نفس الخطوة، فمفيش race condition.', 'The conditional UPDATE is atomic: the database checks `used < max_uses` and increments in one step, so there is no race.'),
      },
    ],
    interview: [
      {
        q: t('اتنين بيشتروا آخر قطعة في نفس اللحظة. إيه اللي يحصل في نظامك؟', 'Two users buy the last item at the same instant. What happens in your system?'),
        a: t('الـ checkout بيعمل transaction و `SELECT ... FOR UPDATE` على المنتج. التاني بيستنى لحد ما الأول يعمل commit، وبعدين يشوف stock = 0 فياخد 409. ولو حصل bug، الـ `CHECK (stock >= 0)` بيرفض.', 'Checkout runs a transaction with `SELECT ... FOR UPDATE`. The second buyer waits until the first commits, then sees stock = 0 and gets 409. Even with a bug, `CHECK (stock >= 0)` rejects it.'),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إيه البديل لو الـ lock بقى bottleneck في flash sale؟', 'What is the alternative if the lock becomes a bottleneck during a flash sale?')],
      },
      {
        q: t('إزاي تخلي الـ webhook handler idempotent؟', 'How do you make a webhook handler idempotent?'),
        a: t('Stripe ممكن يبعت نفس الـ event أكتر من مرة. بخزن `event.id` في جدول processed_events بـ unique constraint، أو بعمل UPDATE مشروط بالحالة الحالية (`WHERE status = pending`). أي تكرار يبقى no-op.', 'Stripe may deliver the same event more than once. I store `event.id` in a processed_events table with a unique constraint, or use a state-conditional UPDATE (`WHERE status = pending`). Any duplicate becomes a no-op.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['projects-task-manager', 'projects-laravel-api', 'nestjs', 'laravel', 'express', 'sql', 'security', 'api-design'],
    realWorld: [
      t('Shopify و Amazon بيعتمدوا على نفس الـ invariants: snapshot للأسعار، reservations للمخزون، و webhooks idempotent.', 'Shopify and Amazon rely on the same invariants: price snapshots, stock reservations and idempotent webhooks.'),
      t('أي نظام فيه فلوس (حجوزات، اشتراكات) بيستخدم نفس نمط checkout + webhook.', 'Any system that handles money (bookings, subscriptions) uses the same checkout + webhook pattern.'),
    ],
  },
];
export default lessons;
