import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-reactive-forms',
  title: t('الـ Reactive Forms (Typed) والـ Custom Validators', 'Reactive Forms (Typed) and Custom Validators'),
  summary: t(
    'تبني الفورم في الـ TypeScript: `FormControl` و `FormGroup` و `FormArray` typed، الـ `FormBuilder`، validators مخصوصة (sync و cross-field و async)، `valueChanges`، والفورمز الديناميكية.',
    'Build the form in TypeScript: typed `FormControl`, `FormGroup` and `FormArray`, `FormBuilder`, custom validators (sync, cross-field and async), `valueChanges`, and dynamic forms.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-template-forms', 'angular-rxjs-operators'],
  objectives: [
    t('تبني form model typed بـ `FormGroup` و `FormControl` و `NonNullableFormBuilder`', 'Build a typed form model with `FormGroup`, `FormControl` and `NonNullableFormBuilder`'),
    t('تكتب validators مخصوصة: sync، على مستوى الـ group (cross-field)، و async', 'Write custom validators: sync, group-level (cross-field) and async'),
    t('تستخدم `FormArray` عشان تضيف وتشيل حقول وقت التشغيل', 'Use `FormArray` to add and remove fields at runtime'),
    t('تتعامل مع `valueChanges` و `setValue`/`patchValue`/`reset` و `getRawValue` صح', 'Use `valueChanges`, `setValue`/`patchValue`/`reset` and `getRawValue` correctly'),
    t('تبني فورم ديناميكي من config جاي من الـ API', 'Build a dynamic form from a config that comes from an API'),
  ],
  sections: [
    sec('what', t('يعني إيه reactive forms؟', 'What are reactive forms?'), [
      p(
        "في [[angular-template-forms]] Angular كان بيبني الـ model من الـ HTML. هنا العكس: انت بتبني **شجرة الـ controls** بنفسك في الـ component (`FormGroup` جواه `FormControl` و `FormArray`)، والـ template بس بيتربط بيها بـ `[formGroup]` و `formControlName`. الـ model ده **sync** — موجود من أول سطر في الـ constructor — و **immutable-ish**: كل تغيير بيطلع قيمة جديدة على `valueChanges` (Observable).",
        "In [[angular-template-forms]] Angular built the model from the HTML. Here it is the opposite: you build the **control tree** yourself in the component (a `FormGroup` containing `FormControl`s and `FormArray`s), and the template merely binds to it with `[formGroup]` and `formControlName`. The model is **synchronous** — it exists from the first line of the constructor — and every change emits a new value on `valueChanges` (an Observable).",
      ),
      diagram(
        t(
          `
          flowchart TD
            C["Component: form = fb.group"] --> G["FormGroup: checkout"]
            G --> N["FormControl: name"]
            G --> E["FormControl: email"]
            G --> A["FormGroup: address"]
            A --> S["FormControl: street"]
            A --> Z["FormControl: zip"]
            G --> I["FormArray: items"]
            I --> I0["FormGroup: item 0"]
            I --> I1["FormGroup: item 1"]
            T["Template: formControlName"] -. "بيتربط بـ" .-> N
          `,
          `
          flowchart TD
            C["Component: form = fb.group"] --> G["FormGroup: checkout"]
            G --> N["FormControl: name"]
            G --> E["FormControl: email"]
            G --> A["FormGroup: address"]
            A --> S["FormControl: street"]
            A --> Z["FormControl: zip"]
            G --> I["FormArray: items"]
            I --> I0["FormGroup: item 0"]
            I --> I1["FormGroup: item 1"]
            T["Template: formControlName"] -. "binds to" .-> N
          `,
        ),
        t('الشجرة بتتبني في الـ TS، والـ template بيشاور عليها بالاسم.', 'The tree is built in TS; the template points to nodes by name.'),
      ),
      table(
        [t('الجانب', 'Aspect'), 'Template-driven', 'Reactive'],
        [t('مكان الـ model', 'Where the model lives'), t('الـ HTML (directives)', 'HTML (directives)'), t('الـ TypeScript', 'TypeScript')],
        [t('التوقيت', 'Timing'), t('async (بعد الـ render)', 'async (after render)'), t('sync من الأول', 'sync from the start')],
        [t('الـ typing', 'Typing'), t('ضعيف', 'weak'), t('typed بالكامل (Angular 14+)', 'fully typed (Angular 14+)')],
        [t('الـ validators', 'Validators'), t('directives', 'directives'), t('functions عادية', 'plain functions')],
        [t('حقول ديناميكية', 'Dynamic fields'), t('صعبة', 'awkward'), t('`FormArray` و `addControl`', '`FormArray` and `addControl`')],
        [t('الـ testing', 'Testing'), t('محتاج DOM', 'needs the DOM'), t('unit test من غير template', 'unit-testable without a template')],
      ),
    ]),
    sec('typed-basics', t('أول فورم typed', 'A first typed form'), [
      p(
        "من Angular 14 الفورمز بقت **typed**: `form.value.email` نوعه `string | undefined` مش `any`. وأسهل طريقة تتجنب الـ `null` هي `NonNullableFormBuilder` — بيخلي `reset()` يرجّع القيمة الابتدائية بدل `null`.",
        "Since Angular 14 forms are **typed**: `form.value.email` is `string | undefined`, not `any`. The easiest way to avoid `null` is `NonNullableFormBuilder` — it makes `reset()` return to the initial value instead of `null`.",
      ),
      code('typescript', `
        import { Component, inject, signal } from '@angular/core';
        import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';

        @Component({
          selector: 'app-login',
          imports: [ReactiveFormsModule],
          templateUrl: './login.html',
        })
        export class LoginComponent {
          private readonly fb = inject(NonNullableFormBuilder);
          private readonly auth = inject(AuthService);
          readonly error = signal<string | null>(null);

          readonly form = this.fb.group({
            email: ['', [Validators.required, Validators.email]],
            password: ['', [Validators.required, Validators.minLength(8)]],
            remember: [false],
          });

          submit() {
            if (this.form.invalid) { this.form.markAllAsTouched(); return; }
            const { email, password, remember } = this.form.getRawValue();
            this.auth.login(email, password, remember).subscribe({
              error: () => this.error.set('Wrong email or password'),
            });
          }
        }
      `, {
        notes: [
          [6, 'لازم `ReactiveFormsModule` (مش `FormsModule`).', '`ReactiveFormsModule` is required (not `FormsModule`).'],
          [10, '`NonNullableFormBuilder` = كل control بـ `nonNullable: true`.', '`NonNullableFormBuilder` = every control created with `nonNullable: true`.'],
          [14, 'كل key = `[initialValue, syncValidators, asyncValidators]`. النوع بيتستنتج من القيمة الابتدائية.', 'Each key is `[initialValue, syncValidators, asyncValidators]`. The type is inferred from the initial value.'],
          [22, '`getRawValue()` نوعها `{ email: string; password: string; remember: boolean }` — وبتشمل الـ disabled controls.', '`getRawValue()` is typed `{ email: string; password: string; remember: boolean }` — and includes disabled controls.'],
        ],
      }),
      code('html', `
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label>Email <input type="email" formControlName="email" /></label>
          @if (form.controls.email.touched && form.controls.email.hasError('required')) {
            <small>Email is required.</small>
          } @else if (form.controls.email.touched && form.controls.email.hasError('email')) {
            <small>Enter a valid email.</small>
          }

          <label>Password <input type="password" formControlName="password" /></label>
          @if (form.controls.password.touched && form.controls.password.errors?.['minlength']; as e) {
            <small>At least {{ e.requiredLength }} characters ({{ e.actualLength }} now).</small>
          }

          <label><input type="checkbox" formControlName="remember" /> Remember me</label>
          <button type="submit">Sign in</button>
        </form>
      `, {
        notes: [
          [1, '`[formGroup]` بيربط الـ `<form>` بالـ FormGroup اللي في الـ class.', '`[formGroup]` binds the `<form>` to the FormGroup in the class.'],
          [3, '`form.controls.email` typed — لو غلطت في الاسم الـ compiler (strictTemplates) هيقولك.', '`form.controls.email` is typed — a typo is caught by the compiler with strictTemplates.'],
          [10, 'الـ `minlength` error بيحمل `requiredLength` و `actualLength` تستخدمهم في الرسالة.', 'The `minlength` error carries `requiredLength` and `actualLength` for the message.'],
        ],
      }),
      table(
        [t('الـ API', 'API'), t('بيعمل إيه', 'What it does')],
        ['`setValue(v)`', t('لازم تبعت **كل** المفاتيح وإلا error', 'Requires **every** key, otherwise throws')],
        ['`patchValue(partial)`', t('بيحدّث اللي بعته بس', 'Updates only the keys you pass')],
        ['`reset(v?)`', t('بيرجّع القيمة (أو الـ initial مع nonNullable) ويمسح touched/dirty', 'Resets the value (or the initial value with nonNullable) and clears touched/dirty')],
        ['`value`', t('Partial — الـ disabled controls مش فيها', 'Partial — disabled controls are excluded')],
        ['`getRawValue()`', t('القيمة الكاملة بما فيها الـ disabled', 'The full value including disabled controls')],
        ['`disable()` / `enable()`', t('الـ disabled control مالوش validation ومش في `value`', 'A disabled control is not validated and is excluded from `value`')],
      ),
      warn(
        "متستخدمش `[disabled]` attribute على input مربوط بـ `formControlName` — Angular هيطلعلك warning. اعمل `control.disable()` من الـ TS، أو اديه في الإنشاء: `{ value: '', disabled: true }`.",
        "Do not use the `[disabled]` attribute on an input bound with `formControlName` — Angular warns about it. Call `control.disable()` in TS, or create it disabled: `{ value: '', disabled: true }`.",
      ),
    ]),
    sec('validators', t('الـ Custom Validators', 'Custom validators'), [
      p(
        "الـ validator في الـ reactive forms هو **function عادية**: بتاخد `AbstractControl` وترجّع `ValidationErrors | null`. `null` يعني تمام؛ object يعني فيه error، والـ key بتاعه هو اللي بتسأل عليه بـ `hasError('key')`. وعشان تاخد parameters، اعمل **factory** بترجّع الـ validator.",
        "A reactive-forms validator is a **plain function**: it takes an `AbstractControl` and returns `ValidationErrors | null`. `null` means valid; an object means an error, and its key is what you query with `hasError('key')`. To accept parameters, write a **factory** that returns the validator.",
      ),
      code('typescript', `
        import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

        // 1) Simple validator — Egyptian mobile number
        export const egyptianMobile: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
          const v = (c.value ?? '') as string;
          if (!v) return null; // let Validators.required handle emptiness
          return /^01[0125]\\d{8}$/.test(v) ? null : { egyptianMobile: { value: v } };
        };

        // 2) Factory validator with parameters
        export function forbiddenWords(words: string[]): ValidatorFn {
          return (c) => {
            const hit = words.find((w) => String(c.value ?? '').toLowerCase().includes(w));
            return hit ? { forbiddenWord: { word: hit } } : null;
          };
        }

        // 3) Cross-field validator — lives on the GROUP
        export const passwordsMatch: ValidatorFn = (group) => {
          const pass = group.get('password')?.value;
          const confirm = group.get('confirm')?.value;
          return pass && confirm && pass !== confirm ? { passwordsMismatch: true } : null;
        };
      `, {
        notes: [
          [6, 'لو الحقل فاضي رجّع `null` وسيب `required` يقرر. كده الـ validators بتتركب بنظافة.', 'Return `null` for an empty value and let `required` decide. This keeps validators composable.'],
          [7, 'الـ error object ممكن يحمل بيانات للرسالة.', 'The error object can carry data for the message.'],
          [19, 'الـ cross-field validator بيتحط على الـ `FormGroup` لأنه محتاج يشوف أكتر من control.', 'A cross-field validator goes on the `FormGroup` because it needs to see several controls.'],
        ],
      }),
      code('typescript', `
        readonly form = this.fb.group(
          {
            username: ['', [Validators.required, forbiddenWords(['admin', 'root'])], [this.usernameTaken()]],
            phone: ['', [Validators.required, egyptianMobile]],
            password: ['', [Validators.required, Validators.minLength(8)]],
            confirm: ['', Validators.required],
          },
          { validators: passwordsMatch },
        );

        // async validator: hits the API, debounced by updateOn: 'blur' or by timer
        private usernameTaken(): AsyncValidatorFn {
          const api = inject(UsersApi);
          return (c) => timer(400).pipe(
            switchMap(() => api.isTaken(c.value)),
            map((taken) => (taken ? { usernameTaken: true } : null)),
            catchError(() => of(null)),
          );
        }
      `, {
        notes: [
          [3, 'الـ array التالت = async validators. بيشتغلوا **بس** لو الـ sync كلهم عدّوا.', 'The third array holds async validators. They run **only** after all sync validators pass.'],
          [8, 'الـ group-level validator بيتحط في الـ options. الـ error بيظهر على `form.errors` مش على `confirm`.', 'Group-level validators go in the options. The error appears on `form.errors`, not on `confirm`.'],
          [12, '`inject` شغال هنا لأن الـ method بتتنادى في field initializer (injection context).', '`inject` works here because the method is called from a field initializer (an injection context).'],
          [13, 'كل keystroke الـ control بيعمل unsubscribe من الـ async validator القديم، فـ `timer` + `switchMap` = debounce.', 'On each keystroke the control unsubscribes from the previous async validation, so `timer` + `switchMap` acts as a debounce.'],
          [16, 'لو الـ API وقع متقفلش الفورم: رجّع `null` وخلي السيرفر يرفض وقت الـ submit.', 'If the API fails do not block the form: return `null` and let the server reject on submit.'],
        ],
      }),
      tip(
        "وقت الـ async validation الـ status بيبقى `PENDING`. اعرض spinner بـ `@if (form.controls.username.pending)` وخلي زرار الـ submit معطّل لو `form.pending`.",
        "While async validation runs the status is `PENDING`. Show a spinner with `@if (form.controls.username.pending)` and disable submit while `form.pending`.",
      ),
      info(
        "تقدر تقلل عدد مرات الـ validation بـ `updateOn`: `fb.control('', { validators: [...], updateOn: 'blur' })` — القيمة والـ validation بيتحدّثوا لما المستخدم يسيب الحقل بس.",
        "You can reduce validation frequency with `updateOn`: `fb.control('', { validators: [...], updateOn: 'blur' })` — value and validation update only when the user leaves the field.",
      ),
    ]),
    sec('form-array', t('الـ FormArray: حقول بتزيد وتقل', 'FormArray: fields that grow and shrink'), [
      p(
        "فاتورة فيها بنود، استبيان فيه أسئلة، فورم فيه أكتر من رقم تليفون — كل دول عددهم مش معروف وقت الكتابة. `FormArray` هو list من controls (أو groups) بتضيف وتشيل منها وقت التشغيل.",
        "An invoice with line items, a survey with questions, a form with several phone numbers — their count is unknown at authoring time. `FormArray` is a list of controls (or groups) you add to and remove from at runtime.",
      ),
      code('typescript', `
        type ItemForm = FormGroup<{
          product: FormControl<string>;
          qty: FormControl<number>;
          price: FormControl<number>;
        }>;

        export class InvoiceComponent {
          private readonly fb = inject(NonNullableFormBuilder);

          readonly form = this.fb.group({
            customer: ['', Validators.required],
            items: this.fb.array<ItemForm>([this.newItem()], Validators.minLength(1)),
          });

          get items() { return this.form.controls.items; }

          newItem(): ItemForm {
            return this.fb.group({
              product: ['', Validators.required],
              qty: [1, [Validators.required, Validators.min(1)]],
              price: [0, [Validators.required, Validators.min(0)]],
            });
          }

          add() { this.items.push(this.newItem()); }
          remove(i: number) { this.items.removeAt(i); }

          // derived total as a signal from valueChanges
          readonly total = toSignal(
            this.form.controls.items.valueChanges.pipe(
              startWith(this.items.value),
              map((rows) => rows.reduce((s, r) => s + (r.qty ?? 0) * (r.price ?? 0), 0)),
            ),
            { initialValue: 0 },
          );
        }
      `, {
        notes: [
          [1, 'تعريف type للـ group بيخلي الـ array typed بالكامل.', 'Declaring a type for the group makes the array fully typed.'],
          [12, '`Validators.minLength(1)` على الـ array = لازم بند واحد على الأقل.', '`Validators.minLength(1)` on an array = at least one item.'],
          [30, '`toSignal` من [[angular-rxjs-interop]] بيحوّل الـ Observable لـ signal للـ template.', '`toSignal` from [[angular-rxjs-interop]] turns the Observable into a signal for the template.'],
          [31, '`startWith` عشان الـ total يتحسب قبل أول تغيير.', '`startWith` so the total is computed before the first change.'],
        ],
      }),
      code('html', `
        <form [formGroup]="form">
          <input formControlName="customer" placeholder="Customer" />

          <div formArrayName="items">
            @for (row of items.controls; track row; let i = $index) {
              <fieldset [formGroupName]="i">
                <input formControlName="product" placeholder="Product" />
                <input type="number" formControlName="qty" />
                <input type="number" formControlName="price" />
                <button type="button" (click)="remove(i)" [disabled]="items.length === 1">x</button>
              </fieldset>
            }
          </div>

          <button type="button" (click)="add()">+ Add item</button>
          <p>Total: {{ total() | currency: 'EGP' }}</p>
        </form>
      `, {
        notes: [
          [4, '`formArrayName` بيدخل جوه الـ array.', '`formArrayName` steps into the array.'],
          [5, '`track row` (الـ control object نفسه) مش `$index` — لو مسحت من النص الـ DOM يفضل مظبوط.', '`track row` (the control object itself), not `$index` — deleting from the middle keeps the DOM correct.'],
          [6, '`[formGroupName]="i"` = الـ group اللي في index رقم i.', '`[formGroupName]="i"` = the group at index i.'],
        ],
      }),
      mistake(
        "`track $index` في `@for` على FormArray: لو مسحت البند التاني، Angular هيعيد استخدام الـ DOM بتاعه للبند التالت، والـ focus وحالة الـ input هتتلخبط. استخدم الـ control نفسه كـ identity.",
        "Using `track $index` in `@for` over a FormArray: removing the second row makes Angular reuse its DOM for the third row, scrambling focus and input state. Track by the control object itself.",
      ),
    ]),
    sec('value-changes', t('الـ valueChanges والسيناريوهات الحقيقية', 'valueChanges and real scenarios'), [
      p(
        "كل `AbstractControl` عنده `valueChanges` و `statusChanges` (Observables). وده بالظبط اللي بيخلي الـ reactive forms \"reactive\": تقدر تعمل pipe عليهم بنفس الـ operators اللي اتعلمناها في [[angular-rxjs-flattening]].",
        "Every `AbstractControl` exposes `valueChanges` and `statusChanges` (Observables). That is exactly what makes reactive forms \"reactive\": you can pipe them through the same operators from [[angular-rxjs-flattening]].",
      ),
      code('typescript', `
        export class AddressComponent {
          private readonly fb = inject(NonNullableFormBuilder);
          private readonly geo = inject(GeoApi);

          readonly form = this.fb.group({
            country: ['EG', Validators.required],
            city: [{ value: '', disabled: true }, Validators.required],
            hasCompany: [false],
            taxId: [''],
          });

          readonly cities = toSignal(
            this.form.controls.country.valueChanges.pipe(
              startWith(this.form.controls.country.value),
              tap(() => this.form.controls.city.reset()),
              switchMap((code) => this.geo.cities(code)),
              tap(() => this.form.controls.city.enable()),
            ),
            { initialValue: [] as string[] },
          );

          constructor() {
            this.form.controls.hasCompany.valueChanges
              .pipe(takeUntilDestroyed())
              .subscribe((has) => {
                const tax = this.form.controls.taxId;
                if (has) tax.addValidators([Validators.required, Validators.pattern(/^\\d{9}$/)]);
                else tax.clearValidators();
                tax.updateValueAndValidity();
              });
          }
        }
      `, {
        notes: [
          [7, 'الـ city disabled لحد ما المدن تحمّل.', 'City stays disabled until cities load.'],
          [16, '`switchMap` بيلغي طلب الدولة القديمة لو المستخدم غيّر بسرعة.', '`switchMap` cancels the previous country request if the user changes quickly.'],
          [24, '`takeUntilDestroyed` في الـ constructor = مفيش leak ([[angular-rxjs-subscriptions]]).', '`takeUntilDestroyed` in the constructor = no leak ([[angular-rxjs-subscriptions]]).'],
          [28, 'بعد ما تغيّر الـ validators لازم `updateValueAndValidity()` وإلا الـ status مش هيتحدّث.', 'After changing validators you must call `updateValueAndValidity()` or the status will not refresh.'],
        ],
      }),
      warn(
        "`setValue` جوه subscribe على `valueChanges` لنفس الـ control = infinite loop. لو لازم، استخدم `{ emitEvent: false }`.",
        "Calling `setValue` inside a `valueChanges` subscription of the same control = an infinite loop. If you must, pass `{ emitEvent: false }`.",
      ),
      version(
        "Angular 18+: كل control عنده `events` Observable موحّد بيطلع `ValueChangeEvent` و `StatusChangeEvent` و `TouchedChangeEvent` و `PristineChangeEvent` و `FormSubmittedEvent` — مفيد لو محتاج تعرف امتى الحقل اتعمله touch (حاجة مكانتش موجودة قبل كده).",
        "Angular 18+: every control has a unified `events` Observable emitting `ValueChangeEvent`, `StatusChangeEvent`, `TouchedChangeEvent`, `PristineChangeEvent` and `FormSubmittedEvent` — useful when you need to know when a field became touched (previously impossible).",
      ),
    ]),
    sec('dynamic', t('فورم ديناميكي من config', 'A dynamic form from a config'), [
      p(
        "في الأنظمة الكبيرة (تأمين، بنوك، استبيانات) شكل الفورم بييجي من الـ backend. بدل ما تكتب component لكل فورم، بتبني الـ `FormGroup` من array من الـ field definitions وبتعرض كل حقل حسب الـ type بتاعه.",
        "In large systems (insurance, banking, surveys) the form shape comes from the backend. Instead of writing a component per form, you build the `FormGroup` from an array of field definitions and render each field according to its type.",
      ),
      code('typescript', `
        export interface FieldDef {
          key: string;
          label: string;
          type: 'text' | 'number' | 'select' | 'checkbox';
          required?: boolean;
          min?: number;
          options?: { value: string; label: string }[];
        }

        @Component({
          selector: 'app-dynamic-form',
          imports: [ReactiveFormsModule],
          template: \`
            <form [formGroup]="form()" (ngSubmit)="submitted.emit(form().getRawValue())">
              @for (f of fields(); track f.key) {
                <label>{{ f.label }}
                  @switch (f.type) {
                    @case ('select') {
                      <select [formControlName]="f.key">
                        @for (o of f.options; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
                      </select>
                    }
                    @case ('checkbox') { <input type="checkbox" [formControlName]="f.key" /> }
                    @default { <input [type]="f.type" [formControlName]="f.key" /> }
                  }
                </label>
              }
              <button [disabled]="form().invalid">Submit</button>
            </form>
          \`,
        })
        export class DynamicFormComponent {
          readonly fields = input.required<FieldDef[]>();
          readonly submitted = output<Record<string, unknown>>();

          readonly form = computed(() => {
            const group: Record<string, FormControl> = {};
            for (const f of this.fields()) {
              const v: ValidatorFn[] = [];
              if (f.required) v.push(f.type === 'checkbox' ? Validators.requiredTrue : Validators.required);
              if (f.min != null) v.push(Validators.min(f.min));
              group[f.key] = new FormControl(f.type === 'checkbox' ? false : '', { nonNullable: true, validators: v });
            }
            return new FormGroup(group);
          });
        }
      `, {
        notes: [
          [14, 'الـ form signal بيتقري زي أي signal.', 'The form signal is read like any signal.'],
          [37, '`computed` بيبني FormGroup جديد لو الـ fields اتغيرت — مناسب لأن الـ config بيتغير نادرًا.', '`computed` rebuilds the FormGroup when fields change — fine because the config rarely changes.'],
          [42, 'الـ type هنا `Record<string, unknown>` — الـ dynamic forms بتخسر الـ static typing، وده التمن.', 'The type here is `Record<string, unknown>` — dynamic forms lose static typing; that is the trade-off.'],
        ],
      }),
      info(
        "لو محتاج حقول بتضاف وتتشال من الـ group نفسه (مش array) استخدم `FormRecord<FormControl<string>>` — نوعه بيسمح بـ keys ديناميكية مع `addControl`/`removeControl`.",
        "If you need to add and remove keys on a group (not an array), use `FormRecord<FormControl<string>>` — its type allows dynamic keys with `addControl`/`removeControl`.",
      ),
      version(
        "Angular 21 فيه **Signal Forms** (experimental) في `@angular/forms/signals`: الـ model signal والـ schema validation بدل FormControl. لسه تجريبي — للإنتاج النهارده الـ reactive forms هي الأساس.",
        "Angular 21 ships **Signal Forms** (experimental) in `@angular/forms/signals`: a model signal plus schema validation instead of FormControl. It is still experimental — for production today, reactive forms remain the foundation.",
      ),
    ]),
    sec('practices', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
      mistake(
        "إنك تخلط `[(ngModel)]` مع `formControlName` على نفس الحقل. ده deprecated ومتشال الدعم ليه — اختار طريقة واحدة.",
        "Mixing `[(ngModel)]` with `formControlName` on the same input. It is deprecated and unsupported — pick one approach.",
      ),
      mistake(
        "إنك تقرا `form.value` وتبعته للـ API وانت عندك حقل disabled — هيبقى ناقص. استخدم `getRawValue()` لو محتاج كل حاجة.",
        "Reading `form.value` and sending it to the API while a field is disabled — the field will be missing. Use `getRawValue()` when you need everything.",
      ),
      mistake(
        "إنك تعمل `subscribe` على `valueChanges` من غير `takeUntilDestroyed` في component بيتعمل له destroy كتير (dialog مثلا).",
        "Subscribing to `valueChanges` without `takeUntilDestroyed` in a frequently destroyed component (a dialog, for example).",
      ),
      best(
        "حط الـ validators العامة (موبايل، رقم قومي، IBAN) في ملف shared كـ functions نقية، واكتبلها unit tests من غير TestBed خالص — هي مجرد functions.",
        "Put common validators (mobile, national ID, IBAN) in a shared file as pure functions and unit-test them without TestBed at all — they are just functions.",
      ),
      best(
        "اعمل component صغير `<app-field-error [control]=\"...\">` يحوّل الـ error keys لرسائل مترجمة بدل ما تكرر `@if` في كل فورم.",
        "Build a small `<app-field-error [control]=\"...\">` component that maps error keys to translated messages instead of repeating `@if` blocks in every form.",
      ),
      ul(
        ["استخدم `NonNullableFormBuilder` كـ default.", "Use `NonNullableFormBuilder` by default."],
        ["الـ cross-field validation على الـ group، مش بـ subscribe يدوي.", "Do cross-field validation on the group, not with manual subscriptions."],
        ["السيرفر هو مصدر الحقيقة: اعرض errors الـ 422 على الحقول بـ `control.setErrors({ server: msg })`.", "The server is the source of truth: map 422 errors onto fields with `control.setErrors({ server: msg })`."],
        ["للحقول المخصصة (date picker، rating) اعمل `ControlValueAccessor` عشان تشتغل مع `formControlName` — شوف [[angular-custom-directives-pipes]].", "For custom inputs (date picker, rating) implement `ControlValueAccessor` so they work with `formControlName` — see [[angular-custom-directives-pipes]]."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('حطيت `passwordsMatch` validator على الـ FormGroup. الـ error بيظهر فين؟', 'You put a `passwordsMatch` validator on the FormGroup. Where does the error appear?'),
      options: [t('على `form.controls.confirm.errors`', 'On `form.controls.confirm.errors`'), t('على `form.errors`', 'On `form.errors`'), t('على الاتنين', 'On both'), t('مش هيظهر', 'Nowhere')],
      answer: 1,
      explanation: t('الـ validator بيرجّع الـ errors للـ control اللي هو متركب عليه، وهنا ده الـ group.', 'A validator returns errors for the control it is attached to — here the group.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ async validator بيشتغل امتى؟', 'When does an async validator run?'),
      options: [t('مع كل الـ sync validators في نفس الوقت', 'In parallel with the sync validators'), t('بس لما كل الـ sync validators تعدّي', 'Only when all sync validators pass'), t('بس وقت الـ submit', 'Only on submit'), t('مرة واحدة في الـ init', 'Once on init')],
      answer: 1,
      explanation: t('Angular بيتجنب نداءات API على قيم غلط أصلا: لو فيه sync error الـ async مش بيتنفذ.', 'Angular avoids API calls for values that are already invalid: if a sync error exists the async validator is skipped.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الحقل `city` disabled. إيه اللي هيحصل في `form.value`؟', 'The `city` field is disabled. What happens in `form.value`?'),
      options: [t('هيكون `null`', 'It is `null`'), t('مش هيكون موجود أصلا', 'It is absent'), t('هيكون string فاضي', 'It is an empty string'), t('هيرمي error', 'It throws')],
      answer: 1,
      explanation: t('الـ disabled controls بتتشال من `value`. استخدم `getRawValue()`.', 'Disabled controls are excluded from `value`. Use `getRawValue()`.'),
      difficulty: 'beginner',
    },
    {
      q: t('غيرت الـ validators بـ `addValidators`. ليه الـ status لسه VALID؟', 'You changed validators with `addValidators`. Why is the status still VALID?'),
      options: [t('لأن الـ validators الجديدة async', 'Because new validators are async'), t('لأنك منديتش `updateValueAndValidity()`', 'Because you did not call `updateValueAndValidity()`'), t('لأن الـ form مش touched', 'Because the form is not touched'), t('bug في Angular', 'An Angular bug')],
      answer: 1,
      explanation: t('تغيير الـ validators مش بيعيد الـ validation أوتوماتيك.', 'Changing validators does not re-run validation automatically.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('فورم تسجيل بتأكيد باسورد ويوزرنيم unique', 'Sign-up form with password confirmation and unique username'),
      difficulty: 'intermediate',
      requirements: [
        t('حقول: username و password و confirm، كلها required، والباسورد 8+', 'Fields: username, password, confirm — all required, password 8+'),
        t('cross-field validator يطلع `passwordsMismatch`', 'A cross-field validator producing `passwordsMismatch`'),
        t('async validator للـ username بـ debounce 400ms ويتعامل مع فشل الـ API', 'An async username validator with a 400ms debounce that tolerates API failure'),
      ],
      hints: [t('`timer(400).pipe(switchMap(...))` جوه الـ async validator.', '`timer(400).pipe(switchMap(...))` inside the async validator.')],
      solution: {
        lang: 'typescript',
        code: `const match: ValidatorFn = (g) =>
  g.get('password')?.value !== g.get('confirm')?.value ? { passwordsMismatch: true } : null;

function uniqueUsername(api: UsersApi): AsyncValidatorFn {
  return (c) => timer(400).pipe(
    switchMap(() => api.isTaken(c.value)),
    map((taken) => (taken ? { usernameTaken: true } : null)),
    catchError(() => of(null)),
  );
}

export class SignupComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(UsersApi);
  readonly form = this.fb.group(
    {
      username: ['', Validators.required, uniqueUsername(this.api)],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm: ['', Validators.required],
    },
    { validators: match },
  );
}`,
      },
      explanation: t('الـ match على الـ group، والـ async validator factory بياخد الـ API كـ parameter فيبقى سهل تعمله test بـ fake.', 'The match validator sits on the group, and the async validator factory takes the API as a parameter, making it easy to test with a fake.'),
    },
    {
      title: t('قائمة أرقام تليفون ديناميكية', 'A dynamic phone-number list'),
      difficulty: 'beginner',
      requirements: [
        t('`FormArray<FormControl<string>>` يبدأ بحقل واحد', 'A `FormArray<FormControl<string>>` starting with one field'),
        t('زرار إضافة (حد أقصى 3) وزرار حذف (حد أدنى 1)', 'An add button (max 3) and remove button (min 1)'),
        t('كل رقم بيتعمله validate بـ `egyptianMobile`', 'Each number validated with `egyptianMobile`'),
      ],
      solution: {
        lang: 'typescript',
        code: `readonly phones = this.fb.array([this.fb.control('', [Validators.required, egyptianMobile])]);
add() { if (this.phones.length < 3) this.phones.push(this.fb.control('', [Validators.required, egyptianMobile])); }
remove(i: number) { if (this.phones.length > 1) this.phones.removeAt(i); }
// template: @for (c of phones.controls; track c; let i = $index) { <input [formControl]="c" /> }`,
      },
      explanation: t('ممكن تربط كل control مباشرة بـ `[formControl]` من غير `formArrayName` لو الـ array مش جوه group.', 'You can bind each control directly with `[formControl]` without `formArrayName` when the array is not inside a group.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ typed forms. إيه فايدة `NonNullableFormBuilder`؟', 'Explain typed forms. What does `NonNullableFormBuilder` give you?'),
      a: t(
        "من Angular 14 الـ FormControl بقى generic: `FormControl<string | null>` افتراضيا، لأن `reset()` بيرجّع `null`. `nonNullable: true` (أو `NonNullableFormBuilder`) بيخلي النوع `FormControl<string>` و `reset()` يرجّع للقيمة الابتدائية. `value` بيبقى Partial لأن الـ disabled controls بتتشال، و `getRawValue()` بيرجّع النوع الكامل.",
        "Since Angular 14 FormControl is generic: `FormControl<string | null>` by default because `reset()` yields `null`. `nonNullable: true` (or `NonNullableFormBuilder`) makes it `FormControl<string>` and `reset()` returns to the initial value. `value` is Partial because disabled controls are excluded, and `getRawValue()` returns the full type.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تعمل validator بيتأكد إن تاريخ النهاية بعد تاريخ البداية؟', 'How would you validate that an end date is after a start date?'),
      a: t(
        "validator على الـ FormGroup اللي فيه الحقلين: بيقرا `group.get('start')` و `group.get('end')`، ولو الاتنين موجودين و end <= start يرجّع `{ dateRange: true }`. الـ error بيبقى على الـ group، فلو عايز تعرضه تحت حقل end بتقرا `form.hasError('dateRange')`. ممكن كمان تعمل `end.setErrors` بس ده أصعب في الصيانة لأنك لازم تشيله بنفسك.",
        "A validator on the FormGroup containing both fields: it reads `group.get('start')` and `group.get('end')` and returns `{ dateRange: true }` when both exist and end <= start. The error lives on the group, so to show it under the end field you read `form.hasError('dateRange')`. You could call `end.setErrors` instead, but that is harder to maintain because you must clear it yourself.",
      ),
      level: 'mid',
      kind: 'coding',
    },
    {
      q: t('async validator بيعمل request مع كل حرف. تحلها إزاي؟', 'An async validator fires a request per keystroke. How do you fix it?'),
      a: t(
        "خيارين: `updateOn: 'blur'` على الـ control عشان الـ validation يحصل لما يسيب الحقل، أو جوه الـ validator ترجّع `timer(400).pipe(switchMap(() => api.check(v)))` — Angular بيعمل unsubscribe من الـ validation القديمة مع كل قيمة جديدة، فالـ timer بيتلغي والـ request مش بيطلع. وضيف `catchError(() => of(null))`.",
        "Two options: `updateOn: 'blur'` on the control so validation happens on leaving the field, or return `timer(400).pipe(switchMap(() => api.check(v)))` from the validator — Angular unsubscribes from the previous validation on each new value, so the timer is cancelled and no request is sent. Add `catchError(() => of(null))` too.",
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('ليه ميكونش فيه `debounceTime` جوه الـ validator؟', 'Why does `debounceTime` inside the validator not work?')],
      mistakes: [t('استخدام `debounceTime` على Observable بيطلع قيمة واحدة بس — ملوش أي تأثير.', 'Using `debounceTime` on an Observable that emits only once — it has no effect.')],
    },
  ],
  related: ['angular-template-forms', 'angular-custom-directives-pipes', 'angular-rxjs-interop', 'angular-rxjs-flattening', 'angular-testing'],
  realWorld: [
    t('صفحة checkout فيها عنوان شحن، بنود، وكوبون بيتعمله validate من السيرفر.', 'A checkout page with shipping address, line items and a server-validated coupon.'),
    t('فورمز التأمين والبنوك اللي شكلها جاي من config في الـ backend.', 'Insurance and banking forms whose shape comes from a backend config.'),
    t('لوحات admin فيها فلاتر معقدة متربطة بالـ URL query params عن طريق `valueChanges`.', 'Admin panels with complex filters synced to URL query params via `valueChanges`.'),
  ],
};

export default lesson;
