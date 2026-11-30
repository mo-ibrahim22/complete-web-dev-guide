import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 9. nextjs-metadata-seo
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-metadata-seo',
    title: t('الـ Metadata API والـ SEO في Next.js', 'The Metadata API and SEO in Next.js'),
    summary: t(
      'إزاي تكتب `<title>` و Open Graph و canonical بـ `metadata` و `generateMetadata`، وتعمل `sitemap.ts` و `robots.ts` و OG images ديناميك، و JSON-LD للـ structured data.',
      'How to produce `<title>`, Open Graph and canonical tags with `metadata` and `generateMetadata`, generate `sitemap.ts`, `robots.ts` and dynamic OG images, and add JSON-LD structured data.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: t('الإنتاج', 'Production'),
    prerequisites: ['nextjs-data-fetching', 'nextjs-routing'],
    objectives: [
      t('تفهم ليه الـ SSR/SSG بيفرقوا في الـ SEO عن SPA عادي', 'Understand why SSR/SSG matter for SEO compared to a plain SPA'),
      t('تستخدم `metadata` الثابت و `generateMetadata` الديناميك مع title templates و `metadataBase`', 'Use static `metadata` and dynamic `generateMetadata` with title templates and `metadataBase`'),
      t('تعمل `sitemap.ts` و `robots.ts` و `opengraph-image.tsx` بالـ file conventions', 'Create `sitemap.ts`, `robots.ts` and `opengraph-image.tsx` via file conventions'),
      t('تضيف JSON-LD بأمان وتتجنب duplicate content بالـ canonical', 'Add JSON-LD safely and avoid duplicate content with canonical URLs'),
    ],
    sections: [
      sec('why', t('ليه الـ SEO أسهل في Next.js؟', 'Why SEO is easier in Next.js'), [
        p(
          "بص، في SPA عادي (Vite + React) الـ HTML اللي بيوصل للـ crawler عبارة عن `<div id=\"root\"></div>` فاضي، والمحتوى بيظهر بعد ما الـ JavaScript يشتغل. Google بيعرف يعمل render للـ JS بس في **موجة تانية** متأخرة، و crawlers تانية (WhatsApp، Facebook، LinkedIn، Slack) مش بتشغل JS خالص — عشان كده لما تبعت لينك على واتساب مايظهرش preview. Next.js بيبعت HTML كامل من السيرفر (SSR أو SSG)، فيه المحتوى والـ `<head>` بالـ tags الصح من أول request.",
          "In a plain SPA (Vite + React) the HTML a crawler receives is an empty `<div id=\"root\"></div>`; content appears only after JavaScript runs. Google can render JS but in a delayed **second wave**, and other crawlers (WhatsApp, Facebook, LinkedIn, Slack) do not run JS at all — which is why a shared link shows no preview. Next.js sends complete HTML from the server (SSR or SSG), containing the content and a `<head>` with the right tags on the first request.",
        ),
        table(
          [t('الـ tag', 'Tag'), t('بيأثر على إيه', 'What it affects')],
          ['`<title>`', t('العنوان في نتايج البحث والـ tab', 'Title in search results and the tab')],
          ['`<meta name="description">`', t('الـ snippet تحت العنوان (مش ranking factor مباشر بس بيأثر على الـ CTR)', 'Snippet under the title (not a direct ranking factor, but affects CTR)')],
          ['`<link rel="canonical">`', t('النسخة الأصلية لو فيه URLs كتير لنفس المحتوى', 'The original version when many URLs show the same content')],
          ['`og:*` / `twitter:*`', t('الـ preview في واتساب وفيسبوك و X', 'Link previews on WhatsApp, Facebook and X')],
          ['`<meta name="robots">`', t('index/noindex و follow/nofollow', 'index/noindex and follow/nofollow')],
          ['JSON-LD', t('Rich results: نجوم التقييم، السعر، الـ breadcrumbs', 'Rich results: rating stars, price, breadcrumbs')],
        ),
        info(
          "متكتبش `<head>` بإيدك في الـ App Router. الـ Metadata API هي الطريقة الرسمية: بتعمل merge بين الـ layouts والـ pages، وبتشيل الـ duplicates، وبتشتغل مع الـ streaming.",
          "Do not hand-write `<head>` in the App Router. The Metadata API is the official way: it merges across layouts and pages, removes duplicates and works with streaming.",
        ),
      ]),
      sec('static-metadata', t('الـ `metadata` الثابت والـ title templates', 'Static `metadata` and title templates'), [
        code('tsx', `
          // app/layout.tsx
          import type { Metadata } from 'next';

          export const metadata: Metadata = {
            metadataBase: new URL('https://talabat-clone.com'),
            title: {
              template: '%s | Akla',
              default: 'Akla — Order food in Cairo',
            },
            description: 'Order from 2,000+ restaurants in Cairo and Giza.',
            openGraph: {
              siteName: 'Akla',
              locale: 'ar_EG',
              type: 'website',
            },
            twitter: { card: 'summary_large_image' },
            alternates: {
              canonical: '/',
              languages: { 'ar-EG': '/ar', 'en-US': '/en' },
            },
          };
        `, {
          notes: [
            [5, '`metadataBase` بيخلي أي URL نسبي (`/og.png`، `/ar`) يتحول لـ absolute — الـ OG images لازم تبقى absolute.', '`metadataBase` turns any relative URL (`/og.png`, `/ar`) into an absolute one — OG images must be absolute.'],
            [7, 'الـ `%s` بيتبدل بالـ title بتاع الـ page الابن. الـ template بيأثر على الـ segments اللي **تحت** الـ layout بس.', '`%s` is replaced by the child page title. A template only applies to segments **below** the layout.'],
            [8, '`default` بيستخدم لو الـ page ماحددتش title.', '`default` is used when a page sets no title.'],
            [19, '`hreflang` للمواقع اللي ليها نسخة عربي وإنجليزي.', '`hreflang` for sites with Arabic and English versions.'],
          ],
        }),
        code('tsx', `
          // app/about/page.tsx
          export const metadata = { title: 'About us' };
          export default function About() { return <h1>About</h1>; }
        `, {
          output: `
            <title>About us | Akla</title>
            <meta property="og:site_name" content="Akla"/>
            <link rel="canonical" href="https://talabat-clone.com/"/>
          `,
        }),
        warn(
          "لاحظ إن الـ canonical `/` اتورث للـ About page! الـ metadata بتتورث **كاملة** من الـ layout. حدد `alternates.canonical` في كل page، أو ماتحطوش في الـ root layout خالص.",
          "Notice the canonical `/` was inherited by the About page! Metadata is inherited **as-is** from layouts. Set `alternates.canonical` on each page, or do not set it in the root layout at all.",
        ),
        mistake(
          "تعمل `openGraph: { title: 'X' }` في الـ page وتتوقع إن `siteName` و `locale` اللي في الـ layout يفضلوا. الـ merge **shallow**: object الـ `openGraph` بتاع الـ page بيستبدل بتاع الـ layout بالكامل. اعمل shared object وانشره (`...sharedOG`).",
          "Writing `openGraph: { title: 'X' }` on a page and expecting `siteName` and `locale` from the layout to survive. The merge is **shallow**: the page's `openGraph` object replaces the layout's entirely. Create a shared object and spread it (`...sharedOG`).",
        ),
        version(
          "من Next.js 14 الـ `viewport` و `themeColor` و `colorScheme` اتنقلوا من `metadata` لـ `export const viewport` أو `generateViewport`.",
          "Since Next.js 14, `viewport`, `themeColor` and `colorScheme` moved out of `metadata` into `export const viewport` or `generateViewport`.",
        ),
      ]),
      sec('dynamic-metadata', t('`generateMetadata` للصفحات الديناميك', '`generateMetadata` for dynamic pages'), [
        p(
          "صفحة مطعم `/restaurants/[slug]` محتاجة title فيه اسم المطعم. هنا بتستخدم `generateMetadata`: async function بتاخد نفس الـ `params` بتاعة الـ page. السؤال المهم: هل كده بنجيب المطعم من الـ DB مرتين؟ لأ — لو لفيت الـ query بـ React `cache` الاتنين هيشتركوا في نفس النتيجة خلال الـ request.",
          "A restaurant page `/restaurants/[slug]` needs a title containing the restaurant name. Use `generateMetadata`: an async function receiving the same `params` as the page. The key question: do we fetch the restaurant twice? No — wrap the query in React `cache` and both share one result during the request.",
        ),
        code('tsx', `
          // app/restaurants/[slug]/page.tsx
          import type { Metadata, ResolvingMetadata } from 'next';
          import { cache } from 'react';
          import { notFound } from 'next/navigation';
          import { db } from '@/lib/db';

          const getRestaurant = cache((slug: string) =>
            db.restaurant.findUnique({ where: { slug } }),
          );

          type Props = { params: Promise<{ slug: string }> };

          export async function generateMetadata({ params }: Props, parent: ResolvingMetadata): Promise<Metadata> {
            const { slug } = await params;
            const r = await getRestaurant(slug);
            if (!r) return { title: 'Restaurant not found', robots: { index: false } };

            const parentImages = (await parent).openGraph?.images ?? [];
            return {
              title: r.name,
              description: \`\${r.cuisine} in \${r.area} — rated \${r.rating}/5. Delivery in \${r.eta} min.\`,
              alternates: { canonical: \`/restaurants/\${r.slug}\` },
              openGraph: { images: [r.coverUrl, ...parentImages] },
            };
          }

          export default async function RestaurantPage({ params }: Props) {
            const { slug } = await params;
            const r = await getRestaurant(slug);
            if (!r) notFound();
            return <h1>{r.name}</h1>;
          }
        `, {
          notes: [
            ['7-9', '`cache` بيعمل memoization للـ call جوه نفس الـ request — الـ metadata والـ page بيعملوا query واحدة.', '`cache` memoizes the call within a single request — metadata and page share one query.'],
            [16, 'صفحة مش موجودة: `noindex` عشان Google مايأرشفهاش.', 'Missing page: `noindex` so Google does not index it.'],
            [18, '`parent` فيه الـ metadata المحسوبة من الـ layouts — مفيد لو عايز تمد عليها مش تستبدلها.', '`parent` holds metadata resolved from layouts — useful to extend rather than replace it.'],
            [22, 'canonical لكل صفحة: `?utm_source=...` و `?ref=` مش هيعملوا duplicates.', 'A per-page canonical: `?utm_source=...` and `?ref=` variants will not create duplicates.'],
          ],
        }),
        version(
          "Next.js 15.2+: الـ metadata بقت **streaming** — الـ `generateMetadata` مابقتش بتأخر أول byte للمستخدم العادي، والـ tags بتتحقن لما تخلص. للـ bots اللي مش بتشغل JS (بيتعرفوا بالـ User-Agent عن طريق `htmlLimitedBots`) Next بيستنى ويحطها في الـ `<head>`.",
          "Next.js 15.2+: metadata is **streamed** — `generateMetadata` no longer delays the first byte for regular users; tags are injected when ready. For bots that do not run JS (detected by User-Agent via `htmlLimitedBots`) Next waits and puts them in the `<head>`.",
        ),
      ]),
      sec('file-conventions', t('ملفات الـ SEO: sitemap و robots و OG image', 'SEO files: sitemap, robots and OG image'), [
        p(
          "بدل ما تكتب XML بإيدك، Next.js عنده **metadata files**: ملفات بأسماء معينة في `app` بترجع داتا و Next بيحولها للـ format الصح وبيعمل لها cache.",
          "Instead of hand-writing XML, Next.js has **metadata files**: specially named files in `app` that return data, which Next converts to the right format and caches.",
        ),
        code('typescript', `
          // app/sitemap.ts  ->  /sitemap.xml
          import type { MetadataRoute } from 'next';
          import { db } from '@/lib/db';

          export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
            const restaurants = await db.restaurant.findMany({ select: { slug: true, updatedAt: true } });
            return [
              { url: 'https://akla.com', lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
              ...restaurants.map((r) => ({
                url: \`https://akla.com/restaurants/\${r.slug}\`,
                lastModified: r.updatedAt,
              })),
            ];
          }

          // app/robots.ts  ->  /robots.txt
          export function robots(): MetadataRoute.Robots {
            return {
              rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/api'] }],
              sitemap: 'https://akla.com/sitemap.xml',
            };
          }
        `, {
          notes: [
            [9, 'كل مطعم = URL في الـ sitemap؛ `lastModified` بيقول لـ Google يعيد الزحف إمتى.', 'Each restaurant = a sitemap URL; `lastModified` tells Google when to re-crawl.'],
            [17, 'في المشروع الحقيقي ده `export default` في ملف `app/robots.ts` لوحده.', 'In a real project this is the `export default` of its own `app/robots.ts` file.'],
          ],
          output: `
            GET /robots.txt
            User-Agent: *
            Allow: /
            Disallow: /dashboard
            Disallow: /api

            Sitemap: https://akla.com/sitemap.xml
          `,
        }),
        tip(
          "لو عندك أكتر من 50,000 URL (حد الـ sitemap الواحد) استخدم `generateSitemaps` عشان تقسمهم لـ `/sitemap/0.xml` و `/sitemap/1.xml`...",
          "With more than 50,000 URLs (the per-sitemap limit) use `generateSitemaps` to split into `/sitemap/0.xml`, `/sitemap/1.xml`...",
        ),
        code('tsx', `
          // app/restaurants/[slug]/opengraph-image.tsx
          import { ImageResponse } from 'next/og';

          export const size = { width: 1200, height: 630 };
          export const contentType = 'image/png';
          export const alt = 'Restaurant preview';

          export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
            const { slug } = await params;
            const r = await getRestaurant(slug);
            return new ImageResponse(
              (
                <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
                              justifyContent: 'center', padding: 80, background: '#0f172a', color: 'white' }}>
                  <div style={{ fontSize: 72, fontWeight: 700 }}>{r?.name}</div>
                  <div style={{ fontSize: 36, opacity: 0.8 }}>⭐ {r?.rating} · {r?.area}</div>
                </div>
              ),
              size,
            );
          }
        `, {
          notes: [
            [2, '`ImageResponse` بيحول JSX + CSS محدود (flexbox بس) لصورة PNG على السيرفر.', '`ImageResponse` renders JSX + limited CSS (flexbox only) to a PNG on the server.'],
            [4, '1200×630 هو المقاس المعتمد لمعظم المنصات.', '1200×630 is the standard size for most platforms.'],
          ],
        }),
        p(
          "Next بيضيف `og:image` تلقائي لأي page في نفس الـ segment أو تحته. فيه كمان `icon.png` و `apple-icon.png` و `manifest.ts` و `twitter-image` بنفس الفكرة.",
          "Next automatically adds `og:image` for every page in that segment and below. `icon.png`, `apple-icon.png`, `manifest.ts` and `twitter-image` follow the same idea.",
        ),
      ]),
      sec('json-ld', t('الـ Structured data بـ JSON-LD', 'Structured data with JSON-LD'), [
        p(
          "الـ JSON-LD هو اللي بيخلي Google يعرض نجوم التقييم وعدد المراجعات والسعر جوه نتيجة البحث. مش جزء من الـ Metadata API — بتحطه كـ `<script>` عادي جوه الـ page.",
          "JSON-LD is what makes Google show rating stars, review counts and prices inside a search result. It is not part of the Metadata API — you render it as a regular `<script>` in the page.",
        ),
        code('tsx', `
          export default async function RestaurantPage({ params }: Props) {
            const r = await getRestaurant((await params).slug);
            const jsonLd = {
              '@context': 'https://schema.org',
              '@type': 'Restaurant',
              name: r.name,
              servesCuisine: r.cuisine,
              address: { '@type': 'PostalAddress', addressLocality: r.area, addressCountry: 'EG' },
              aggregateRating: { '@type': 'AggregateRating', ratingValue: r.rating, reviewCount: r.reviewsCount },
            };
            return (
              <section>
                <script
                  type="application/ld+json"
                  dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\\\u003c') }}
                />
                <h1>{r.name}</h1>
              </section>
            );
          }
        `, {
          notes: [
            [5, 'الـ types من schema.org: `Restaurant`، `Product`، `Article`، `BreadcrumbList`...', 'Types from schema.org: `Restaurant`, `Product`, `Article`, `BreadcrumbList`...'],
            [15, 'الـ `replace` بيمنع XSS: لو اسم المطعم فيه `</script>` مش هيقفل الـ tag.', 'The `replace` prevents XSS: a name containing `</script>` cannot close the tag.'],
          ],
        }),
        best(
          "اختبر بـ Google Rich Results Test وبـ Search Console بعد الـ deploy، واتأكد إن الـ JSON-LD بيطابق المحتوى الظاهر فعلا — Google بيعاقب على structured data مش موجودة في الصفحة.",
          "Test with Google's Rich Results Test and Search Console after deploying, and make sure JSON-LD matches the visible content — Google penalizes structured data that is not on the page.",
        ),
      ]),
      sec('checklist', t('الـ SEO checklist لتطبيق Next.js', 'SEO checklist for a Next.js app'), [
        diagram(`
          flowchart TD
            A["Crawler requests /restaurants/koshary-eltahrir"] --> B["Server renders HTML + head"]
            B --> C{"robots allows?"}
            C -->|"no"| X["Not indexed"]
            C -->|"yes"| D["Reads title, description, canonical"]
            D --> E["Parses JSON-LD"]
            E --> F["Follows links + sitemap.xml"]
            F --> G["Indexed with rich result"]
        `, t('رحلة الـ crawler مع صفحة Next.js', 'A crawler\'s journey through a Next.js page')),
        ul(
          ["كل page ليها `title` و `description` فريدين — مش نفس الـ description على 500 صفحة.", "Every page has a unique `title` and `description` — not the same description on 500 pages."],
          ["`canonical` على الصفحات اللي ليها query params أو أكتر من URL.", "A `canonical` on pages with query params or multiple URLs."],
          ["`robots: { index: false }` على الـ dashboard وصفحات البحث الداخلي والـ staging كله.", "`robots: { index: false }` on the dashboard, internal search pages and all of staging."],
          ["الصفحات المهمة SSG/ISR عشان TTFB يبقى سريع (الـ Core Web Vitals ranking signal).", "Important pages use SSG/ISR for fast TTFB (Core Web Vitals are a ranking signal)."],
          ["`notFound()` بيرجع 404 حقيقي — مش صفحة \"مش موجود\" بـ status 200 (soft 404).", "`notFound()` returns a real 404 — not a \"not found\" page with status 200 (soft 404)."],
          ["لينكات حقيقية بـ `<Link>` (بتعمل `<a href>`) مش `onClick={() => router.push()}` — الـ crawler مش بيضغط أزرار.", "Real links with `<Link>` (which renders `<a href>`) rather than `onClick={() => router.push()}` — crawlers do not click buttons."],
        ),
        mistake(
          "الـ staging بيتأرشف في Google وبيعمل duplicate content مع الـ production. حط `robots` بيرجع `disallow: '/'` لما `process.env.VERCEL_ENV !== 'production'`.",
          "Staging gets indexed by Google and duplicates production content. Make `robots` return `disallow: '/'` when `process.env.VERCEL_ENV !== 'production'`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه لينك SPA عادي مابيظهرش preview على واتساب؟', 'Why does a plain SPA link show no preview on WhatsApp?'),
        options: [t('واتساب بيحجب React', 'WhatsApp blocks React'), t('الـ crawler بتاعه مش بيشغل JS فبيشوف HTML فاضي من غير og tags', 'Its crawler does not run JS, so it sees empty HTML without og tags'), t('لازم HTTPS', 'HTTPS is required'), t('الصورة كبيرة', 'The image is too big')],
        answer: 1,
        explanation: t('الـ og tags لازم تبقى في الـ HTML اللي جاي من السيرفر.', 'og tags must be in the server-sent HTML.'),
        difficulty: 'beginner',
      },
      {
        q: t('layout فيه `title.template: \'%s | Akla\'` و page فيها `title: \'Menu\'`. الناتج؟', 'A layout has `title.template: \'%s | Akla\'` and a page has `title: \'Menu\'`. The result?'),
        options: ['`Menu`', '`Menu | Akla`', '`Akla | Menu`', '`%s | Akla`'],
        answer: 1,
        explanation: t('الـ `%s` بيتبدل بالـ title بتاع الـ page.', '`%s` is replaced with the page title.'),
        difficulty: 'beginner',
      },
      {
        q: t('page عملت `openGraph: { title: \'X\' }` والـ layout فيه `openGraph.siteName`. يحصل إيه للـ siteName؟', 'A page sets `openGraph: { title: \'X\' }` and the layout has `openGraph.siteName`. What happens to siteName?'),
        options: [t('بيفضل موجود', 'It is kept'), t('بيختفي لأن الـ merge shallow', 'It disappears because the merge is shallow'), t('Error', 'An error'), t('بيتكرر', 'It is duplicated')],
        answer: 1,
        explanation: t('الـ nested objects بتتستبدل كاملة مش بتتعمل deep merge.', 'Nested objects are replaced entirely, not deep-merged.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تمنع إن `generateMetadata` والـ page يعملوا نفس الـ DB query مرتين؟', 'How do you stop `generateMetadata` and the page from running the same DB query twice?'),
        options: [t('`useMemo`', '`useMemo`'), t('تلف الـ function بـ React `cache`', 'Wrap the function in React `cache`'), t('`localStorage`', '`localStorage`'), t('مينفعش', 'You cannot')],
        answer: 1,
        explanation: t('`cache` بيعمل request-scoped memoization على السيرفر.', '`cache` provides request-scoped memoization on the server.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('SEO كامل لصفحة منتج', 'Full SEO for a product page'),
        difficulty: 'intermediate',
        requirements: [
          t('`app/products/[id]/page.tsx` فيها `generateMetadata` بـ title و description و canonical و OG image', '`app/products/[id]/page.tsx` with `generateMetadata` setting title, description, canonical and OG image'),
          t('JSON-LD من نوع `Product` فيه `offers` بالسعر بالجنيه (`EGP`)', 'A `Product` JSON-LD with `offers` priced in `EGP`'),
          t('`sitemap.ts` فيه كل المنتجات المتاحة بس (`inStock: true`)', '`sitemap.ts` listing only available products (`inStock: true`)'),
          t('منتج مش موجود يرجع 404 و `noindex`', 'A missing product returns 404 and `noindex`'),
        ],
        hints: [t('استخدم `cache` و `notFound()`، و schema.org `Offer` فيه `price` و `priceCurrency` و `availability`.', 'Use `cache` and `notFound()`; schema.org `Offer` has `price`, `priceCurrency` and `availability`.')],
        expected: t('View source للصفحة يبين `<title>` و `og:image` و `canonical` و script بـ `application/ld+json`، و `/sitemap.xml` فيه المنتجات المتاحة.', 'Viewing the page source shows `<title>`, `og:image`, `canonical` and an `application/ld+json` script; `/sitemap.xml` lists the available products.'),
        solution: {
          lang: 'tsx',
          code: `// lib/products.ts
import { cache } from 'react';
import { db } from '@/lib/db';
export const getProduct = cache((id: string) => db.product.findUnique({ where: { id } }));

// app/products/[id]/page.tsx
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProduct } from '@/lib/products';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).id);
  if (!p) return { title: 'Not found', robots: { index: false, follow: false } };
  return {
    title: p.name,
    description: p.shortDescription.slice(0, 155),
    alternates: { canonical: \`/products/\${p.id}\` },
    openGraph: { title: p.name, images: [{ url: p.imageUrl, width: 1200, height: 630 }] },
  };
}

export default async function ProductPage({ params }: Props) {
  const p = await getProduct((await params).id);
  if (!p) notFound();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    image: p.imageUrl,
    description: p.shortDescription,
    offers: {
      '@type': 'Offer',
      price: p.price,
      priceCurrency: 'EGP',
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };
  return (
    <main>
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\\\u003c') }} />
      <h1>{p.name}</h1>
      <p>{p.price} EGP</p>
    </main>
  );
}

// app/sitemap.ts
import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await db.product.findMany({ where: { inStock: true }, select: { id: true, updatedAt: true } });
  return products.map((p) => ({ url: \`https://shop.com/products/\${p.id}\`, lastModified: p.updatedAt }));
}`,
        },
        explanation: t(
          'الـ `cache` بيخلي query المنتج تحصل مرة واحدة للـ metadata والـ page. الـ description متقصوص لـ 155 حرف عشان مايتقطعش في نتيجة البحث. الـ `notFound()` بيرجع 404 حقيقي، والـ sitemap فيه المتاح بس عشان مانضيعش الـ crawl budget.',
          '`cache` makes the product query run once for both metadata and page. The description is trimmed to 155 characters so it is not truncated in search results. `notFound()` returns a real 404, and the sitemap lists only available items so crawl budget is not wasted.',
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي Next.js بيحسن الـ SEO مقارنة بـ React SPA؟', 'How does Next.js improve SEO compared to a React SPA?'),
        a: t(
          'بيبعت HTML كامل من السيرفر (SSR/SSG/ISR) فيه المحتوى والـ meta tags، فالـ crawlers اللي مش بتشغل JS بتشوف كل حاجة، و Google مش محتاج الـ render wave التانية. فوق ده: Metadata API بتعمل merge و dedupe، file conventions للـ sitemap والـ robots والـ OG images، `next/image` و `next/font` بيحسنوا الـ Core Web Vitals، و `notFound()` بيرجع 404 حقيقي.',
          'It sends complete HTML from the server (SSR/SSG/ISR) containing content and meta tags, so crawlers that do not run JS see everything and Google needs no second render wave. On top: the Metadata API merges and dedupes, file conventions cover sitemap, robots and OG images, `next/image` and `next/font` improve Core Web Vitals, and `notFound()` returns a real 404.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('موقع e-commerce فيه نفس المنتج على `/p/123` و `/p/123?color=red` و `/category/shoes/p/123`. إيه المشكلة وإزاي تحلها؟', 'An e-commerce site shows the same product at `/p/123`, `/p/123?color=red` and `/category/shoes/p/123`. What is the problem and how do you fix it?'),
        a: t(
          'Duplicate content: Google بيقسم الـ ranking signals على 3 URLs وممكن يختار النسخة الغلط. الحل `alternates.canonical: \'/p/123\'` في `generateMetadata` لكل النسخ، وفي الـ sitemap تحط الـ canonical URL بس، واللينكات الداخلية تشاور عليه.',
          'Duplicate content: Google splits ranking signals across 3 URLs and may pick the wrong one. Fix with `alternates.canonical: \'/p/123\'` in `generateMetadata` for every variant, list only the canonical URL in the sitemap, and point internal links at it.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('`generateMetadata` بطيئة لأنها بتكلم API خارجي. ده بيأثر على المستخدم إزاي؟', '`generateMetadata` is slow because it calls an external API. How does that affect users?'),
        a: t(
          'قبل 15.2 كانت بتأخر الـ HTML كله لأن الـ `<head>` لازم يخلص الأول. من 15.2 الـ metadata بقت streaming للمستخدمين العاديين فمش بتأخر أول byte، بس الـ bots اللي في `htmlLimitedBots` لسه بتستنى. الحل برضه: `cache` لمشاركة النتيجة مع الـ page، وتعمل cache للـ API نفسه (`use cache` أو `revalidate`).',
          'Before 15.2 it delayed all HTML because the `<head>` had to finish first. Since 15.2 metadata streams for regular users so first byte is not delayed, but bots listed in `htmlLimitedBots` still wait. Also: use `cache` to share the result with the page, and cache the API itself (`use cache` or `revalidate`).',
        ),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['nextjs-data-fetching', 'nextjs-caching-revalidation', 'nextjs-images-fonts', 'fe-arch', 'html'],
    realWorld: [
      t('مواقع العقارات والسيارات المستعملة بتعتمد على صفحات SSG/ISR بـ JSON-LD عشان تظهر في Google بالسعر والصور.', 'Real-estate and used-car sites rely on SSG/ISR pages with JSON-LD to appear in Google with price and images.'),
      t('الـ OG images الديناميك بتخلي كل لينك منتج على واتساب يظهر بصورته وسعره — بيرفع الـ click-through بشكل ملحوظ.', 'Dynamic OG images make every product link on WhatsApp show its image and price — noticeably raising click-through.'),
      t('المواقع ثنائية اللغة بتستخدم `alternates.languages` (hreflang) عشان Google يعرض النسخة العربي للمستخدم المصري.', 'Bilingual sites use `alternates.languages` (hreflang) so Google shows the Arabic version to Egyptian users.'),
    ],
  },
];
