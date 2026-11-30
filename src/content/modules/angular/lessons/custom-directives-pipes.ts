import { t, p, ul, code, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-custom-directives-pipes',
  title: t('بناء Custom Directives و Custom Pipes', 'Building Custom Directives and Custom Pipes'),
  summary: t(
    'إزاي تكتب attribute directives بـ `host` bindings و signal inputs، structural directives بـ `TemplateRef`/`ViewContainerRef`، الـ Directive Composition API، و pipes نقية وغير نقية.',
    'How to write attribute directives with `host` bindings and signal inputs, structural directives with `TemplateRef`/`ViewContainerRef`, the Directive Composition API, and pure vs impure pipes.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-directives-pipes', 'angular-signal-components'],
  objectives: [
    t('تكتب attribute directive بتغيّر سلوك/شكل الـ host element', 'Write an attribute directive that changes the host element behavior/appearance'),
    t('تفهم `TemplateRef` و `ViewContainerRef` وتبني structural directive', 'Understand `TemplateRef` and `ViewContainerRef` and build a structural directive'),
    t('تستخدم `hostDirectives` عشان تركّب سلوكيات', 'Use `hostDirectives` to compose behaviors'),
    t('تكتب pipe نقي وتعرف إمتى تحتاج impure pipe (ونادرًا)', 'Write a pure pipe and know when (rarely) an impure pipe is needed'),
  ],
  sections: [
    sec('why', t('ليه نكتب directive أو pipe بتاعنا؟', 'Why write our own directive or pipe?'), [
      p(
        "بص، الـ component ليه template. الـ directive **مالوش template** — هو سلوك بتلزقه على element موجود. لو لقيت نفسك بتكرر نفس الـ `(mouseenter)` و `[class.x]` و `@HostListener` في 10 components، ده directive مستني يتكتب. والـ pipe هو function للعرض بس جوه الـ template: بياخد قيمة ويرجّع قيمة متنسقة، ونقي = بيتحسب بس لما الـ input يتغير.",
        "A component has a template. A directive has **no template** — it is behavior you attach to an existing element. If you keep repeating the same `(mouseenter)`, `[class.x]` and listeners across 10 components, that is a directive waiting to be written. A pipe is a display-only function inside templates: it takes a value and returns a formatted value, and a pure pipe only recomputes when its input changes.",
      ),
      table(
        [t('الأداة', 'Tool'), t('بتستخدمها لـ', 'Use it for'), t('مثال', 'Example')],
        ['Attribute directive', t('تغيير شكل/سلوك element', 'Change element look/behavior'), '`appAutofocus`, `appTooltip`, `appClickOutside`'],
        ['Structural directive', t('إضافة/حذف views من الـ DOM', 'Add/remove views in the DOM'), '`*appHasRole`, `*appLet`'],
        ['Pipe', t('تحويل قيمة للعرض', 'Transform a value for display'), '`timeAgo`, `fileSize`, `highlight`'],
        ['Component', t('UI كامل بـ template', 'Full UI with a template'), '`<app-user-card>`'],
      ),
    ]),
    sec('attribute', t('Attribute directive حديث', 'A modern attribute directive'), [
      p(
        "في Angular الحديث بنستخدم `host` في الـ metadata بدل `@HostBinding`/`@HostListener` (الاتنين لسه شغالين بس الـ style guide بيفضّل `host`)، و `input()` بدل `@Input`، و `inject()` بدل الـ constructor.",
        "Modern Angular uses the `host` metadata property instead of `@HostBinding`/`@HostListener` (both still work but the style guide prefers `host`), `input()` instead of `@Input`, and `inject()` instead of constructor injection.",
      ),
      code('typescript', `
        import { Directive, ElementRef, inject, input, output, DestroyRef } from '@angular/core';
        import { DOCUMENT } from '@angular/common';

        @Directive({
          selector: '[appClickOutside]',
          host: { '(document:click)': 'onDocClick($event)' },
        })
        export class ClickOutsideDirective {
          private el = inject<ElementRef<HTMLElement>>(ElementRef);
          enabled = input(true, { alias: 'appClickOutside' });
          clickOutside = output<MouseEvent>();

          onDocClick(e: MouseEvent) {
            if (!this.enabled()) return;
            if (!this.el.nativeElement.contains(e.target as Node)) this.clickOutside.emit(e);
          }
        }

        // usage
        // <div class="menu" [appClickOutside]="isOpen()" (clickOutside)="close()">...</div>
      `, {
        notes: [
          [6, '`document:click` بيسمع على الـ document كله، و Angular بيشيل الـ listener لوحده لما الـ directive يتدمر.', '`document:click` listens on the whole document; Angular removes the listener automatically when the directive is destroyed.'],
          [10, 'الـ alias بنفس اسم الـ selector يخليك تكتب `[appClickOutside]="cond"` مباشرة.', 'Aliasing to the selector name lets you write `[appClickOutside]="cond"` directly.'],
          [15, '`contains` بيتأكد إن الضغطة برّه الـ element وأولاده.', '`contains` checks the click happened outside the element and its children.'],
        ],
      }),
      code('typescript', `
        @Directive({
          selector: '[appHighlight]',
          host: {
            '[style.backgroundColor]': 'active() ? color() : null',
            '(mouseenter)': 'active.set(true)',
            '(mouseleave)': 'active.set(false)',
            '[attr.aria-describedby]': 'null',
          },
        })
        export class HighlightDirective {
          color = input('#fff3a0', { alias: 'appHighlight' });
          protected active = signal(false);
        }
      `, {
        notes: [
          [4, 'الـ host binding بيقرا signals عادي، فالـ change detection بيعرف يحدّث بدقة.', 'Host bindings read signals directly, so change detection updates precisely.'],
        ],
      }),
      mistake(
        "متلعبش في الـ DOM بـ `nativeElement.style = ...` أو `innerHTML` لو تقدر تعمل نفس الحاجة بـ host binding. الـ binding آمن مع الـ SSR ومع الـ sanitization؛ اللعب المباشر ممكن يكسر الـ SSR أو يفتح XSS. لو مضطر، استخدم `Renderer2`.",
        "Do not poke the DOM with `nativeElement.style = ...` or `innerHTML` when a host binding does the job. Bindings are SSR-safe and sanitized; direct manipulation can break SSR or open XSS. If you must, use `Renderer2`.",
      ),
    ]),
    sec('structural', t('Structural directive: `TemplateRef` و `ViewContainerRef`', 'Structural directives: `TemplateRef` and `ViewContainerRef`'), [
      p(
        "النجمة `*` مجرد syntactic sugar: `<div *appHasRole=\"'admin'\">` بيتحول لـ `<ng-template [appHasRole]=\"'admin'\"><div>...</div></ng-template>`. الـ directive بياخد الـ `TemplateRef` (الوصفة) ويقرر يعمل منها view جوه الـ `ViewContainerRef` (المكان) ولا لأ.",
        "The `*` is syntactic sugar: `<div *appHasRole=\"'admin'\">` becomes `<ng-template [appHasRole]=\"'admin'\"><div>...</div></ng-template>`. The directive receives the `TemplateRef` (the recipe) and decides whether to stamp a view into the `ViewContainerRef` (the location).",
      ),
      code('typescript', `
        @Directive({ selector: '[appHasRole]' })
        export class HasRoleDirective {
          private tpl = inject(TemplateRef<unknown>);
          private vcr = inject(ViewContainerRef);
          private auth = inject(AuthStore);

          role = input.required<string>({ alias: 'appHasRole' });
          elseTpl = input<TemplateRef<unknown> | null>(null, { alias: 'appHasRoleElse' });

          constructor() {
            effect(() => {
              const allowed = this.auth.roles().includes(this.role());
              this.vcr.clear();
              if (allowed) this.vcr.createEmbeddedView(this.tpl);
              else if (this.elseTpl()) this.vcr.createEmbeddedView(this.elseTpl()!);
            });
          }
        }

        // <button *appHasRole="'admin'; else readOnly">Delete</button>
        // <ng-template #readOnly><span>View only</span></ng-template>
      `, {
        notes: [
          [3, 'الـ `TemplateRef` هو محتوى الـ `ng-template` اللي النجمة عملته.', 'The `TemplateRef` is the content of the `ng-template` the asterisk created.'],
          [8, 'الـ microsyntax `; else x` بيتربط بـ input اسمه `<selector>Else`.', 'The microsyntax `; else x` binds to an input named `<selector>Else`.'],
          [11, '`effect` بيعيد التقييم لما الـ roles أو الـ input يتغيروا.', '`effect` re-evaluates when roles or the input change.'],
        ],
      }),
      warn(
        "الـ directive ده للـ UX بس. إخفاء زرار Delete مش حماية — الـ backend لازم يتحقق من الصلاحية في كل request.",
        "This directive is for UX only. Hiding a Delete button is not protection — the backend must authorize every request.",
      ),
      tip(
        "عشان الـ template type-checking يعرف نوع الـ context، اعمل `static ngTemplateContextGuard(dir, ctx): ctx is MyCtx { return true; }` في الـ directive.",
        "To give template type-checking the context type, add `static ngTemplateContextGuard(dir, ctx): ctx is MyCtx { return true; }` to the directive.",
      ),
    ]),
    sec('composition', t('الـ Directive Composition API', 'The Directive Composition API'), [
      version(
        "`hostDirectives` موجود من Angular 15 وبيشتغل مع standalone directives بس.",
        "`hostDirectives` exists since Angular 15 and works with standalone directives only.",
      ),
      p(
        "بدل الوراثة، تقدر تركّب سلوكيات جاهزة على component أو directive. مثلًا زرار في الـ design system عايز يبقى focusable و فيه tooltip ومعاه ripple — كل واحدة directive منفصل، والـ component بيلبسهم كلهم.",
        "Instead of inheritance, compose ready-made behaviors onto a component or directive. A design-system button that must be focusable, show a tooltip and have a ripple can wear three separate directives.",
      ),
      code('typescript', `
        @Component({
          selector: 'ds-button',
          hostDirectives: [
            RippleDirective,
            { directive: TooltipDirective, inputs: ['dsTooltip: tooltip'] },
            { directive: CdkMonitorFocus, outputs: ['cdkFocusChange: focusChange'] },
          ],
          template: '<ng-content />',
        })
        export class DsButton {}

        // <ds-button tooltip="Save changes" (focusChange)="log($event)">Save</ds-button>
      `, {
        notes: [
          [5, 'لازم تعمل expose صريح للـ inputs/outputs اللي عايزها، وممكن تغيّر اسمها.', 'You must explicitly expose the inputs/outputs you want, optionally renaming them.'],
        ],
      }),
    ]),
    sec('pipes', t('Custom pipes: نقي ولا غير نقي', 'Custom pipes: pure vs impure'), [
      code('typescript', `
        import { Pipe, PipeTransform } from '@angular/core';

        @Pipe({ name: 'fileSize' })
        export class FileSizePipe implements PipeTransform {
          private units = ['B', 'KB', 'MB', 'GB', 'TB'];
          transform(bytes: number | null | undefined, digits = 1): string {
            if (bytes == null || isNaN(bytes)) return '—';
            let i = 0;
            while (bytes >= 1024 && i < this.units.length - 1) { bytes /= 1024; i++; }
            return \`\${bytes.toFixed(i === 0 ? 0 : digits)} \${this.units[i]}\`;
          }
        }

        // {{ 1536 | fileSize }}      -> 1.5 KB
        // {{ 5242880 | fileSize:2 }} -> 5.00 MB
      `, {
        notes: [
          [3, 'الـ pipe افتراضيًا `pure: true` و standalone (Angular 19+).', 'Pipes are `pure: true` by default and standalone by default (Angular 19+).'],
          [7, 'اتعامل مع `null` لأن القيم بتيجي غالبًا من async data.', 'Handle `null` because values often come from async data.'],
        ],
        output: '1.5 KB\n5.00 MB',
      }),
      p(
        "الـ **pure pipe** بيتنفذ بس لما reference الـ input يتغير (للـ primitives: القيمة). يعني لو عملت `items.push(x)` الـ pipe مش هيحس. الحل الصح هو immutability (`items = [...items, x]`) أو signals، مش إنك تخليه `pure: false` — الـ impure بيتنفذ في **كل** change detection cycle.",
        "A **pure pipe** only runs when the input reference changes (for primitives: the value). So `items.push(x)` goes unnoticed. The right fix is immutability (`items = [...items, x]`) or signals, not `pure: false` — an impure pipe runs on **every** change detection cycle.",
      ),
      table(
        ['', 'pure (default)', 'impure (`pure: false`)'],
        [t('بيتنفذ إمتى', 'Runs when'), t('الـ input reference اتغير', 'Input reference changed'), t('كل CD cycle', 'Every CD cycle')],
        [t('instance', 'Instance'), t('ممكن يتشارك', 'Can be shared'), t('instance لكل استخدام', 'One per usage')],
        [t('مثال built-in', 'Built-in example'), '`date`, `currency`', '`async`, `json`'],
      ),
      best(
        "خلّي الـ pipe دالة نقية بدون side effects ولا HTTP. لو محتاج data من السيرفر، هاتها في الـ component/service كـ signal واعرضها، أو استخدم `computed()` بدل pipe لو المنطق خاص بـ component واحد.",
        "Keep pipes pure functions without side effects or HTTP. If you need server data, load it in a component/service as a signal, or use `computed()` instead of a pipe when the logic belongs to one component.",
      ),
      info(
        "ممكن تحقن services في الـ pipe بـ `inject()` — مثلًا `LOCALE_ID` عشان تنسّق حسب اللغة.",
        "You can inject services into a pipe with `inject()` — e.g. `LOCALE_ID` to format per locale.",
      ),
    ]),
    sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      ul(
        ["تسمية selector من غير prefix (`[highlight]`) بتتصادم مع مكتبات تانية — استخدم prefix زي `app` أو `ds`.", "Unprefixed selectors (`[highlight]`) clash with libraries — use a prefix like `app` or `ds`."],
        ["نسيان إضافة الـ directive/pipe في `imports` بتاع الـ standalone component — الـ attribute هيتجاهل بصمت.", "Forgetting to add the directive/pipe to the standalone component's `imports` — the attribute is silently ignored."],
        ["استدعاء method في الـ template بدل pipe أو `computed` — بيتنفذ كل cycle.", "Calling a method in the template instead of a pipe or `computed` — it runs every cycle."],
        ["structural directive بيعمل `createEmbeddedView` من غير `clear()` الأول — بتلاقي نسخ مكررة.", "A structural directive calling `createEmbeddedView` without `clear()` first — you get duplicates."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق الأساسي بين directive و component؟', 'What is the core difference between a directive and a component?'),
      options: [t('الـ directive مالوش template', 'A directive has no template'), t('الـ directive مش بيقدر يحقن services', 'A directive cannot inject services'), t('الـ component مش بيقدر ياخد inputs', 'A component cannot take inputs')],
      answer: 0,
      explanation: t('الـ component هو directive ومعاه template؛ الـ directive سلوك على element موجود.', 'A component is a directive with a template; a directive is behavior on an existing element.'),
      difficulty: 'beginner',
    },
    {
      q: t('عملت `list.push(item)` والـ pure pipe `sortBy` معملش update. ليه؟', 'You did `list.push(item)` and the pure `sortBy` pipe did not update. Why?'),
      options: [t('الـ reference ما اتغيرش', 'The reference did not change'), t('الـ pipes مش بتشتغل مع arrays', 'Pipes do not work with arrays'), t('لازم `ChangeDetectorRef`', '`ChangeDetectorRef` is required')],
      answer: 0,
      explanation: t('الـ pure pipe بيقارن بالـ reference؛ استخدم array جديدة.', 'Pure pipes compare by reference; create a new array.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في structural directive، إيه اللي بيحدد **مكان** إضافة الـ view؟', 'In a structural directive, what determines **where** the view is inserted?'),
      options: ['`TemplateRef`', '`ViewContainerRef`', '`ElementRef`'],
      answer: 1,
      explanation: t('الـ `TemplateRef` هو الوصفة والـ `ViewContainerRef` هو المكان.', '`TemplateRef` is the recipe; `ViewContainerRef` is the location.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Directive للـ autofocus و pipe للـ timeAgo', 'An autofocus directive and a timeAgo pipe'),
      difficulty: 'intermediate',
      requirements: [
        t('`appAutofocus` بيعمل focus للـ element بعد أول render، ويقبل input boolean', '`appAutofocus` focuses the element after first render and accepts a boolean input'),
        t('`timeAgo` pipe بيحوّل `Date` لـ "منذ 5 دقائق" بالإنجليزي "5 minutes ago"', 'A `timeAgo` pipe converting a `Date` to "5 minutes ago"'),
      ],
      hints: [t('استخدم `afterNextRender` عشان تبقى SSR-safe', 'Use `afterNextRender` to stay SSR-safe')],
      solution: {
        lang: 'typescript',
        code: `@Directive({ selector: '[appAutofocus]' })
export class AutofocusDirective {
  enabled = input(true, { alias: 'appAutofocus', transform: booleanAttribute });
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => { if (this.enabled()) el.nativeElement.focus(); });
  }
}

@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(value: Date | string | null): string {
    if (!value) return '';
    const s = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
    const steps: [number, string][] = [[31536000, 'year'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
    for (const [secs, unit] of steps) {
      const n = Math.floor(s / secs);
      if (n >= 1) return \`\${n} \${unit}\${n > 1 ? 's' : ''} ago\`;
    }
    return 'just now';
  }
}`,
      },
      explanation: t(
        '`afterNextRender` مش بيتنفذ على السيرفر فمفيش `focus` على DOM مش موجود. و `booleanAttribute` يخلي `<input appAutofocus>` يشتغل كـ true. لاحظ إن الـ pipe النقي مش هيتحدث مع الوقت — لو عايز تحديث حي اعمل signal بـ timer في الـ component.',
        '`afterNextRender` does not run on the server, so no `focus` on a missing DOM. `booleanAttribute` lets `<input appAutofocus>` mean true. Note the pure pipe will not refresh as time passes — for live updates drive a signal with a timer in the component.',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى تستخدم impure pipe؟', 'When would you use an impure pipe?'),
      a: t(
        "تقريبًا أبدًا. الـ impure بيتنفذ كل cycle. الحالات المقبولة زي `async` اللي جواه state بتتغير من برّه. غير كده أصلح المشكلة بالـ immutability أو signals أو `computed`.",
        "Almost never. Impure pipes run every cycle. Legitimate cases are like `async`, which holds state that changes externally. Otherwise fix the root cause with immutability, signals or `computed`.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('اشرح إزاي `*ngIf` أو `*appX` بيشتغل من جوه.', 'Explain how `*ngIf` or `*appX` works internally.'),
      a: t(
        "الـ compiler بيحوّل النجمة لـ `ng-template` حوالين الـ element. الـ directive بيحقن `TemplateRef` و `ViewContainerRef` ويعمل `createEmbeddedView`/`clear` حسب الشرط. الـ microsyntax زي `; else tpl` بيتحول لـ inputs بأسماء بادئة بالـ selector.",
        "The compiler desugars the asterisk into an `ng-template` around the element. The directive injects `TemplateRef` and `ViewContainerRef` and calls `createEmbeddedView`/`clear` based on its condition. Microsyntax like `; else tpl` maps to inputs prefixed with the selector name.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('ليه Angular 17 عمل `@if` بدل `*ngIf`؟', 'Why did Angular 17 introduce `@if` instead of `*ngIf`?')],
    },
    {
      q: t('إيه الـ Directive Composition API وبيحل إيه؟', 'What is the Directive Composition API and what does it solve?'),
      a: t(
        "`hostDirectives` بيخليك تطبّق directives standalone على component من جوه الـ metadata بتاعه، مع expose انتقائي للـ inputs/outputs. بيحل مشكلة إن الوراثة في TypeScript واحدة بس، وبيخلي مكتبات الـ design system تركّب سلوكيات صغيرة قابلة لإعادة الاستخدام.",
        "`hostDirectives` applies standalone directives to a component from within its metadata, selectively exposing inputs/outputs. It sidesteps single inheritance and lets design-system libraries compose small reusable behaviors.",
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['angular-directives-pipes', 'angular-dynamic-components', 'angular-testing', 'angular-control-flow'],
  realWorld: [
    t('Directive لصلاحيات الـ UI (`*appHasPermission`) في لوحات التحكم.', 'A UI permission directive (`*appHasPermission`) in admin dashboards.'),
    t('Pipes للعملة والتواريخ النسبية وأحجام الملفات في تطبيقات التخزين.', 'Pipes for currency, relative dates and file sizes in storage apps.'),
    t('مكتبات زي Angular CDK و Material مبنية على directives قابلة للتركيب.', 'Libraries like Angular CDK and Material are built on composable directives.'),
  ],
};

export default lesson;
