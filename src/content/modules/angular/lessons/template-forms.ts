import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-template-forms',
  title: t('الـ Template-driven Forms بـ ngModel', 'Template-driven Forms with ngModel'),
  summary: t(
    'الفورمز اللي بتتعرّف في الـ HTML: `ngModel` و `ngForm`، الـ validation attributes، حالات الـ control (touched/dirty/valid)، عرض الأخطاء، `ngModelGroup`، وامتى تختارها بدل الـ reactive forms.',
    'Forms defined in the HTML: `ngModel` and `ngForm`, validation attributes, control states (touched/dirty/valid), displaying errors, `ngModelGroup`, and when to choose them over reactive forms.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-components-templates', 'angular-directives-pipes'],
  objectives: [
    t('تبني فورم بـ `FormsModule` و `[(ngModel)]`', 'Build a form with `FormsModule` and `[(ngModel)]`'),
    t('تستخدم validators زي `required` و `minlength` و `email` و `pattern`', 'Use validators such as `required`, `minlength`, `email` and `pattern`'),
    t('تعرض الأخطاء في الوقت المناسب بحالات `touched` و `dirty` و `submitted`', 'Show errors at the right time using `touched`, `dirty` and `submitted`'),
    t('تفهم إن Angular بيبني `FormControl` من وراك وتعرف حدود الطريقة دي', 'Understand that Angular creates `FormControl`s behind the scenes and know the limits of this approach'),
  ],
  sections: [
    sec('what', t('يعني إيه template-driven؟', 'What does template-driven mean?'), [
      p(
        "Angular عنده طريقتين للفورمز. في الـ **template-driven** انت بتوصف الفورم في الـ HTML بـ directives (`ngModel`، `required`)، و Angular بيبني الـ model (FormGroup و FormControls) **من وراك**. في الـ **reactive** ([[angular-reactive-forms]]) انت بتبني الـ model في الـ TypeScript والـ template بيتربط بيه. الاتنين بيستخدموا نفس الـ engine تحت (`FormControl`، validators، status).",
        "Angular offers two form approaches. In **template-driven** forms you describe the form in HTML with directives (`ngModel`, `required`) and Angular builds the model (FormGroup and FormControls) **behind the scenes**. In **reactive** forms ([[angular-reactive-forms]]) you build the model in TypeScript and bind the template to it. Both use the same engine underneath (`FormControl`, validators, status).",
      ),
      diagram(
        t(
          `
          flowchart LR
            T["Template: input ngModel name=email required"] -->|"Angular يبني أوتوماتيك"| C["FormControl email"]
            C --> G["NgForm: FormGroup"]
            C <-->|"two-way"| M["Component: model.email"]
            G --> S["status: VALID / INVALID"]
          `,
          `
          flowchart LR
            T["Template: input ngModel name=email required"] -->|"Angular builds automatically"| C["FormControl email"]
            C --> G["NgForm: FormGroup"]
            C <-->|"two-way"| M["Component: model.email"]
            G --> S["status: VALID / INVALID"]
          `,
        ),
      ),
      info(
        "الـ `<form>` لوحده مع `FormsModule` بيتحول أوتوماتيك لـ `NgForm` directive، وأي `ngModel` جواه له `name` بيتسجل كـ control جوه الـ group ده.",
        "A plain `<form>` with `FormsModule` imported automatically becomes an `NgForm` directive, and every `ngModel` inside it with a `name` registers as a control in that group.",
      ),
    ]),
    sec('basic', t('أول فورم: Contact form', 'A first form: contact form'), [
      code('typescript', `
        import { Component, signal } from '@angular/core';
        import { FormsModule, NgForm } from '@angular/forms';

        interface ContactModel { name: string; email: string; topic: 'sales' | 'support'; message: string; subscribe: boolean }

        @Component({
          selector: 'app-contact',
          imports: [FormsModule],
          templateUrl: './contact.html',
        })
        export class ContactComponent {
          model: ContactModel = { name: '', email: '', topic: 'support', message: '', subscribe: false };
          readonly sending = signal(false);

          submit(form: NgForm) {
            if (form.invalid) { form.control.markAllAsTouched(); return; }
            this.sending.set(true);
            this.api.send(this.model).subscribe({
              next: () => { form.resetForm({ topic: 'support', subscribe: false }); this.sending.set(false); },
              error: () => this.sending.set(false),
            });
          }
          private readonly api = inject(ContactApi);
        }
      `, {
        notes: [
          [8, 'لازم `FormsModule` في الـ imports عشان `ngModel` و `ngForm` يشتغلوا.', '`FormsModule` must be imported for `ngModel` and `ngForm` to work.'],
          [17, '`markAllAsTouched` بيخلي كل الأخطاء تظهر لو المستخدم داس submit على طول.', '`markAllAsTouched` reveals every error if the user submits immediately.'],
          [20, '`resetForm` بيرجّع القيم **والحالات** (touched/submitted) — مش زي إنك تعمل `model = {}` بس.', '`resetForm` resets values **and states** (touched/submitted) — unlike just setting `model = {}`.'],
        ],
      }),
      code('html', `
        <!-- contact.html -->
        <form #f="ngForm" (ngSubmit)="submit(f)" novalidate>
          <label for="name">Name</label>
          <input id="name" name="name" [(ngModel)]="model.name" #name="ngModel" required minlength="3" />
          @if (name.invalid && (name.touched || f.submitted)) {
            <small class="error">
              @if (name.hasError('required')) { Name is required. }
              @if (name.hasError('minlength')) { At least {{ name.getError('minlength').requiredLength }} characters. }
            </small>
          }

          <label for="email">Email</label>
          <input id="email" name="email" type="email" [(ngModel)]="model.email" #email="ngModel" required email />
          @if (email.invalid && (email.touched || f.submitted)) { <small class="error">Enter a valid email.</small> }

          <select name="topic" [(ngModel)]="model.topic">
            <option value="sales">Sales</option>
            <option value="support">Support</option>
          </select>

          <textarea name="message" [(ngModel)]="model.message" required maxlength="500"></textarea>
          <label><input type="checkbox" name="subscribe" [(ngModel)]="model.subscribe" /> Subscribe</label>

          <button type="submit" [disabled]="sending()">Send</button>
          <pre>{{ f.value | json }} — {{ f.status }}</pre>
        </form>
      `, {
        notes: [
          [2, '`#f="ngForm"` بيديك reference للـ NgForm directive (مش الـ DOM element). `novalidate` بيوقف validation المتصفح الافتراضية.', '`#f="ngForm"` gives a reference to the NgForm directive (not the DOM element). `novalidate` disables native browser validation bubbles.'],
          [4, '`name` **إجباري** مع `ngModel` جوه form — هو الـ key في `f.value`.', '`name` is **mandatory** for `ngModel` inside a form — it is the key in `f.value`.'],
          [4, '`#name="ngModel"` بيديك الـ `NgModel` directive عشان تقرا `.invalid` و `.errors`.', '`#name="ngModel"` exposes the `NgModel` directive so you can read `.invalid` and `.errors`.'],
          [5, 'اعرض الخطأ بس بعد ما المستخدم يلمس الحقل أو يعمل submit — مش من أول ما الصفحة تفتح.', 'Show the error only after the user touches the field or submits — not on page load.'],
          [25, 'الـ `f.value` هو object بالـ names: `{ name, email, topic, message, subscribe }`.', '`f.value` is an object keyed by names: `{ name, email, topic, message, subscribe }`.'],
        ],
        output: `{ "name": "Mona", "email": "mona@x.com", "topic": "support", "message": "Hi", "subscribe": false } — VALID`,
      }),
      mistake(
        "تنسى الـ `name` على input فيه `ngModel` جوه `<form>` — Angular بيرمي error: \"If ngModel is used within a form tag, either the name attribute must be set or the form control must be defined as standalone in ngModelOptions\".",
        "Forgetting `name` on an input with `ngModel` inside a `<form>` — Angular throws: \"If ngModel is used within a form tag, either the name attribute must be set or the form control must be defined as standalone in ngModelOptions\".",
      ),
    ]),
    sec('states', t('حالات الـ control والـ CSS classes', 'Control states and CSS classes'), [
      p(
        "كل control عنده 3 أزواج حالات، و Angular بيحط CSS classes مقابلة على الـ element أوتوماتيك. ده بيخليك تعمل styling للأخطاء من غير ولا سطر TypeScript.",
        "Each control has 3 pairs of states, and Angular automatically puts matching CSS classes on the element. This lets you style errors without a single line of TypeScript.",
      ),
      table(
        [t('الحالة', 'State'), t('معناها', 'Meaning'), 'CSS class'],
        ['valid / invalid', t('كل الـ validators عدّت ولا لأ', 'Whether all validators pass'), '.ng-valid / .ng-invalid'],
        ['pristine / dirty', t('المستخدم غيّر القيمة ولا لأ', 'Whether the user changed the value'), '.ng-pristine / .ng-dirty'],
        ['untouched / touched', t('المستخدم دخل الحقل وخرج منه (blur) ولا لأ', 'Whether the user focused then blurred the field'), '.ng-untouched / .ng-touched'],
        ['pending', t('async validator شغال', 'An async validator is running'), '.ng-pending'],
        [t('submitted (على الفورم)', 'submitted (form)'), t('حصل submit', 'Submit happened'), '.ng-submitted'],
      ),
      code('css', `
        /* Red border only after interaction, never on first load */
        input.ng-invalid.ng-touched,
        form.ng-submitted input.ng-invalid {
          border-color: #dc2626;
          outline-color: #dc2626;
        }
        input.ng-valid.ng-dirty { border-color: #16a34a; }
      `),
      tip(
        "للـ accessibility: اربط رسالة الخطأ بالـ input بـ `[attr.aria-describedby]` وحط `[attr.aria-invalid]=\"name.invalid && name.touched\"` عشان قارئات الشاشة تعرف.",
        "For accessibility: link the error message to the input with `[attr.aria-describedby]` and set `[attr.aria-invalid]=\"name.invalid && name.touched\"` so screen readers know.",
      ),
    ]),
    sec('advanced', t('ngModelOptions و ngModelGroup و validators مخصصة', 'ngModelOptions, ngModelGroup and custom validators'), [
      code('html', `
        <!-- Group nested values: f.value.address = { city, street } -->
        <fieldset ngModelGroup="address" #addr="ngModelGroup">
          <input name="city" [(ngModel)]="model.address.city" required />
          <input name="street" [(ngModel)]="model.address.street" />
          @if (addr.invalid && addr.touched) { <small>Address incomplete</small> }
        </fieldset>

        <!-- Update the model only on blur (fewer validations / change events) -->
        <input name="username" [(ngModel)]="model.username" [ngModelOptions]="{ updateOn: 'blur' }" />

        <!-- A control that should NOT be part of the form value -->
        <input [(ngModel)]="search" [ngModelOptions]="{ standalone: true }" placeholder="Filter list" />
      `, {
        notes: [
          [2, '`ngModelGroup` بيعمل nested FormGroup — مفيد للعناوين أو أي object جوه object.', '`ngModelGroup` creates a nested FormGroup — useful for addresses or any nested object.'],
          [9, '`updateOn: \'blur\'` بيقلل الـ validation على كل keystroke.', '`updateOn: \'blur\'` avoids validation on every keystroke.'],
          [12, '`standalone: true` هنا معناه "مش جزء من الفورم" — مالوش علاقة بالـ standalone components.', '`standalone: true` here means "not part of the form" — unrelated to standalone components.'],
        ],
      }),
      p(
        "عشان تعمل validator مخصص في template-driven لازم تلفه في **directive** بيعمل provide لـ `NG_VALIDATORS`. ده أكتر كود من الـ reactive forms، وده من أسباب إن الفورمز المعقدة بتروح للـ reactive.",
        "To use a custom validator in template-driven forms you must wrap it in a **directive** that provides `NG_VALIDATORS`. That is more code than reactive forms, one reason complex forms move to the reactive approach.",
      ),
      code('typescript', `
        @Directive({
          selector: '[appNoWhitespace]',
          providers: [{ provide: NG_VALIDATORS, useExisting: NoWhitespaceDirective, multi: true }],
        })
        export class NoWhitespaceDirective implements Validator {
          validate(control: AbstractControl): ValidationErrors | null {
            const v = control.value as string | null;
            return v && v.trim().length === 0 ? { whitespace: true } : null;
          }
        }
        // <input name="title" [(ngModel)]="model.title" required appNoWhitespace />
      `, {
        notes: [
          [3, '`multi: true` لأن فيه validators كتير على نفس الـ control (required + ده).', '`multi: true` because several validators share the same token on one control (required + this).'],
          [8, 'الـ validator بيرجّع `null` لو تمام، أو object فيه key الخطأ.', 'A validator returns `null` when valid, or an object keyed by the error name.'],
        ],
      }),
      warn(
        "في template-driven الـ controls بتتسجل **بشكل async** (بعد change detection). يعني لو قريت `f.controls.email` في `ngOnInit` هتلاقيه `undefined`. ده سبب تاني إن الاختبار والمنطق المعقد أصعب هنا.",
        "In template-driven forms controls register **asynchronously** (after change detection). Reading `f.controls.email` in `ngOnInit` gives `undefined`. Another reason testing and complex logic are harder here.",
      ),
    ]),
    sec('choose', t('Template-driven ولا Reactive؟', 'Template-driven or reactive?'), [
      table(
        ['', 'Template-driven', 'Reactive'],
        [t('مكان تعريف الـ model', 'Where the model is defined'), 'HTML (directives)', 'TypeScript (FormGroup / FormControl)'],
        [t('الـ data flow', 'Data flow'), t('async، two-way', 'Async, two-way'), t('sync، explicit', 'Sync, explicit')],
        [t('Types', 'Types'), t('ضعيفة (`f.value` any)', 'Weak (`f.value` is any)'), t('Typed بالكامل (Angular 14+)', 'Fully typed (Angular 14+)')],
        [t('Custom validators', 'Custom validators'), t('محتاجة directive', 'Need a directive'), t('function عادية', 'A plain function')],
        [t('فورم ديناميكي (إضافة حقول)', 'Dynamic forms (adding fields)'), t('صعب', 'Hard'), t('FormArray سهل', 'Easy with FormArray')],
        [t('Unit testing', 'Unit testing'), t('محتاج DOM', 'Needs the DOM'), t('من غير DOM', 'Without the DOM')],
        [t('مناسب لـ', 'Good for'), t('login، contact، newsletter', 'Login, contact, newsletter'), t('checkout، wizards، admin forms', 'Checkout, wizards, admin forms')],
      ),
      best(
        "اختار طريقة واحدة كـ default للمشروع (غالبًا reactive) واستخدم template-driven للفورمز الصغيرة جدًا بس. ما تخلطش `ngModel` و `formControlName` على نفس الـ input أبدًا — ده deprecated وبيعمل سلوك غريب.",
        "Pick one approach as the project default (usually reactive) and reserve template-driven for very small forms. Never mix `ngModel` and `formControlName` on the same input — it is deprecated and behaves oddly.",
      ),
      info(
        "Angular 21 قدّم **Signal Forms** (`@angular/forms/signals`) كـ experimental: الـ model بيبقى signal والـ validation بتتعرف كـ schema. لسه experimental، فاتعلم الطريقتين الحاليين الأول، وراقب الـ API ده لأنه غالبًا مستقبل الفورمز في Angular.",
        "Angular 21 introduced **Signal Forms** (`@angular/forms/signals`) as experimental: the model is a signal and validation is declared as a schema. It is still experimental, so learn the two current approaches first and keep an eye on this API — it is likely the future of Angular forms.",
      ),
      ul(
        ["الفورم صغير ومفيش منطق بين الحقول → template-driven تمام.", "Small form with no cross-field logic → template-driven is fine."],
        ["فيه validation بين الحقول، حقول بتظهر وتختفي، أو قيم بتتحسب → reactive.", "Cross-field validation, fields appearing/disappearing, or derived values → reactive."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه اللي لازم يكون على input فيه `ngModel` جوه `<form>`؟', 'What must an input with `ngModel` inside a `<form>` have?'),
      options: ['id', 'name', 'formControlName', 'type'],
      answer: 1,
      explanation: t('الـ `name` هو key الـ control في الـ NgForm.', 'The `name` is the control key inside NgForm.'),
      difficulty: 'beginner',
    },
    {
      q: t('الفرق بين `dirty` و `touched`؟', 'The difference between `dirty` and `touched`?'),
      options: [
        t('dirty = القيمة اتغيرت، touched = الحقل اتعمله blur', 'dirty = value changed, touched = field was blurred'),
        t('نفس المعنى', 'Same meaning'),
        t('touched = القيمة اتغيرت', 'touched = value changed'),
      ],
      answer: 0,
      explanation: t('ممكن حقل يبقى touched ومش dirty لو دخلت وخرجت من غير ما تكتب.', 'A field can be touched but not dirty if you focus and leave without typing.'),
      difficulty: 'beginner',
    },
    {
      q: t('`#f="ngForm"` بيرجّع إيه؟', 'What does `#f="ngForm"` give you?'),
      options: [t('الـ HTMLFormElement', 'The HTMLFormElement'), t('الـ NgForm directive instance', 'The NgForm directive instance'), t('الـ value بس', 'Only the value')],
      answer: 1,
      explanation: t('الـ `="ngForm"` بيختار الـ directive عن طريق `exportAs`.', '`="ngForm"` selects the directive via its `exportAs`.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('فورم تسجيل بسيط', 'A simple sign-up form'),
      difficulty: 'beginner',
      requirements: [
        t('حقول: الاسم (required، 3+)، الإيميل (required، email)، كلمة السر (required، 8+)', 'Fields: name (required, 3+), email (required, email), password (required, 8+)'),
        t('الأخطاء تظهر بعد blur أو submit بس', 'Errors appear only after blur or submit'),
        t('زرار submit معطّل وقت الإرسال، والفورم يتعمله reset بعد النجاح', 'The submit button is disabled while sending and the form resets on success'),
      ],
      hints: [t('`(name.touched || f.submitted)` و `f.resetForm()`.', '`(name.touched || f.submitted)` and `f.resetForm()`.')],
      solution: {
        lang: 'html',
        code: `<form #f="ngForm" (ngSubmit)="submit(f)" novalidate>
  <input name="name" [(ngModel)]="model.name" #name="ngModel" required minlength="3" />
  @if (name.invalid && (name.touched || f.submitted)) { <small>Name must be at least 3 characters.</small> }

  <input name="email" type="email" [(ngModel)]="model.email" #email="ngModel" required email />
  @if (email.invalid && (email.touched || f.submitted)) { <small>Enter a valid email.</small> }

  <input name="password" type="password" [(ngModel)]="model.password" #pw="ngModel" required minlength="8" />
  @if (pw.invalid && (pw.touched || f.submitted)) { <small>Password must be 8+ characters.</small> }

  <button [disabled]="sending()">Create account</button>
</form>
<!-- submit(f: NgForm) { if (f.invalid) return; sending.set(true); api.register(model).subscribe(() => { f.resetForm(); sending.set(false); }); } -->`,
      },
      explanation: t('كل حقل ليه `name` و template ref، والأخطاء مشروطة بـ touched أو submitted، و `resetForm` بيرجّع الحالات كمان.', 'Each field has a `name` and template ref, errors are gated on touched or submitted, and `resetForm` also resets the states.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين template-driven و reactive forms؟', 'What is the difference between template-driven and reactive forms?'),
      a: t(
        "الاتنين بيبنوا نفس الـ FormControl objects. في الـ template-driven الـ directives في الـ HTML (`ngModel`) بتبنيهم بشكل async والـ data flow two-way، فهي سهلة للفورمز الصغيرة بس ضعيفة في الـ typing والـ testing والمنطق الديناميكي. في الـ reactive انت بتبني الـ model في TS بشكل sync و typed، والـ validators functions عادية، و `valueChanges` Observable، و FormArray للحقول الديناميكية — عشان كده هي الاختيار للفورمز المعقدة.",
        "Both build the same FormControl objects. In template-driven forms, HTML directives (`ngModel`) create them asynchronously with two-way data flow, which is easy for small forms but weak for typing, testing and dynamic logic. In reactive forms you build the model in TS synchronously and typed, validators are plain functions, `valueChanges` is an Observable, and FormArray handles dynamic fields — which makes them the choice for complex forms.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('إزاي تعرض رسائل الأخطاء من غير ما تزعج المستخدم أول ما الصفحة تفتح؟', 'How do you show validation errors without annoying the user on page load?'),
      a: t(
        "أشرط العرض بـ `control.invalid && (control.touched || form.submitted)`. وفي الـ submit لو الفورم invalid أعمل `markAllAsTouched()` عشان كل الأخطاء تبان مرة واحدة، وأعمل focus لأول حقل غلط.",
        "Gate display on `control.invalid && (control.touched || form.submitted)`. On submit, if the form is invalid call `markAllAsTouched()` so all errors appear at once, and focus the first invalid field.",
      ),
      level: 'junior',
      kind: 'scenario',
    },
  ],
  related: ['angular-reactive-forms', 'angular-custom-directives-pipes', 'html'],
  realWorld: [
    t('صفحات login و forgot password و newsletter.', 'Login, forgot-password and newsletter pages.'),
    t('فلاتر بسيطة فوق جدول بـ `ngModel` standalone.', 'Simple filters above a table using standalone `ngModel`.'),
  ],
};

export default lesson;
