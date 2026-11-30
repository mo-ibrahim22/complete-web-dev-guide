import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-html',
    title: t('أسئلة إنترفيو: HTML', 'Interview Questions: HTML'),
    summary: t(
      'الـ semantics، الـ accessibility، الـ forms، الـ SEO، وتحميل الـ resources — أسئلة بتفرق بين اللي حافظ tags واللي فاهم.',
      'Semantics, accessibility, forms, SEO and resource loading — questions that separate tag memorizers from people who understand.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group: t('الفرونت إند', 'Frontend'),
    prerequisites: ['html'],
    objectives: [
      t('تبرر اختيار الـ semantic elements بأسباب accessibility و SEO', 'Justify semantic elements with accessibility and SEO reasons'),
      t('تجاوب أسئلة الـ forms والـ validation والـ ARIA بدقة', 'Answer forms, validation and ARIA questions precisely'),
      t('تشرح إزاي HTML بيأثر على الأداء', 'Explain how HTML affects performance'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'أسئلة الـ HTML شكلها سهل، بس الـ interviewer بيدور على حاجة واحدة: هل بتكتب HTML لمستخدم حقيقي (screen reader، كيبورد، محرك بحث) ولا مجرد divs شكلها حلو؟ راجع [[html]] خصوصًا الـ accessibility والـ forms.',
          'HTML questions look easy, but the interviewer looks for one thing: do you write HTML for real users (screen readers, keyboards, search engines) or just pretty divs? Review [[html]], especially accessibility and forms.',
        ),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['Semantics', t('ليه `<button>` مش `<div onclick>`؟', 'Why `<button>` instead of `<div onclick>`?')],
          ['Accessibility', t('إمتى تستخدم ARIA؟', 'When do you use ARIA?')],
          ['Forms', t('إزاي الـ label بيترتبط بالـ input؟', 'How is a label associated with an input?')],
          ['SEO / meta', t('إيه أهم الـ meta tags؟', 'Which meta tags matter most?')],
          ['Performance', t('`loading="lazy"`، `srcset`، `preload`', '`loading="lazy"`, `srcset`, `preload`')],
        ),
        tip(
          'لما تتسأل عن element، قول هو بيدي إيه "مجانًا": focus، keyboard، role، form submission. ده بيبين إنك فاهم ليه مش بس إيه.',
          'When asked about an element, say what it gives you "for free": focus, keyboard support, role, form submission. It shows you understand why, not just what.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('إيه وظيفة `<!DOCTYPE html>`؟', 'What does `<!DOCTYPE html>` do?'),
        a: t('بيقول للـ browser يشتغل في standards mode. من غيره الـ browser ممكن يدخل quirks mode ويقلد سلوك browsers قديمة (زي حساب الـ box model بشكل مختلف). مش HTML tag ومالوش علاقة بالـ validation.', 'It tells the browser to use standards mode. Without it the browser may enter quirks mode and emulate old browser behavior (such as a different box model calculation). It is not an HTML element and has nothing to do with validation.'),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('ليه نستخدم semantic HTML؟ اديني أمثلة.', 'Why use semantic HTML? Give examples.'),
        a: t('الـ semantic elements (`header`، `nav`، `main`، `article`، `section`، `aside`، `footer`) بتدي معنى للمحتوى: الـ screen readers بتعمل منها landmarks يتنقل بيها المستخدم، ومحركات البحث بتفهم الهيكل، والكود أسهل في القراءة. `article` محتوى مستقل ينفع يتنشر لوحده؛ `section` جزء بعنوان من حاجة أكبر؛ `div` مالوش معنى ويُستخدم للـ styling بس.', 'Semantic elements (`header`, `nav`, `main`, `article`, `section`, `aside`, `footer`) give content meaning: screen readers expose them as navigable landmarks, search engines understand structure, and code reads better. `article` is self-contained content that could be syndicated; `section` is a titled part of something larger; `div` has no meaning and is for styling only.'),
        level: 'beginner',
        kind: 'concept',
        mistakes: [t('استخدام `section` كبديل لـ `div` في كل مكان', 'Using `section` as a drop-in `div` replacement everywhere')],
      },
      {
        q: t('ليه `<button>` أحسن من `<div onclick>`؟', 'Why is `<button>` better than `<div onclick>`?'),
        a: t('الـ `button` بياخد focus بالـ Tab، بيشتغل بـ Enter و Space، الـ screen reader بيقول "button"، وجوا form بيعمل submit. الـ div محتاج `tabindex="0"` و `role="button"` و keydown handler عشان يقرب من ده. خلي بالك: الـ default type جوا form هو `submit`، فاكتب `type="button"` للأزرار العادية.', 'A `button` is focusable with Tab, activates with Enter and Space, is announced as "button", and submits inside a form. A div needs `tabindex="0"`, `role="button"` and a keydown handler just to approach that. Note: the default type inside a form is `submit`, so write `type="button"` for ordinary buttons.'),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'html', code: `<!-- Bad -->
<div class="btn" onclick="save()">Save</div>
<!-- Good -->
<button type="button" onclick="save()">Save</button>` },
        mistakes: [t('نسيان `type="button"` فالفورم يتبعت فجأة', 'Forgetting `type="button"` so the form submits unexpectedly')],
      },
      {
        q: t('إمتى تستخدم ARIA؟', 'When should you use ARIA?'),
        a: t('القاعدة الأولى: متستخدمش ARIA لو فيه native element بيعمل نفس الحاجة. ARIA بيغير اللي الـ assistive tech بتشوفه بس، مابيضيفش سلوك (keyboard، focus). بنستخدمه للـ widgets المعقدة (tabs، combobox، dialog) وللحالات: `aria-expanded`، `aria-live` للتنبيهات، `aria-label` لزرار أيقونة بس، `aria-describedby` لرسالة الخطأ.', 'Rule one: do not use ARIA if a native element does the job. ARIA only changes what assistive tech perceives; it adds no behavior (keyboard, focus). Use it for complex widgets (tabs, combobox, dialog) and states: `aria-expanded`, `aria-live` for announcements, `aria-label` for icon-only buttons, `aria-describedby` for error messages.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه الفرق بين `aria-hidden` و `hidden`؟', 'What is the difference between `aria-hidden` and `hidden`?')],
        mistakes: [t('`role="button"` على div من غير keyboard support', '`role="button"` on a div without keyboard support')],
      },
      {
        q: t('فورم تسجيل: الـ screen reader مش بيقرا اسم الحقل، والـ errors مابتتقريش. صلّحه.', 'A sign-up form: the screen reader does not read field names and errors are not announced. Fix it.'),
        a: t('اربط كل input بـ `label for` = الـ `id` (الـ placeholder مش label). اربط رسالة الخطأ بـ `aria-describedby` وحط `aria-invalid="true"` لما يبقى فيه خطأ، وحط ملخص الأخطاء في region بـ `role="alert"` أو `aria-live="polite"` عشان يتقري. استخدم `type` و `autocomplete` الصح.', 'Associate each input with `label for` = its `id` (a placeholder is not a label). Link the error message with `aria-describedby`, set `aria-invalid="true"` on error, and put an error summary in a `role="alert"` or `aria-live="polite"` region so it is announced. Use correct `type` and `autocomplete`.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'html', code: `<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email"
       required aria-invalid="true" aria-describedby="email-err">
<p id="email-err" role="alert">Enter a valid email address.</p>` },
      },
      {
        q: t('إيه الفرق بين `required` في HTML والـ validation في السيرفر؟', 'How does HTML `required` relate to server-side validation?'),
        a: t('الـ HTML validation (constraint validation API: `required`، `pattern`، `min`، `type="email"`) بتحسن الـ UX وبتوفر request، بس أي حد يقدر يتخطاها بالـ DevTools أو curl. السيرفر لازم يعمل validation دايمًا؛ الـ client validation مجرد راحة للمستخدم.', 'HTML validation (the constraint validation API: `required`, `pattern`, `min`, `type="email"`) improves UX and saves a request, but anyone can bypass it with DevTools or curl. The server must always validate; client validation is a convenience.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تعرض صور responsive بكفاءة؟', 'How do you serve responsive images efficiently?'),
        a: t('`srcset` بالـ widths + `sizes` عشان الـ browser يختار الأنسب للشاشة والـ DPR. `<picture>` مع `<source type="image/avif">` للـ formats الحديثة أو art direction. `loading="lazy"` للصور تحت الـ fold، و `fetchpriority="high"` لصورة الـ LCP. دايمًا حط `width` و `height` عشان تمنع الـ layout shift (CLS).', '`srcset` with widths + `sizes` so the browser picks the best file for the screen and DPR. `<picture>` with `<source type="image/avif">` for modern formats or art direction. `loading="lazy"` for below-the-fold images and `fetchpriority="high"` for the LCP image. Always set `width` and `height` to prevent layout shift (CLS).'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'html', code: `<picture>
  <source type="image/avif" srcset="hero-800.avif 800w, hero-1600.avif 1600w" sizes="100vw">
  <img src="hero-800.jpg" srcset="hero-800.jpg 800w, hero-1600.jpg 1600w" sizes="100vw"
       width="1600" height="900" alt="Team at work" fetchpriority="high">
</picture>` },
        mistakes: [t('`loading="lazy"` على صورة الـ hero فتأخر الـ LCP', '`loading="lazy"` on the hero image, delaying LCP')],
      },
      {
        q: t('`preload` مقابل `prefetch` مقابل `preconnect`؟', '`preload` vs `prefetch` vs `preconnect`?'),
        a: t('`preconnect`: افتح DNS + TCP + TLS لـ origin هتحتاجه قريب (CDN، fonts). `preload`: هات resource مهم للصفحة دي بأولوية عالية (font، صورة الـ LCP) — لازم `as`. `prefetch`: هات resource ممكن نحتاجه في الصفحة الجاية بأولوية واطية.', '`preconnect`: open DNS + TCP + TLS to an origin needed soon (CDN, fonts). `preload`: fetch a critical resource for this page at high priority (font, LCP image) — requires `as`. `prefetch`: fetch a resource likely needed on the next navigation at low priority.'),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('عمل preload لكل حاجة فتتنافس على الـ bandwidth', 'Preloading everything so resources compete for bandwidth')],
      },
      {
        q: t('إيه أهم الـ meta tags للـ SEO والمشاركة؟', 'Which meta tags matter for SEO and sharing?'),
        a: t('`<title>` فريد لكل صفحة، `meta name="description"`، `meta name="viewport"`، `link rel="canonical"` لمنع duplicate content، `lang` على `<html>`، و Open Graph (`og:title`، `og:image`) للمشاركة. الـ `meta keywords` ملهاش لازمة من سنين. وللـ SPA: المحتوى لازم يكون موجود في الـ HTML (SSR/SSG) عشان الـ crawlers والـ previews.', 'A unique `<title>` per page, `meta name="description"`, `meta name="viewport"`, `link rel="canonical"` to avoid duplicate content, `lang` on `<html>`, and Open Graph (`og:title`, `og:image`) for sharing. `meta keywords` has been ignored for years. For SPAs, content should be in the HTML (SSR/SSG) for crawlers and link previews.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('بتبني modal. إيه المتطلبات عشان يبقى accessible؟', 'You are building a modal. What makes it accessible?'),
        a: t('أسهل حل حديث: `<dialog>` مع `showModal()` — بيدي focus trap و Escape و `::backdrop` والـ inert للخلفية تلقائيًا. لو custom: `role="dialog"` و `aria-modal="true"` و `aria-labelledby`، انقل الـ focus لجوا عند الفتح، احبسه جوا، اقفل بـ Escape، رجّع الـ focus للزرار اللي فتحه، وخلي الخلفية `inert`.', 'The easiest modern solution: `<dialog>` with `showModal()` — it gives focus containment, Escape, `::backdrop` and an inert background automatically. If custom: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, move focus inside on open, trap it, close on Escape, restore focus to the trigger, and make the background `inert`.'),
        level: 'advanced',
        kind: 'scenario',
        code: { lang: 'html', code: `<button id="open">Delete account</button>
<dialog id="confirm" aria-labelledby="t">
  <h2 id="t">Are you sure?</h2>
  <form method="dialog">
    <button value="cancel">Cancel</button>
    <button value="ok">Delete</button>
  </form>
</dialog>
<script>
  open.onclick = () => confirm.showModal();
  confirm.onclose = () => console.log(confirm.returnValue);
</script>` },
        followUps: [t('إزاي تختبر الـ accessibility؟ (axe، keyboard-only، screen reader)', 'How do you test accessibility? (axe, keyboard-only, screen reader)')],
      },
    ],
    related: ['html', 'interview-prep-css', 'interview-prep-web-fundamentals'],
    realWorld: [
      t('الـ accessibility في كتير من الأسواق شرط قانوني (WCAG)، والشركات بتسأل عنه بجد.', 'Accessibility is a legal requirement (WCAG) in many markets, and companies ask about it seriously.'),
    ],
  },
];
export default lessons;
