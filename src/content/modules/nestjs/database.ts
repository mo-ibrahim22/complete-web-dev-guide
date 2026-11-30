import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('التكامل مع قواعد البيانات', 'Database Integration');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. TypeORM
  {
    id: 'nestjs-typeorm',
    title: t('TypeORM مع PostgreSQL: Entities و Relations و Migrations و Transactions', 'TypeORM with PostgreSQL: Entities, Relations, Migrations and Transactions'),
    summary: t(
      'إزاي `@nestjs/typeorm` بيوصل الـ DataSource بالـ DI container، وإزاي تكتب entities و relations، تستخدم repositories و QueryBuilder، تعمل migrations صح، وتلف الشغل في transactions.',
      'How `@nestjs/typeorm` plugs the DataSource into the DI container, and how to write entities and relations, use repositories and the QueryBuilder, run migrations properly, and wrap work in transactions.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-modules-controllers-providers', 'nestjs-custom-providers-scopes', 'sql'],
    objectives: [
      t('تعمل config لـ TypeORM بـ `forRootAsync` من الـ ConfigService', 'Configure TypeORM with `forRootAsync` from the ConfigService'),
      t('تكتب entities و relations (1:N و M:N) صح', 'Write entities and relations (1:N and M:N) correctly'),
      t('تستخدم Repository و QueryBuilder وتتجنب N+1', 'Use the Repository and QueryBuilder and avoid N+1'),
      t('تولد وتشغل migrations بدل `synchronize`', 'Generate and run migrations instead of `synchronize`'),
      t('تعمل transactions بـ `DataSource.transaction` و QueryRunner', 'Run transactions with `DataSource.transaction` and the QueryRunner'),
    ],
    sections: [
      sec('setup', t('الإعداد: الـ DataSource جوه الـ DI', 'Setup: the DataSource inside DI'), [
        p(
          "TypeORM هو ORM بيعمل map بين TypeScript classes (entities) وجداول SQL. `@nestjs/typeorm` بيعمل dynamic module: `forRootAsync` بينشئ `DataSource` واحد ويسجله كـ provider، و `forFeature([User])` بيسجل `Repository<User>` كـ provider بـ token `getRepositoryToken(User)` تقدر تحقنه بـ `@InjectRepository(User)`. ده تطبيق مباشر للـ dynamic modules اللي شفناها في [[nestjs-dynamic-modules-circular-deps]].",
          "TypeORM is an ORM mapping TypeScript classes (entities) to SQL tables. `@nestjs/typeorm` is a dynamic module: `forRootAsync` creates a single `DataSource` and registers it as a provider, and `forFeature([User])` registers a `Repository<User>` provider under the token `getRepositoryToken(User)`, injectable with `@InjectRepository(User)`. It is a direct application of the dynamic modules from [[nestjs-dynamic-modules-circular-deps]].",
        ),
        code('typescript', `
          // app.module.ts
          @Module({
            imports: [
              ConfigModule.forRoot({ isGlobal: true }),
              TypeOrmModule.forRootAsync({
                inject: [ConfigService],
                useFactory: (config: ConfigService) => ({
                  type: 'postgres',
                  url: config.getOrThrow<string>('DATABASE_URL'),
                  autoLoadEntities: true,
                  synchronize: false,
                  migrations: ['dist/migrations/*.js'],
                  migrationsRun: false,
                  logging: config.get('NODE_ENV') === 'development' ? ['query', 'error'] : ['error'],
                  extra: { max: 20, idleTimeoutMillis: 30_000 },
                }),
              }),
              UsersModule,
              OrdersModule,
            ],
          })
          export class AppModule {}

          // orders.module.ts
          @Module({
            imports: [TypeOrmModule.forFeature([Order, OrderItem])],
            providers: [OrdersService],
            controllers: [OrdersController],
          })
          export class OrdersModule {}
        `, {
          notes: [
            [10, '`autoLoadEntities` بيجمع كل الـ entities المسجلة بـ `forFeature` بدل glob paths.', '`autoLoadEntities` collects every entity registered via `forFeature` instead of glob paths.'],
            [11, '`synchronize: true` بيعدل الـ schema أوتوماتيك — ممكن يمسح columns في الـ production. ممنوع خارج prototypes.', '`synchronize: true` alters the schema automatically — it can drop columns in production. Forbidden outside prototypes.'],
            [16, '`extra` بيروح للـ `pg` Pool: حجم الـ connection pool لكل instance.', '`extra` goes to the `pg` Pool: connection pool size per instance.'],
          ],
        }),
        tip(
          "MySQL نفس الكلام بـ `type: 'mysql'` و package `mysql2`. الفرق الحقيقي في الـ types (`jsonb` و `uuid` native في Postgres) وفي سلوك الـ locks.",
          "MySQL is the same with `type: 'mysql'` and the `mysql2` package. Real differences lie in types (`jsonb` and native `uuid` in Postgres) and locking behaviour.",
        ),
      ]),
      sec('entities', t('Entities و Relations', 'Entities and relations'), [
        code('typescript', `
          @Entity('users')
          export class User {
            @PrimaryGeneratedColumn('uuid') id: string;

            @Index({ unique: true })
            @Column({ length: 320 }) email: string;

            @Column({ select: false }) passwordHash: string;

            @OneToMany(() => Order, (o) => o.customer) orders: Order[];

            @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
          }

          @Entity('orders')
          export class Order {
            @PrimaryGeneratedColumn('uuid') id: string;

            @ManyToOne(() => User, (u) => u.orders, { nullable: false, onDelete: 'RESTRICT' })
            @JoinColumn({ name: 'customer_id' })
            customer: User;

            @Column({ name: 'customer_id' }) customerId: string;

            @Column({ type: 'enum', enum: ['pending', 'paid', 'shipped', 'cancelled'], default: 'pending' })
            status: 'pending' | 'paid' | 'shipped' | 'cancelled';

            @Column({ type: 'numeric', precision: 12, scale: 2, transformer: { to: (v: number) => v, from: (v: string) => Number(v) } })
            total: number;

            @OneToMany(() => OrderItem, (i) => i.order, { cascade: ['insert'] }) items: OrderItem[];

            @VersionColumn() version: number;
          }

          @Entity('products')
          export class Product {
            @PrimaryGeneratedColumn('uuid') id: string;
            @Column() name: string;
            @ManyToMany(() => Category)
            @JoinTable({ name: 'product_categories' })
            categories: Category[];
          }
        `, {
          title: t('entities', 'entities'),
          notes: [
            [8, '`select: false`: الـ hash مش هيرجع في أي query إلا لو طلبته صراحة `addSelect`.', '`select: false`: the hash is never returned unless explicitly requested with `addSelect`.'],
            [19, 'الـ `ManyToOne` هو صاحب الـ foreign key. `onDelete: RESTRICT` بيمنع مسح user عنده orders.', '`ManyToOne` owns the foreign key. `onDelete: RESTRICT` prevents deleting a user who has orders.'],
            [23, 'تعريف الـ FK column صراحة بيخليك تعمل `customerId` من غير ما تحمّل الـ user.', 'Declaring the FK column explicitly lets you set `customerId` without loading the user.'],
            [28, 'Postgres بيرجع `numeric` كـ string عشان الدقة — الـ transformer بيحوله. للفلوس الأفضل integer cents.', 'Postgres returns `numeric` as a string for precision — the transformer converts it. For money, integer cents are better.'],
            [33, '`@VersionColumn` = optimistic locking: الـ save بيفشل لو حد عدّل الصف في النص.', '`@VersionColumn` = optimistic locking: save fails if someone modified the row meanwhile.'],
          ],
        }),
        diagram(`
          erDiagram
            USERS ||--o{ ORDERS : places
            ORDERS ||--|{ ORDER_ITEMS : contains
            PRODUCTS ||--o{ ORDER_ITEMS : referenced
            PRODUCTS }o--o{ CATEGORIES : "product_categories"
        `),
      ]),
      sec('queries', t('Repository و QueryBuilder و مشكلة N+1', 'Repository, QueryBuilder and the N+1 problem'), [
        code('typescript', `
          @Injectable()
          export class OrdersService {
            constructor(@InjectRepository(Order) private orders: Repository<Order>) {}

            // simple: Repository API
            findMine(customerId: string, page = 1, limit = 20) {
              return this.orders.find({
                where: { customerId },
                relations: { items: { product: true } },
                order: { createdAt: 'DESC' },
                skip: (page - 1) * limit,
                take: limit,
              });
            }

            // complex: QueryBuilder (aggregates, joins, raw expressions)
            topCustomers(since: Date) {
              return this.orders
                .createQueryBuilder('o')
                .select('o.customerId', 'customerId')
                .addSelect('SUM(o.total)', 'revenue')
                .addSelect('COUNT(*)', 'orders')
                .where('o.status = :status', { status: 'paid' })
                .andWhere('o.createdAt >= :since', { since })
                .groupBy('o.customerId')
                .orderBy('revenue', 'DESC')
                .limit(10)
                .getRawMany<{ customerId: string; revenue: string; orders: string }>();
            }
          }
        `, {
          notes: [
            [9, '`relations` بيعمل JOIN في query واحدة بدل query لكل order (N+1).', '`relations` performs a JOIN in one query instead of a query per order (N+1).'],
            [23, 'الـ parameters (`:status`) بتتبعت كـ bound params — آمنة ضد SQL injection. عمرك ما تعمل string concatenation.', 'Parameters (`:status`) are sent as bound params — safe from SQL injection. Never concatenate strings.'],
          ],
          output: `
            SELECT "o"."customer_id" AS "customerId", SUM("o"."total") AS "revenue", COUNT(*) AS "orders"
            FROM "orders" "o" WHERE "o"."status" = $1 AND "o"."created_at" >= $2
            GROUP BY "o"."customer_id" ORDER BY revenue DESC LIMIT 10
          `,
        }),
        mistake(
          "`relations` + `skip/take` على one-to-many بيخلي TypeORM يعمل query إضافية بـ DISTINCT عشان الـ pagination تبقى صح — كويس، بس لو join كبير جداً الأحسن تجيب الـ ids الأول وبعدين الـ relations. وراقب الـ query log في الـ development دايماً.",
          "`relations` + `skip/take` on one-to-many makes TypeORM run an extra DISTINCT query to paginate correctly — fine, but for very large joins fetch ids first, then relations. Always watch the query log in development.",
        ),
      ]),
      sec('migrations', t('Migrations', 'Migrations'), [
        p(
          "الـ migration ملف فيه `up` و `down` بيغير الـ schema بشكل versioned. TypeORM CLI بيحتاج `DataSource` منفصل (مش جوه Nest) عشان يشتغل من الـ terminal. بتعمل `generate` (يقارن الـ entities بالـ DB ويكتب الـ SQL)، تراجع الـ SQL بعينك، وتعمل commit.",
          "A migration is a file with `up` and `down` that changes the schema in a versioned way. The TypeORM CLI needs a standalone `DataSource` (outside Nest) to run from the terminal. You `generate` (diff entities against the DB to produce SQL), review the SQL by eye, and commit.",
        ),
        code('typescript', `
          // src/data-source.ts  (used by the CLI only)
          import 'dotenv/config';
          import { DataSource } from 'typeorm';

          export default new DataSource({
            type: 'postgres',
            url: process.env.DATABASE_URL,
            entities: ['src/**/*.entity.ts'],
            migrations: ['src/migrations/*.ts'],
          });
        `),
        code('bash', `
          npx typeorm-ts-node-commonjs migration:generate src/migrations/AddOrderVersion -d src/data-source.ts
          npx typeorm-ts-node-commonjs migration:run -d src/data-source.ts
          npx typeorm-ts-node-commonjs migration:revert -d src/data-source.ts
        `),
        code('typescript', `
          export class AddOrderVersion1732950000000 implements MigrationInterface {
            async up(q: QueryRunner) {
              await q.query(\`ALTER TABLE "orders" ADD "version" integer NOT NULL DEFAULT 1\`);
              await q.query(\`CREATE INDEX CONCURRENTLY IF NOT EXISTS "idx_orders_customer_created" ON "orders" ("customer_id", "created_at" DESC)\`);
            }
            async down(q: QueryRunner) {
              await q.query(\`DROP INDEX IF EXISTS "idx_orders_customer_created"\`);
              await q.query(\`ALTER TABLE "orders" DROP COLUMN "version"\`);
            }
            transaction = false as const; // CONCURRENTLY cannot run inside a transaction
          }
        `, { notes: [[4, '`CONCURRENTLY` بيبني الـ index من غير ما يقفل الجدول للكتابة — مهم للجداول الكبيرة في الـ production.', '`CONCURRENTLY` builds the index without locking writes — important for large production tables.']] }),
        best(
          "شغّل الـ migrations كـ خطوة منفصلة في الـ deployment (job قبل ما الـ pods الجديدة تشتغل)، مش `migrationsRun: true` في كل instance — كذا instance هيحاولوا يشغلوها في نفس الوقت. واعمل migrations **backward compatible** (expand/contract) عشان الـ version القديمة تفضل شغالة أثناء الـ rolling deploy.",
          "Run migrations as a separate deployment step (a job before new pods start), not `migrationsRun: true` on every instance — multiple instances would race. Keep migrations **backward compatible** (expand/contract) so the old version keeps working during a rolling deploy.",
        ),
      ]),
      sec('transactions', t('Transactions', 'Transactions'), [
        p(
          "أي عملية فيها أكتر من write لازم يبقى all-or-nothing: إنشاء order + خصم المخزون + تسجيل payment. أسهل طريقة `dataSource.transaction(async (em) => ...)` — كل حاجة جوه الـ callback لازم تستخدم الـ `em` ده بالذات، مش الـ repositories المحقونة (دي على connection تانية برّه الـ transaction).",
          "Any operation with multiple writes must be all-or-nothing: create an order + decrement stock + record a payment. The simplest way is `dataSource.transaction(async (em) => ...)` — everything inside the callback must use that very `em`, not the injected repositories (those run on another connection outside the transaction).",
        ),
        code('typescript', `
          @Injectable()
          export class CheckoutService {
            constructor(private dataSource: DataSource) {}

            async placeOrder(customerId: string, lines: { productId: string; qty: number }[]) {
              return this.dataSource.transaction('READ COMMITTED', async (em) => {
                let total = 0;
                for (const line of lines) {
                  const res = await em
                    .createQueryBuilder()
                    .update(Product)
                    .set({ stock: () => 'stock - :qty' })
                    .where('id = :id AND stock >= :qty', { id: line.productId, qty: line.qty })
                    .returning(['price'])
                    .execute();
                  if (res.affected !== 1) throw new ConflictException(\`Out of stock: \${line.productId}\`);
                  total += Number(res.raw[0].price) * line.qty;
                }
                const order = em.create(Order, {
                  customerId,
                  total,
                  items: lines.map((l) => em.create(OrderItem, { productId: l.productId, qty: l.qty })),
                });
                return em.save(order);
              });
            }
          }
        `, {
          notes: [
            ['11-14', 'atomic conditional update: مفيش read ثم write (race). الـ DB هي اللي بتضمن إن المخزون مينزلش تحت الصفر.', 'An atomic conditional update: no read-then-write race. The DB guarantees stock never goes below zero.'],
            [16, 'أي exception جوه الـ callback = ROLLBACK أوتوماتيك.', 'Any exception inside the callback = automatic ROLLBACK.'],
          ],
          output: `
            START TRANSACTION
            UPDATE "products" SET "stock" = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING "price"
            INSERT INTO "orders" ... ; INSERT INTO "order_items" ...
            COMMIT
          `,
        }),
        info(
          "لو عايز الـ services الموجودة تشتغل جوه transaction من غير ما تمرر `em` في كل مكان، استخدم `typeorm-transactional` أو `@nestjs-cls/transactional` اللي بيحطوا الـ EntityManager في `AsyncLocalStorage`.",
          "To have existing services join a transaction without passing `em` everywhere, use `typeorm-transactional` or `@nestjs-cls/transactional`, which keep the EntityManager in `AsyncLocalStorage`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `synchronize: true` خطر في الـ production؟', 'Why is `synchronize: true` dangerous in production?'),
        options: [t('بطيء', 'It is slow'), t('ممكن يمسح أو يعدل columns وبيانات من غير migration متراجعة', 'It may drop or alter columns and data without a reviewed migration'), t('مش بيشتغل مع Postgres', 'It does not work with Postgres'), t('بيقفل الـ pool', 'It closes the pool')],
        answer: 1,
        explanation: t('rename لـ property ممكن يتفسر drop + add، فتضيع البيانات.', 'Renaming a property can be interpreted as drop + add, losing data.'),
        difficulty: 'beginner',
      },
      {
        q: t('جوه `dataSource.transaction(async (em) => ...)` استخدمت `this.ordersRepo.save()` المحقون. إيه اللي هيحصل؟', 'Inside `dataSource.transaction(async (em) => ...)` you call the injected `this.ordersRepo.save()`. What happens?'),
        options: [t('بيدخل في الـ transaction', 'It joins the transaction'), t('بيتنفذ على connection تانية برّه الـ transaction ومش هيعمل rollback', 'It runs on another connection outside the transaction and will not roll back'), t('Error', 'An error'), t('deadlock مضمون', 'A guaranteed deadlock')],
        answer: 1,
        explanation: t('لازم تستخدم `em.getRepository(Order)` أو `em.save`.', 'You must use `em.getRepository(Order)` or `em.save`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`@InjectRepository(User)` بيحقن إيه بالظبط؟', 'What exactly does `@InjectRepository(User)` inject?'),
        options: [t('الـ DataSource', 'The DataSource'), t('provider بـ token `getRepositoryToken(User)` اتسجل بـ `forFeature`', 'A provider under token `getRepositoryToken(User)` registered via `forFeature`'), t('instance جديدة من User', 'A new User instance'), t('Prisma client', 'A Prisma client')],
        answer: 1,
        explanation: t('من غير `forFeature([User])` في الـ module هتاخد "Nest can\'t resolve dependencies".', 'Without `forFeature([User])` in the module you get "Nest can\'t resolve dependencies".'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Cursor pagination', 'Cursor pagination'),
        difficulty: 'intermediate',
        requirements: [
          t('`GET /orders?cursor=...&limit=20` بترتيب `createdAt DESC, id DESC`', '`GET /orders?cursor=...&limit=20` ordered by `createdAt DESC, id DESC`'),
          t('الـ cursor = base64 لـ (createdAt, id) آخر عنصر', 'The cursor = base64 of the last item\'s (createdAt, id)'),
          t('من غير OFFSET', 'Without OFFSET'),
        ],
        solution: {
          lang: 'typescript',
          code: `async page(customerId: string, limit = 20, cursor?: string) {
  const qb = this.orders.createQueryBuilder('o')
    .where('o.customerId = :customerId', { customerId })
    .orderBy('o.createdAt', 'DESC').addOrderBy('o.id', 'DESC')
    .take(limit + 1);
  if (cursor) {
    const [createdAt, id] = JSON.parse(Buffer.from(cursor, 'base64url').toString());
    qb.andWhere('(o.createdAt, o.id) < (:createdAt, :id)', { createdAt, id });
  }
  const rows = await qb.getMany();
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return {
    items,
    nextCursor: hasMore && last ? Buffer.from(JSON.stringify([last.createdAt, last.id])).toString('base64url') : null,
  };
}`,
        },
        explanation: t('الـ row comparison مع index على (customer_id, created_at DESC, id DESC) بيخلي كل صفحة O(limit) مهما كانت عميقة، عكس OFFSET.', 'Row comparison with an index on (customer_id, created_at DESC, id DESC) keeps every page O(limit) regardless of depth, unlike OFFSET.'),
      },
    ],
    interview: [
      {
        q: t('إيه مشكلة N+1 وإزاي تحلها في TypeORM؟', 'What is the N+1 problem and how do you fix it in TypeORM?'),
        a: t('query للـ list وبعدين query لكل عنصر عشان الـ relation. الحل: `relations` أو `leftJoinAndSelect` في query واحدة، أو batch loading (DataLoader) في GraphQL. وراقب الـ query log.', 'One query for the list, then one per item for the relation. Fix: `relations` or `leftJoinAndSelect` in a single query, or batch loading (DataLoader) in GraphQL. Watch the query log.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تمنع overselling في checkout مع concurrency عالية؟', 'How do you prevent overselling at checkout under high concurrency?'),
        a: t('conditional atomic update (`stock = stock - n WHERE stock >= n`) وتتأكد من `affected`، جوه transaction. بدائل: `SELECT ... FOR UPDATE` (pessimistic) أو `@VersionColumn` (optimistic) مع retry.', 'A conditional atomic update (`stock = stock - n WHERE stock >= n`) checking `affected`, inside a transaction. Alternatives: `SELECT ... FOR UPDATE` (pessimistic) or `@VersionColumn` (optimistic) with retry.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('إزاي تشغل migrations في deployment فيه 10 instances؟', 'How do you run migrations in a deployment with 10 instances?'),
        a: t('خطوة واحدة منفصلة (CI job أو Kubernetes Job / init) قبل الـ rollout، مش من كل instance. والـ migrations تبقى backward compatible (expand → deploy → contract).', 'A single separate step (CI job or Kubernetes Job) before the rollout, not from each instance. Migrations stay backward compatible (expand → deploy → contract).'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-prisma', 'nestjs-mongoose', 'nestjs-config-module', 'sql', 'db-design'],
    realWorld: [
      t('أنظمة الـ e-commerce بتعتمد على transactions و conditional updates لمنع الـ overselling.', 'E-commerce systems rely on transactions and conditional updates to prevent overselling.'),
      t('فرق كتير بتشغل migrations كـ Kubernetes Job قبل الـ deploy.', 'Many teams run migrations as a Kubernetes Job before each deploy.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2. Prisma
  {
    id: 'nestjs-prisma',
    title: t('Prisma مع NestJS: Schema و Client و Relations و Migrations و Transactions', 'Prisma with NestJS: Schema, Client, Relations, Migrations and Transactions'),
    summary: t(
      'Prisma بيقلب الفكرة: الـ schema ملف واحد هو مصدر الحقيقة، ومنه بيتولد client بـ types دقيقة جداً. هنعمل `PrismaService`، CRUD، relations، migrations بـ `prisma migrate`، transactions (sequential و interactive)، ونقارنه بـ TypeORM.',
      'Prisma flips the idea: one schema file is the source of truth, and a precisely typed client is generated from it. We build a `PrismaService`, CRUD, relations, migrations with `prisma migrate`, transactions (sequential and interactive), and compare it with TypeORM.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-typeorm', 'nestjs-advanced-lifecycle-scopes'],
    objectives: [
      t('تكتب `schema.prisma` فيه models و relations و indexes و enums', 'Write a `schema.prisma` with models, relations, indexes and enums'),
      t('تعمل `PrismaService` كـ provider بيدير الـ connection مع الـ lifecycle hooks', 'Build a `PrismaService` provider that manages the connection with lifecycle hooks'),
      t('تعمل CRUD و nested writes و `select`/`include` وتفهم الـ types اللي بتتولد', 'Perform CRUD, nested writes and `select`/`include` and understand the generated types'),
      t('تفرق بين `migrate dev` و `migrate deploy` وتستخدم كل واحد في مكانه', 'Distinguish `migrate dev` from `migrate deploy` and use each in its place'),
      t('تختار بين `$transaction([...])` و interactive transactions و optimistic concurrency', 'Choose between `$transaction([...])`, interactive transactions and optimistic concurrency'),
    ],
    sections: [
      sec('what', t('Prisma بيشتغل إزاي؟', 'How does Prisma work?'), [
        p(
          "بص، في TypeORM الـ entity class هي اللي بتوصف الجدول بـ decorators. في Prisma الموضوع معكوس: بتكتب `schema.prisma` بـ DSL بسيطة، وأمر `prisma generate` بيولّد client كامل بـ TypeScript types متفصلة على كل query — يعني لو عملت `select: { email: true }` الـ return type نفسه بيبقى `{ email: string }` بس. مفيش classes ومفيش decorators، الـ data بترجع plain objects.",
          "In TypeORM the entity class describes the table with decorators. Prisma inverts this: you write `schema.prisma` in a small DSL, and `prisma generate` produces a full client with TypeScript types tailored to every query — if you `select: { email: true }`, the return type itself becomes just `{ email: string }`. No classes, no decorators; data comes back as plain objects.",
        ),
        diagram(t(`
          flowchart LR
            S["schema.prisma"] -->|"prisma migrate dev"| M["migrations/*.sql"]
            M -->|"prisma migrate deploy"| DB[("PostgreSQL")]
            S -->|"prisma generate"| C["Prisma Client + types"]
            C --> P["PrismaService في Nest"]
            P -->|"SQL عن طريق driver adapter"| DB
        `, `
          flowchart LR
            S["schema.prisma"] -->|"prisma migrate dev"| M["migrations/*.sql"]
            M -->|"prisma migrate deploy"| DB[("PostgreSQL")]
            S -->|"prisma generate"| C["Prisma Client + types"]
            C --> P["PrismaService in Nest"]
            P -->|"SQL via driver adapter"| DB
        `)),
        ul(
          ['**Prisma Schema**: الـ models والـ relations والـ datasource والـ generator في ملف واحد.', '**Prisma Schema**: models, relations, datasource and generator in one file.'],
          ['**Prisma Client**: الكود المتولد اللي بتعمل بيه queries (`prisma.user.findMany`).', '**Prisma Client**: generated code you query with (`prisma.user.findMany`).'],
          ['**Prisma Migrate**: بيقارن الـ schema بالـ migrations اللي فاتت ويكتب SQL migration جديدة.', '**Prisma Migrate**: diffs the schema against previous migrations and writes a new SQL migration.'],
        ),
        version(
          "Prisma 7 خلّى الـ client الجديد (من غير Rust query engine) هو الـ default: generator اسمه `prisma-client` بـ `output` إجباري، الـ connection بتتعمل بـ driver adapter (`@prisma/adapter-pg`)، والـ URL بتاع الـ CLI بقى في `prisma.config.ts`. في Prisma 5/6 كنت بتستخدم `prisma-client-js` و `url = env(\"DATABASE_URL\")` جوه الـ schema — هتلاقيه كتير في مشاريع قديمة.",
          "Prisma 7 made the new client (without the Rust query engine) the default: a generator called `prisma-client` with a mandatory `output`, connections made through a driver adapter (`@prisma/adapter-pg`), and the CLI URL moved to `prisma.config.ts`. In Prisma 5/6 you used `prisma-client-js` and `url = env(\"DATABASE_URL\")` inside the schema — you will still see it a lot in older projects.",
        ),
      ]),
      sec('schema', t('الـ Schema: models و relations', 'The schema: models and relations'), [
        code('text', `
          // prisma/schema.prisma
          generator client {
            provider = "prisma-client"
            output   = "../src/generated/prisma"
          }

          datasource db {
            provider = "postgresql"
          }

          enum OrderStatus {
            PENDING
            PAID
            SHIPPED
            CANCELLED
          }

          model User {
            id           String   @id @default(uuid())
            email        String   @unique
            passwordHash String   @map("password_hash")
            orders       Order[]
            createdAt    DateTime @default(now()) @map("created_at")

            @@map("users")
          }

          model Order {
            id         String      @id @default(uuid())
            customer   User        @relation(fields: [customerId], references: [id], onDelete: Restrict)
            customerId String      @map("customer_id")
            status     OrderStatus @default(PENDING)
            totalCents Int         @map("total_cents")
            version    Int         @default(1)
            items      OrderItem[]
            createdAt  DateTime    @default(now()) @map("created_at")

            @@index([customerId, createdAt(sort: Desc)])
            @@map("orders")
          }

          model OrderItem {
            id        String  @id @default(uuid())
            order     Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
            orderId   String  @map("order_id")
            product   Product @relation(fields: [productId], references: [id])
            productId String  @map("product_id")
            qty       Int

            @@map("order_items")
          }

          model Product {
            id         String      @id @default(uuid())
            name       String
            stock      Int
            priceCents Int         @map("price_cents")
            items      OrderItem[]
            categories Category[]
          }

          model Category {
            id       String    @id @default(uuid())
            name     String    @unique
            products Product[]
          }
        `, {
          title: t('schema.prisma', 'schema.prisma'),
          notes: [
            ['2-5', 'الـ generator الجديد بيكتب الـ client جوه `src` كـ TypeScript عادي، فبيتعمله compile مع باقي المشروع.', 'The new generator writes the client into `src` as plain TypeScript, so it compiles with the rest of the project.'],
            [22, '`@map` بيخلي الـ field في الكود camelCase والـ column في الـ DB snake_case.', '`@map` keeps the field camelCase in code and the column snake_case in the DB.'],
            [31, 'الـ relation field (`customer`) مش column — الـ column الحقيقي هو `customerId` اللي في `fields`.', 'The relation field (`customer`) is not a column — the real column is `customerId` listed in `fields`.'],
            [38, '`@@index` مركّب يخدم query "orders بتاعة customer مرتبة بالأحدث".', 'A composite `@@index` serving "a customer\'s orders, newest first".'],
            ['60-61', 'M:N ضمني: Prisma بيعمل join table اسمه `_CategoryToProduct` لوحده. لو محتاج columns زيادة على الـ relation اعمله model صريح.', 'Implicit M:N: Prisma creates a `_CategoryToProduct` join table itself. If the relation needs extra columns, make it an explicit model.'],
          ],
        }),
        code('typescript', `
          // prisma.config.ts (Prisma 7) — read by the CLI, not by the app
          import 'dotenv/config';
          import { defineConfig, env } from 'prisma/config';

          export default defineConfig({
            schema: 'prisma/schema.prisma',
            migrations: { path: 'prisma/migrations' },
            datasource: { url: env('DATABASE_URL') },
          });
        `),
        tip(
          "خزّن الفلوس كـ `Int` (cents) أو `Decimal`، مش `Float`. الـ `Decimal` في Prisma بيرجع object من `decimal.js` مش number، فخلي بالك وانت بتعمل serialize.",
          "Store money as `Int` (cents) or `Decimal`, never `Float`. Prisma's `Decimal` returns a `decimal.js` object, not a number, so take care when serializing.",
        ),
      ]),
      sec('service', t('الـ PrismaService: الـ client جوه الـ DI', 'PrismaService: the client inside DI'), [
        p(
          "مفيش package رسمي من Nest لـ Prisma، والـ pattern المعتمد في الـ docs بسيط: class بتعمل `extends PrismaClient` وتبقى `@Injectable()`، فتتحقن في أي service. instance واحدة (singleton) = connection pool واحد للـ process كله. بنحطها في `PrismaModule` عليه `@Global()` عشان مانعملش import في كل feature module.",
          "There is no official Nest package for Prisma, and the pattern from the docs is simple: a class that `extends PrismaClient` and is `@Injectable()`, so it can be injected anywhere. One instance (singleton) = one connection pool for the whole process. We put it in a `@Global()` `PrismaModule` so feature modules need not import it.",
        ),
        code('typescript', `
          // prisma/prisma.service.ts
          import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
          import { ConfigService } from '@nestjs/config';
          import { PrismaPg } from '@prisma/adapter-pg';
          import { PrismaClient } from '../generated/prisma/client';

          @Injectable()
          export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
            constructor(config: ConfigService) {
              super({
                adapter: new PrismaPg({ connectionString: config.getOrThrow<string>('DATABASE_URL') }),
                log: config.get('NODE_ENV') === 'development' ? ['query', 'warn', 'error'] : ['error'],
              });
            }

            async onModuleInit() {
              await this.$connect();
            }

            async onModuleDestroy() {
              await this.$disconnect();
            }
          }

          // prisma/prisma.module.ts
          @Global()
          @Module({ providers: [PrismaService], exports: [PrismaService] })
          export class PrismaModule {}
        `, {
          notes: [
            [11, 'الـ driver adapter بيستخدم `pg` المعروف — والـ pool settings بتاعته بتبقى في إيدك.', 'The driver adapter uses the familiar `pg` driver — its pool settings are in your hands.'],
            [17, '`$connect` في `onModuleInit` بيخلّي الـ app يفشل بدري لو الـ DB مش موجودة، بدل أول request.', '`$connect` in `onModuleInit` makes the app fail early if the DB is unreachable, instead of on the first request.'],
            [21, '`onModuleDestroy` بيتنادى بس لو عملت `app.enableShutdownHooks()` — شوف [[nestjs-deploy-production]].', '`onModuleDestroy` is only called if you enable `app.enableShutdownHooks()` — see [[nestjs-deploy-production]].'],
          ],
        }),
        warn(
          "عمرك ما تعمل `new PrismaClient()` جوه service أو جوه function بتتنادى كتير. كل instance بتفتح pool خاص بيها، ومع كام instance الـ DB بتوصل لـ `too many connections`.",
          "Never `new PrismaClient()` inside a service or a frequently called function. Each instance opens its own pool, and a few of them push the DB into `too many connections`.",
        ),
      ]),
      sec('crud', t('CRUD و relations و الـ types المتولدة', 'CRUD, relations and generated types'), [
        code('typescript', `
          @Injectable()
          export class OrdersService {
            constructor(private readonly prisma: PrismaService) {}

            findMine(customerId: string, page = 1, limit = 20) {
              return this.prisma.order.findMany({
                where: { customerId, status: { not: 'CANCELLED' } },
                include: { items: { include: { product: { select: { id: true, name: true } } } } },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
              });
            }

            async findOne(id: string) {
              const order = await this.prisma.order.findUnique({ where: { id } });
              if (!order) throw new NotFoundException('Order not found');
              return order;
            }

            create(customerId: string, items: { productId: string; qty: number }[], totalCents: number) {
              return this.prisma.order.create({
                data: {
                  customer: { connect: { id: customerId } },
                  totalCents,
                  items: { create: items },
                },
                include: { items: true },
              });
            }

            updateStatus(id: string, status: OrderStatus) {
              return this.prisma.order.update({ where: { id }, data: { status } });
            }

            revenueByStatus() {
              return this.prisma.order.groupBy({
                by: ['status'],
                _sum: { totalCents: true },
                _count: { _all: true },
              });
            }
          }
        `, {
          notes: [
            [8, '`include` بيجيب الـ relations في نفس الـ call (Prisma بيعمل queries مجمّعة أو JOIN) — مفيش N+1.', '`include` loads relations in the same call (Prisma batches queries or JOINs) — no N+1.'],
            ['24-26', 'nested write: الـ order والـ items بيتعملوا في transaction واحدة أوتوماتيك.', 'Nested write: the order and its items are created in one transaction automatically.'],
            [33, 'لو الـ id مش موجود `update` بيرمي `PrismaClientKnownRequestError` بكود `P2025`.', 'If the id does not exist `update` throws `PrismaClientKnownRequestError` with code `P2025`.'],
          ],
        }),
        p(
          "الـ types المتولدة هي أقوى حاجة في Prisma. تقدر تاخد الـ shape بالظبط لـ query معينة وتستخدمه في الـ DTO أو الـ response:",
          "The generated types are Prisma's strongest feature. You can derive the exact shape of a given query and reuse it in a DTO or response:",
        ),
        code('typescript', `
          import { Prisma } from '../generated/prisma/client';

          const orderWithItems = {
            include: { items: true },
          } satisfies Prisma.OrderDefaultArgs;
          export type OrderWithItems = Prisma.OrderGetPayload<typeof orderWithItems>;
          // { id: string; customerId: string; ...; items: { id: string; qty: number; ... }[] }
        `),
        h('تحويل أخطاء Prisma لـ HTTP', 'Mapping Prisma errors to HTTP'),
        code('typescript', `
          @Catch(Prisma.PrismaClientKnownRequestError)
          export class PrismaExceptionFilter implements ExceptionFilter {
            catch(e: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
              const res = host.switchToHttp().getResponse<Response>();
              const map: Record<string, [number, string]> = {
                P2002: [409, 'Unique constraint violated'],
                P2025: [404, 'Record not found'],
                P2003: [409, 'Foreign key constraint failed'],
              };
              const [status, message] = map[e.code] ?? [500, 'Database error'];
              res.status(status).json({ statusCode: status, message, code: e.code });
            }
          }
        `, {
          notes: [[6, '`P2002` = unique violation (مثلاً email متكرر) — الأصح يبقى 409 مش 500.', '`P2002` = unique violation (e.g. a duplicate email) — it should be 409, not 500.']],
        }),
        mistake(
          "ترجع الـ model كله للـ client: `prisma.user.findUnique` من غير `select` بيرجع `passwordHash`. Prisma مفيهوش `select: false` على مستوى الـ schema زي TypeORM، فلازم `select` صريح أو `omit` (متاح في Prisma 6.2+).",
          "Returning the whole model to the client: `prisma.user.findUnique` without `select` returns `passwordHash`. Prisma has no schema-level `select: false` like TypeORM, so you need an explicit `select` or `omit` (available in Prisma 6.2+).",
        ),
      ]),
      sec('migrations', t('Migrations: `migrate dev` ضد `migrate deploy`', 'Migrations: `migrate dev` vs `migrate deploy`'), [
        code('bash', `
          # development: diff schema -> new SQL migration -> apply -> regenerate client
          npx prisma migrate dev --name add_order_version

          # create the SQL file without applying it (to edit it by hand first)
          npx prisma migrate dev --create-only --name add_index_concurrently

          # production / CI: apply pending migrations only, never generate or reset
          npx prisma migrate deploy

          # regenerate the client (also run in your Docker build)
          npx prisma generate
        `, {
          output: `
            prisma/migrations/
              20261130101500_add_order_version/
                migration.sql
              migration_lock.toml
          `,
        }),
        table(
          [t('الأمر', 'Command'), t('بيعمل إيه', 'What it does'), t('فين', 'Where')],
          ['`migrate dev`', t('يولد migration، يطبقها، وممكن يعرض reset لو فيه drift', 'Generates a migration, applies it, may offer a reset on drift'), t('جهازك بس', 'Your machine only')],
          ['`migrate deploy`', t('يطبق الـ pending migrations بالترتيب، مبيولدش حاجة', 'Applies pending migrations in order, generates nothing'), t('CI و production', 'CI and production')],
          ['`db push`', t('يخلي الـ DB زي الـ schema من غير migration files', 'Syncs the DB to the schema without migration files'), t('prototypes بس', 'Prototypes only')],
          ['`migrate reset`', t('يمسح الـ DB ويعيد كل الـ migrations + seed', 'Drops the DB and replays all migrations + seed'), t('dev و test', 'Dev and test')],
        ),
        warn(
          "تغيير اسم field في الـ schema بيتفسر `DROP COLUMN` + `ADD COLUMN` = بيانات ضايعة. استخدم `--create-only` وعدل الـ SQL لـ `ALTER TABLE ... RENAME COLUMN` قبل ما تطبقها.",
          "Renaming a field in the schema is interpreted as `DROP COLUMN` + `ADD COLUMN` = lost data. Use `--create-only` and edit the SQL to `ALTER TABLE ... RENAME COLUMN` before applying it.",
        ),
      ]),
      sec('transactions', t('Transactions', 'Transactions'), [
        p(
          "Prisma عنده 3 مستويات: (1) nested writes — atomic لوحدها. (2) `$transaction([q1, q2])` — مجموعة queries مستقلة بتتنفذ مع بعض. (3) interactive transaction — callback بياخد `tx` وتقدر تعمل logic بين الـ queries. زي TypeORM بالظبط: جوه الـ callback لازم تستخدم `tx` مش `this.prisma`.",
          "Prisma offers three levels: (1) nested writes — atomic on their own. (2) `$transaction([q1, q2])` — independent queries run together. (3) An interactive transaction — a callback receiving `tx` so you can run logic between queries. Exactly as with TypeORM: inside the callback you must use `tx`, not `this.prisma`.",
        ),
        code('typescript', `
          async placeOrder(customerId: string, lines: { productId: string; qty: number }[]) {
            return this.prisma.$transaction(
              async (tx) => {
                let totalCents = 0;
                for (const line of lines) {
                  const res = await tx.product.updateMany({
                    where: { id: line.productId, stock: { gte: line.qty } },
                    data: { stock: { decrement: line.qty } },
                  });
                  if (res.count !== 1) throw new ConflictException(\`Out of stock: \${line.productId}\`);
                  const p = await tx.product.findUniqueOrThrow({ where: { id: line.productId }, select: { priceCents: true } });
                  totalCents += p.priceCents * line.qty;
                }
                return tx.order.create({
                  data: { customerId, totalCents, items: { create: lines } },
                });
              },
              { isolationLevel: 'ReadCommitted', timeout: 10_000, maxWait: 5_000 },
            );
          }

          // sequential (batch) transaction — no logic in between
          archiveOld(before: Date) {
            return this.prisma.$transaction([
              this.prisma.order.deleteMany({ where: { status: 'CANCELLED', createdAt: { lt: before } } }),
              this.prisma.auditLog.create({ data: { action: 'ARCHIVE_ORDERS' } }),
            ]);
          }
        `, {
          notes: [
            ['6-9', '`updateMany` بشرط `stock >= qty` = atomic conditional update، نفس فكرة TypeORM.', '`updateMany` guarded by `stock >= qty` = an atomic conditional update, same idea as with TypeORM.'],
            [18, 'الـ default timeout للـ interactive transaction 5 ثواني. transaction طويلة بتمسك connection و locks — خليها قصيرة ومفيهاش HTTP calls.', 'The default interactive transaction timeout is 5 seconds. Long transactions hold a connection and locks — keep them short with no HTTP calls inside.'],
          ],
          output: `
            BEGIN
            UPDATE "Product" SET "stock" = "stock" - $1 WHERE "id" = $2 AND "stock" >= $1
            SELECT "priceCents" FROM "Product" WHERE "id" = $1
            INSERT INTO "orders" ... ; INSERT INTO "order_items" ...
            COMMIT
          `,
        }),
        p(
          "Optimistic concurrency: استخدم الـ `version` في الـ `where` وزوده في الـ `data`. لو حد سبقك، `count` هيبقى صفر.",
          "Optimistic concurrency: put `version` in `where` and increment it in `data`. If someone beat you to it, `count` will be zero.",
        ),
        code('typescript', `
          const res = await this.prisma.order.updateMany({
            where: { id, version: dto.version },
            data: { status: dto.status, version: { increment: 1 } },
          });
          if (res.count === 0) throw new ConflictException('Order was modified, reload and retry');
        `),
      ]),
      sec('vs-typeorm', t('Prisma ضد TypeORM', 'Prisma vs TypeORM'), [
        table(
          [t('النقطة', 'Aspect'), 'Prisma', 'TypeORM'],
          [t('مصدر الحقيقة', 'Source of truth'), t('`schema.prisma` (DSL)', '`schema.prisma` (DSL)'), t('Entity classes بـ decorators', 'Entity classes with decorators')],
          [t('Type safety', 'Type safety'), t('ممتازة: الـ return type بيتغير حسب `select`/`include`', 'Excellent: return type follows `select`/`include`'), t('متوسطة: relations ممكن تبقى `undefined` من غير ما الـ type يقولك', 'Moderate: relations can be `undefined` without the type telling you')],
          [t('Migrations', 'Migrations'), t('SQL files بتتولد، سهلة المراجعة', 'Generated SQL files, easy to review'), t('TS files بتتولد من الـ diff', 'TS files generated from a diff')],
          [t('Queries معقدة', 'Complex queries'), t('`groupBy` محدود، والباقي بـ `$queryRaw` (tagged template آمن) أو TypedSQL', 'Limited `groupBy`; the rest via `$queryRaw` (safe tagged template) or TypedSQL'), t('QueryBuilder قوي جداً', 'Very powerful QueryBuilder')],
          [t('Patterns', 'Patterns'), t('Plain objects، مفيش lazy loading ولا Active Record', 'Plain objects, no lazy loading or Active Record'), t('Data Mapper أو Active Record، entity instances', 'Data Mapper or Active Record, entity instances')],
          [t('تكامل Nest', 'Nest integration'), t('`PrismaService` يدوي (سطور قليلة)', 'Hand-written `PrismaService` (a few lines)'), t('`@nestjs/typeorm` رسمي', 'Official `@nestjs/typeorm`')],
          [t('Databases', 'Databases'), t('Postgres, MySQL, SQLite, SQL Server, CockroachDB, MongoDB', 'Postgres, MySQL, SQLite, SQL Server, CockroachDB, MongoDB'), t('SQL DBs كتير + MongoDB (محدود)', 'Many SQL DBs + MongoDB (limited)')],
        ),
        best(
          "اختار Prisma لو الأولوية DX و type safety وفريق مش خبير SQL أوي. اختار TypeORM (أو Drizzle/Kysely) لو عندك queries تقارير معقدة كتير أو legacy schema محتاج تحكم دقيق. التفاصيل في [[nestjs-vs-pipeline-orm]].",
          "Choose Prisma when DX and type safety are the priority and the team is not SQL-heavy. Choose TypeORM (or Drizzle/Kysely) when you have many complex reporting queries or a legacy schema needing fine control. Details in [[nestjs-vs-pipeline-orm]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنعمل `PrismaService` واحد بدل `new PrismaClient()` في كل service؟', 'Why one `PrismaService` instead of `new PrismaClient()` in every service?'),
        options: [t('عشان الـ types', 'For the types'), t('كل client بيفتح connection pool خاص بيه، فهتستنزف connections الـ DB', 'Each client opens its own connection pool, exhausting DB connections'), t('Prisma مش بيشتغل من غير Nest', 'Prisma does not work without Nest'), t('عشان الـ migrations', 'For migrations')],
        answer: 1,
        explanation: t('Singleton provider = pool واحد لكل process، وبيتقفل صح في `onModuleDestroy`.', 'A singleton provider = one pool per process, closed properly in `onModuleDestroy`.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي أمر يتشغل في الـ CI/production pipeline؟', 'Which command belongs in the CI/production pipeline?'),
        options: ['`prisma migrate dev`', '`prisma db push`', '`prisma migrate deploy`', '`prisma migrate reset`'],
        answer: 2,
        explanation: t('`migrate deploy` بيطبق الـ migrations الموجودة بس، ومبيعملش reset ولا يولد migrations جديدة.', '`migrate deploy` only applies existing migrations, never resets or generates new ones.'),
        difficulty: 'intermediate',
      },
      {
        q: t('جوه `prisma.$transaction(async (tx) => ...)` كتبت `this.prisma.order.create(...)`. النتيجة؟', 'Inside `prisma.$transaction(async (tx) => ...)` you wrote `this.prisma.order.create(...)`. Result?'),
        options: [t('بيدخل في الـ transaction', 'It joins the transaction'), t('بيتنفذ برّه الـ transaction ومش هيعمل rollback لو حصل error', 'It runs outside the transaction and will not roll back on error'), t('compile error', 'A compile error'), t('Prisma بيرمي exception', 'Prisma throws')],
        answer: 1,
        explanation: t('`tx` هو الـ client المربوط بالـ transaction. أي client تاني على connection تانية.', '`tx` is the transaction-bound client. Any other client is on another connection.'),
        difficulty: 'intermediate',
      },
      {
        q: t('غيرت اسم field من `name` لـ `fullName` وعملت `migrate dev`. إيه الخطر؟', 'You renamed a field from `name` to `fullName` and ran `migrate dev`. What is the risk?'),
        options: [t('مفيش', 'None'), t('الـ migration ممكن تعمل DROP + ADD وتضيع البيانات', 'The migration may DROP + ADD and lose the data'), t('الـ client مش هيتولد', 'The client will not generate'), t('Prisma هيرفض', 'Prisma refuses')],
        answer: 1,
        explanation: t('استخدم `--create-only` وعدل الـ SQL لـ RENAME COLUMN.', 'Use `--create-only` and edit the SQL to RENAME COLUMN.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Users module بـ Prisma', 'A Users module with Prisma'),
        difficulty: 'intermediate',
        requirements: [
          t('`POST /users` بيعمل hash للـ password ويرجع 409 لو الـ email موجود (P2002)', '`POST /users` hashes the password and returns 409 when the email exists (P2002)'),
          t('`GET /users/:id` مبيرجعش `passwordHash` أبداً', '`GET /users/:id` never returns `passwordHash`'),
          t('استخدم `PrismaService` المحقون', 'Use the injected `PrismaService`'),
        ],
        hints: [t('اعمل `const publicUser = { id: true, email: true, createdAt: true } as const` واستخدمه في `select`.', 'Define `const publicUser = { id: true, email: true, createdAt: true } as const` and reuse it in `select`.')],
        expected: t('الـ response فيه `id` و `email` و `createdAt` بس، و duplicate email = 409.', 'The response contains only `id`, `email` and `createdAt`, and a duplicate email = 409.'),
        solution: {
          lang: 'typescript',
          code: `const publicUser = { id: true, email: true, createdAt: true } as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    try {
      return await this.prisma.user.create({
        data: { email: dto.email.toLowerCase(), passwordHash: await argon2.hash(dto.password) },
        select: publicUser,
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Email already registered');
      }
      throw e;
    }
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicUser });
    if (!user) throw new NotFoundException();
    return user;
  }
}`,
        },
        explanation: t('بنعتمد على الـ unique constraint في الـ DB بدل "check then insert" اللي فيه race condition، وبنحول `P2002` لـ 409.', 'We rely on the DB unique constraint instead of a racy "check then insert", and map `P2002` to 409.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق الجوهري بين Prisma و TypeORM في الـ type safety؟', 'What is the core difference between Prisma and TypeORM in type safety?'),
        a: t('Prisma بيولّد types من الـ schema، والـ return type بيتحسب من الـ `select`/`include` اللي كتبته، فمستحيل توصل لـ relation مجبتهاش. في TypeORM الـ entity type ثابت، فالـ `user.orders` ممكن تبقى `undefined` runtime والـ compiler مش واخد باله.', 'Prisma generates types from the schema, and the return type is computed from your `select`/`include`, so you cannot access an unloaded relation. In TypeORM the entity type is fixed, so `user.orders` may be `undefined` at runtime without the compiler noticing.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل Prisma مع NestJS بشكل production-ready؟', 'How do you set up Prisma with NestJS in a production-ready way?'),
        a: t('`PrismaService extends PrismaClient` singleton في `@Global()` module، `$connect` في `onModuleInit` و `$disconnect` في `onModuleDestroy` مع `enableShutdownHooks`، config من `ConfigService`، exception filter لأكواد P2002/P2025، `prisma generate` في الـ build، و `migrate deploy` كـ step منفصل قبل الـ rollout.', 'A singleton `PrismaService extends PrismaClient` in a `@Global()` module, `$connect` in `onModuleInit` and `$disconnect` in `onModuleDestroy` with `enableShutdownHooks`, config from `ConfigService`, an exception filter for P2002/P2025, `prisma generate` in the build, and `migrate deploy` as a separate step before rollout.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('محتاج query تقارير فيها window functions. تعمل إيه في Prisma؟', 'You need a reporting query with window functions. What do you do in Prisma?'),
        a: t('`$queryRaw` كـ tagged template — الـ `${...}` values بتتبعت parameters فآمنة. أو TypedSQL (ملفات `.sql` بتتولد لها types). عمرك ما تستخدم `$queryRawUnsafe` مع input من الـ user.', '`$queryRaw` as a tagged template — the `${...}` values are sent as parameters, so it is safe. Or TypedSQL (`.sql` files with generated types). Never use `$queryRawUnsafe` with user input.'),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['nestjs-typeorm', 'nestjs-mongoose', 'nestjs-config-module', 'nestjs-vs-pipeline-orm', 'sql', 'db-design'],
    realWorld: [
      t('Startups كتير بتختار Prisma مع NestJS عشان الـ onboarding السريع والـ types اللي بتمسك الأخطاء بدري.', 'Many startups pick Prisma with NestJS for fast onboarding and types that catch errors early.'),
      t('الـ pipeline المعتاد: `prisma generate` جوه Docker build، و `prisma migrate deploy` كـ job قبل الـ deploy.', 'The usual pipeline: `prisma generate` inside the Docker build, and `prisma migrate deploy` as a job before deploying.'),
    ],
  },
];

export default lessons;
