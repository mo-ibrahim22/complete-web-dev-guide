import { t, p, h, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const htmlFormsLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 6
  {
    id: 'html-forms',
    title: t('الـ Forms والـ Inputs والـ Buttons', 'Forms, Inputs and Buttons'),
    summary: t(
      'الـ form هي الطريقة الأساسية اللي المستخدم بيبعت بيها داتا للسيرفر. هنشرح action و method و name، وكل أنواع الـ input، والـ labels، والـ buttons، والـ fieldset.',
      'Forms are the primary way users send data to a server. We cover action, method and name, every input type, labels, buttons and fieldset.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    prerequisites: ['html-semantic-elements'],
    objectives: [
      t('تفهم إزاي الـ form بتتحول لـ HTTP request', 'Understand how a form becomes an HTTP request'),
      t('تختار الـ input type الصح لكل داتا', 'Pick the right input type for each piece of data'),
      t('تربط كل input بـ label', 'Associate every input with a label'),
      t('تفرق بين أنواع الـ button', 'Distinguish the button types'),
      t('تجمع الحقول بـ fieldset و legend', 'Group fields with fieldset and legend'),
    ],
    sections: [
      sec('how-forms-work', t('الـ form بتشتغل إزاي؟', 'How a form works'), [
        p(
          "بص، الـ form مجرد طريقة إن المتصفح يجمع قيم الحقول ويبعتها في HTTP request. `action` = الـ URL اللي هيستقبل، و `method` = GET أو POST. وكل حقل لازم يكون ليه `name` — **من غير name الحقل مش بيتبعت خالص**.",
          'A form is simply a way for the browser to collect field values and send them in an HTTP request. `action` is the receiving URL and `method` is GET or POST. Every field needs a `name` — **without a name the field is not submitted at all**.',
        ),
        code('html', `
          <form action="/search" method="get">
            <label for="q">ابحث</label>
            <input id="q" name="q" type="search">
            <button>بحث</button>
          </form>
        `, {
          notes: [
            [1, 'GET: الداتا بتتحط في الـ URL. مناسب للبحث والفلترة لأن الـ URL يتعمله bookmark.', 'GET puts data in the URL — good for search and filters because the URL is bookmarkable.'],
            [3, 'الـ `name="q"` هو المفتاح في الـ query string.', '`name="q"` becomes the key in the query string.'],
            [4, 'أي button جوه form نوعه الافتراضي `submit`.', 'A button inside a form defaults to `type="submit"`.'],
          ],
          output: 'GET /search?q=koshary',
        }),
        diagram(t(`
          sequenceDiagram
            participant U as المستخدم
            participant B as المتصفح
            participant S as السيرفر
            U->>B: يدوس Submit
            B->>B: Constraint validation
            B->>B: يجمع name=value
            B->>S: POST /signup - body urlencoded
            S-->>B: 303 Redirect
            B->>S: GET /welcome
        `, `
          sequenceDiagram
            participant U as User
            participant B as Browser
            participant S as Server
            U->>B: clicks Submit
            B->>B: constraint validation
            B->>B: collects name=value pairs
            B->>S: POST /signup - urlencoded body
            S-->>B: 303 Redirect
            B->>S: GET /welcome
        `), t('رحلة الـ form submission', 'The journey of a form submission')),
        table(
          ['', 'GET', 'POST'],
          [t('مكان الداتا', 'Where data goes'), t('الـ URL', 'URL query string'), t('الـ request body', 'Request body')],
          [t('مناسب لـ', 'Use for'), t('بحث، فلترة', 'Search, filters'), t('تسجيل، دفع، أي تغيير', 'Sign-up, payment, any change')],
          [t('bookmark / history', 'Bookmark / history'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('باسوردات؟', 'Passwords?'), t('أبداً', 'Never'), t('أيوه (مع HTTPS)', 'Yes (over HTTPS)')],
        ),
        info(
          "لو فيها file upload لازم `method=\"post\"` و `enctype=\"multipart/form-data\"`. التفاصيل عن الـ methods في [[http]].",
          'File uploads need `method="post"` and `enctype="multipart/form-data"`. More on methods in [[http]].',
        ),
        tip(
          "بعد POST ناجح، السيرفر يرد بـ redirect (Post/Redirect/Get) عشان لو المستخدم عمل refresh ميبعتش الطلب تاني.",
          'After a successful POST the server should redirect (Post/Redirect/Get) so a refresh does not resubmit.',
        ),
      ]),
      sec('labels', t('الـ Labels', 'Labels'), [
        p(
          "كل input **لازم** يكون ليه label. الـ label بيعمل 3 حاجات: الـ screen reader بيقراه، الضغط عليه بيعمل focus على الحقل (هدف أكبر على الموبايل)، وبيوضح للمستخدم المطلوب. الـ placeholder **مش** label.",
          'Every input **must** have a label. A label does three things: screen readers announce it, clicking it focuses the field (a bigger touch target), and it tells users what is expected. A placeholder is **not** a label.',
        ),
        code('html', `
          <!-- explicit: for + id -->
          <label for="email">الإيميل</label>
          <input id="email" name="email" type="email" autocomplete="email">

          <!-- implicit: wrapping -->
          <label>
            <input type="checkbox" name="terms" required>
            موافق على الشروط
          </label>
        `, {
          notes: [
            ['2-3', 'الـ `for` لازم يساوي الـ `id` بالظبط.', '`for` must match the `id` exactly.'],
            [3, '`autocomplete` بيخلي المتصفح أو الـ password manager يملاه صح.', '`autocomplete` lets the browser or password manager fill it correctly.'],
            ['6-9', 'الـ wrapping مريح للـ checkboxes والـ radios.', 'Wrapping is convenient for checkboxes and radios.'],
          ],
        }),
        mistake(
          "استخدام `placeholder` بدل الـ label: بيختفي أول ما تكتب، فالمستخدم بينسى الحقل كان إيه، ولونه الفاتح contrast بتاعه ضعيف.",
          'Using `placeholder` instead of a label: it disappears as soon as you type, so users forget what the field was, and its light colour has poor contrast.',
        ),
      ]),
      sec('input-types', t('أنواع الـ input', 'Input types'), [
        p(
          "الـ type الصح ببلاش بيديك: كيبورد مناسب على الموبايل، validation جاهز، و UI native زي الـ date picker.",
          'The correct type gives you, for free: the right mobile keyboard, built-in validation and native UI such as date pickers.',
        ),
        table(
          ['type', t('الاستخدام', 'Use'), t('بيديك إيه', 'What you get')],
          ['text', t('نص عادي', 'Plain text'), t('—', '—')],
          ['email', t('إيميل', 'Email'), t('كيبورد فيه @ + validation', 'Keyboard with @ + validation')],
          ['password', t('باسورد', 'Password'), t('إخفاء + password managers', 'Masking + password managers')],
          ['tel', t('تليفون', 'Phone'), t('كيبورد أرقام (من غير validation)', 'Numeric keypad (no validation)')],
          ['number', t('كمية', 'Quantities'), t('أسهم + min/max/step', 'Spinners + min/max/step')],
          ['url', 'URL', t('validation للـ URL', 'URL validation')],
          ['search', t('بحث', 'Search'), t('زرار مسح + زرار Go', 'Clear button + "Go" key')],
          ['date / time / datetime-local', t('تواريخ', 'Dates'), t('picker native', 'Native picker')],
          ['checkbox / radio', t('اختيار', 'Choices'), t('اختيارات متعددة / واحد', 'Multi / single choice')],
          ['range', t('slider', 'Slider'), t('min/max/step', 'min/max/step')],
          ['color', t('لون', 'Colour'), t('color picker', 'Colour picker')],
          ['file', t('رفع ملفات', 'Uploads'), t('`accept` و `multiple`', '`accept` and `multiple`')],
          ['hidden', t('قيمة مخفية', 'Hidden value'), t('بتتبعت من غير ما تظهر', 'Submitted but not shown')],
        ),
        tip(
          "رقم التليفون أو الكود البريدي أو رقم الكارت **مش** `number` — دي سلاسل أرقام مش كميات (الـ number بيشيل الأصفار اللي على الشمال ويقبل e). استخدم `type=\"tel\"` أو `inputmode=\"numeric\"`.",
          'Phone numbers, postcodes and card numbers are **not** `number` — they are digit strings, not quantities (number drops leading zeros and accepts "e"). Use `type="tel"` or `inputmode="numeric"`.',
        ),
        playground({
          title: t('جرب أنواع الـ input على الموبايل والديسكتوب', 'Try input types on mobile and desktop'),
          html: `
            <form id="f">
              <p><label>الإيميل <input type="email" name="email"></label></p>
              <p><label>الكمية <input type="number" name="qty" min="1" max="10" value="1"></label></p>
              <p><label>تاريخ التوصيل <input type="date" name="date"></label></p>
              <p><label>اللون المفضل <input type="color" name="color" value="#2563eb"></label></p>
              <p><label>مستوى الشطة <input type="range" name="spice" min="0" max="5"></label></p>
              <fieldset>
                <legend>طريقة الدفع</legend>
                <label><input type="radio" name="pay" value="cash" checked> كاش</label>
                <label><input type="radio" name="pay" value="card"> كارت</label>
              </fieldset>
              <button>ابعت</button>
            </form>
          `,
          css: `
            body { font-family: system-ui; }
            fieldset { border: 1px solid #ccc; border-radius: 8px; }
          `,
          js: `
            document.getElementById('f').addEventListener('submit', (e) => {
              e.preventDefault();
              const data = new FormData(e.target);
              console.log(Object.fromEntries(data));
            });
          `,
        }),
        h('select و textarea و datalist', 'select, textarea and datalist'),
        code('html', `
          <label for="gov">المحافظة</label>
          <select id="gov" name="gov" required>
            <option value="">اختار...</option>
            <optgroup label="الوجه البحري">
              <option value="alex">الإسكندرية</option>
              <option value="tanta">طنطا</option>
            </optgroup>
            <option value="cairo" selected>القاهرة</option>
          </select>

          <label for="notes">ملاحظات للدليفري</label>
          <textarea id="notes" name="notes" rows="3" maxlength="200"></textarea>

          <label for="city">المدينة</label>
          <input id="city" name="city" list="cities">
          <datalist id="cities"><option value="مدينة نصر"><option value="المعادي"></datalist>
        `, {
          notes: [
            [3, 'option فاضي القيمة + `required` = يجبر المستخدم يختار.', 'An empty-value option plus `required` forces a real choice.'],
            [4, '`optgroup` بيقسم الاختيارات لمجموعات.', '`optgroup` groups options.'],
            [16, '`datalist` = اقتراحات، بس المستخدم يقدر يكتب أي حاجة.', '`datalist` offers suggestions while still allowing free text.'],
          ],
        }),
      ]),
      sec('buttons', t('الـ Buttons', 'Buttons'), [
        table(
          ['type', t('بيعمل إيه', 'Behaviour')],
          ['submit', t('الافتراضي جوه form — بيبعتها', 'Default inside a form — submits it')],
          ['button', t('ولا حاجة — لـ JavaScript', 'Nothing — for JavaScript')],
          ['reset', t('بيرجع القيم للأصل (نادراً مفيد)', 'Resets fields (rarely useful)')],
        ),
        mistake(
          "زرار \"إظهار الباسورد\" جوه الـ form من غير `type=\"button\"` — هيبعت الـ form أول ما تدوس عليه!",
          'A "show password" button inside a form without `type="button"` — it submits the form when clicked!',
        ),
        code('html', `
          <button type="button" onclick="togglePwd()">إظهار</button>
          <button type="submit" formaction="/drafts" formnovalidate>حفظ كمسودة</button>
        `, {
          notes: [
            [2, '`formaction` بيغير الـ URL للزرار ده بس، و `formnovalidate` بيعدي الـ validation.', '`formaction` overrides the URL for this button only; `formnovalidate` skips validation.'],
          ],
        }),
        warn(
          "متعملش `<div onclick>` كـ button. الـ `<button>` بياخد focus بالـ Tab، وبيشتغل بـ Enter و Space، والـ screen reader بيقول عليه button — كل ده ببلاش.",
          'Never use `<div onclick>` as a button. `<button>` is focusable with Tab, activates with Enter and Space, and is announced as a button — all for free.',
        ),
        h('إمتى a وإمتى button؟', 'When a link and when a button?'),
        p(
          "القاعدة: لو بيوديك لـ URL تاني → `<a href>`. لو بيعمل action في نفس الصفحة (يفتح modal، يبعت form، يضيف للسلة) → `<button>`.",
          'Rule: if it navigates to another URL → `<a href>`. If it performs an action on the page (opens a modal, submits, adds to cart) → `<button>`.',
        ),
      ]),
      sec('fieldset', t('fieldset و legend و الحالات', 'fieldset, legend and states'), [
        code('html', `
          <fieldset>
            <legend>عنوان الشحن</legend>
            <label for="street">الشارع</label>
            <input id="street" name="street" autocomplete="street-address">
          </fieldset>

          <fieldset disabled>
            <legend>بيانات الشركة (اختياري)</legend>
            <input name="company" aria-label="اسم الشركة">
          </fieldset>
        `, {
          notes: [
            [2, 'الـ legend بيتقري مع كل حقل جوه المجموعة — مهم جداً للـ radio groups.', 'The legend is announced with every field in the group — vital for radio groups.'],
            [7, '`disabled` على الـ fieldset بيعطل كل اللي جواه، والحقول الـ disabled **مش بتتبعت**.', '`disabled` on a fieldset disables everything inside, and disabled fields are **not submitted**.'],
          ],
        }),
        table(
          ['', 'disabled', 'readonly'],
          [t('يتعمله focus؟', 'Focusable?'), t('لأ', 'No'), t('أيوه', 'Yes')],
          [t('بيتبعت؟', 'Submitted?'), t('لأ', 'No'), t('أيوه', 'Yes')],
          [t('يتعدل؟', 'Editable?'), t('لأ', 'No'), t('لأ', 'No')],
        ),
        best(
          "حط `autocomplete` صح (`name`, `email`, `tel`, `new-password`, `one-time-code`...). ده بيقلل وقت الـ checkout جداً ومطلوب في WCAG.",
          'Set accurate `autocomplete` tokens (`name`, `email`, `tel`, `new-password`, `one-time-code`…). It dramatically shortens checkout and is a WCAG requirement.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('input من غير `name` إيه اللي يحصله وقت الـ submit؟', 'What happens to an input without `name` on submit?'),
        options: [t('بيتبعت باسم الـ id', 'Sent using its id'), t('مش بيتبعت', 'It is not submitted'), t('error', 'An error'), t('بيتبعت فاضي', 'Sent empty')],
        answer: 1,
        explanation: t('الـ name هو المفتاح؛ من غيره مفيش name=value.', 'name is the key; without it there is no name=value pair.'),
        difficulty: 'beginner',
      },
      {
        q: t('button جوه form من غير type بيعمل إيه؟', 'A button in a form with no type does what?'),
        options: [t('ولا حاجة', 'Nothing'), t('submit', 'Submits'), t('reset', 'Resets'), t('حسب المتصفح', 'Browser-dependent')],
        answer: 1,
        explanation: t('الـ default هو submit.', 'The default type is submit.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنسب type لرقم موبايل مصري؟', 'Best type for an Egyptian mobile number?'),
        options: ['number', 'tel', 'text', 'phone'].map((x) => t(x, x)),
        answer: 1,
        explanation: t('tel بيفتح كيبورد أرقام ويحافظ على الصفر اللي في الأول.', 'tel opens a numeric keypad and preserves the leading zero.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الفرق بين disabled و readonly؟', 'Difference between disabled and readonly?'),
        options: [t('مفيش', 'None'), t('readonly بيتبعت ويتعمله focus، disabled لأ', 'readonly is submitted and focusable; disabled is neither'), t('disabled بيتبعت', 'disabled is submitted'), t('readonly للـ checkbox بس', 'readonly is checkbox-only')],
        answer: 1,
        explanation: t('شوف جدول الحالات.', 'See the states table.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('فورم طلب أكل', 'Food order form'),
        difficulty: 'beginner',
        requirements: [
          t('اسم، موبايل، عنوان بـ autocomplete صح.', 'Name, mobile and address with correct autocomplete.'),
          t('radio group للحجم جوه fieldset و legend.', 'A size radio group inside fieldset/legend.'),
          t('select للمحافظة و textarea للملاحظات.', 'A governorate select and a notes textarea.'),
          t('POST لـ `/orders`.', 'POST to `/orders`.'),
        ],
        solution: {
          lang: 'html',
          code: `<form action="/orders" method="post">
  <label for="name">الاسم</label>
  <input id="name" name="name" autocomplete="name" required>

  <label for="phone">الموبايل</label>
  <input id="phone" name="phone" type="tel" autocomplete="tel" required>

  <label for="address">العنوان</label>
  <input id="address" name="address" autocomplete="street-address" required>

  <fieldset>
    <legend>الحجم</legend>
    <label><input type="radio" name="size" value="s" required> صغير</label>
    <label><input type="radio" name="size" value="m"> وسط</label>
    <label><input type="radio" name="size" value="l"> كبير</label>
  </fieldset>

  <label for="gov">المحافظة</label>
  <select id="gov" name="gov" required>
    <option value="">اختار...</option>
    <option value="cairo">القاهرة</option>
    <option value="giza">الجيزة</option>
  </select>

  <label for="notes">ملاحظات</label>
  <textarea id="notes" name="notes" rows="3"></textarea>

  <button type="submit">اطلب</button>
</form>`,
        },
        explanation: t('كل حقل ليه label و name، والـ radios ليها نفس الـ name عشان تبقى مجموعة واحدة، و required على واحد بس كفاية.', 'Every field has a label and a name; radios share one name to form a group, and required on one radio covers the group.'),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم GET وإمتى POST في form؟', 'When do you use GET vs POST for a form?'),
        a: t(
          'GET للعمليات الـ safe اللي مش بتغير حاجة (بحث، فلترة) لأن الداتا في الـ URL ويتعملها bookmark وcache. POST لأي حاجة بتغير state أو فيها داتا حساسة أو ملفات. وبعد POST نعمل redirect (PRG).',
          'GET for safe operations that change nothing (search, filters) — data lives in the URL and can be bookmarked and cached. POST for anything that changes state, carries sensitive data or uploads files. Follow a POST with a redirect (PRG).',
        ),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('ليه `<div onclick>` غلط كـ button؟', 'Why is `<div onclick>` wrong as a button?'),
        a: t(
          'مش focusable بالكيبورد، مش بيشتغل بـ Enter/Space، الـ screen reader مش بيعرف إنه button، ومش بيعمل submit للـ form. عشان تصلحه محتاج `role`, `tabindex`, و keydown handlers — يعني بتعيد اختراع `<button>`.',
          'It is not keyboard-focusable, does not respond to Enter/Space, is not announced as a button and cannot submit a form. Fixing it needs `role`, `tabindex` and keydown handlers — reinventing `<button>`.',
        ),
        level: 'junior',
        kind: 'debugging',
      },
      {
        q: t('Form بتعمل submit لما المستخدم يدوس على زرار "إظهار الباسورد". ليه؟', 'A form submits when the user clicks "show password". Why?'),
        a: t('الـ button جوه form نوعه الافتراضي submit. الحل `type="button"`.', 'A button inside a form defaults to submit. Fix: `type="button"`.'),
        level: 'junior',
        kind: 'debugging',
      },
    ],
    related: ['html-form-validation', 'html-accessibility', 'http'],
    realWorld: [
      t('صفحات الـ checkout الناجحة بتعتمد على autocomplete و input types صح عشان تقلل الـ abandonment.', 'High-converting checkouts rely on correct autocomplete and input types to reduce abandonment.'),
      t('Frameworks زي Remix و Next.js Server Actions رجعت تعتمد على الـ native form submission.', 'Frameworks such as Remix and Next.js Server Actions build on native form submission again.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 7
  {
    id: 'html-form-validation',
    title: t('الـ Validation في الـ Forms', 'Form Validation'),
    summary: t(
      'الـ HTML عنده validation مدمج (required, pattern, min, max...) و Constraint Validation API. هنتعلم نستخدمه، ونعمل رسائل مخصصة، ونعرض الأخطاء بشكل accessible — وليه السيرفر لازم يعمل validation برضه.',
      'HTML has built-in validation (required, pattern, min, max…) and the Constraint Validation API. Learn to use it, customise messages, show errors accessibly — and why the server must validate too.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['html-forms'],
    objectives: [
      t('تستخدم الـ validation attributes', 'Use validation attributes'),
      t('تستخدم `:user-invalid` عشان تلون الأخطاء في الوقت الصح', 'Use `:user-invalid` to style errors at the right moment'),
      t('تستخدم Constraint Validation API لرسائل مخصصة', 'Use the Constraint Validation API for custom messages'),
      t('تفهم ليه client validation مش أمان', 'Understand why client validation is not security'),
    ],
    sections: [
      sec('attributes', t('الـ validation attributes', 'Validation attributes'), [
        table(
          ['Attribute', t('بيتحقق من', 'Checks')],
          ['required', t('الحقل مش فاضي', 'Not empty')],
          ['minlength / maxlength', t('طول النص', 'Text length')],
          ['min / max / step', t('أرقام وتواريخ', 'Numbers and dates')],
          ['pattern', t('regex على القيمة كلها', 'Regex against the whole value')],
          ['type=email / url', t('الصيغة', 'Format')],
        ),
        code('html', `
          <form>
            <label for="mobile">موبايل مصري</label>
            <input id="mobile" name="mobile" type="tel" required
                   pattern="01[0125][0-9]{8}"
                   aria-describedby="mobile-hint">
            <small id="mobile-hint">11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015</small>

            <label for="pwd">باسورد</label>
            <input id="pwd" name="pwd" type="password" minlength="8" required
                   autocomplete="new-password">
            <button>تسجيل</button>
          </form>
        `, {
          notes: [
            [4, 'الـ pattern بيتطبق على القيمة **كلها** (كأن فيه ^ و $ ضمنياً).', 'pattern matches the **entire** value (implicit ^ and $).'],
            [5, '`aria-describedby` بيخلي الـ screen reader يقرا التلميح مع الـ label.', '`aria-describedby` makes screen readers read the hint after the label.'],
          ],
        }),
        info(
          "الـ validation بيشتغل وقت الـ submit. لو الحقل فاضي ومش required، الـ pattern والـ minlength مش بيتطبقوا عليه.",
          'Validation runs on submit. An empty, non-required field skips pattern and minlength checks.',
        ),
      ]),
      sec('styling', t('تلوين الأخطاء: :invalid vs :user-invalid', 'Styling errors: :invalid vs :user-invalid'), [
        p(
          "مشكلة `:invalid` إنه بيطبق من أول ما الصفحة تفتح — الحقل الـ required الفاضي بيبان أحمر قبل ما المستخدم يلمسه. `:user-invalid` بيستنى لحد ما المستخدم يتفاعل مع الحقل أو يحاول يعمل submit.",
          'The problem with `:invalid` is that it applies on page load — an empty required field turns red before the user touches it. `:user-invalid` waits until the user has interacted with the field or tried to submit.',
        ),
        version(
          "`:user-valid` و `:user-invalid` مدعومين في كل المتصفحات الحديثة من أواخر 2023 (Baseline).",
          '`:user-valid` and `:user-invalid` are supported in all modern browsers since late 2023 (Baseline).',
        ),
        playground({
          title: t('قارن :invalid بـ :user-invalid', 'Compare :invalid with :user-invalid'),
          html: `
            <form novalidate id="f">
              <label>A — :invalid <input required type="email" class="a"></label>
              <label>B — :user-invalid <input required type="email" class="b"></label>
              <button>Submit</button>
            </form>
          `,
          css: `
            body { font-family: system-ui; }
            label { display: block; margin: 12px 0; }
            input { padding: 6px; border: 2px solid #94a3b8; border-radius: 6px; }
            .a:invalid { border-color: crimson; }
            .b:user-invalid { border-color: crimson; }
            .b:user-valid { border-color: seagreen; }
          `,
          js: `
            document.getElementById('f').addEventListener('submit', (e) => {
              e.preventDefault();
              console.log('form valid?', e.target.checkValidity());
            });
          `,
        }),
      ]),
      sec('api', t('Constraint Validation API', 'The Constraint Validation API'), [
        p(
          "كل input عنده `validity` object فيه flags (`valueMissing`, `typeMismatch`, `patternMismatch`, `tooShort`...)، و `setCustomValidity(msg)` عشان تعمل قواعد خاصة بيك، زي إن الباسورد والتأكيد يتطابقوا.",
          'Every input has a `validity` object with flags (`valueMissing`, `typeMismatch`, `patternMismatch`, `tooShort`…) and `setCustomValidity(msg)` for custom rules, such as matching password confirmation.',
        ),
        playground({
          title: t('تطابق الباسورد برسالة عربي', 'Password match with an Arabic message'),
          html: `
            <form id="f">
              <label>باسورد <input id="p1" type="password" minlength="6" required></label><br>
              <label>تأكيد <input id="p2" type="password" required></label><br>
              <button>تسجيل</button>
            </form>
          `,
          js: `
            const p1 = document.getElementById('p1');
            const p2 = document.getElementById('p2');
            function check() {
              p2.setCustomValidity(p1.value === p2.value ? '' : 'الباسوردين مش زي بعض');
            }
            p1.addEventListener('input', check);
            p2.addEventListener('input', check);
            document.getElementById('f').addEventListener('submit', (e) => {
              e.preventDefault();
              console.log('valid:', p2.validity.valid, '| customError:', p2.validity.customError);
            });
          `,
        }),
        code('javascript', `
          const input = document.querySelector('#mobile');
          input.addEventListener('invalid', () => {
            if (input.validity.valueMissing) input.setCustomValidity('اكتب رقم الموبايل');
            else if (input.validity.patternMismatch) input.setCustomValidity('الرقم لازم 11 رقم ويبدأ بـ 01');
          });
          input.addEventListener('input', () => input.setCustomValidity(''));
        `, {
          notes: [
            [2, 'الـ `invalid` event بيطلع لكل حقل غلط وقت الـ submit أو `checkValidity()`.', 'The `invalid` event fires per invalid field on submit or `checkValidity()`.'],
            [6, 'لازم تمسح الرسالة على كل input، وإلا الحقل هيفضل invalid للأبد.', 'You must clear the message on input, otherwise the field stays invalid forever.'],
          ],
        }),
        mistake(
          "تنسى `setCustomValidity('')` — أي string مش فاضي معناه \"الحقل غلط\"، فالـ form مش هتتبعت أبداً.",
          'Forgetting `setCustomValidity(\'\')` — any non-empty string means "invalid", so the form will never submit.',
        ),
      ]),
      sec('accessible-errors', t('عرض الأخطاء بشكل accessible', 'Accessible error messages'), [
        p(
          "لما تعمل الأخطاء بنفسك (مع `novalidate` على الـ form)، لازم: رسالة نصية جنب الحقل (مش لون بس)، `aria-invalid=\"true\"`، ربط الرسالة بـ `aria-describedby`، ونقل الـ focus لأول حقل غلط.",
          'When rendering errors yourself (with `novalidate` on the form) you need: a text message beside the field (not colour alone), `aria-invalid="true"`, the message linked via `aria-describedby`, and focus moved to the first invalid field.',
        ),
        code('html', `
          <label for="email">الإيميل</label>
          <input id="email" name="email" type="email"
                 aria-invalid="true" aria-describedby="email-err">
          <p id="email-err" class="error">الإيميل ناقصه @</p>
        `, {
          notes: [[3, 'الـ screen reader هيقول: "الإيميل، edit text، invalid entry، الإيميل ناقصه @".', 'A screen reader says: "Email, edit text, invalid entry, email is missing @".']],
        }),
      ]),
      sec('server', t('ليه السيرفر لازم يعمل validation برضه؟', 'Why the server must validate too'), [
        warn(
          "الـ client validation للـ **UX** بس. أي حد يقدر يشيل `required` من DevTools أو يبعت request بـ curl مباشرة. السيرفر هو خط الدفاع الحقيقي — شوف [[security]].",
          'Client-side validation is for **UX** only. Anyone can remove `required` in DevTools or send a request with curl directly. The server is the real line of defence — see [[security]].',
        ),
        diagram(t(`
          flowchart LR
            U["المستخدم"] --> C["Client validation - UX سريع"]
            C --> S["Server validation - الأمان"]
            A["attacker بـ curl"] --> S
            S --> DB[("Database")]
        `, `
          flowchart LR
            U["User"] --> C["Client validation - fast UX"]
            C --> S["Server validation - security"]
            A["Attacker with curl"] --> S
            S --> DB[("Database")]
        `)),
        best(
          "خلي القواعد في مكان واحد لو تقدر (مثلاً schema بـ Zod مشتركة بين الـ frontend والـ backend) عشان الرسائل متختلفش.",
          'Keep rules in one place where possible (e.g. a shared Zod schema between frontend and backend) so messages stay consistent.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`pattern="[0-9]{3}"` والمستخدم كتب "12345". النتيجة؟', '`pattern="[0-9]{3}"` and the user types "12345". Result?'),
        options: [t('valid لأن فيه 3 أرقام', 'Valid — it contains 3 digits'), t('invalid لأن الـ pattern لازم يطابق القيمة كلها', 'Invalid — pattern must match the whole value'), t('error', 'An error'), t('حسب المتصفح', 'Browser-dependent')],
        answer: 1,
        explanation: t('فيه ^ و $ ضمنياً.', 'There are implicit ^ and $ anchors.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه نستخدم `:user-invalid` بدل `:invalid`؟', 'Why use `:user-invalid` over `:invalid`?'),
        options: [t('أسرع', 'Faster'), t('مش بيلون الحقل أحمر قبل ما المستخدم يتفاعل', 'It does not flag fields red before the user interacts'), t('بيدعم regex', 'Supports regex'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('بيستنى التفاعل أو محاولة submit.', 'It waits for interaction or a submit attempt.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`setCustomValidity("x")` بيعمل إيه؟', 'What does `setCustomValidity("x")` do?'),
        options: [t('بيطبع x', 'Logs x'), t('بيخلي الحقل invalid بالرسالة x لحد ما تمسحها', 'Marks the field invalid with message x until cleared'), t('بيمسح الـ validation', 'Clears validation'), t('بيعمل submit', 'Submits')],
        answer: 1,
        explanation: t('string فاضي بس هو اللي بيرجعه valid.', 'Only an empty string makes it valid again.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Sign-up form بـ validation كامل', 'Sign-up form with full validation'),
        difficulty: 'intermediate',
        requirements: [
          t('إيميل، موبايل مصري بـ pattern، باسورد 8+، وتأكيد باسورد.', 'Email, Egyptian mobile with pattern, 8+ char password, and confirmation.'),
          t('رسائل عربي مخصصة عن طريق الـ API.', 'Custom Arabic messages via the API.'),
          t('تلوين بـ :user-invalid.', 'Styling with :user-invalid.'),
        ],
        hints: [t('اسمع لـ `invalid` و `input` events.', 'Listen to `invalid` and `input` events.')],
        solution: {
          lang: 'html',
          code: `<form id="signup">
  <label for="em">الإيميل</label>
  <input id="em" type="email" name="email" required autocomplete="email">
  <label for="mob">الموبايل</label>
  <input id="mob" type="tel" name="mobile" required pattern="01[0125][0-9]{8}">
  <label for="p1">الباسورد</label>
  <input id="p1" type="password" name="password" minlength="8" required autocomplete="new-password">
  <label for="p2">تأكيد الباسورد</label>
  <input id="p2" type="password" required autocomplete="new-password">
  <button>سجّل</button>
</form>
<style>
  input:user-invalid { border: 2px solid crimson; }
  input:user-valid { border: 2px solid seagreen; }
</style>
<script>
  const msgs = {
    em: { valueMissing: 'اكتب الإيميل', typeMismatch: 'الإيميل مش صح' },
    mob: { valueMissing: 'اكتب الموبايل', patternMismatch: '11 رقم يبدأ بـ 01' },
    p1: { valueMissing: 'اكتب باسورد', tooShort: '8 حروف على الأقل' },
  };
  for (const [id, m] of Object.entries(msgs)) {
    const el = document.getElementById(id);
    el.addEventListener('invalid', () => {
      const key = Object.keys(m).find((k) => el.validity[k]);
      if (key) el.setCustomValidity(m[key]);
    });
    el.addEventListener('input', () => el.setCustomValidity(''));
  }
  const p1 = document.getElementById('p1'), p2 = document.getElementById('p2');
  const match = () => p2.setCustomValidity(p1.value === p2.value ? '' : 'مش متطابقين');
  p1.addEventListener('input', match);
  p2.addEventListener('input', match);
</script>`,
        },
        explanation: t('بنقرا الـ flag اللي true من `validity` ونحط الرسالة المناسبة، ونمسحها مع كل كتابة.', 'We read whichever `validity` flag is true and set its message, clearing it on each input.'),
      },
    ],
    interview: [
      {
        q: t('هل الـ HTML validation كفاية؟', 'Is HTML validation enough?'),
        a: t(
          'لأ. ده للـ UX بس. أي attacker يقدر يتخطاه. لازم server-side validation دايماً، والـ client validation بيقلل الـ round trips ويدي feedback سريع.',
          'No. It is UX only and trivially bypassed. Server-side validation is always required; client validation reduces round trips and gives instant feedback.',
        ),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل error messages accessible؟', 'How do you make error messages accessible?'),
        a: t(
          'نص مكتوب مش لون بس، `aria-invalid`، `aria-describedby` بيربط الرسالة بالحقل، نقل الـ focus لأول خطأ أو error summary في أول الفورم، و `role="alert"` أو live region للرسائل اللي بتظهر ديناميك.',
          'Visible text not just colour, `aria-invalid`, `aria-describedby` linking the message, moving focus to the first error or a summary at the top, and `role="alert"` or a live region for dynamically inserted messages.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['html-forms', 'html-accessibility', 'security'],
    realWorld: [
      t('مكتبات زي React Hook Form و Angular Reactive Forms بتبني فوق نفس المفاهيم (validity states).', 'Libraries such as React Hook Form and Angular Reactive Forms build on the same validity concepts.'),
      t('Laravel و NestJS بيعملوا نفس القواعد على السيرفر (FormRequest / class-validator).', 'Laravel and NestJS enforce the same rules on the server (FormRequest / class-validator).'),
    ],
  },
];
