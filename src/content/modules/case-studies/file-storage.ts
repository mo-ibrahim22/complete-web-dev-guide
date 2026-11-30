import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-file-storage',
    title: t('تصميم نظام رفع وتخزين الملفات (زي Google Drive / Dropbox)', 'Designing File Upload & Storage (like Google Drive / Dropbox)'),
    summary: t(
      'تصميم خدمة تخزين ملفات: الرفع المباشر لـ object storage بـ presigned URLs، الـ multipart والـ resumable uploads، الـ chunking والـ dedup، الـ metadata، المشاركة، الـ virus scanning، والـ CDN.',
      'Designing a file storage service: direct-to-object-storage uploads with presigned URLs, multipart and resumable uploads, chunking and dedup, metadata, sharing, virus scanning and CDN delivery.',
    ),
    difficulty: 'advanced',
    minutes: 28,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['case-studies-url-shortener', 'scalability'],
    objectives: [
      t('تفصل الـ metadata عن الـ bytes وتعرف ليه', 'Separate metadata from bytes and explain why'),
      t('تصمم رفع مباشر لـ S3 بـ presigned URLs من غير ما الملفات تعدي على الـ API servers', 'Design direct-to-S3 uploads with presigned URLs so bytes never cross API servers'),
      t('تطبق multipart/resumable uploads للملفات الكبيرة والشبكات الضعيفة', 'Implement multipart/resumable uploads for large files and weak networks'),
      t('تستخدم content-addressed chunks للـ dedup والـ sync', 'Use content-addressed chunks for dedup and sync'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          "أي تطبيق تقريباً محتاج يرفع ملفات: صورة بروفايل، فاتورة PDF، فيديو 2GB. أول حل بيعمله الناس: `multer` في Express والملف يتخزن على disk السيرفر. ده بيقع أول ما تبقى عندك سيرفرين (الملف على أنهي واحد؟)، وبيقع تاني لما 100 مستخدم يرفعوا فيديوهات مع بعض (الـ RAM والـ bandwidth بتوع الـ API خلصوا).",
          "Almost every app uploads files: a profile picture, a PDF invoice, a 2 GB video. The first approach people take: `multer` in Express storing files on the server disk. That breaks the moment you have two servers (which one has the file?) and again when 100 users upload videos simultaneously (API RAM and bandwidth exhausted).",
        ),
        p(
          "هنصمم خدمة زي Google Drive مبسطة: رفع، تنزيل، فولدرات، مشاركة، versioning، و sync للـ desktop client.",
          "We will design a simplified Google Drive: upload, download, folders, sharing, versioning and desktop-client sync.",
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ["رفع ملفات لحد 50GB، مع استكمال الرفع لو النت قطع (resumable).", "Upload files up to 50 GB, resuming after network drops (resumable)."],
          ["تنزيل سريع من أي مكان، و streaming للفيديو.", "Fast downloads anywhere, and video streaming."],
          ["فولدرات، rename، move، delete (trash لمدة 30 يوم).", "Folders, rename, move, delete (trash for 30 days)."],
          ["مشاركة مع مستخدمين (viewer/editor) أو بلينك عام.", "Share with users (viewer/editor) or via a public link."],
          ["Versioning: آخر 100 نسخة من كل ملف.", "Versioning: last 100 versions of each file."],
          ["Thumbnails للصور والـ PDFs، و virus scan قبل ما الملف يبقى متاح.", "Thumbnails for images and PDFs, and virus scanning before a file becomes available."],
          ["Desktop sync: لما ملف يتغير يترفع الجزء اللي اتغير بس.", "Desktop sync: when a file changes, only the changed part is uploaded."],
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          ['Durability', '99.999999999% (11 nines)', t('ملف ضايع = ثقة ضايعة للأبد', 'A lost file is trust lost forever')],
          ['Availability', '99.9% upload, 99.99% download', t('التنزيل أهم', 'Downloads matter more')],
          [t('المستخدمين', 'Users'), t('50M، 10M DAU', '50M, 10M DAU'), t('افتراض', 'Assumption')],
          [t('Metadata ops latency', 'Metadata ops latency'), 'p99 < 200ms', t('فتح فولدر لازم يبقى فوري', 'Opening a folder must feel instant')],
          [t('Consistency', 'Consistency'), t('strong للـ metadata', 'Strong for metadata'), t('بعد الرفع الملف لازم يظهر فوراً في الفولدر', 'After upload the file must appear in the folder immediately')],
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Storage: 50M users * avg 10 GB used = 500 PB logical
            dedup + compression saves ~30% → ~350 PB physical (S3/erasure coding handles redundancy)
          Uploads: 10M DAU * 2 files/day = 20M uploads/day ≈ 230/s, avg size 5 MB
            ingress ≈ 230 * 5 MB ≈ 1.15 GB/s ≈ 9 Gbps
          Downloads: 5x uploads ≈ 1,150/s → ~45 Gbps egress (mostly served by CDN)
          Metadata: 50M users * 2,000 files * 500B ≈ 50 TB of rows → must be sharded
          Metadata ops (list, rename, share): ~20k/s
        `),
        tip(
          "لاحظ إن 9 Gbps ingress لو عدّت على API servers هتحتاج عشرات السيرفرات بس عشان تنقل bytes. الرفع المباشر لـ S3 بيشيل ده كله من على كتافنا.",
          "Notice that 9 Gbps of ingress through API servers would need dozens of machines just to shovel bytes. Direct uploads to S3 take all of that off our shoulders.",
        ),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart LR
            C["Web / mobile / desktop client"] -- "1 metadata + presign" --> API["Files API"]
            API --> MDB[("Metadata DB - Postgres sharded by owner")]
            API --> CACHE[("Redis - folder listings, permissions")]
            C -- "2 PUT bytes directly" --> S3[("Object storage - S3 / GCS / MinIO")]
            S3 -- "3 ObjectCreated event" --> Q[["SQS / Kafka"]]
            Q --> SCAN["Virus scanner - ClamAV"]
            Q --> THUMB["Thumbnail + preview workers"]
            SCAN --> API
            THUMB --> S3
            C -- "4 download via signed URL" --> CDN["CDN - CloudFront"]
            CDN --> S3
            API --> SYNC["Sync notifier - long poll / WebSocket"]
            SYNC --> C
        `, t('الـ bytes بتروح لـ S3 مباشرة؛ الـ API بيتعامل مع الـ metadata والصلاحيات بس.', 'Bytes go straight to S3; the API only handles metadata and permissions.')),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility'), t('ملاحظات', 'Notes')],
          ['Files API', t('الفولدرات، الصلاحيات، إصدار presigned URLs، تأكيد الرفع', 'Folders, permissions, issuing presigned URLs, completing uploads'), t('stateless، مش بيلمس الـ bytes', 'Stateless; never touches bytes')],
          ['Object storage', t('تخزين الـ chunks/الملفات بـ durability عالية', 'Stores chunks/files with high durability'), t('S3: 11 nines، erasure coding عبر AZs', 'S3: 11 nines, erasure coding across AZs')],
          ['Metadata DB', t('شجرة الملفات، الإصدارات، المشاركات، الـ quotas', 'File tree, versions, shares, quotas'), t('Postgres sharded بالـ owner_id (Citus/Vitess)', 'Postgres sharded by owner_id (Citus/Vitess)')],
          ['Processing workers', t('virus scan، thumbnails، استخراج نص للـ search', 'Virus scan, thumbnails, text extraction for search'), t('async عن طريق S3 events', 'Async via S3 events')],
          ['CDN', t('التنزيل من أقرب edge', 'Downloads from the nearest edge'), t('signed URLs/cookies بعمر قصير', 'Short-lived signed URLs/cookies')],
          ['Sync notifier', t('يقول للـ desktop clients إن فيه تغيير', 'Tells desktop clients something changed'), t('بيبعت cursor مش الملف', 'Sends a cursor, not the file')],
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        diagram(`
          erDiagram
            USERS ||--o{ NODES : owns
            NODES ||--o{ NODES : contains
            NODES ||--o{ FILE_VERSIONS : has
            FILE_VERSIONS ||--o{ VERSION_CHUNKS : made_of
            CHUNKS ||--o{ VERSION_CHUNKS : referenced_by
            NODES ||--o{ SHARES : shared_via
            NODES {
              uuid id PK
              bigint owner_id
              uuid parent_id FK
              string name
              string kind
              uuid current_version_id
              timestamptz trashed_at
            }
            FILE_VERSIONS {
              uuid id PK
              uuid node_id FK
              bigint size
              string sha256
              string status
              timestamptz created_at
            }
            CHUNKS {
              string hash PK
              int size
              int ref_count
            }
            SHARES {
              uuid node_id PK
              bigint grantee_id PK
              string role
            }
        `),
        code('sql', `
          CREATE TABLE nodes (
            id                 uuid PRIMARY KEY,
            owner_id           bigint NOT NULL,             -- shard key
            parent_id          uuid REFERENCES nodes(id),
            name               text NOT NULL,
            kind               text NOT NULL CHECK (kind IN ('file','folder')),
            current_version_id uuid,
            trashed_at         timestamptz,
            updated_at         timestamptz NOT NULL DEFAULT now()
          );
          CREATE UNIQUE INDEX ON nodes (parent_id, name) WHERE trashed_at IS NULL;  -- no two "a.pdf" in one folder
          CREATE INDEX ON nodes (owner_id, parent_id) WHERE trashed_at IS NULL;

          CREATE TABLE file_versions (
            id         uuid PRIMARY KEY,
            node_id    uuid NOT NULL REFERENCES nodes(id),
            size       bigint NOT NULL,
            sha256     char(64) NOT NULL,
            status     text NOT NULL DEFAULT 'uploading'   -- uploading → scanning → ready | infected
          );
        `, {
          notes: [
            [3, "كل ملفات المستخدم على shard واحد، فعرض فولدر = query على shard واحد.", "All of a user's files live on one shard, so listing a folder is a single-shard query."],
            [11, "partial unique index: الاسم unique جوه الفولدر للملفات اللي مش في الـ trash بس — فتقدر تمسح a.pdf وترفع واحد جديد بنفس الاسم.", "Partial unique index: names are unique within a folder only for non-trashed files — so you can trash a.pdf and upload a new one with the same name."],
            [19, "الـ status machine: الملف مايتنزلش لحد ما يبقى ready.", "Status machine: a file cannot be downloaded until it is ready."],
          ],
        }),
        info(
          "ليه مش بنخزن الملفات في الـ DB كـ BLOB؟ الـ DB backups هتبقى بالـ petabytes، الـ replication هتبطأ، وكل تنزيل هيستهلك connection. الـ object storage مصمم لـ bytes رخيصة ودائمة؛ الـ DB مصمم لـ queries على metadata.",
          "Why not store files as BLOBs in the DB? Backups would be petabytes, replication would crawl, and every download would hold a connection. Object storage is built for cheap durable bytes; databases for queries over metadata.",
        ),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        code('http', `
          POST /v1/uploads
          Authorization: Bearer eyJ...
          { "parentId": "f3a1...", "name": "contract.pdf", "size": 734003200, "sha256": "9f86d08...", "contentType": "application/pdf" }

          HTTP/1.1 201 Created
          {
            "uploadId": "up_7Hk2...",
            "versionId": "v_01JDX...",
            "partSize": 16777216,
            "parts": [
              { "partNumber": 1, "url": "https://bucket.s3.amazonaws.com/u/42/v_01JDX?partNumber=1&uploadId=...&X-Amz-Signature=..." },
              { "partNumber": 2, "url": "..." }
            ],
            "expiresAt": "2026-11-29T20:00:00Z"
          }
        `),
        code('http', `
          PUT https://bucket.s3.amazonaws.com/u/42/v_01JDX?partNumber=1&uploadId=...&X-Amz-Signature=...
          Content-Length: 16777216
          <16 MB of bytes>

          HTTP/1.1 200 OK
          ETag: "a54357aff0632cce46d942af68356b38"

          POST /v1/uploads/up_7Hk2/complete
          { "parts": [ { "partNumber": 1, "etag": "a54357af..." }, { "partNumber": 2, "etag": "0c78aef8..." } ] }
          HTTP/1.1 202 Accepted
          { "nodeId": "n_9x...", "status": "scanning" }

          GET /v1/files/n_9x/download
          HTTP/1.1 302 Found
          Location: https://cdn.example.com/u/42/v_01JDX?Expires=1764446400&Signature=...&Key-Pair-Id=...
        `),
        tip(
          "الـ presigned URL ده عبارة عن صلاحية مؤقتة موقعة: «مسموح بـ PUT على الـ key ده لمدة 15 دقيقة، وبالـ Content-Length ده». الـ client مش محتاج AWS credentials، والـ API مش بيشوف ولا byte.",
          "A presigned URL is a temporary signed permission: “PUT is allowed on this key for 15 minutes with this Content-Length.” The client needs no AWS credentials, and the API never sees a byte.",
        ),
      ]),
      sec('data-flow', t('مسار الرفع', 'Upload data flow'), [
        diagram(`
          sequenceDiagram
            participant C as Client
            participant A as Files API
            participant D as Metadata DB
            participant S as S3
            participant Q as Event queue
            participant V as Scanner
            C->>A: POST /uploads name, size, sha256
            A->>A: check permission + quota
            A->>D: INSERT version status uploading
            A->>S: CreateMultipartUpload
            A-->>C: uploadId + presigned part URLs
            par parallel parts
              C->>S: PUT part 1
              C->>S: PUT part 2
              C->>S: PUT part 3
            end
            C->>A: POST /complete with ETags
            A->>S: CompleteMultipartUpload
            A->>D: status scanning
            S-)Q: ObjectCreated
            Q->>V: scan object
            V->>A: clean
            A->>D: status ready, set current_version
            A-)C: sync event file ready
        `),
        ol(
          ["الـ quota بتتحجز **قبل** الرفع (reserve) وتتأكد بعده — عشان مايعديش حد الـ 15GB برفع 10 ملفات بالتوازي.", "Quota is reserved **before** upload and confirmed after — so nobody exceeds 15 GB by uploading 10 files in parallel."],
          ["الأجزاء بتترفع بالتوازي (4-6 في نفس الوقت) — ده بيستغل الـ bandwidth أحسن من stream واحد.", "Parts upload in parallel (4–6 at a time) — this uses bandwidth better than one stream."],
          ["لو النت قطع، الـ client يسأل `GET /uploads/:id` عن الأجزاء اللي خلصت ويكمل الباقي.", "If the network drops, the client asks `GET /uploads/:id` which parts completed and resumes the rest."],
          ["Lifecycle rule على الـ bucket: multipart uploads مش مكتملة بعد 7 أيام تتمسح — وإلا بتدفع على أجزاء يتيمة.", "A bucket lifecycle rule aborts incomplete multipart uploads after 7 days — otherwise you pay for orphaned parts."],
        ),
      ]),
      sec('chunking', t('الـ Chunking والـ dedup والـ sync', 'Chunking, dedup and sync'), [
        p(
          "للـ desktop sync زي Dropbox: الملف بيتقسم لـ chunks (مثلاً 4MB)، وكل chunk اسمه = SHA-256 بتاعه (content-addressed). الـ version = قايمة مرتبة من الـ hashes. لما تعدل سطر في ملف Excel 200MB، chunk واحد بس بيتغير، فبترفع 4MB مش 200MB.",
          "For desktop sync like Dropbox: files are split into chunks (e.g. 4 MB), and each chunk's name is its SHA-256 (content-addressed). A version is an ordered list of hashes. Edit one line of a 200 MB spreadsheet and only one chunk changes, so you upload 4 MB, not 200 MB.",
        ),
        code('typescript', `
          async function syncFile(path: string, nodeId: string) {
            const chunks = await chunkFile(path, 4 * 1024 * 1024);          // [{ hash, offset, size }]
            const { missing } = await api.post('/v1/chunks/check', { hashes: chunks.map((c) => c.hash) });

            const toUpload = chunks.filter((c) => missing.includes(c.hash));
            const urls = await api.post('/v1/chunks/presign', { hashes: toUpload.map((c) => c.hash) });
            await pMap(toUpload, (c) => putChunk(urls[c.hash], path, c), { concurrency: 4 });

            await api.post('/v1/files/' + nodeId + '/versions', {
              baseVersionId: localState.versionId(nodeId),   // optimistic concurrency
              chunks: chunks.map((c) => c.hash),
            });
          }
        `, {
          notes: [
            [3, "السيرفر بيقول أنهي hashes مش عنده. الـ chunks الموجودة (من نسخة قديمة أو حتى من مستخدم تاني) مش بتترفع.", "The server reports which hashes it lacks. Existing chunks (from an old version or even another user) are not uploaded."],
            [10, "لو حد تاني عدّل الملف من بعد الـ baseVersion، السيرفر يرجع 409 والـ client يعمل conflicted copy.", "If someone else modified the file after baseVersion, the server returns 409 and the client creates a conflicted copy."],
          ],
        }),
        warn(
          "الـ cross-user dedup بيوفر storage بس فيه privacy leak: حد يقدر يعرف إن ملف معين موجود عند حد تاني لما الرفع يخلص فوراً. الحل: dedup جوه حساب المستخدم بس، أو convergent encryption بحذر.",
          "Cross-user dedup saves storage but leaks privacy: someone can learn a specific file exists elsewhere when the upload completes instantly. Fix: dedup only within a user's account, or use convergent encryption carefully.",
        ),
      ]),
      sec('auth', t('الـ Authentication والصلاحيات', 'Authentication and permissions'), [
        ul(
          ["المستخدم بيعمل login بالـ JWT من [[case-studies-auth-system]]. الـ Files API بيشيك الصلاحية على الـ node: owner، أو share مباشر، أو share على أي فولدر أب (inherited).", "Users authenticate with the JWT from [[case-studies-auth-system]]. The Files API checks node permission: owner, a direct share, or a share on any ancestor folder (inherited)."],
          ["الـ inherited permissions بتتحسب بـ recursive CTE على الـ parent chain، ونعملها cache في Redis لكل (user, node) لمدة 5 دقائق.", "Inherited permissions are computed with a recursive CTE up the parent chain and cached in Redis per (user, node) for 5 minutes."],
          ["الـ bucket نفسه private بالكامل (Block Public Access). مفيش وصول غير بـ presigned/CDN-signed URLs بعمر 5-15 دقيقة.", "The bucket is fully private (Block Public Access). Access only through presigned/CDN-signed URLs living 5–15 minutes."],
          ["الـ presigned PUT مربوط بـ key محدد ومش بيسمح بالكتابة فوق ملف حد تاني — الـ key بيتولد من السيرفر (`u/{owner}/{versionId}`) مش من اسم الملف.", "The presigned PUT is bound to a specific key and cannot overwrite another user's file — the key is server-generated (`u/{owner}/{versionId}`), not taken from the filename."],
          ["Public links: token عشوائي 128-bit، اختياري باسورد وتاريخ انتهاء.", "Public links: a random 128-bit token, optional password and expiry."],
        ),
        mistake(
          "إنك تثق في الـ `Content-Type` والامتداد اللي جاي من الـ client. حد يرفع `invoice.pdf` وهو HTML فيه JavaScript، وتعرضه من نفس الـ domain بتاعك = stored XSS. قدّم الملفات من domain منفصل (`usercontent.example.com`) مع `Content-Disposition: attachment` و `X-Content-Type-Options: nosniff`.",
          "Trusting the client's `Content-Type` and extension. Someone uploads `invoice.pdf` that is really HTML with JavaScript; serve it from your main domain and you have stored XSS. Serve user files from a separate domain (`usercontent.example.com`) with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.",
        ),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        ul(
          ["**الملفات**: الـ CDN. الـ key بتاع الـ object فيه الـ versionId فهو immutable → `Cache-Control: public, max-age=31536000, immutable` جوه الـ CDN، والـ signed URL بيتحكم في الوصول.", "**Files**: the CDN. The object key includes the versionId so it is immutable → `Cache-Control: public, max-age=31536000, immutable` inside the CDN, while the signed URL controls access."],
          ["**Folder listings**: Redis بـ key `ls:{nodeId}` و invalidate عند أي تغيير في الفولدر.", "**Folder listings**: Redis at `ls:{nodeId}`, invalidated on any change in the folder."],
          ["**Thumbnails**: صغيرة وكتير الطلب — CDN مع cache طويل.", "**Thumbnails**: small and heavily requested — CDN with long caching."],
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ["الـ object storage بيعمل scale لوحده عملياً. خلي بالك من S3 request rate: 3,500 PUT و 5,500 GET في الثانية لكل prefix — عشان كده الـ key يبدأ بـ hash أو owner id موزع.", "Object storage scales practically on its own. Mind S3 request rates: 3,500 PUT and 5,500 GET per second per prefix — so keys start with a hash or a well-distributed owner id."],
          ["الـ metadata DB هو اللي محتاج تفكير: shard بالـ owner_id. المشكلة: الفولدرات المشتركة بين users على shards مختلفة — الـ share row بيتكتب على shard الـ grantee كمان (denormalized) عشان «Shared with me» تبقى query على shard واحد.", "The metadata DB needs real thought: shard by owner_id. The problem: folders shared across users on different shards — the share row is also written to the grantee's shard (denormalized) so “Shared with me” stays single-shard."],
          ["الـ workers (scan, thumbnails) بيعملوا scale على طول الـ queue.", "Workers (scan, thumbnails) scale on queue depth."],
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ["Multipart بالتوازي + S3 Transfer Acceleration للمستخدمين البعاد عن الـ region.", "Parallel multipart + S3 Transfer Acceleration for users far from the region."],
          ["الـ part size بيتحدد حسب حجم الملف: 8MB للملفات الصغيرة، 64MB لـ 50GB (حد S3: 10,000 part).", "Part size depends on file size: 8 MB for small files, 64 MB for 50 GB (S3 limit: 10,000 parts)."],
          ["الـ Range requests للفيديو والـ PDF الكبير: البراوزر ياخد الأجزاء اللي محتاجها بس.", "Range requests for video and large PDFs: the browser fetches only the parts it needs."],
          ["ضغط على الـ client قبل الرفع للملفات النصية فقط (الصور والفيديو مضغوطة أصلاً).", "Compress on the client before upload for text files only (images and video are already compressed)."],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        table(
          [t('Bottleneck', 'Bottleneck'), t('الحل', 'Mitigation')],
          [t('فولدر فيه 500k ملف', 'Folder with 500k files'), t('pagination بـ cursor على (name, id)، ومنع listing كامل', 'Cursor pagination on (name, id); no full listings')],
          [t('Move لفولدر فيه مليون ملف', 'Moving a folder with a million files'), t('الـ move = تغيير parent_id لـ node واحد بس — مش بنلمس الأبناء. الصلاحيات inherited فبتتحسب صح', 'A move changes one node’s parent_id only — children untouched. Permissions are inherited so they stay correct')],
          [t('Virus scan لملف 50GB', 'Scanning a 50 GB file'), t('scan streaming على chunks + حد أقصى، الملفات الأكبر تتعلّم «not scanned» مع تحذير', 'Streaming scan over chunks + a size cap; larger files are marked “not scanned” with a warning')],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        ul(
          ["**الرفع خلص بس الـ complete call فشل**: الـ version فاضل `uploading`. Job كل ساعة يدور على versions قديمة كده، يسأل S3 لو الـ object موجود ويكمل أو ينضف.", "**Upload done but the complete call failed**: the version stays `uploading`. An hourly job finds such versions, checks S3 for the object, and completes or cleans up."],
          ["**S3 event ضاع**: نفس الـ reconciler بيلاقي versions في `scanning` أكتر من 10 دقائق ويعيد إرسالها للـ scanner.", "**Lost S3 event**: the same reconciler finds versions stuck in `scanning` over 10 minutes and resubmits them."],
          ["**Region كامل واقع**: Cross-Region Replication للـ bucket + metadata replica في region تاني. RPO دقائق.", "**Whole region down**: bucket Cross-Region Replication + a metadata replica in another region. RPO of minutes."],
          ["**حذف بالغلط**: trash 30 يوم + S3 versioning + Object Lock للـ backups ضد الـ ransomware.", "**Accidental delete**: 30-day trash + S3 versioning + Object Lock on backups against ransomware."],
        ),
        best(
          "خلي فيه **reconciler** دايماً بين الـ metadata والـ object storage. أي نظام بيكتب في مكانين من غير transaction مشتركة هيبقى عنده حالات inconsistent — السؤال بس إنت هتكتشفها وتصلحها إزاي.",
          "Always run a **reconciler** between metadata and object storage. Any system that writes to two places without a shared transaction will drift — the only question is how you detect and repair it.",
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'Chosen'), t('البديل', 'Alternative'), t('ليه', 'Why')],
          [t('مسار الرفع', 'Upload path'), t('مباشر لـ S3 بـ presigned', 'Direct to S3 via presigned'), t('عبر الـ API', 'Through the API'), t('بيوفر bandwidth و RAM؛ بس الـ validation بيبقى بعد الرفع', 'Saves bandwidth and RAM; validation happens after upload')],
          [t('وحدة التخزين', 'Storage unit'), t('chunks للـ sync، ملف كامل للـ web', 'Chunks for sync, whole file for web'), t('chunks دايماً', 'Always chunks'), t('الـ chunks بتعقد التنزيل والـ CDN؛ بنستخدمها بس فين ما بتفيد', 'Chunks complicate downloads and CDN; use them only where they pay off')],
          [t('Metadata DB', 'Metadata DB'), t('Postgres sharded', 'Sharded Postgres'), 'DynamoDB', t('الشجرة والـ unique constraints والـ recursive queries أسهل في SQL', 'Trees, unique constraints and recursive queries are easier in SQL')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ["Storage tiering: ملفات ماتفتحتش من 90 يوم → S3 Glacier Instant Retrieval (أرخص 68%).", "Storage tiering: files untouched for 90 days → S3 Glacier Instant Retrieval (68% cheaper)."],
          ["Full-text search جوه الـ PDFs و OCR للصور.", "Full-text search inside PDFs and OCR for images."],
          ["Real-time co-editing (CRDTs) للمستندات.", "Real-time co-editing (CRDTs) for documents."],
          ["Client-side encryption لعملاء الـ enterprise.", "Client-side encryption for enterprise customers."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t("ليه الـ client بيرفع لـ S3 مباشرة بدل ما يرفع للـ API؟", "Why does the client upload directly to S3 instead of the API?"),
        options: [
          t("عشان الـ API servers مايشيلوش bandwidth و RAM الملفات", "So API servers do not carry file bandwidth and RAM"),
          t("عشان S3 أأمن من الـ API", "Because S3 is more secure than the API"),
          t("عشان الـ CORS", "Because of CORS"),
          t("عشان الـ client عنده AWS keys", "Because the client has AWS keys"),
        ],
        answer: 0,
        explanation: t("الـ presigned URL بيدي صلاحية مؤقتة من غير credentials، والـ bytes مابتعديش على سيرفراتنا.", "Presigned URLs grant temporary access without credentials, and bytes never cross our servers."),
        difficulty: 'beginner',
      },
      {
        q: t("في الـ content-addressed chunking، الـ chunk بيتسمى بإيه؟", "In content-addressed chunking, what names a chunk?"),
        options: [t("رقمه في الملف", "Its index in the file"), t("الـ hash بتاع محتواه", "The hash of its content"), t("UUID عشوائي", "A random UUID"), t("اسم الملف", "The filename")],
        answer: 1,
        explanation: t("نفس المحتوى = نفس الاسم، فالـ dedup والـ delta sync بيبقوا تلقائيين.", "Same content = same name, so dedup and delta sync become automatic."),
        difficulty: 'intermediate',
      },
      {
        q: t("إيه أكبر خطر لو عرضت ملفات المستخدمين من نفس الـ domain الأساسي؟", "What is the biggest risk of serving user files from your main domain?"),
        options: [t("بطء", "Slowness"), t("Stored XSS وسرقة الـ cookies", "Stored XSS and cookie theft"), t("تكلفة أعلى", "Higher cost"), t("مشاكل SEO", "SEO issues")],
        answer: 1,
        explanation: t("ملف HTML متنكر كـ PDF هيشتغل بصلاحيات الـ origin بتاعك.", "An HTML file disguised as a PDF would run with your origin's privileges."),
        difficulty: 'intermediate',
      },
      {
        q: t("إيه فايدة الـ lifecycle rule اللي بتعمل abort للـ multipart uploads الناقصة؟", "What does a lifecycle rule aborting incomplete multipart uploads achieve?"),
        options: [t("بتسرّع الرفع", "Faster uploads"), t("بتمنع إنك تدفع على أجزاء يتيمة للأبد", "Stops you paying for orphaned parts forever"), t("بتعمل virus scan", "Virus scanning"), t("مالهاش لازمة", "Nothing")],
        answer: 1,
        explanation: t("الأجزاء المرفوعة بتتحاسب كـ storage حتى لو الـ upload ماكملش.", "Uploaded parts are billed as storage even if the upload never completes."),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Endpoint لإصدار presigned upload', 'A presigned-upload endpoint'),
        difficulty: 'intermediate',
        requirements: [
          t("اكتب Express handler `POST /v1/uploads` يشيك الـ quota ويرجع presigned PUT URL لملف أقل من 100MB.", "Write an Express handler `POST /v1/uploads` that checks quota and returns a presigned PUT URL for files under 100 MB."),
          t("الـ key يتولد من السيرفر ومايعتمدش على اسم الملف.", "The key must be server-generated, independent of the filename."),
          t("الـ URL صالح 10 دقائق ومربوط بالـ Content-Length والـ Content-Type.", "The URL is valid for 10 minutes and bound to Content-Length and Content-Type."),
        ],
        solution: {
          lang: 'typescript',
          code: `import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';

const s3 = new S3Client({ region: 'eu-central-1' });
const MAX = 100 * 1024 * 1024;
const ALLOWED = new Set(['image/png', 'image/jpeg', 'application/pdf']);

app.post('/v1/uploads', requireAuth, async (req, res) => {
  const { name, size, contentType, parentId } = req.body;
  if (!Number.isInteger(size) || size <= 0 || size > MAX) return res.status(413).json({ error: 'too_large' });
  if (!ALLOWED.has(contentType)) return res.status(415).json({ error: 'unsupported_type' });
  await assertCanWrite(req.user.id, parentId);

  const reserved = await db.oneOrNone(
    'UPDATE quotas SET reserved = reserved + $2 WHERE user_id = $1 AND used + reserved + $2 <= quota RETURNING user_id',
    [req.user.id, size]);
  if (!reserved) return res.status(507).json({ error: 'quota_exceeded' });

  const versionId = randomUUID();
  const key = 'u/' + req.user.id + '/' + versionId;
  await db.none('INSERT INTO file_versions (id, owner_id, parent_id, name, size, status, s3_key) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [versionId, req.user.id, parentId, name, size, 'uploading', key]);

  const url = await getSignedUrl(s3,
    new PutObjectCommand({ Bucket: 'files-prod', Key: key, ContentType: contentType, ContentLength: size }),
    { expiresIn: 600 });
  res.status(201).json({ versionId, url, expiresIn: 600 });
});`,
        },
        explanation: t(
          "الـ UPDATE الـ conditional بيحجز الـ quota atomically (مفيش race بين رفعين). الـ ContentLength و ContentType بيدخلوا في التوقيع فالـ client مايقدرش يرفع حجم أو نوع مختلف. وبعد الرفع لازم نتأكد من النوع الحقيقي بـ magic bytes في الـ worker.",
          "The conditional UPDATE reserves quota atomically (no race between two uploads). ContentLength and ContentType are part of the signature so the client cannot upload a different size or type. After upload, a worker must still verify the real type via magic bytes.",
        ),
      },
    ],
    interview: [
      {
        q: t("صمم Dropbox.", "Design Dropbox."),
        a: t(
          "أفصل الـ metadata (Postgres sharded بالـ owner) عن الـ bytes (S3). الملفات تتقسم chunks 4MB متسمية بالـ SHA-256؛ الـ version = قايمة hashes. الـ client يسأل السيرفر أنهي chunks ناقصة ويرفعها مباشرة لـ S3 بـ presigned URLs، وبعدين يعمل commit للـ version مع baseVersion للـ optimistic concurrency — لو حصل conflict نعمل conflicted copy. الـ sync: الـ client عنده cursor، والسيرفر يبعت notification بـ long-poll إن فيه تغيير، والـ client يسحب الـ changes من بعد الـ cursor. التنزيل من CDN بـ signed URLs. Processing (scan، thumbnails) async بـ S3 events.",
          "Separate metadata (Postgres sharded by owner) from bytes (S3). Files are split into 4 MB chunks named by SHA-256; a version is a list of hashes. The client asks which chunks are missing, uploads them directly to S3 via presigned URLs, then commits the version with a baseVersion for optimistic concurrency — conflicts produce a conflicted copy. Sync: the client holds a cursor; the server notifies via long-poll that changes exist, and the client pulls changes after its cursor. Downloads via CDN signed URLs. Processing (scan, thumbnails) is async via S3 events.",
        ),
        level: 'advanced',
        kind: 'system-design',
        followUps: [
          t("إزاي تعمل chunking بحيث إضافة byte في أول الملف ماتغيرش كل الـ chunks؟", "How do you chunk so inserting a byte at the start does not change every chunk?"),
          t("إزاي تحسب الـ quota مع الـ dedup؟", "How do you count quota with dedup?"),
        ],
        mistakes: [t("Fixed-size chunks بس — إضافة byte في الأول بتزحلق كل الحدود. الحل content-defined chunking (Rabin fingerprint).", "Only fixed-size chunks — inserting one byte shifts every boundary. The fix is content-defined chunking (Rabin fingerprints).")],
      },
      {
        q: t("مستخدم بيرفع صورة بروفايل 3MB. ابسطلي التصميم في 3 دقائق.", "A user uploads a 3 MB profile picture. Walk me through it in 3 minutes."),
        a: t(
          "Client يطلب presigned PUT من الـ API (بيشيك النوع والحجم ويولد key). يرفع لـ S3 مباشرة. S3 event يشغل worker يتأكد من الـ magic bytes، يشيل الـ EXIF (فيه GPS!)، يعمل resize لـ 3 مقاسات WebP، ويحدّث الـ user record. العرض من CDN بـ URL فيه version فالـ cache immutable.",
          "The client requests a presigned PUT from the API (which validates type and size and generates the key). It uploads directly to S3. An S3 event triggers a worker that verifies magic bytes, strips EXIF (it contains GPS!), resizes to three WebP sizes, and updates the user record. Display via CDN with a versioned URL so caching is immutable.",
        ),
        level: 'junior',
        kind: 'system-design',
      },
    ],
    related: ['case-studies-video-streaming', 'case-studies-chat', 'case-studies-auth-system', 'scalability', 'security', 'infra'],
    realWorld: [
      t("Dropbox بنى نظام تخزين خاص (Magic Pocket) بعد ما كان على S3، بنفس فكرة الـ content-addressed blocks.", "Dropbox built its own storage (Magic Pocket) after S3, using the same content-addressed blocks."),
      t("Slack و WhatsApp بيرفعوا المرفقات مباشرة لـ object storage بـ signed URLs.", "Slack and WhatsApp upload attachments directly to object storage with signed URLs."),
      t("تطبيقات الـ KYC في البنوك والمحافظ بترفع صور البطاقة بنفس الـ flow مع virus scan و encryption.", "KYC flows in banks and wallets upload ID photos with this same flow plus scanning and encryption."),
    ],
  },
];
export default lessons;
