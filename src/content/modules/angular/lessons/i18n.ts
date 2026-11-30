import { t, p, ul, code, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-i18n',
  title: t('الـ Internationalization (i18n) و RTL في Angular', 'Internationalization (i18n) and RTL in Angular'),
  summary: t(
    'تعدد اللغات في Angular: `@angular/localize` (build-time) مقابل runtime libraries زي Transloco، الـ ICU للجمع والاختيار، تنسيق التواريخ والأرقام بالـ locale، ودعم العربي RTL.',
    'Multilingual Angular: `@angular/localize` (build-time) vs runtime libraries like Transloco, ICU for plurals and selects, locale-aware date/number formatting, and Arabic RTL support.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-directives-pipes', 'angular-ssr'],
  objectives: [
    t('تعلّم النصوص بـ `i18n` و `$localize` وتستخرجها بـ `ng extract-i18n`', 'Mark text with `i18n` and `$localize` and extract it with `ng extract-i18n`'),
    t('تكتب ICU expressions للجمع (خصوصًا العربي اللي فيه 6 صيغ)', 'Write ICU expressions for plurals (especially Arabic with 6 forms)'),
    t('تختار بين build-time و runtime translation', 'Choose between build-time and runtime translation'),
    t('تدعم RTL بـ `dir` و CSS logical properties', 'Support RTL with `dir` and CSS logical properties'),
  ],
  sections: [
    sec('what', t('i18n و l10n', 'i18n and l10n'), [
      p(
        "الـ **i18n** (internationalization) إنك تجهز الكود إنه يدعم أي لغة: مفيش نص hard-coded، التواريخ والأرقام بتتنسق حسب الـ locale، والـ layout يستحمل RTL. الـ **l10n** (localization) هو الترجمة الفعلية لكل لغة. في السوق المصري والخليجي، تطبيق بالعربي والإنجليزي ده شبه أساسي.",
        "**i18n** (internationalization) prepares code to support any language: no hard-coded text, dates and numbers formatted per locale, and a layout that survives RTL. **l10n** (localization) is the actual translation per language. In Egyptian and Gulf markets an Arabic + English app is practically mandatory.",
      ),
      table(
        ['', t('`@angular/localize` (رسمي)', '`@angular/localize` (official)'), t('Transloco / ngx-translate (runtime)', 'Transloco / ngx-translate (runtime)')],
        [t('وقت الترجمة', 'When translated'), t('وقت الـ build — build لكل لغة', 'Build time — one build per locale'), t('Runtime — build واحد', 'Runtime — one build')],
        [t('تغيير اللغة', 'Switching language'), t('reload لـ URL تاني (`/ar/`، `/en/`)', 'Reload to another URL (`/ar/`, `/en/`)'), t('فوري من غير reload', 'Instant, no reload')],
        [t('الأداء', 'Performance'), t('الأفضل: النصوص inline', 'Best: text is inlined'), t('تحميل JSON + lookup', 'Load JSON + lookup')],
        ['SEO', t('ممتاز — URL لكل لغة', 'Excellent — URL per language'), t('محتاج شغل إضافي', 'Needs extra work')],
        [t('الترجمة من الـ backend', 'Translations from backend'), t('لأ', 'No'), t('أيوه', 'Yes')],
      ),
    ]),
    sec('localize', t('`@angular/localize` خطوة بخطوة', '`@angular/localize` step by step'), [
      code('bash', `
        ng add @angular/localize
        ng extract-i18n --output-path src/locale --format xlf2
        # translate src/locale/messages.ar.xlf, then:
        ng build --localize
      `),
      code('html', `
        <h1 i18n="Dashboard page title@@dashboardTitle">Welcome back, {{ user().name }}</h1>

        <button i18n-title title="Refresh the list" (click)="reload()">⟳</button>

        <span i18n>
          {count, plural,
            =0 {No orders}
            =1 {One order}
            other {{{count}} orders}
          }
        </span>

        <span i18n>{gender, select, male {He} female {She} other {They}} replied</span>
      `, {
        notes: [
          [1, 'الـ meaning|description بيساعد المترجم، و `@@id` بيثبّت الـ id عشان ما يتغيرش لو النص اتعدل.', 'The meaning|description helps translators; `@@id` pins a stable id so edits to the text do not change it.'],
          [3, '`i18n-<attr>` لترجمة attributes زي `title` و `placeholder` و `aria-label`.', '`i18n-<attr>` translates attributes like `title`, `placeholder` and `aria-label`.'],
          [6, 'ICU plural: المترجم العربي هيضيف `=2` و `few` و `many`.', 'ICU plural: the Arabic translator adds `=2`, `few` and `many`.'],
        ],
      }),
      code('xml', `
        <unit id="ordersCount">
          <segment>
            <source>{VAR_PLURAL, plural, =0 {No orders} =1 {One order} other {<ph name="INTERPOLATION"/> orders}}</source>
            <target>{VAR_PLURAL, plural, =0 {مفيش طلبات} =1 {طلب واحد} =2 {طلبين} few {<ph name="INTERPOLATION"/> طلبات} many {<ph name="INTERPOLATION"/> طلب} other {<ph name="INTERPOLATION"/> طلب}}</target>
          </segment>
        </unit>
      `, {
        notes: [[4, 'العربي: zero/one/two/few (3-10)/many (11-99)/other — الـ CLDR بيحدد الفئة تلقائيًا.', 'Arabic: zero/one/two/few (3-10)/many (11-99)/other — CLDR picks the category automatically.']],
      }),
      code('typescript', `
        // in TypeScript code
        const msg = $localize\`:@@saveSuccess:Saved \${count}:count: items successfully\`;
        this.toast.show(msg);
      `, {
        notes: [[2, '`$localize` tagged template للنصوص اللي في الكود (toasts، confirm dialogs).', '`$localize` tagged template for strings in code (toasts, confirm dialogs).']],
      }),
      info(
        "`ng build --localize` بيطلع folder لكل لغة (`dist/app/browser/ar`، `/en`) وكل واحد `baseHref` بتاعه. السيرفر أو الـ CDN بيوجّه حسب الـ URL أو `Accept-Language`.",
        "`ng build --localize` outputs a folder per locale (`dist/app/browser/ar`, `/en`) each with its own `baseHref`. The server or CDN routes by URL or `Accept-Language`.",
      ),
    ]),
    sec('runtime', t('الترجمة في الـ runtime (Transloco)', 'Runtime translation (Transloco)'), [
      p(
        "لو محتاج تغيّر اللغة من غير reload، أو الترجمات جاية من CMS، استخدم مكتبة runtime. Transloco من أشهرها وبتدعم lazy-loaded scopes و signals.",
        "If you must switch language without reload, or translations come from a CMS, use a runtime library. Transloco is a popular choice supporting lazy-loaded scopes and signals.",
      ),
      code('typescript', `
        // app.config.ts
        provideTransloco({
          config: { availableLangs: ['ar', 'en'], defaultLang: 'ar', reRenderOnLangChange: true },
          loader: TranslocoHttpLoader, // GET /assets/i18n/{lang}.json
        });

        // component
        @Component({
          imports: [TranslocoDirective],
          template: \`
            <ng-container *transloco="let tr">
              <h1>{{ tr('dashboard.title', { name: user().name }) }}</h1>
            </ng-container>
          \`,
        })
        export class Dashboard {
          private transloco = inject(TranslocoService);
          switchTo(lang: 'ar' | 'en') { this.transloco.setActiveLang(lang); }
        }
      `, {
        notes: [
          [3, '`reRenderOnLangChange` بيخلي التغيير فوري.', '`reRenderOnLangChange` makes switching instant.'],
          [11, 'الـ structural directive بيعمل subscribe مرة واحدة للـ template كله — أكفأ من pipe في كل سطر.', 'The structural directive subscribes once for the whole template — more efficient than a pipe per line.'],
        ],
      }),
    ]),
    sec('formatting', t('تنسيق التواريخ والأرقام والعملة', 'Formatting dates, numbers and currency'), [
      code('typescript', `
        // app.config.ts (Arabic Egypt)
        import { registerLocaleData } from '@angular/common';
        import localeAr from '@angular/common/locales/ar-EG';
        registerLocaleData(localeAr);
        providers: [{ provide: LOCALE_ID, useValue: 'ar-EG' }]

        // template
        // {{ order.total | currency:'EGP' }}       -> ١٬٢٥٠٫٠٠ ج.م.‏
        // {{ order.createdAt | date:'longDate' }}  -> ٢٩ نوفمبر ٢٠٢٦
        // {{ 0.256 | percent }}                    -> ٢٦٪؜
      `, {
        notes: [
          [4, 'مع `--localize` الـ CLI بيسجّل الـ locale تلقائيًا؛ ده لو بتعمل runtime.', 'With `--localize` the CLI registers locales automatically; this is for runtime setups.'],
          [5, '`LOCALE_ID` بيأثر على الـ pipes الأصلية: date و number و currency و percent.', '`LOCALE_ID` drives the built-in pipes: date, number, currency and percent.'],
        ],
      }),
      tip(
        "لو عايز أرقام لاتيني (1,250) مع الواجهة العربية — وده شائع في مصر — استخدم locale `ar-EG-u-nu-latn` مع `Intl.NumberFormat` أو اعمل pipe صغير.",
        "If you want Latin digits (1,250) with an Arabic UI — common in Egypt — use the `ar-EG-u-nu-latn` locale with `Intl.NumberFormat` or a small pipe.",
      ),
    ]),
    sec('rtl', t('دعم RTL', 'RTL support'), [
      code('typescript', `
        @Injectable({ providedIn: 'root' })
        export class DirectionService {
          private doc = inject(DOCUMENT);
          apply(lang: 'ar' | 'en') {
            this.doc.documentElement.lang = lang;
            this.doc.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
          }
        }
      `, {
        notes: [[6, '`DOCUMENT` بدل `document` عشان يشتغل في الـ SSR كمان.', '`DOCUMENT` instead of `document` so it also works during SSR.']],
      }),
      code('css', `
        /* bad: breaks in RTL */
        .card { margin-left: 1rem; text-align: left; border-left: 3px solid var(--accent); }

        /* good: logical properties flip automatically */
        .card { margin-inline-start: 1rem; text-align: start; border-inline-start: 3px solid var(--accent); }
        [dir='rtl'] .icon-arrow { transform: scaleX(-1); }
      `, {
        notes: [[5, '`inline-start` = يسار في LTR ويمين في RTL.', '`inline-start` means left in LTR and right in RTL.']],
      }),
      info(
        "Angular CDK فيه `Directionality` (`inject(Directionality).valueSignal`) و Material components بتقراه وتقلب نفسها.",
        "Angular CDK provides `Directionality` (`inject(Directionality).valueSignal`) and Material components read it to flip themselves.",
      ),
    ]),
    sec('mistakes', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "تجميع الجمل بالـ concatenation: `'You have ' + n + ' messages'`. ترتيب الكلام بيختلف بين اللغات، والجمع العربي مش بيتعمل بـ if/else لـ 1 و غيره. استخدم ICU.",
        "Building sentences by concatenation: `'You have ' + n + ' messages'`. Word order differs across languages, and Arabic plurals are not a 1-vs-other if/else. Use ICU.",
      ),
      warn(
        "متخليش الـ ids تتولد تلقائيًا من النص في مشروع كبير — أي تعديل في النص الإنجليزي هيبوّظ كل الترجمات. استخدم `@@customId`.",
        "Do not rely on auto-generated ids from text in big projects — any edit to the English text invalidates all translations. Use `@@customId`.",
      ),
      ul(
        ["الصور اللي فيها نص أو أسهم اتجاهية لازم نسخة RTL.", "Images containing text or directional arrows need RTL variants."],
        ["الـ input للتليفون والإيميل خليه `dir=\"ltr\"` حتى في الصفحة العربية.", "Phone and email inputs should stay `dir=\"ltr\"` even on Arabic pages."],
        ["اختبر بنصوص طويلة (الألماني بيطول 30%) عشان الـ layout ما يتكسرش.", "Test with long strings (German runs ~30% longer) so the layout does not break."],
      ),
      best(
        "موقع عام و SEO مهم → `@angular/localize` مع URL لكل لغة. تطبيق SaaS ورا login والمستخدم بيبدّل كتير → runtime library. في الحالتين: logical CSS من أول يوم.",
        "Public, SEO-critical site → `@angular/localize` with a URL per language. SaaS behind login where users switch often → a runtime library. Either way: logical CSS from day one.",
      ),
      version("`$localize` و `ng extract-i18n` موجودين من Angular 9، وصيغة XLIFF 2 و JSON و ARB مدعومة.", "`$localize` and `ng extract-i18n` exist since Angular 9; XLIFF 2, JSON and ARB formats are supported."),
    ]),
  ],
  quiz: [
    {
      q: t('كام صيغة جمع في العربي حسب CLDR؟', 'How many plural categories does Arabic have in CLDR?'),
      options: ['2', '3', '6'],
      answer: 2,
      explanation: t('ستة: zero و one و two و few و many و other.', 'Six: zero, one, two, few, many, other.'),
      difficulty: 'intermediate',
    },
    {
      q: t('محتاج تبدّل اللغة فورًا من غير reload. تختار إيه؟', 'You need instant language switching without reload. What do you choose?'),
      options: [t('runtime library زي Transloco', 'A runtime library like Transloco'), '`ng build --localize`', t('`LOCALE_ID` بس', '`LOCALE_ID` only')],
      answer: 0,
      explanation: t('`@angular/localize` بيعمل build لكل لغة.', '`@angular/localize` produces one build per language.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي CSS بيشتغل صح في RTL و LTR؟', 'Which CSS works correctly in both RTL and LTR?'),
      options: ['`margin-inline-start`', '`margin-left`', '`float: left`'],
      answer: 0,
      explanation: t('الـ logical properties بتتبع اتجاه الكتابة.', 'Logical properties follow writing direction.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('شارة الإشعارات بالعربي والإنجليزي', 'A bilingual notifications badge'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب template بـ ICU plural لعدد الإشعارات', 'Write a template with an ICU plural for the notification count'),
        t('اكتب الترجمة العربية بكل الصيغ', 'Write the Arabic translation with all categories'),
      ],
      solution: {
        lang: 'html',
        code: `<!-- template -->
<span i18n="@@notifCount">{count, plural, =0 {No notifications} =1 {1 notification} other {{{count}} notifications}}</span>

<!-- messages.ar.xlf target -->
{VAR_PLURAL, plural,
  =0 {مفيش إشعارات}
  =1 {إشعار واحد}
  =2 {إشعارين}
  few {<ph name="INTERPOLATION"/> إشعارات}
  many {<ph name="INTERPOLATION"/> إشعار}
  other {<ph name="INTERPOLATION"/> إشعار}}`,
      },
      explanation: t(
        'الـ source الإنجليزي محتاج فئتين بس، والمترجم العربي بيضيف الباقي. الـ `@@notifCount` بيثبت الـ id.',
        'English needs only two categories; the Arabic translator adds the rest. `@@notifCount` pins the id.',
      ),
    },
  ],
  interview: [
    {
      q: t('قارن `@angular/localize` بالـ runtime translation.', 'Compare `@angular/localize` with runtime translation.'),
      a: t(
        "`@angular/localize` بيدمج الترجمات وقت الـ build: أداء أعلى وSEO ممتاز بـ URL لكل لغة، بس تغيير اللغة = reload و build لكل locale. الـ runtime (Transloco) build واحد وتبديل فوري وترجمات ممكن تيجي من API، بس فيه تحميل JSON و lookup، والـ SEO محتاج SSR لكل لغة.",
        "`@angular/localize` inlines translations at build time: best performance and great SEO with a URL per language, but switching means reload and a build per locale. Runtime (Transloco) is one build with instant switching and translations possibly from an API, at the cost of JSON loading and lookups, and SEO needs per-language SSR.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تجهز تطبيق عشان يدعم العربي RTL؟', 'How do you prepare an app for Arabic RTL?'),
      a: t(
        "`dir` و `lang` على `<html>`، CSS logical properties بدل left/right، أيقونات اتجاهية بتتقلب، CDK `Directionality` للـ components، اختبار بنصوص حقيقية، وأرقام/تواريخ بالـ locale الصح.",
        "`dir` and `lang` on `<html>`, CSS logical properties instead of left/right, flipped directional icons, CDK `Directionality` for components, testing with real text, and locale-correct numbers/dates.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['angular-ssr', 'angular-directives-pipes', 'angular-architecture', 'responsive'],
  realWorld: [
    t('بنوك ومحافظ إلكترونية في مصر والخليج بواجهات عربي/إنجليزي.', 'Banks and e-wallets in Egypt and the Gulf with Arabic/English UIs.'),
    t('مواقع حكومية بـ URL لكل لغة لأجل SEO.', 'Government sites with a URL per language for SEO.'),
    t('SaaS بيسمح للمستخدم يغيّر اللغة من الإعدادات فورًا.', 'SaaS letting users switch language instantly from settings.'),
  ],
};

export default lesson;
