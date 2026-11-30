import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 10. nextjs-images-fonts
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-images-fonts',
    title: t('تحسين الصور والخطوط والـ scripts: `next/image` و `next/font` و `next/script`', 'Optimizing Images, Fonts and Scripts: `next/image`, `next/font` and `next/script`'),
    summary: t(
      'إزاي `next/image` بيعمل resize و AVIF/WebP و lazy loading ويمنع الـ layout shift، وإزاي `next/font` بيعمل self-hosting للخطوط (حتى العربي) من غير CLS، وإزاي تحمل scripts الطرف التالت من غير ما تبوظ الأداء.',
      'How `next/image` resizes, serves AVIF/WebP, lazy-loads and prevents layout shift; how `next/font` self-hosts fonts (Arabic included) without CLS; and how to load third-party scripts without hurting performance.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: t('الإنتاج', 'Production'),
    prerequisites: ['nextjs-metadata-seo'],
    objectives: [
      t('تفهم المشاكل اللي `<img>` العادي بيعملها على LCP و CLS', 'Understand the LCP and CLS problems a plain `<img>` causes'),
      t('تستخدم `next/image` بـ `width/height` أو `fill` + `sizes`، وتظبط `remotePatterns`', 'Use `next/image` with `width/height` or `fill` + `sizes`, and configure `remotePatterns`'),
      t('تحمل خط Google أو خط local بـ `next/font` كـ CSS variable مع Tailwind', 'Load a Google or local font via `next/font` as a CSS variable with Tailwind'),
      t('تختار الـ `strategy` المناسبة لـ `next/script`', 'Choose the right `strategy` for `next/script`'),
    ],
    sections: [
      sec('problem', t('المشكلة: الصور والخطوط هما أتقل حاجة في الصفحة', 'The problem: images and fonts are the heaviest things on the page'), [
        p(
          "بص، في أغلب المواقع الصور بتمثل أكتر من نص حجم الصفحة، وغالبا الـ LCP element (أكبر حاجة ظاهرة) بيبقى صورة الـ hero. `<img src=\"/hero.jpg\">` العادي فيه 4 مشاكل: بيبعت نفس الصورة الـ 4000px للموبايل، بصيغة JPEG بدل AVIF/WebP، بيحمل كل الصور حتى اللي تحت خالص، ولو مافيش `width/height` الصفحة بتتنطط لما الصورة توصل (CLS).",
          "On most sites images are more than half the page weight, and the LCP element (the largest visible thing) is usually the hero image. A plain `<img src=\"/hero.jpg\">` has 4 problems: it sends the same 4000px image to phones, as JPEG instead of AVIF/WebP, loads every image even those far below the fold, and without `width/height` the page jumps when it arrives (CLS).",
        ),
        table(
          [t('المشكلة', 'Problem'), t('الـ metric اللي بيتأثر', 'Metric hurt'), t('الحل في Next.js', 'Next.js fix')],
          [t('صورة أكبر من الشاشة', 'Image larger than the screen'), 'LCP', t('`srcset` تلقائي + `sizes`', 'Automatic `srcset` + `sizes`')],
          [t('صيغة قديمة', 'Old format'), 'LCP', t('AVIF/WebP حسب الـ `Accept` header', 'AVIF/WebP based on the `Accept` header')],
          [t('تحميل كل الصور', 'Loading all images'), 'LCP, bandwidth', t('`loading="lazy"` افتراضي', '`loading="lazy"` by default')],
          [t('مفيش أبعاد', 'No dimensions'), 'CLS', t('`width`/`height` إجبارية أو `fill`', 'Required `width`/`height` or `fill`')],
          [t('الخط بيتبدل بعد التحميل', 'Font swaps after loading'), 'CLS', t('`next/font` بـ `size-adjust` fallback', '`next/font` with a `size-adjust` fallback')],
          [t('request لـ fonts.googleapis.com', 'Request to fonts.googleapis.com'), 'LCP, privacy', t('self-hosting وقت الـ build', 'Self-hosting at build time')],
        ),
      ]),
      sec('next-image', t('`next/image` إزاي بيشتغل', 'How `next/image` works'), [
        code('tsx', `
          import Image from 'next/image';
          import hero from '@/public/hero-koshary.jpg';

          export default function Home() {
            return (
              <>
                {/* Static import: width/height/blur known at build time */}
                <Image src={hero} alt="A plate of koshary" placeholder="blur" preload />

                {/* Remote image: you must give dimensions */}
                <Image
                  src="https://cdn.akla.com/dishes/molokhia.jpg"
                  alt="Molokhia with rice"
                  width={600}
                  height={400}
                  sizes="(max-width: 768px) 100vw, 600px"
                />
              </>
            );
          }
        `, {
          notes: [
            [2, 'الـ static import بيخلي Next يعرف الأبعاد ويعمل blur placeholder صغير وقت الـ build.', 'A static import lets Next know dimensions and generate a tiny blur placeholder at build time.'],
            [8, '`preload` للصورة الـ LCP بس (فوق الـ fold) — بيلغي الـ lazy loading وبيضيف preload hint.', '`preload` only for the LCP image (above the fold) — disables lazy loading and adds a preload hint.'],
            [16, '`sizes` بيقول للـ browser الصورة هتاخد عرض قد إيه، عشان يختار الحجم الصح من الـ `srcset`.', '`sizes` tells the browser how wide the image will render so it picks the right `srcset` candidate.'],
          ],
          output: `
            <img alt="Molokhia with rice" loading="lazy" decoding="async" width="600" height="400"
              sizes="(max-width: 768px) 100vw, 600px"
              srcset="/_next/image?url=...molokhia.jpg&w=640&q=75 640w,
                      /_next/image?url=...molokhia.jpg&w=750&q=75 750w, ..."
              src="/_next/image?url=...molokhia.jpg&w=1200&q=75" />
          `,
        }),
        version(
          "Next.js 16: الـ prop `priority` بقت deprecated لصالح `preload`. كمان `images.domains` deprecated من زمان — استخدم `remotePatterns`. والـ default `minimumCacheTTL` بقى 4 ساعات.",
          "Next.js 16: the `priority` prop is deprecated in favor of `preload`. `images.domains` has long been deprecated — use `remotePatterns`. The default `minimumCacheTTL` is now 4 hours.",
        ),
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant N as Next server /_next/image
            participant O as Origin CDN
            B->>N: GET /_next/image?url=molokhia.jpg&w=750&q=75 (Accept: image/avif)
            alt cached
              N-->>B: 200 AVIF from cache
            else first time
              N->>O: fetch original 4000px JPEG
              O-->>N: 2.1 MB
              N->>N: resize to 750px, encode AVIF
              N-->>B: 200 AVIF 48 KB, cached for next requests
            end
        `, t('الـ image optimizer بيعمل resize و encode عند أول طلب وبعدين cache', 'The image optimizer resizes and encodes on first request, then caches')),
        code('typescript', `
          // next.config.ts
          import type { NextConfig } from 'next';

          const config: NextConfig = {
            images: {
              formats: ['image/avif', 'image/webp'],
              remotePatterns: [
                { protocol: 'https', hostname: 'cdn.akla.com', pathname: '/dishes/**' },
                new URL('https://res.cloudinary.com/akla/**'),
              ],
            },
          };
          export default config;
        `, {
          notes: [
            [6, 'AVIF أصغر من WebP بحوالي 20% بس الـ encoding أبطأ؛ الترتيب = الأولوية.', 'AVIF is ~20% smaller than WebP but slower to encode; order = priority.'],
            [8, 'لازم تحدد الـ hosts المسموحة — وإلا أي حد يستخدم السيرفر بتاعك يعمل resize لصور من أي مكان.', 'You must allowlist hosts — otherwise anyone could use your server to resize images from anywhere.'],
          ],
        }),
      ]),
      sec('fill-sizes', t('`fill` و `sizes` للصور الـ responsive', '`fill` and `sizes` for responsive images'), [
        p(
          "لو مش عارف أبعاد الصورة (صور بيرفعها المستخدم) أو عايزها تملا container، استخدم `fill`. الصورة بتبقى `position: absolute` وبتملا أقرب parent عنده `position: relative`. والـ parent ده **لازم** يبقى له أبعاد (أو `aspect-ratio`) عشان مايحصلش CLS.",
          "If you do not know an image's dimensions (user uploads) or want it to fill a container, use `fill`. The image becomes `position: absolute` and fills the nearest `position: relative` parent. That parent **must** have dimensions (or an `aspect-ratio`) to avoid CLS.",
        ),
        code('tsx', `
          export function DishCard({ dish }: { dish: Dish }) {
            return (
              <article className="rounded-xl border">
                <div className="relative aspect-[4/3]">
                  <Image
                    src={dish.imageUrl}
                    alt={dish.name}
                    fill
                    className="object-cover rounded-t-xl"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
                <h3>{dish.name}</h3>
              </article>
            );
          }
        `, {
          notes: [
            [4, '`relative` + `aspect-[4/3]` = مساحة محجوزة قبل ما الصورة توصل.', '`relative` + `aspect-[4/3]` = space reserved before the image arrives.'],
            [9, '`object-cover` بيقص الصورة بدل ما يمطها.', '`object-cover` crops instead of stretching.'],
            [10, 'Grid بـ 1 عمود على الموبايل، 2 على التابلت، 3 على الديسكتوب — الـ `sizes` بيعكس ده بالظبط.', 'A grid of 1 column on mobile, 2 on tablet, 3 on desktop — `sizes` mirrors that exactly.'],
          ],
        }),
        mistake(
          "`fill` من غير `sizes`: الـ default هو `100vw`، فكارت عرضه 300px على ديسكتوب 1920px هيحمل صورة 1920px. ده أشهر سبب إن `next/image` \"مش بيوفر حاجة\".",
          "`fill` without `sizes`: the default is `100vw`, so a 300px-wide card on a 1920px desktop downloads a 1920px image. This is the most common reason `next/image` \"saves nothing\".",
        ),
        mistake(
          "تحط `preload` (أو `priority` القديمة) على كل الصور. كده بتلغي الـ lazy loading وبتخلي كل الصور تتنافس مع صورة الـ LCP على الـ bandwidth. صورة أو اتنين فوق الـ fold بس.",
          "Putting `preload` (or the old `priority`) on every image. That disables lazy loading and makes all images compete with the LCP image for bandwidth. Only one or two above-the-fold images.",
        ),
        tip(
          "لو بتستخدم CDN بيعمل image transformation (Cloudinary، imgix، Cloudflare Images) اعمل custom `loader` عشان تشيل الشغل من سيرفر Next. وفي `output: 'export'` (static) مفيش optimizer — لازم loader أو `unoptimized`.",
          "If you use a CDN with image transformation (Cloudinary, imgix, Cloudflare Images) write a custom `loader` to move the work off the Next server. With `output: 'export'` (static) there is no optimizer — you need a loader or `unoptimized`.",
        ),
      ]),
      sec('next-font', t('`next/font`: خطوط من غير layout shift', '`next/font`: fonts without layout shift'), [
        p(
          "لما تحط `<link href=\"https://fonts.googleapis.com/...\">` الـ browser بيعمل DNS + TLS لدومين تاني، يحمل CSS، وبعدين يحمل الخط. وفي الوقت ده النص بيظهر بخط fallback مقاساته مختلفة، ولما الخط الحقيقي يوصل السطور بتتحرك. `next/font` بيحل الاتنين: بيحمل الخط **وقت الـ build** ويخدمه من نفس الدومين، وبيولد fallback font بـ `size-adjust` و `ascent-override` عشان المقاسات تبقى قريبة جدا.",
          "With `<link href=\"https://fonts.googleapis.com/...\">` the browser does DNS + TLS to another domain, downloads CSS, then downloads the font. Meanwhile text renders in a fallback with different metrics, and lines shift when the real font arrives. `next/font` fixes both: it downloads the font **at build time** and serves it from your own domain, and generates a fallback font with `size-adjust` and `ascent-override` so metrics nearly match.",
        ),
        code('tsx', `
          // app/fonts.ts
          import { Cairo, Inter } from 'next/font/google';
          import localFont from 'next/font/local';

          export const cairo = Cairo({
            subsets: ['arabic', 'latin'],
            variable: '--font-cairo',
            display: 'swap',
          });

          export const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

          export const brand = localFont({
            src: [
              { path: './fonts/Brand-Regular.woff2', weight: '400' },
              { path: './fonts/Brand-Bold.woff2', weight: '700' },
            ],
            variable: '--font-brand',
          });

          // app/[lang]/layout.tsx
          import { cairo, inter, brand } from '../fonts';

          export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
            const { lang } = await params;
            return (
              <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    className={\`\${cairo.variable} \${inter.variable} \${brand.variable}\`}>
                <body className={lang === 'ar' ? 'font-arabic' : 'font-sans'}>{children}</body>
              </html>
            );
          }
        `, {
          notes: [
            [6, '`subsets` بيحدد الحروف اللي هتتحمل — `arabic` ضروري للعربي، ومن غيره الـ preload مش هيشمله.', '`subsets` defines which glyphs are downloaded — `arabic` is required for Arabic text, otherwise it is not preloaded.'],
            [7, '`variable` بيعمل CSS custom property بدل class ثابت — أسهل مع Tailwind.', '`variable` exposes a CSS custom property instead of a fixed class — easier with Tailwind.'],
            [13, '`next/font/local` لخطوط مدفوعة أو خط البراند.', '`next/font/local` for licensed or brand fonts.'],
            [29, 'الـ variables بتتحط على `<html>` فتبقى متاحة في كل الصفحة.', 'Variables are set on `<html>` so they are available everywhere.'],
          ],
        }),
        code('css', `
          /* app/globals.css — Tailwind v4 */
          @import "tailwindcss";

          @theme inline {
            --font-sans: var(--font-inter), system-ui, sans-serif;
            --font-arabic: var(--font-cairo), Tahoma, sans-serif;
            --font-brand: var(--font-brand);
          }
        `, {
          notes: [[4, '`inline` عشان الـ utility تستخدم الـ variable نفسه مش قيمته وقت الـ build.', '`inline` so the utility references the variable itself rather than its build-time value.']],
        }),
        info(
          "الخطوط الـ variable (زي Cairo و Inter) ملف واحد فيه كل الـ weights — مش محتاج تحدد `weight`. للخطوط اللي مش variable لازم تحدد الـ weights اللي هتستخدمها بس.",
          "Variable fonts (like Cairo and Inter) are one file with every weight — no `weight` needed. For non-variable fonts list only the weights you actually use.",
        ),
        warn(
          "استدعي كل font loader **مرة واحدة** في ملف مشترك وصدره. لو ناديت `Cairo()` في 5 components هتتولد 5 نسخ.",
          "Call each font loader **once** in a shared module and export it. Calling `Cairo()` in 5 components creates 5 instances.",
        ),
      ]),
      sec('next-script', t('`next/script` للـ scripts الخارجية', '`next/script` for third-party scripts'), [
        p(
          "Google Analytics و Facebook Pixel و chat widgets من أكبر أسباب بطء الـ INP والـ TBT. `next/script` بيخليك تتحكم إمتى الـ script يتحمل.",
          "Google Analytics, Facebook Pixel and chat widgets are among the biggest causes of poor INP and TBT. `next/script` lets you control when a script loads.",
        ),
        table(
          ['strategy', t('إمتى بيتحمل', 'When it loads'), t('استخدمه لـ', 'Use for')],
          ['`beforeInteractive`', t('قبل الـ hydration (في الـ root layout بس)', 'Before hydration (root layout only)'), t('bot detection، cookie consent إجباري', 'Bot detection, mandatory cookie consent')],
          ['`afterInteractive` (default)', t('بعد ما الصفحة تبقى interactive', 'After the page becomes interactive'), t('Analytics، tag managers', 'Analytics, tag managers')],
          ['`lazyOnload`', t('وقت الـ idle', 'During idle time'), t('Chat widgets، social embeds', 'Chat widgets, social embeds')],
          ['`worker` (experimental)', t('في web worker بـ Partytown', 'In a web worker via Partytown'), t('scripts تقيلة مش محتاجة DOM', 'Heavy scripts not needing the DOM')],
        ),
        code('tsx', `
          import Script from 'next/script';

          export default function Layout({ children }: { children: React.ReactNode }) {
            return (
              <>
                {children}
                <Script src="https://widget.support-chat.com/loader.js" strategy="lazyOnload"
                        onLoad={() => console.log('chat ready')} />
              </>
            );
          }
        `, {
          notes: [[7, 'الـ chat مش محتاج يبقى جاهز في أول ثانية — `lazyOnload` بيسيب الـ main thread للمحتوى.', 'Chat need not be ready in the first second — `lazyOnload` leaves the main thread for content.']],
        }),
        tip(
          "لـ Google Analytics و Tag Manager فيه package رسمي `@next/third-parties` بـ `<GoogleAnalytics gaId=\"G-XXX\" />` محسّن جاهز.",
          "For Google Analytics and Tag Manager there is the official `@next/third-parties` package with an optimized `<GoogleAnalytics gaId=\"G-XXX\" />`.",
        ),
        best(
          "قيس قبل وبعد: Lighthouse و Vercel Speed Insights أو `useReportWebVitals`. الهدف LCP < 2.5s، CLS < 0.1، INP < 200ms على الموبايل المتوسط مش على اللابتوب بتاعك.",
          "Measure before and after: Lighthouse and Vercel Speed Insights or `useReportWebVitals`. Target LCP < 2.5s, CLS < 0.1, INP < 200ms on an average phone, not your laptop.",
        ),
        ul(
          ["صورة الـ hero: `preload` + `sizes` صح + AVIF.", "Hero image: `preload` + correct `sizes` + AVIF."],
          ["كل صورة ليها `alt` وصفي (accessibility + SEO للصور).", "Every image has a descriptive `alt` (accessibility + image SEO)."],
          ["خط واحد أو اتنين بالكتير، variable، بالـ subsets اللي محتاجها بس.", "One or two fonts at most, variable, with only the subsets you need."],
          ["Scripts الطرف التالت `lazyOnload` إلا لو فيه سبب.", "Third-party scripts `lazyOnload` unless there is a reason."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `next/image` بيطلب `width` و `height` للصور الـ remote؟', 'Why does `next/image` require `width` and `height` for remote images?'),
        options: [t('عشان الـ SEO', 'For SEO'), t('عشان يحجز المساحة ويمنع الـ CLS ويحسب الـ aspect ratio', 'To reserve space, prevent CLS and compute the aspect ratio'), t('عشان الـ cache', 'For caching'), t('مش بيطلبهم', 'It does not')],
        answer: 1,
        explanation: t('مع الـ static import بيعرفهم لوحده؛ للـ remote لازم تديهم أو تستخدم `fill`.', 'With a static import it knows them; for remote images provide them or use `fill`.'),
        difficulty: 'beginner',
      },
      {
        q: t('كارت عرضه ثلث الشاشة على الديسكتوب بـ `fill` ومن غير `sizes`. إيه المشكلة؟', 'A card one third of the screen wide on desktop uses `fill` with no `sizes`. The problem?'),
        options: [t('مفيش', 'None'), t('الـ browser هيفترض `100vw` ويحمل صورة 3 أضعاف المطلوب', 'The browser assumes `100vw` and downloads an image 3x larger than needed'), t('الصورة مش هتظهر', 'The image will not show'), t('Error في الـ build', 'A build error')],
        answer: 1,
        explanation: t('`sizes="33vw"` على الديسكتوب بيخليه يختار الحجم الصح.', '`sizes="33vw"` on desktop makes it pick the right candidate.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`next/font/google` بيعمل request لـ Google وقت ما المستخدم يفتح الصفحة؟', 'Does `next/font/google` request Google when a user opens the page?'),
        options: [t('أيوه كل مرة', 'Yes, every time'), t('لأ — الخط بيتحمل وقت الـ build ويتخدم من نفس الدومين', 'No — the font is downloaded at build time and served from your domain'), t('في الـ dev بس', 'Only in dev'), t('لو الـ cache فاضي', 'Only if the cache is empty')],
        answer: 1,
        explanation: t('Self-hosting: أسرع (مفيش connection جديد) وأحسن للـ privacy.', 'Self-hosting: faster (no extra connection) and better for privacy.'),
        difficulty: 'beginner',
      },
      {
        q: t('Chat widget مش محتاج يشتغل فورا. أنسب strategy؟', 'A chat widget does not need to run immediately. Best strategy?'),
        options: ['`beforeInteractive`', '`afterInteractive`', '`lazyOnload`', t('`<script>` عادي في الـ head', 'A plain `<script>` in the head')],
        answer: 2,
        explanation: t('بيتحمل وقت الـ idle فمايزاحمش المحتوى.', 'It loads during idle time so it does not compete with content.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صفحة منيو مطعم محسّنة', 'An optimized restaurant menu page'),
        difficulty: 'intermediate',
        requirements: [
          t('Hero image من CDN خارجي بـ `fill` و `preload` و `sizes="100vw"`', 'A hero image from an external CDN with `fill`, `preload` and `sizes="100vw"`'),
          t('Grid أطباق (1/2/4 أعمدة) كل صورة بـ `sizes` صح و `aspect-square`', 'A dish grid (1/2/4 columns) with correct `sizes` and `aspect-square` per image'),
          t('خط Cairo للعربي و Inter للإنجليزي كـ CSS variables', 'Cairo for Arabic and Inter for English as CSS variables'),
          t('`remotePatterns` بيسمح بـ `images.akla-cdn.com` بس', '`remotePatterns` allowing only `images.akla-cdn.com`'),
        ],
        hints: [t('الـ sizes للـ grid: `(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw`.', 'Grid sizes: `(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw`.')],
        expected: t('Lighthouse: مفيش تحذير "Properly size images"، CLS قريب من 0، وصورة الـ hero عليها `fetchpriority="high"`.', 'Lighthouse shows no "Properly size images" warning, CLS near 0, and the hero image has `fetchpriority="high"`.'),
        solution: {
          lang: 'tsx',
          code: `// next.config.ts
import type { NextConfig } from 'next';
const config: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [{ protocol: 'https', hostname: 'images.akla-cdn.com' }],
  },
};
export default config;

// app/fonts.ts
import { Cairo, Inter } from 'next/font/google';
export const cairo = Cairo({ subsets: ['arabic'], variable: '--font-cairo' });
export const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

// app/restaurants/[slug]/menu/page.tsx
import Image from 'next/image';

export default async function MenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const r = await getRestaurantWithMenu((await params).slug);
  return (
    <main>
      <div className="relative h-64 md:h-96">
        <Image src={r.coverUrl} alt={r.name} fill preload sizes="100vw" className="object-cover" />
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
        {r.dishes.map((d) => (
          <li key={d.id}>
            <div className="relative aspect-square">
              <Image
                src={d.imageUrl}
                alt={d.name}
                fill
                className="object-cover rounded-lg"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              />
            </div>
            <p className="font-arabic">{d.name}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}`,
        },
        explanation: t(
          'الـ hero بس عليه `preload` لأنه الـ LCP؛ باقي الصور lazy. الـ `sizes` بتطابق الـ breakpoints بتاعة الـ grid فكل جهاز ياخد أصغر صورة كفاية. الـ containers ليها أبعاد ثابتة فالـ CLS صفر، والـ `remotePatterns` بيقفل الـ optimizer على الـ CDN بتاعك.',
          'Only the hero has `preload` because it is the LCP; other images are lazy. `sizes` mirrors the grid breakpoints so every device gets the smallest adequate image. Containers have fixed dimensions so CLS is zero, and `remotePatterns` locks the optimizer to your CDN.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه اللي `next/image` بيعمله فعليا تحت الغطا؟', 'What does `next/image` actually do under the hood?'),
        a: t(
          'بيولد `<img>` بـ `srcset` لأحجام مختلفة كلها بتشاور على `/_next/image?url=&w=&q=`. الـ endpoint ده بيجيب الأصل، يعمل resize ويحوله لـ AVIF/WebP حسب الـ `Accept` header، ويعمل cache. افتراضيا `loading="lazy"` و `decoding="async"`، والأبعاد الإجبارية بتحجز المساحة فتمنع الـ CLS. `preload` بيضيف preload link و `fetchpriority="high"` لصورة الـ LCP.',
          'It renders an `<img>` with a `srcset` of sizes all pointing to `/_next/image?url=&w=&q=`. That endpoint fetches the original, resizes and converts it to AVIF/WebP based on the `Accept` header, and caches it. It defaults to `loading="lazy"` and `decoding="async"`, and the required dimensions reserve space to prevent CLS. `preload` adds a preload link and `fetchpriority="high"` for the LCP image.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('الـ CLS في موقعك عالي والسبب الخطوط. تعمل إيه؟', 'Your site has high CLS caused by fonts. What do you do?'),
        a: t(
          'أنقل لـ `next/font` اللي بيعمل self-host وبيولد fallback بـ `size-adjust`/`ascent-override` فالتبديل بيبقى شبه مش ملحوظ. أقلل عدد الخطوط والـ weights وأستخدم variable fonts، وأحدد الـ subsets (مثلا `arabic` بس). لو خط local أستخدم `next/font/local` بـ `adjustFontFallback`. وأقيس بـ Lighthouse و Web Vitals من مستخدمين حقيقيين.',
          'Move to `next/font`, which self-hosts and generates a fallback with `size-adjust`/`ascent-override` so the swap is nearly invisible. Reduce fonts and weights, use variable fonts, and limit subsets (e.g. only `arabic`). For local fonts use `next/font/local` with `adjustFontFallback`. Measure with Lighthouse and real-user Web Vitals.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('ليه لازم `remotePatterns`؟ إيه الخطر لو فتحته لكل الـ hosts؟', 'Why is `remotePatterns` required? What is the risk of allowing all hosts?'),
        a: t(
          'الـ optimizer بيعمل fetch وprocessing على سيرفرك. لو مفتوح، أي حد يقدر يستخدمه كـ image proxy مجاني على حسابك (CPU و bandwidth)، أو يعمل DoS بطلب صور ضخمة بـ widths مختلفة، أو يستخدمه في SSRF ناحية hosts داخلية. الـ allowlist بيحصر المصادر.',
          'The optimizer fetches and processes on your server. If open, anyone could use it as a free image proxy at your cost (CPU and bandwidth), DoS it by requesting huge images at many widths, or attempt SSRF towards internal hosts. The allowlist restricts sources.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nextjs-metadata-seo', 'nextjs-deployment-performance', 'fe-arch', 'tailwind', 'responsive'],
    realWorld: [
      t('مواقع الأخبار بتحسن الـ LCP بشكل كبير لما تحط `preload` على صورة المقال الرئيسية بس.', 'News sites improve LCP significantly by adding `preload` only to the main article image.'),
      t('المتاجر اللي فيها آلاف صور المنتجات بتستخدم custom loader مع Cloudinary بدل ما تحمل سيرفر Next.', 'Stores with thousands of product images use a custom loader with Cloudinary instead of loading the Next server.'),
      t('المواقع العربي بتستخدم Cairo أو IBM Plex Sans Arabic بـ `next/font` بالـ subset العربي بس عشان يقلل الحجم.', 'Arabic sites use Cairo or IBM Plex Sans Arabic via `next/font` with only the Arabic subset to cut size.'),
    ],
  },
];
