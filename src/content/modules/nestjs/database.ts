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
];

export default lessons;
