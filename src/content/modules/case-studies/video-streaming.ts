import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-video-streaming',
    title: t('تصميم منصة فيديو (زي YouTube و Netflix)', 'Designing a Video Streaming Platform (like YouTube / Netflix)'),
    summary: t(
      'تصميم منصة فيديو: الرفع المباشر، الـ transcoding pipeline لـ renditions متعددة، HLS/DASH والـ adaptive bitrate، توزيع المحتوى بـ CDN، عدادات المشاهدات، DRM، وحسابات الـ bandwidth والتكلفة.',
      'Designing a video platform: direct uploads, a transcoding pipeline to multiple renditions, HLS/DASH and adaptive bitrate, CDN distribution, view counting, DRM, and bandwidth and cost estimation.',
    ),
    difficulty: 'advanced',
    minutes: 28,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['case-studies-file-storage', 'infra'],
    objectives: [
      t('تشرح ليه الفيديو بيتقطع لـ segments وإزاي الـ adaptive bitrate بيشتغل', 'Explain why video is split into segments and how adaptive bitrate works'),
      t('تصمم transcoding pipeline متوازي وقادر يتعافى من الأخطاء', 'Design a parallel, fault-tolerant transcoding pipeline'),
      t('تحسب الـ egress bandwidth وتعرف ليه الـ CDN هو 90% من التكلفة والتصميم', 'Compute egress bandwidth and see why the CDN is 90% of cost and design'),
      t('تعد مشاهدات بدقة معقولة على نطاق ضخم', 'Count views with reasonable accuracy at massive scale'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          "منشئ محتوى بيرفع فيديو 4K مدته ساعة (حوالي 20GB). بعد دقائق لازم يبقى متاح لملايين، كل واحد على جهاز ونت مختلف: واحد على موبايل في المترو بـ 4G ضعيف، وواحد على Smart TV بفايبر 100Mbps. لو بعتنا الملف الأصلي للكل، الأول مش هيشتغل عنده خالص، والتاني هيدفع bandwidth على حاجة مش محتاجها لو شاشته صغيرة.",
          "A creator uploads a one-hour 4K video (about 20 GB). Minutes later it must be available to millions, each on different devices and networks: one on a phone in the metro on weak 4G, another on a smart TV with 100 Mbps fibre. If we sent everyone the original file, the first could not play it at all, and the second would pay bandwidth for detail a small screen cannot show.",
        ),
        p(
          "المشكلة الحقيقية في الفيديو مش التخزين — هي **الـ egress**. YouTube بيبعت exabytes كل شهر. التصميم كله بيدور حوالين: إزاي نجهز الفيديو بصيغ مناسبة لكل جهاز (transcoding)، وإزاي نوصله من أقرب مكان للمشاهد (CDN).",
          "The real problem with video is not storage — it is **egress**. YouTube serves exabytes per month. The whole design revolves around: preparing video in formats suited to every device (transcoding), and delivering it from as close to the viewer as possible (CDN).",
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ["رفع فيديوهات لحد 256GB مع استكمال الرفع.", "Upload videos up to 256 GB with resumable uploads."],
          ["Transcoding لكذا جودة (240p لحد 4K) وكذا codec (H.264، VP9، AV1).", "Transcode to several qualities (240p to 4K) and codecs (H.264, VP9, AV1)."],
          ["تشغيل بـ adaptive bitrate على web و mobile و TV، مع seek سريع.", "Adaptive-bitrate playback on web, mobile and TV, with fast seeking."],
          ["Thumbnails، captions، وعدد مشاهدات.", "Thumbnails, captions and view counts."],
          ["Live streaming (نتكلم عنه في الـ future improvements).", "Live streaming (covered under future improvements)."],
          ["للمحتوى المدفوع: DRM ومنع التحميل غير المصرح.", "For premium content: DRM and preventing unauthorised download."],
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          [t('Time to first frame', 'Time to first frame'), '< 2s p90', t('كل ثانية زيادة بتخسر مشاهدين', 'Every extra second loses viewers')],
          [t('Rebuffering ratio', 'Rebuffering ratio'), '< 0.5%', t('التقطيع أسوأ تجربة', 'Stalling is the worst experience')],
          [t('Upload to available', 'Upload to available'), t('< 10 دقائق لفيديو 10 دقائق (أول جودة)', '< 10 min for a 10-min video (first quality)'), t('المنشئ مستني', 'The creator is waiting')],
          [t('Durability', 'Durability'), t('11 nines للأصل', '11 nines for the original'), t('الـ renditions ممكن تتعمل تاني من الأصل', 'Renditions can be regenerated from the original')],
          [t('الحجم', 'Scale'), t('500 ساعة رفع/دقيقة، 1B ساعة مشاهدة/يوم', '500 hours uploaded/min, 1B watch hours/day'), t('أرقام YouTube تقريباً', 'Roughly YouTube scale')],
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Upload: 500 h/min * 60 * 24 = 720k hours/day
            original ≈ 5 GB/hour (1080p mezzanine) → 3.6 PB/day of originals
            renditions ladder ≈ 1.5x original → ~5.4 PB/day more
            → ~9 PB/day new storage  (cold-tier old/unpopular renditions)

          Watch: 1B hours/day, avg bitrate ≈ 3 Mbps (mix of 480p..1080p)
            per hour: 3 Mbps * 3600 s / 8 = 1.35 GB
            1B * 1.35 GB = 1.35 EB/day egress
            average throughput = 1.35e18 B * 8 / 86,400 s ≈ 125 Tbps   (peak ~2x evening)

          Transcoding: 720k hours/day; 1 hour of 1080p → ~6 renditions
            at ~1x realtime per rendition per CPU core = 4.3M core-hours/day ≈ 180k cores busy
        `, {
          notes: [
            [9, "125 Tbps — ده رقم مستحيل يتخدم من data center واحد. لازم آلاف الـ edge servers جوه شبكات الـ ISPs.", "125 Tbps — impossible from a single data centre. It requires thousands of edge servers inside ISP networks."],
            [13, "الـ transcoding حمل compute ضخم، بس **batch** ومش حساس للـ latency زي الـ playback — فنستخدم spot instances رخيصة.", "Transcoding is a huge compute load but **batch** and not latency-sensitive like playback — so we use cheap spot instances."],
          ],
        }),
        info(
          "Netflix عملت Open Connect: سيرفرات cache بتتحط جوه الـ ISPs نفسهم (زي WE و Vodafone) ببلاش، لأن ده بيوفر على الـ ISP نفسه الـ transit. أكتر من 95% من traffic Netflix بيطلع من الأجهزة دي.",
          "Netflix built Open Connect: cache appliances placed inside ISPs themselves for free, since it saves the ISP transit costs too. Over 95% of Netflix traffic is served from these boxes.",
        ),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart LR
            CR["Creator"] -- "presigned multipart" --> RAW[("Raw bucket")]
            CR --> API["Video API"]
            API --> MDB[("Metadata DB - videos, renditions, status")]
            RAW -- "ObjectCreated" --> ORCH["Transcode orchestrator - DAG"]
            ORCH --> SPLIT["Splitter - GOP-aligned chunks"]
            SPLIT --> TQ[["Task queue"]]
            TQ --> W["Encoder workers - spot fleet, ffmpeg"]
            W --> MERGE["Packager - HLS / DASH + manifests"]
            MERGE --> OUT[("Origin bucket - segments")]
            MERGE --> API
            OUT --> SHIELD["Origin shield"]
            SHIELD --> EDGE["CDN edges / ISP caches"]
            V["Viewer player"] --> API
            V -- "manifest + segments" --> EDGE
            V -- "heartbeats" --> VIEWS["View + QoE ingest"]
            VIEWS --> K[["Kafka"]]
            K --> AGG["Stream aggregation"]
        `, t('3 أنظمة: الرفع والـ transcoding (batch)، التوصيل (CDN)، والتحليلات (stream).', 'Three systems: upload and transcoding (batch), delivery (CDN), and analytics (stream).')),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility'), t('ملاحظات', 'Notes')],
          ['Video API', t('الـ metadata، presigned URLs، الصلاحيات، playback URLs موقعة', 'Metadata, presigned URLs, permissions, signed playback URLs'), t('مابيلمسش bytes الفيديو', 'Never touches video bytes')],
          ['Orchestrator', t('يبني DAG للمهام (split → encode × N → package → thumbnails)', 'Builds a task DAG (split → encode × N → package → thumbnails)'), t('Temporal / Step Functions', 'Temporal / Step Functions')],
          ['Encoder workers', t('ffmpeg على chunk واحد لـ rendition واحدة', 'ffmpeg on one chunk for one rendition'), t('stateless، spot instances، GPUs اختياري', 'Stateless, spot instances, optional GPUs')],
          ['Packager', t('يجمع الـ chunks ويطلع HLS/DASH segments و manifests', 'Assembles chunks and outputs HLS/DASH segments and manifests'), t('CMAF عشان segment واحد يخدم الاتنين', 'CMAF so one segment serves both')],
          ['CDN / edges', t('يخدم 95%+ من الـ bytes', 'Serves 95%+ of bytes'), t('origin shield بيقلل الضغط على الـ origin', 'Origin shield reduces origin load')],
          ['View ingest', t('heartbeats من الـ player للمشاهدات و QoE', 'Player heartbeats for views and QoE'), t('stream processing', 'Stream processing')],
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        diagram(`
          erDiagram
            CHANNELS ||--o{ VIDEOS : publishes
            VIDEOS ||--o{ RENDITIONS : "encoded as"
            VIDEOS ||--o{ TRANSCODE_TASKS : "processed by"
            VIDEOS ||--o{ CAPTIONS : has
            VIDEOS {
              string video_id PK
              bigint channel_id
              string title
              string status
              string visibility
              int duration_s
              string raw_key
              timestamptz published_at
            }
            RENDITIONS {
              string video_id PK
              string profile PK
              string codec
              int height
              int bitrate_kbps
              string manifest_key
            }
            TRANSCODE_TASKS {
              uuid id PK
              string video_id
              int chunk_index
              string profile
              string status
              int attempts
            }
        `),
        code('sql', `
          CREATE TABLE videos (
            video_id     text PRIMARY KEY,           -- 11-char base64 id like YouTube
            channel_id   bigint NOT NULL,
            title        text NOT NULL,
            status       text NOT NULL DEFAULT 'UPLOADING',
              -- UPLOADING → PROCESSING → PARTIALLY_READY → READY | FAILED | BLOCKED
            visibility   text NOT NULL DEFAULT 'PRIVATE' CHECK (visibility IN ('PUBLIC','UNLISTED','PRIVATE')),
            duration_s   int,
            raw_key      text NOT NULL,
            published_at timestamptz
          );

          CREATE TABLE transcode_tasks (
            id          uuid PRIMARY KEY,
            video_id    text NOT NULL REFERENCES videos(video_id),
            chunk_index int  NOT NULL,
            profile     text NOT NULL,              -- 'h264_720p'
            status      text NOT NULL DEFAULT 'PENDING',
            attempts    int  NOT NULL DEFAULT 0,
            UNIQUE (video_id, chunk_index, profile) -- idempotent task creation
          );
        `, {
          notes: [
            [6, "PARTIALLY_READY: أول ما 360p و 720p يخلصوا الفيديو ينفع يتنشر، والـ 4K يكمل في الخلفية.", "PARTIALLY_READY: once 360p and 720p are done the video can publish, and 4K continues in the background."],
            [21, "الـ unique بيخلي إعادة تشغيل الـ orchestrator ماتعملش tasks مكررة.", "The unique constraint means restarting the orchestrator never creates duplicate tasks."],
          ],
        }),
      ]),
      sec('abr', t('الـ Segments والـ adaptive bitrate (HLS/DASH)', 'Segments and adaptive bitrate (HLS/DASH)'), [
        p(
          "الفيديو مابيتبعتش كملف واحد. بيتقطع لـ **segments** كل واحد 2-6 ثواني، ولكل جودة نسخة segments منفصلة. الـ player بينزّل **manifest** فيه كل الجودات، وبعدين يطلب segment بعد segment، ويختار جودة كل segment حسب سرعة النت وحجم الـ buffer. لو النت وقع، الـ segment الجاي ييجي 360p بدل 1080p بدل ما الفيديو يقف.",
          "Video is not sent as one file. It is cut into **segments** of 2-6 seconds, with a separate set of segments per quality. The player downloads a **manifest** listing all qualities, then requests segment after segment, picking the quality of each based on throughput and buffer level. If the network drops, the next segment arrives at 360p instead of 1080p rather than the video stopping.",
        ),
        code('text', `
          # master.m3u8 — the HLS master playlist
          #EXTM3U
          #EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360,CODECS="avc1.4d401e,mp4a.40.2"
          360p/index.m3u8
          #EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720,CODECS="avc1.4d401f,mp4a.40.2"
          720p/index.m3u8
          #EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080,CODECS="avc1.640028,mp4a.40.2"
          1080p/index.m3u8

          # 720p/index.m3u8 — the media playlist
          #EXTM3U
          #EXT-X-TARGETDURATION:4
          #EXT-X-PLAYLIST-TYPE:VOD
          #EXTINF:4.000,
          seg_00000.m4s
          #EXTINF:4.000,
          seg_00001.m4s
          #EXT-X-ENDLIST
        `, {
          notes: [
            [3, "كل جودة ليها BANDWIDTH مطلوب؛ الـ player بيقارنه بالسرعة اللي قاسها.", "Each quality declares required BANDWIDTH; the player compares it to measured throughput."],
            [12, "الـ segments دي ملفات static عادية — ده سر إن الـ CDN يقدر يعملها cache زي أي صورة.", "These segments are ordinary static files — the secret to CDNs caching them like any image."],
          ],
        }),
        table(
          [t('الجودة', 'Rendition'), t('الدقة', 'Resolution'), t('Bitrate (H.264)', 'Bitrate (H.264)'), t('حجم الساعة', 'Size per hour')],
          ['240p', '426x240', '0.4 Mbps', '180 MB'],
          ['360p', '640x360', '0.8 Mbps', '360 MB'],
          ['720p', '1280x720', '2.8 Mbps', '1.26 GB'],
          ['1080p', '1920x1080', '5 Mbps', '2.25 GB'],
          ['2160p (4K)', '3840x2160', '16 Mbps (H.264) / ~9 (AV1)', '7.2 GB / ~4 GB'],
        ),
        tip(
          "AV1 بيوفر حوالي 30-40% bandwidth مقارنة بـ H.264 بنفس الجودة، بس الـ encoding أبطأ بكتير. عشان كده بنعمل AV1 للفيديوهات اللي عليها مشاهدات كتير بس — التوفير في الـ egress بيغطي تكلفة الـ compute.",
          "AV1 saves roughly 30-40% bandwidth versus H.264 at equal quality, but encoding is much slower. So we encode AV1 only for videos with many views — egress savings cover the compute cost.",
        ),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        code('http', `
          POST /v1/videos
          { "title": "Koshary recipe", "sizeBytes": 2147483648, "contentType": "video/mp4" }
          → 201 { "videoId": "dQw4w9WgXcQ", "uploadId": "u_..", "partSize": 67108864,
                  "partUrls": ["https://raw.s3.../part1?X-Amz-Signature=...", "..."] }

          POST /v1/videos/dQw4w9WgXcQ/upload-complete   { "etags": ["...", "..."] }
          → 202 { "status": "PROCESSING" }

          GET /v1/videos/dQw4w9WgXcQ
          → 200 { "status": "PARTIALLY_READY", "renditions": ["360p", "720p"], "durationS": 642 }

          GET /v1/videos/dQw4w9WgXcQ/play
          → 200 { "hls": "https://cdn.example.com/v/dQw4w9WgXcQ/master.m3u8?token=eyJ..",
                  "dash": "https://cdn.example.com/v/dQw4w9WgXcQ/manifest.mpd?token=eyJ..",
                  "thumbnails": "https://cdn.example.com/v/dQw4w9WgXcQ/sprite.vtt" }

          POST /v1/videos/dQw4w9WgXcQ/heartbeat
          { "sessionId": "s_..", "positionS": 125, "rendition": "720p", "bufferMs": 8000, "stalls": 0 }
        `, {
          notes: [
            [5, "partSize 64MB: فيديو 2GB = 32 جزء بيترفعوا بالتوازي ويتكملوا لو النت وقع.", "64 MB parts: a 2 GB video = 32 parts uploaded in parallel and resumable."],
            [9, "202 Accepted لأن الـ processing async.", "202 Accepted because processing is asynchronous."],
            [15, "الـ token في الـ URL موقّع وعمره قصير؛ الـ CDN بيتحقق منه على الـ edge من غير ما يرجع للـ API.", "The URL token is signed and short-lived; the CDN validates it at the edge without calling the API."],
            [19, "الـ heartbeat كل 10-30 ثانية: للمشاهدات، لـ \"كمّل من حيث وقفت\"، وللـ QoE.", "Heartbeat every 10-30 s: for views, \"resume where you left off\", and QoE."],
          ],
        }),
      ]),
      sec('data-flow', t('الـ Transcoding pipeline', 'The transcoding pipeline'), [
        diagram(`
          sequenceDiagram
            participant S3 as Raw bucket
            participant O as Orchestrator
            participant SP as Splitter
            participant Q as Task queue
            participant W as Encoder workers
            participant P as Packager
            participant A as Video API
            S3-)O: ObjectCreated video X
            O->>SP: split at keyframes into 60 x 10 s chunks
            SP-->>O: chunk list
            O->>Q: 60 chunks x 6 profiles = 360 tasks, low res first
            par parallel workers
              W->>Q: take task
              W->>W: ffmpeg encode chunk
              W->>S3: write encoded chunk
              W->>O: task done
            end
            O->>P: all 360p and 720p chunks done
            P->>S3: segments + manifests
            P->>A: PARTIALLY_READY
            O->>P: remaining profiles done
            P->>A: READY
        `),
        code('bash', `
          # One worker task: encode chunk 17 to 720p H.264, keyframe every 2 s for clean segment cuts
          ffmpeg -ss 170 -t 10 -i raw.mp4 \\
            -c:v libx264 -preset medium -crf 23 -maxrate 3000k -bufsize 6000k \\
            -vf scale=-2:720 -g 60 -keyint_min 60 -sc_threshold 0 \\
            -c:a aac -b:a 128k \\
            chunk_017_720p.mp4
        `, {
          notes: [
            [2, "`-ss 170 -t 10`: الـ worker بيشتغل على 10 ثواني بس — فيديو ساعة = 360 task بالتوازي بدل task واحدة بتاخد ساعة.", "`-ss 170 -t 10`: the worker handles just 10 s — an hour of video = 360 parallel tasks instead of one hour-long task."],
            [4, "`-g 60 -sc_threshold 0` على 30fps = keyframe كل 2 ثانية بالظبط، فكل الجودات بتتقطع في نفس النقط والـ player يقدر يبدّل بينها بسلاسة.", "`-g 60 -sc_threshold 0` at 30 fps = a keyframe exactly every 2 s, so every rendition cuts at the same points and the player can switch smoothly."],
          ],
        }),
        ol(
          ["**الجودات الصغيرة الأول**: 360p بتخلص في دقيقة فالفيديو يتنشر بسرعة، والـ 4K تكمل بعدين.", "**Low resolutions first**: 360p finishes in a minute so the video publishes fast; 4K completes later."],
          ["**Idempotent tasks**: الـ output key = (video، chunk، profile). لو spot instance اتشال في النص، الـ task ترجع للـ queue وأي worker يعيدها؛ الكتابة بتعمل overwrite لنفس الـ key.", "**Idempotent tasks**: output key = (video, chunk, profile). If a spot instance is reclaimed mid-task, the task returns to the queue and any worker redoes it; writes overwrite the same key."],
          ["**Retries محدودة**: بعد 3 محاولات الـ task تروح DLQ والفيديو يبقى FAILED مع سبب واضح (ملف بايظ، codec مش مدعوم).", "**Bounded retries**: after 3 attempts a task goes to a DLQ and the video becomes FAILED with a clear reason (corrupt file, unsupported codec)."],
          ["**Content checks** بالتوازي: copyright fingerprinting (زي Content ID)، و moderation.", "**Content checks** in parallel: copyright fingerprinting (like Content ID) and moderation."],
        ),
      ]),
      sec('auth', t('الـ Authentication والـ DRM', 'Authentication and DRM'), [
        ul(
          ["الرفع: المنشئ لازم يكون logged in، والـ presigned URLs مربوطة بالـ videoId والحجم.", "Upload: the creator must be logged in, and presigned URLs are bound to the videoId and size."],
          ["الفيديوهات الخاصة/المدفوعة: playback token موقّع (HMAC) فيه videoId و exp و userId؛ الـ CDN edge بيتحقق منه (CloudFront signed cookies / Akamai token auth).", "Private/paid videos: a signed playback token (HMAC) carrying videoId, exp and userId; the CDN edge validates it (CloudFront signed cookies / Akamai token auth)."],
          ["**DRM** للمحتوى المدفوع (أفلام): الـ segments مشفرة (CENC)، والمفتاح بييجي من license server بعد التحقق من الاشتراك. Widevine (Android/Chrome)، FairPlay (Apple)، PlayReady (Windows/TV).", "**DRM** for premium content (films): segments are encrypted (CENC) and the key comes from a license server after checking the subscription. Widevine (Android/Chrome), FairPlay (Apple), PlayReady (Windows/TV)."],
          ["Geo-restrictions حسب حقوق التوزيع: الـ edge بيرفض حسب الـ country من الـ IP.", "Geo-restrictions per distribution rights: the edge rejects by IP country."],
        ),
        warn(
          "الـ signed URL لوحده مابيمنعش التحميل — أي حد معاه الـ URL في الـ 10 دقائق دول يقدر ينزّل. الـ DRM هو اللي بيمنع فك التشفير برا الـ player الموثوق. للمحتوى المجاني، الـ signed URLs كفاية لمنع الـ hotlinking.",
          "A signed URL alone does not prevent downloading — anyone with the URL during its 10 minutes can fetch it. DRM is what prevents decryption outside a trusted player. For free content, signed URLs are enough to stop hotlinking.",
        ),
      ]),
      sec('caching', t('الـ Caching والـ CDN', 'Caching and the CDN'), [
        diagram(`
          flowchart LR
            V1["Viewers Cairo"] --> E1["Edge in ISP - Cairo"]
            V2["Viewers Alex"] --> E2["Edge - Alexandria"]
            E1 -- "miss" --> SH["Regional origin shield - Frankfurt"]
            E2 -- "miss" --> SH
            SH -- "miss" --> OR[("Origin bucket")]
        `, t('الـ origin shield بيجمع الـ misses من كل الـ edges عشان الـ origin يشوف request واحد لكل segment.', 'The origin shield collapses misses from all edges so the origin sees one request per segment.')),
        ul(
          ["الـ segments **immutable**: `Cache-Control: public, max-age=31536000, immutable`. لو الفيديو اتعمله re-encode، بنكتب path جديد (version في الـ URL).", "Segments are **immutable**: `Cache-Control: public, max-age=31536000, immutable`. A re-encode writes a new path (version in the URL)."],
          ["الـ manifest للـ VOD برضه ثابت؛ للـ live، الـ manifest TTL ثانية أو اتنين.", "VOD manifests are also immutable; for live, the manifest TTL is 1-2 s."],
          ["**Long tail**: 10% من الفيديوهات بتاخد 90% من المشاهدات. الشعبي في كل الـ edges؛ الـ long tail في الـ shield أو الـ origin بس.", "**Long tail**: 10% of videos get 90% of views. Popular ones sit in every edge; the long tail only in the shield or origin."],
          ["**Pre-positioning**: Netflix بتنزّل حلقات المسلسل الجديد على الـ ISP caches بالليل قبل ما يتنزل — off-peak bandwidth رخيص.", "**Pre-positioning**: Netflix pushes a new series' episodes to ISP caches overnight before release — off-peak bandwidth is cheap."],
          ["Metadata (العنوان، الوصف، الـ renditions) في Redis + CDN للـ API responses العامة.", "Metadata (title, description, renditions) in Redis + CDN for public API responses."],
        ),
      ]),
      sec('views', t('عدّ المشاهدات', 'Counting views'), [
        p(
          "\"مشاهدة\" مش مجرد request للـ manifest — ده ممكن يبقى bot أو refresh. YouTube بيعد المشاهدة بعد حوالي 30 ثانية مشاهدة فعلية. الـ player بيبعت heartbeats، وstream processor بيجمعها.",
          "A \"view\" is not just a manifest request — that could be a bot or a refresh. YouTube counts a view after roughly 30 seconds of real watching. The player sends heartbeats and a stream processor aggregates them.",
        ),
        code('text', `
          heartbeat → Kafka (key = videoId) → Flink job:
            per (sessionId): if watched >= 30 s and not seen before → emit View(videoId)
            dedupe window 24 h per (userId|ip+ua, videoId)
            bot filter: too many sessions per IP, no user interaction, datacenter ASNs
          → per-minute counts: INCRBY views:{videoId} n   (Redis, displayed)
          → hourly batch to warehouse (BigQuery / ClickHouse) for creator analytics and payouts
        `),
        mistake(
          "`UPDATE videos SET views = views + 1` على كل تشغيل. فيديو فيرال = آلاف الـ writes في الثانية على صف واحد. اجمع في الـ stream واعمل increment كل دقيقة بالمجموع.",
          "`UPDATE videos SET views = views + 1` on every play. A viral video = thousands of writes per second on one row. Aggregate in the stream and increment once per minute by the total.",
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ["Transcoding: autoscaling للـ worker fleet على طول الـ queue؛ spot instances بتوفر 60-80%.", "Transcoding: autoscale the worker fleet on queue depth; spot instances save 60-80%."],
          ["Storage: الأصل في S3 Standard أول 30 يوم وبعدين Glacier؛ الـ renditions اللي مالهاش مشاهدات ممكن تتمسح وتتعمل تاني عند الطلب (أو نشيل 4K بس).", "Storage: originals in S3 Standard for 30 days then Glacier; renditions with no views can be deleted and regenerated on demand (or drop only 4K)."],
          ["Metadata DB: sharded بالـ video_id؛ الـ reads بنسبة كبيرة من cache.", "Metadata DB: sharded by video_id; most reads served from cache."],
          ["Delivery: multi-CDN (Akamai + CloudFront + own edges) مع steering حسب الأداء والتكلفة لكل منطقة.", "Delivery: multi-CDN (Akamai + CloudFront + own edges) with steering by performance and cost per region."],
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ["**Time to first frame**: الـ player يبدأ بجودة متوسطة-واطية (مش أعلى جودة) عشان أول segment ييجي بسرعة، وبعدين يطلع.", "**Time to first frame**: the player starts at medium-low quality (not the highest) so the first segment arrives fast, then steps up."],
          ["Segments قصيرة (2 ثانية) = startup و switching أسرع؛ طويلة (6 ثواني) = requests أقل وكفاءة compression أحسن.", "Short segments (2 s) = faster startup and switching; long ones (6 s) = fewer requests and better compression."],
          ["Prefetch لأول segment من الفيديو الجاي في الـ autoplay.", "Prefetch the first segment of the next autoplay video."],
          ["Thumbnails sprite (صورة واحدة فيها 100 frame) + WebVTT عشان الـ seek preview مايعملش 100 request.", "Thumbnail sprites (one image with 100 frames) + WebVTT so the seek preview does not make 100 requests."],
          ["HTTP/2 أو HTTP/3 (QUIC) بين الـ player والـ edge — QUIC بيقلل الـ rebuffering على الشبكات اللي فيها packet loss.", "HTTP/2 or HTTP/3 (QUIC) between player and edge — QUIC reduces rebuffering on lossy networks."],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        table(
          [t('الـ Bottleneck', 'Bottleneck'), t('العَرَض', 'Symptom'), t('الحل', 'Fix')],
          [t('Egress cost', 'Egress cost'), t('فاتورة bandwidth ضخمة', 'Huge bandwidth bill'), t('ISP caches، AV1 للشعبي، per-title encoding', 'ISP caches, AV1 for popular titles, per-title encoding')],
          [t('Thundering herd على origin', 'Thundering herd on origin'), t('فيديو جديد فيرال، كل الـ edges بتعمل miss مرة واحدة', 'A new viral video; every edge misses at once'), t('origin shield + request collapsing', 'Origin shield + request collapsing')],
          [t('Transcode backlog', 'Transcode backlog'), t('الفيديوهات بتستنى ساعات', 'Videos wait hours'), t('أولوية للقنوات الكبيرة والجودات الواطية، autoscale', 'Priority for big channels and low renditions, autoscale')],
          [t('ملفات ضخمة', 'Huge files'), t('task واحدة بتاخد ساعات', 'One task takes hours'), t('chunking عند الـ keyframes', 'Chunking at keyframes')],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        ul(
          ["**Spot instance اتشال**: الـ task مابتعملش ack، الـ visibility timeout بيخلص، وworker تاني ياخدها. الـ output idempotent.", "**Spot instance reclaimed**: the task is never acked, its visibility timeout expires, and another worker takes it. Output is idempotent."],
          ["**Orchestrator وقع**: state الـ DAG متخزن (Temporal/DB)، فلما يرجع بيكمل من آخر خطوة.", "**Orchestrator crashes**: DAG state is persisted (Temporal/DB), so on restart it resumes from the last step."],
          ["**CDN provider وقع في منطقة**: الـ steering يحول الـ manifest URLs لـ CDN تاني (الـ player نفسه يقدر يعمل failover لو الـ manifest فيه أكتر من base URL).", "**A CDN provider fails in a region**: steering moves manifest URLs to another CDN (the player itself can fail over if the manifest lists several base URLs)."],
          ["**ملف مرفوع بايظ**: الـ splitter بيكشفه بـ ffprobe قبل ما نصرف compute؛ الفيديو FAILED برسالة للمنشئ.", "**Corrupt upload**: the splitter detects it with ffprobe before spending compute; the video becomes FAILED with a message to the creator."],
          ["**License server وقع**: المحتوى المجاني شغال عادي؛ الـ DRM content بيفشل. license caching على الجهاز لمدة محدودة بيخفف.", "**License server down**: free content plays; DRM content fails. On-device license caching for a limited time softens it."],
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'We chose'), t('التمن', 'The cost')],
          [t('Pre-transcode كل الجودات', 'Pre-transcode every rendition'), t('playback فوري لأي جودة', 'Instant playback at any quality'), t('storage و compute لفيديوهات محدش هيتفرج عليها', 'Storage and compute for videos nobody watches')],
          [t('Just-in-time packaging', 'Just-in-time packaging'), t('صيغة واحدة مخزنة (CMAF) وتطلع HLS/DASH عند الطلب', 'One stored format (CMAF), HLS/DASH produced on request'), t('compute على الـ edge/origin', 'Compute at edge/origin')],
          [t('Segment 4 ثواني', '4-second segments'), t('توازن بين startup والكفاءة', 'Balance of startup and efficiency'), t('مش الأمثل للـ live low-latency', 'Not optimal for low-latency live')],
          [t('مشاهدات تقريبية ومتأخرة', 'Approximate, delayed view counts'), t('scale ومقاومة bots', 'Scale and bot resistance'), t('الرقم بيتحدث بتأخير', 'Counts update with delay')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ["**Live streaming**: RTMP/SRT ingest → transcoder لايف → LL-HLS بـ segments جزئية (partial segments) لـ latency 2-5 ثواني.", "**Live streaming**: RTMP/SRT ingest → live transcoder → LL-HLS with partial segments for 2-5 s latency."],
          ["**Per-title encoding**: كارتون بسيط محتاج bitrate أقل من ماتش كورة بنفس الجودة؛ نحسب الـ ladder لكل فيديو.", "**Per-title encoding**: a simple cartoon needs less bitrate than a football match for equal quality; compute a ladder per video."],
          ["Recommendations و watch-next.", "Recommendations and watch-next."],
          ["Offline downloads مع DRM مربوط بالجهاز.", "Offline downloads with device-bound DRM."],
        ),
        best(
          "في أي نظام ميديا: **حوّل الـ dynamic لـ static بأسرع وقت**. بعد الـ transcoding، كل حاجة ملفات immutable والـ CDN يقدر يخدمها من غير ما يرجعلك. كل request بيوصل للـ origin هو فشل في التصميم.",
          "In any media system: **turn dynamic into static as early as possible**. After transcoding, everything is immutable files the CDN serves without coming back to you. Every request reaching the origin is a design failure.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t("ليه الفيديو بيتقطع لـ segments بدل ملف واحد؟", "Why is video split into segments rather than one file?"),
        options: [
          t("عشان الـ player يبدّل الجودة كل segment حسب النت، والـ CDN يعمل cache لملفات صغيرة", "So the player can switch quality per segment by network, and CDNs cache small files"),
          t("عشان التشفير", "For encryption"),
          t("عشان الـ SEO", "For SEO"),
          t("عشان الصوت", "For audio"),
        ],
        answer: 0,
        explanation: t("ده أساس الـ adaptive bitrate.", "This is the foundation of adaptive bitrate."),
        difficulty: 'beginner',
      },
      {
        q: t("ليه لازم keyframes في نفس الأماكن في كل الجودات؟", "Why must keyframes align across all renditions?"),
        options: [t("عشان الحجم", "For size"), t("عشان الـ player يقدر يبدّل من جودة لجودة عند حدود الـ segment من غير glitches", "So the player can switch renditions at segment boundaries without glitches"), t("مش لازم", "Not required"), t("عشان الـ DRM", "For DRM")],
        answer: 1,
        explanation: t("كل segment لازم يبدأ بـ keyframe ويكون قابل للفك لوحده.", "Every segment must start with a keyframe and be independently decodable."),
        difficulty: 'advanced',
      },
      {
        q: t("إيه أكبر تكلفة في منصة فيديو كبيرة؟", "What is the biggest cost in a large video platform?"),
        options: [t("الـ DB", "The database"), t("الـ egress bandwidth", "Egress bandwidth"), t("الـ API servers", "API servers"), t("الـ logging", "Logging")],
        answer: 1,
        explanation: t("عشان كده ISP caches و codecs أكفأ بيوفروا ملايين.", "That is why ISP caches and more efficient codecs save millions."),
        difficulty: 'intermediate',
      },
      {
        q: t("الـ signed playback URL بيمنع إيه؟", "What does a signed playback URL prevent?"),
        options: [t("أي تحميل نهائياً", "All downloading"), t("الـ hotlinking والوصول من غير صلاحية بعد ما الـ token ينتهي", "Hotlinking and unauthorised access after the token expires"), t("تسجيل الشاشة", "Screen recording"), t("الـ bots", "Bots")],
        answer: 1,
        explanation: t("منع فك المحتوى برا الـ player محتاج DRM.", "Preventing decryption outside the player requires DRM."),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حساب الـ ladder والتكلفة', 'Compute the ladder and cost'),
        difficulty: 'intermediate',
        requirements: [
          t("منصة تعليمية: 2,000 ساعة فيديو، 50k طالب، كل طالب بيتفرج 1.5 ساعة/يوم.", "An e-learning platform: 2,000 hours of video, 50k students, each watching 1.5 h/day."),
          t("الـ ladder: 360p (0.8)، 720p (2.8)، 1080p (5) Mbps. افترض 50% بيتفرجوا 720p، 30% 360p، 20% 1080p.", "Ladder: 360p (0.8), 720p (2.8), 1080p (5) Mbps. Assume 50% watch 720p, 30% 360p, 20% 1080p."),
          t("احسب الـ storage، الـ egress الشهري، والتكلفة بـ 0.02$/GB CDN.", "Compute storage, monthly egress and cost at $0.02/GB CDN."),
        ],
        solution: {
          lang: 'text',
          code: `Storage per hour of video (all renditions):
  (0.8 + 2.8 + 5) Mbps * 3600 s / 8 = 3.87 GB
  2,000 h * 3.87 GB ≈ 7.7 TB  (+ originals)

Weighted average bitrate:
  0.3*0.8 + 0.5*2.8 + 0.2*5 = 0.24 + 1.4 + 1.0 = 2.64 Mbps
  per watch hour: 2.64 * 3600 / 8 = 1.19 GB

Egress per month:
  50,000 * 1.5 h * 30 days = 2.25M watch hours
  2.25M * 1.19 GB ≈ 2.67 PB?  → no: 2.25e6 * 1.19 GB = 2.68e6 GB = 2.68 PB... check units:
  2,250,000 h * 1.19 GB = 2,677,500 GB ≈ 2.68 PB per month

Cost: 2,677,500 GB * $0.02 ≈ $53,550 / month
  → egress dwarfs storage (7.7 TB * $0.023 ≈ $180/month)`,
        },
        explanation: t(
          "الدرس: الـ storage تقريباً ببلاش مقارنة بالـ egress. أي تحسين في الـ bitrate (AV1، per-title encoding، جودة افتراضية أقل على الموبايل) بيوفر أضعاف أي تحسين في التخزين.",
          "Lesson: storage is nearly free compared to egress. Any bitrate improvement (AV1, per-title encoding, lower default quality on mobile) saves many times more than storage optimisation.",
        ),
      },
    ],
    interview: [
      {
        q: t("صمم YouTube.", "Design YouTube."),
        a: t(
          "3 أنظمة: (1) الرفع: presigned multipart لـ raw bucket، event يشغّل orchestrator. (2) الـ transcoding: split عند الـ keyframes لـ chunks، task لكل (chunk، profile) على spot workers، الجودات الواطية الأول، packaging لـ HLS/DASH (CMAF)، idempotent outputs و DLQ. (3) التوصيل: segments immutable على multi-CDN مع origin shield و ISP caches؛ signed URLs وDRM للمدفوع. المشاهدات من heartbeats عن طريق Kafka و Flink بـ dedupe وbot filtering. الحسابات: ~125 Tbps egress فالـ CDN هو التصميم.",
          "Three systems: (1) Upload: presigned multipart to a raw bucket; an event triggers the orchestrator. (2) Transcoding: split at keyframes into chunks, one task per (chunk, profile) on spot workers, low renditions first, package to HLS/DASH (CMAF), idempotent outputs and a DLQ. (3) Delivery: immutable segments on multi-CDN with an origin shield and ISP caches; signed URLs and DRM for paid content. Views from heartbeats via Kafka and Flink with dedupe and bot filtering. Numbers: ~125 Tbps egress, so the CDN is the design.",
        ),
        level: 'advanced',
        kind: 'system-design',
        followUps: [
          t("إزاي تعمل live streaming بـ latency قليلة؟", "How do you do low-latency live streaming?"),
          t("إزاي تقلل تكلفة الـ storage للفيديوهات القديمة؟", "How do you cut storage cost for old videos?"),
        ],
        mistakes: [t("إن الـ API servers تبعت الفيديو بنفسها.", "Having API servers stream video themselves.")],
      },
      {
        q: t("إيه الفرق بين HLS و DASH؟", "What is the difference between HLS and DASH?"),
        a: t(
          "الاتنين HTTP adaptive streaming بـ manifest و segments. HLS من Apple، الـ manifest `.m3u8` نصي، وهو الوحيد المدعوم native على Safari/iOS. DASH معيار MPEG مفتوح، الـ manifest `.mpd` XML، و codec-agnostic. بـ CMAF ممكن نخزن نفس الـ fMP4 segments ونطلع الاتنين manifests، فمانضاعفش الـ storage.",
          "Both are HTTP adaptive streaming with a manifest and segments. HLS is Apple's, with a text `.m3u8` manifest, and is the only one native on Safari/iOS. DASH is an open MPEG standard with an XML `.mpd` manifest and is codec-agnostic. With CMAF we store the same fMP4 segments and emit both manifests, avoiding doubled storage.",
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['case-studies-file-storage', 'case-studies-social-feed', 'case-studies-notifications', 'infra', 'scalability', 'caching-messaging'],
    realWorld: [
      t("Netflix Open Connect بيخدم معظم الـ traffic من caches جوه الـ ISPs.", "Netflix Open Connect serves most traffic from caches inside ISPs."),
      t("YouTube بيعمل transcoding لـ VP9 و AV1 للفيديوهات الشعبية لتوفير الـ bandwidth.", "YouTube transcodes popular videos to VP9 and AV1 to save bandwidth."),
      t("منصات التعليم زي Udemy و Coursera بتستخدم HLS مع signed cookies على CloudFront.", "E-learning platforms like Udemy and Coursera use HLS with signed cookies on CloudFront."),
      t("Shahid و Watch It بيستخدموا DRM (Widevine/FairPlay) للمسلسلات المدفوعة.", "Shahid and Watch It use DRM (Widevine/FairPlay) for paid series."),
    ],
  },
];
export default lessons;
