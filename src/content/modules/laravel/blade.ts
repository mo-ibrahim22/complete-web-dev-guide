import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('Blade', 'Blade');

const templates: Lesson = {
  id: 'laravel-blade-templates',
  title: t("Blade: الـ Syntax والـ Directives والـ Layouts", "Blade: Syntax, Directives and Layouts"),
  summary: t("الـ template engine بتاع Laravel: الـ echo الآمن، الـ conditionals، الـ loops مع `$loop`، الـ includes، والـ template inheritance بـ `@extends` و `@yield`.", "Laravel's template engine: safe echoing, conditionals, loops with `$loop`, includes, and template inheritance with `@extends` and `@yield`."),
  difficulty: 'beginner',
  minutes: 18,
  group: G,
  prerequisites: ['laravel-routing-basics', 'html'],
  objectives: [
    t("تفهم إزاي Blade بيتحول لـ PHP عادي وبيتعمله cache", "Understand how Blade compiles to plain PHP and gets cached"),
    t("تفرق بين `{{ }}` و `{!! !!}` وتعرف ليه الأولى آمنة", "Distinguish `{{ }}` from `{!! !!}` and know why the first is safe"),
    t("تستخدم الـ conditionals والـ loops والـ `$loop` variable", "Use conditionals, loops and the `$loop` variable"),
    t("تبني layout بـ `@extends`/`@section`/`@yield` و `@include`", "Build a layout with `@extends`/`@section`/`@yield` and `@include`"),
  ],
  sections: [
    sec('what', t("Blade ده إيه وبيشتغل إزاي؟", "What Blade is and how it works"), [
      p("Blade هو الـ template engine اللي بيجي مع Laravel. الملفات بتنتهي بـ `.blade.php` وموجودة في `resources/views`. الفكرة المهمة: Blade **بيتترجم** لـ PHP عادي مرة واحدة ويتحفظ في `storage/framework/views`، وبعد كده كل request بيشغّل الـ PHP المترجم مباشرة — يعني تقريباً مفيش overhead.",
        "Blade is Laravel's bundled template engine. Files end with `.blade.php` and live in `resources/views`. The key idea: Blade is **compiled** to plain PHP once and stored in `storage/framework/views`; every later request runs the compiled PHP directly, so there is almost no overhead."),
      diagram(`
        flowchart LR
          A["view('posts.show', data)"] --> B{"compiled file fresh?"}
          B -- "no" --> C["BladeCompiler: directives to PHP"]
          C --> D["storage/framework/views/abc123.php"]
          B -- "yes" --> D
          D --> E["include with extracted data"]
          E --> F["HTML string to Response"]
      `, t("Blade بيترجم مرة ويعيد الاستخدام", "Blade compiles once and reuses")),
      code('php', `
        <?php
        // controller
        return view('posts.show', ['post' => $post, 'related' => $related]);
        // or
        return view('posts.show', compact('post', 'related'));
        // or
        return view('posts.show')->with('post', $post);
      `, { notes: [[3, "`posts.show` يعني `resources/views/posts/show.blade.php` — النقطة بدل الـ slash.", "`posts.show` means `resources/views/posts/show.blade.php` — dots replace slashes."]] }),
      code('blade', `
        {{-- this comment is not sent to the browser --}}
        <h1>{{ $post->title }}</h1>
        <p>{{ $post->excerpt ?? 'No excerpt' }}</p>
        <div>{!! $post->body_html !!}</div>
      `),
      code('php', `
        <?php /* what Blade compiles the above into (simplified) */ ?>
        <h1><?php echo e($post->title); ?></h1>
        <p><?php echo e($post->excerpt ?? 'No excerpt'); ?></p>
        <div><?php echo $post->body_html; ?></div>
      `, {
        title: t("الـ PHP المترجم", "Compiled PHP"),
        notes: [
          [2, "`e()` = `htmlspecialchars` — بيحوّل `<script>` لـ `&lt;script&gt;` فيمنع XSS.", "`e()` = `htmlspecialchars` — turns `<script>` into `&lt;script&gt;`, preventing XSS."],
          [4, "`{!! !!}` بيطبع زي ما هو من غير escape — خطر لو المحتوى جاي من المستخدم.", "`{!! !!}` prints raw without escaping — dangerous if the content comes from users."],
        ],
      }),
      warn("استخدم `{!! !!}` بس مع HTML انت متأكد إنه نضيف (اتعمله sanitize بمكتبة زي HTML Purifier، أو Markdown اتحوّل بـ `Str::markdown` مع `html_input => strip`). غير كده هتفتح باب XSS.",
        "Use `{!! !!}` only with HTML you know is clean (sanitised with a library such as HTML Purifier, or Markdown rendered via `Str::markdown` with `html_input => strip`). Otherwise you open an XSS hole."),
    ]),
    sec('control', t("الـ Conditionals والـ Loops", "Conditionals and loops"), [
      code('blade', `
        @if ($user->isAdmin())
            <span class="badge">Admin</span>
        @elseif ($user->isEditor())
            <span class="badge">Editor</span>
        @else
            <span>Member</span>
        @endif

        @unless ($cart->isEmpty()) <a href="/checkout">Checkout</a> @endunless
        @isset($coupon) Coupon: {{ $coupon->code }} @endisset
        @empty($notifications) <p>No notifications</p> @endempty

        @auth  <a href="{{ route('logout') }}">Logout</a> @endauth
        @guest <a href="{{ route('login') }}">Login</a>  @endguest
        @can('update', $post) <a href="{{ route('posts.edit', $post) }}">Edit</a> @endcan
        @env('local') <div class="debug-bar">LOCAL</div> @endenv

        @switch($order->status)
            @case('paid')    <span class="green">Paid</span>    @break
            @case('pending') <span class="amber">Pending</span> @break
            @default         <span>Unknown</span>
        @endswitch
      `, {
        notes: [
          [13, "`@auth`/`@guest` بيشيكوا على الـ default guard، وممكن تديهم اسم guard: `@auth('admin')`.", "`@auth`/`@guest` check the default guard; pass a guard name: `@auth('admin')`."],
          [15, "`@can` بينادي الـ Gate/Policy — بنشرحها في [[laravel-authorization]].", "`@can` calls the Gate/Policy — covered in [[laravel-authorization]]."],
        ],
      }),
      code('blade', `
        <ul>
        @forelse ($posts as $post)
            <li @class(['first' => $loop->first, 'odd' => $loop->odd])>
                {{ $loop->iteration }}/{{ $loop->count }} — {{ $post->title }}
                @foreach ($post->tags as $tag)
                    {{ $tag->name }}@unless($loop->last), @endunless
                    {{-- $loop->parent->iteration gives the outer index --}}
                @endforeach
            </li>
        @empty
            <li>No posts yet.</li>
        @endforelse
        </ul>

        @for ($i = 1; $i <= 3; $i++) ⭐ @endfor
        @foreach ($items as $item)
            @continue($item->hidden)
            @break($loop->index === 10)
            {{ $item->name }}
        @endforeach
      `, {
        notes: [
          [2, "`@forelse` = foreach + حالة القائمة الفاضية في نفس البلوك.", "`@forelse` = foreach plus an empty-list branch in one block."],
          [3, "`@class` بيضيف الـ classes اللي قيمتها true بس.", "`@class` adds only the classes whose condition is true."],
          [4, "`$loop` فيه: index, iteration, remaining, count, first, last, even, odd, depth, parent.", "`$loop` exposes: index, iteration, remaining, count, first, last, even, odd, depth, parent."],
        ],
        output: `
          <ul>
            <li class="first odd">1/2 — Hello Laravel  php, web</li>
            <li class="">2/2 — Blade tips  blade</li>
          </ul>
        `,
      }),
      table(
        [t("الـ Directive", "Directive"), t("بيعمل إيه", "Purpose")],
        ['@csrf', t("hidden input فيه الـ CSRF token — إجباري في أي POST form في web", "Hidden input with the CSRF token — required in every web POST form")],
        ["@method('PUT')", t("method spoofing للـ forms", "Method spoofing for forms")],
        ["@error('email') ... @enderror", t("يعرض رسالة الـ validation للحقل (`$message`)", "Shows the field's validation message (`$message`)")],
        ["@checked / @selected / @disabled", t("attributes شرطية للـ inputs", "Conditional input attributes")],
        ['@json($data)', t("يطبع JSON آمن جوه script", "Prints safe JSON inside a script")],
        ['@php ... @endphp', t("PHP خام — استخدمه نادراً", "Raw PHP — use rarely")],
        ['@once / @push / @stack', t("يحط scripts في مكان واحد مرة واحدة", "Places scripts once, in one location")],
        ['@vite([...])', t("يحمل الـ CSS/JS من Vite", "Loads CSS/JS through Vite")],
      ),
      code('blade', `
        <form method="POST" action="{{ route('profile.update') }}">
            @csrf
            @method('PATCH')
            <input name="email" value="{{ old('email', $user->email) }}" @class(['is-invalid' => $errors->has('email')])>
            @error('email') <small class="text-red">{{ $message }}</small> @enderror

            <select name="country">
                @foreach ($countries as $code => $name)
                    <option value="{{ $code }}" @selected(old('country', $user->country) === $code)>{{ $name }}</option>
                @endforeach
            </select>
            <input type="checkbox" name="newsletter" @checked(old('newsletter', $user->newsletter))>
            <button>Save</button>
        </form>
      `, { notes: [[4, "`old()` بيرجع القيمة اللي المستخدم كتبها قبل ما الـ validation يفشل، وإلا الـ default.", "`old()` returns what the user typed before validation failed, else the default."]] }),
    ]),
    sec('inheritance', t("الـ Template Inheritance والـ Includes", "Template inheritance and includes"), [
      p("بدل ما تكرر الـ `<head>` والـ navbar والـ footer في كل صفحة، بتعمل layout فيه \"خانات فاضية\" (`@yield`) وكل صفحة بتملاها (`@section`). ده الأسلوب الكلاسيكي؛ الأسلوب الأحدث بالـ components في الدرس الجاي [[laravel-blade-components]].",
        "Instead of repeating `<head>`, the navbar and footer on every page, build a layout with \"holes\" (`@yield`) that each page fills (`@section`). This is the classic style; the more modern component-based style is in the next lesson [[laravel-blade-components]]."),
      code('blade', `
        {{-- resources/views/layouts/app.blade.php --}}
        <!DOCTYPE html>
        <html lang="{{ str_replace('_', '-', app()->getLocale()) }}" dir="{{ app()->getLocale() === 'ar' ? 'rtl' : 'ltr' }}">
        <head>
            <title>@yield('title', config('app.name'))</title>
            @vite(['resources/css/app.css', 'resources/js/app.js'])
            @stack('styles')
        </head>
        <body>
            @include('partials.nav')
            <main>
                @if (session('status')) <div class="alert">{{ session('status') }}</div> @endif
                @yield('content')
            </main>
            @section('sidebar')
                <aside>Default sidebar</aside>
            @show
            @stack('scripts')
        </body>
        </html>
      `, {
        notes: [
          [5, "`@yield` بقيمة default لو الصفحة ما حددتش title.", "`@yield` with a default when the page sets no title."],
          [10, "`@include` بيدخل partial ويورث كل الـ variables بتاعة الـ view الحالي.", "`@include` inserts a partial and inherits all current view variables."],
          [15, "`@section ... @show` = section ليه محتوى default ممكن الصفحة تعدله.", "`@section ... @show` = a section with default content the page can override."],
        ],
      }),
      code('blade', `
        {{-- resources/views/posts/show.blade.php --}}
        @extends('layouts.app')

        @section('title', $post->title)

        @section('content')
            <article>
                <h1>{{ $post->title }}</h1>
                @include('posts._meta', ['showAuthor' => true])
                {!! $post->safe_html !!}
            </article>
            @each('comments._item', $post->comments, 'comment', 'comments._empty')
        @endsection

        @section('sidebar')
            @parent
            <aside>Related posts…</aside>
        @endsection

        @push('scripts')
            <script>const POST = @json(['id' => $post->id, 'slug' => $post->slug]);</script>
        @endpush
      `, {
        notes: [
          [2, "`@extends` لازم يكون أول حاجة في الملف.", "`@extends` must be the first thing in the file."],
          [9, "تبعت variables إضافية للـ partial كـ array.", "Pass extra variables to the partial as an array."],
          [12, "`@each` بيلف على collection ويعمل include لكل عنصر، مع view للحالة الفاضية.", "`@each` includes a view per item, with a view for the empty case."],
          [16, "`@parent` بيحط المحتوى الأصلي بتاع الـ layout قبل الإضافة.", "`@parent` keeps the layout's original content before adding yours."],
        ],
      }),
      table(
        [t("Directive", "Directive"), t("لو الـ view مش موجود", "If the view is missing")],
        ["@include('x')", t("Exception", "Exception")],
        ["@includeIf('x')", t("مفيش حاجة", "Renders nothing")],
        ["@includeWhen($cond, 'x')", t("بيتعمل include بس لو الشرط true", "Included only when the condition is true")],
        ["@includeFirst(['a', 'b'])", t("أول view موجود", "First existing view")],
      ),
    ]),
    sec('sharing', t("مشاركة الـ Data مع كل الـ Views", "Sharing data with all views"), [
      code('php', `
        <?php
        // AppServiceProvider::boot()
        use Illuminate\\Support\\Facades\\View;

        View::share('appVersion', config('app.version'));

        // View Composer: runs only when this view renders
        View::composer('partials.nav', function ($view) {
            $view->with('unreadCount', auth()->user()?->unreadNotifications()->count() ?? 0);
        });
      `, {
        notes: [
          [5, "`share` لقيمة ثابتة رخيصة متاحة في كل view.", "`share` for a cheap constant available in every view."],
          [8, "الـ composer بيتنفذ بس لما الـ nav يترندر — مش في كل request (زي الـ API).", "The composer runs only when the nav renders — not on every request (e.g. API calls)."],
        ],
      }),
      mistake("تعمل queries جوه الـ Blade (`@foreach (App\\Models\\Post::all() as $p)`) أو تنادي relation جوه loop من غير eager loading — ده بيعمل N+1 ومخبي في الـ view. الـ data تيجي جاهزة من الـ controller. شوف [[laravel-eloquent-performance]].",
        "Running queries inside Blade (`@foreach (App\\Models\\Post::all() as $p)`) or calling a relation inside a loop without eager loading causes hidden N+1 problems. Data should arrive ready from the controller. See [[laravel-eloquent-performance]]."),
      best("في production اعمل `php artisan view:cache` عشان تترجم كل الـ views مقدماً، وخلي الـ views \"غبية\": عرض بس، والـ formatting المعقد في accessors أو presenters.",
        "In production run `php artisan view:cache` to precompile every view, and keep views \"dumb\": display only, with complex formatting in accessors or presenters."),
      tip("لو بتستخدم Vue/Alpine مع Blade و عايز تطبع `{{ }}` حرفياً، اكتب `@{{ name }}` أو لف البلوك بـ `@verbatim ... @endverbatim`.",
        "If you use Vue/Alpine with Blade and need literal `{{ }}`, write `@{{ name }}` or wrap the block in `@verbatim ... @endverbatim`."),
    ]),
  ],
  quiz: [
    { q: t("`{{ $name }}` بتتحول لإيه؟", "What does `{{ $name }}` compile to?"),
      options: [t("`echo $name`", "`echo $name`"), t("`echo e($name)`", "`echo e($name)`"), t("`print_r($name)`", "`print_r($name)`"), t("`var_dump($name)`", "`var_dump($name)`")],
      answer: 1, explanation: t("`e()` بيعمل htmlspecialchars فبيمنع XSS.", "`e()` applies htmlspecialchars, preventing XSS."), difficulty: 'beginner' },
    { q: t("إزاي تعرف إنك في آخر iteration؟", "How do you know you are on the last iteration?"),
      options: [t("`$loop->last`", "`$loop->last`"), t("`$loop->end`", "`$loop->end`"), t("`$last`", "`$last`"), t("`@last`", "`@last`")],
      answer: 0, explanation: t("الـ `$loop` متاح جوه أي `@foreach`/`@forelse`.", "`$loop` is available inside any `@foreach`/`@forelse`."), difficulty: 'beginner' },
    { q: t("form بـ POST ورجع 419 Page Expired. السبب الأرجح؟", "A POST form returns 419 Page Expired. Most likely cause?"),
      options: [t("نسيت `@csrf`", "Missing `@csrf`"), t("نسيت `@method`", "Missing `@method`"), t("الـ route مش موجود", "The route does not exist"), t("الـ view مش متعمله cache", "The view is not cached")],
      answer: 0, explanation: t("419 هو رد الـ CSRF middleware لما الـ token ناقص أو انتهى.", "419 is the CSRF middleware response when the token is missing or expired."), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t("layout ثنائي اللغة", "A bilingual layout"), difficulty: 'beginner',
      requirements: [
        t("layout بيظبط `dir` حسب اللغة ويعرض flash message", "A layout that sets `dir` by locale and shows a flash message"),
        t("صفحة قائمة منتجات بـ `@forelse` وترقيم بـ `$loop->iteration` وبادج \"جديد\" لأول منتج", "A product list page using `@forelse`, numbering via `$loop->iteration`, and a \"new\" badge on the first product"),
        t("سعر المنتج يتعرض بـ `number_format` واسم المنتج escaped", "Show price with `number_format` and an escaped product name"),
      ],
      solution: { lang: 'blade', code: `{{-- layouts/shop.blade.php --}}
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale() === 'ar' ? 'rtl' : 'ltr' }}">
<head><title>@yield('title', 'Shop')</title>@vite('resources/css/app.css')</head>
<body>
  @if (session('status')) <div class="flash">{{ session('status') }}</div> @endif
  @yield('content')
</body>
</html>

{{-- products/index.blade.php --}}
@extends('layouts.shop')
@section('title', __('Products'))
@section('content')
  <ol>
  @forelse ($products as $product)
    <li>
      {{ $loop->iteration }}. {{ $product->name }}
      — {{ number_format($product->price_cents / 100, 2) }} EGP
      @if ($loop->first) <span class="badge">{{ __('New') }}</span> @endif
    </li>
  @empty
    <li>{{ __('No products') }}</li>
  @endforelse
  </ol>
@endsection` },
      explanation: t("الـ layout بيجمع العناصر المشتركة، و `@forelse` بيغطي الحالة الفاضية، و `{{ }}` بيحمي من XSS حتى لو اسم المنتج فيه HTML.", "The layout centralises shared elements, `@forelse` covers the empty case and `{{ }}` protects against XSS even if a name contains HTML."),
    },
  ],
  interview: [
    { q: t("Blade بيأثر على الـ performance؟", "Does Blade hurt performance?"),
      a: t("تقريباً لأ: بيترجم لـ PHP عادي مرة ويتحفظ، وبيعيد الترجمة بس لما الـ source يتعدل (بيقارن الـ timestamps). في production `view:cache` بيترجم الكل مقدماً. البطء الحقيقي بييجي من queries جوه الـ views (N+1) مش من Blade نفسه.",
        "Barely: it compiles to plain PHP once and caches it, recompiling only when the source changes (timestamp comparison). In production `view:cache` precompiles everything. Real slowness comes from queries inside views (N+1), not Blade itself."),
      level: 'junior', kind: 'concept' },
    { q: t("إمتى تستخدم `{!! !!}`؟", "When would you use `{!! !!}`?"),
      a: t("بس لـ HTML موثوق: محتوى اتعمله sanitize عند الحفظ أو الرندر (HTML Purifier)، أو output من helper بيرجع `HtmlString`. أبداً مع input المستخدم الخام. لو محتاج JSON في script استخدم `@json` أو `Js::from`.",
        "Only for trusted HTML: content sanitised on save or render (HTML Purifier), or output from a helper returning an `HtmlString`. Never with raw user input. For JSON inside a script use `@json` or `Js::from`."),
      level: 'junior', kind: 'concept' },
  ],
  related: ['laravel-blade-components', 'laravel-security', 'laravel-routing-basics', 'html'],
  realWorld: [
    t("لوحات تحكم و CMS بـ server-side rendering سريع لـ SEO", "Dashboards and CMSs with fast server-side rendering for SEO"),
    t("قوالب emails بـ Blade (Markdown mailables)", "Email templates in Blade (Markdown mailables)"),
  ],
};

const components: Lesson = {
  id: 'laravel-blade-components',
  title: t("Blade Components والـ Slots", "Blade Components and Slots"),
  summary: t("بناء UI قابل لإعادة الاستخدام: class و anonymous components، الـ props، الـ attribute bag، الـ named slots، والـ layouts كـ components.", "Building reusable UI: class and anonymous components, props, the attribute bag, named slots, and layouts as components."),
  difficulty: 'intermediate',
  minutes: 17,
  group: G,
  prerequisites: ['laravel-blade-templates'],
  objectives: [
    t("تعمل anonymous component و class component وتعرف إمتى كل واحد", "Create anonymous and class components and know when to use each"),
    t("تستخدم `@props` و `$attributes->merge()` صح", "Use `@props` and `$attributes->merge()` correctly"),
    t("تستخدم الـ default slot والـ named slots", "Use the default slot and named slots"),
    t("تبني layout كـ component بدل `@extends`", "Build a layout as a component instead of `@extends`"),
  ],
  sections: [
    sec('why', t("ليه Components؟", "Why components?"), [
      p("لو عندك زرار أو alert أو card بيتكرر في 40 صفحة، الـ `@include` بيشتغل بس مش مريح: مفيش props واضحة، ومش بتعرف تبعت HTML جوه. الـ components بتديك نفس فكرة React/Vue components: `<x-alert type=\"error\">...</x-alert>`.",
        "If a button, alert or card repeats across 40 pages, `@include` works but is clumsy: no explicit props and no clean way to pass inner HTML. Components give you the React/Vue idea: `<x-alert type=\"error\">...</x-alert>`."),
      table(
        [t("النوع", "Type"), t("الملفات", "Files"), t("استخدمه لما", "Use when")],
        ['Anonymous', '`resources/views/components/alert.blade.php`', t("UI بس من غير logic", "Pure UI with no logic")],
        ['Class-based', '`app/View/Components/Alert.php` + view', t("محتاج dependencies أو logic أو data من DB", "You need dependencies, logic or DB data")],
      ),
    ]),
    sec('anonymous', t("Anonymous components والـ Props", "Anonymous components and props"), [
      code('blade', `
        {{-- resources/views/components/alert.blade.php --}}
        @props(['type' => 'info', 'dismissible' => false])

        @php
            $classes = match ($type) {
                'error'   => 'bg-red-50 text-red-800 border-red-300',
                'success' => 'bg-green-50 text-green-800 border-green-300',
                default   => 'bg-blue-50 text-blue-800 border-blue-300',
            };
        @endphp

        <div {{ $attributes->merge(['class' => "border rounded p-4 $classes", 'role' => 'alert']) }}>
            @isset($title) <strong {{ $title->attributes }}>{{ $title }}</strong> @endisset
            {{ $slot }}
            @if ($dismissible) <button type="button" aria-label="Close">×</button> @endif
        </div>
      `, {
        notes: [
          [2, "`@props` بيحدد الـ props والـ defaults؛ أي attribute تاني بيروح لـ `$attributes`.", "`@props` declares props and defaults; any other attribute goes into `$attributes`."],
          [12, "`merge` بيجمع الـ class (append) وبيخلي باقي الـ attributes من الـ caller تكسب.", "`merge` appends classes and lets other caller attributes win."],
          [13, "`$title` named slot اختياري، وليه attributes خاصة بيه.", "`$title` is an optional named slot with its own attributes."],
          [14, "`$slot` = المحتوى اللي بين الـ tags.", "`$slot` = the content between the tags."],
        ],
      }),
      code('blade', `
        <x-alert type="error" class="mb-4" id="login-error" :dismissible="true">
            <x-slot:title class="uppercase">Login failed</x-slot:title>
            Wrong email or password. Attempts left: {{ $remaining }}
        </x-alert>

        <x-alert>Profile saved.</x-alert>
      `, {
        notes: [
          [1, "`:dismissible` بالـ colon يعني PHP expression؛ من غيرها القيمة string.", "`:dismissible` with a colon means a PHP expression; without it the value is a string."],
          [2, "`<x-slot:title>` = named slot.", "`<x-slot:title>` = a named slot."],
        ],
        output: `
          <div class="border rounded p-4 bg-red-50 text-red-800 border-red-300 mb-4" role="alert" id="login-error">
            <strong class="uppercase">Login failed</strong>
            Wrong email or password. Attempts left: 2
            <button type="button" aria-label="Close">×</button>
          </div>
        `,
      }),
      tip("الـ components في folders بتتنادي بالنقطة: `resources/views/components/forms/input.blade.php` → `<x-forms.input />`. ولو فيه `index.blade.php` في folder يبقى `<x-card>` و `<x-card.header>`.",
        "Components in folders use dots: `resources/views/components/forms/input.blade.php` → `<x-forms.input />`. An `index.blade.php` inside a folder gives `<x-card>` plus `<x-card.header>`."),
    ]),
    sec('class', t("Class-based components", "Class-based components"), [
      code('bash', `php artisan make:component RecentPosts`),
      code('php', `
        <?php
        namespace App\\View\\Components;

        use App\\Models\\Post;
        use Illuminate\\Support\\Collection;
        use Illuminate\\View\\Component;
        use Illuminate\\Contracts\\View\\View;

        class RecentPosts extends Component
        {
            public Collection $posts;

            public function __construct(public int $limit = 5, public ?string $category = null)
            {
                $this->posts = Post::query()
                    ->published()
                    ->when($category, fn ($q) => $q->whereRelation('category', 'slug', $category))
                    ->latest()->limit($limit)->get(['id', 'title', 'slug']);
            }

            public function shouldRender(): bool
            {
                return $this->posts->isNotEmpty();
            }

            public function render(): View
            {
                return view('components.recent-posts');
            }
        }
      `, {
        notes: [
          [14, "الـ public properties متاحة تلقائياً في الـ view. الـ constructor args بتيجي من الـ attributes.", "Public properties are available in the view. Constructor args come from attributes."],
          [17, "`when` بيضيف الشرط بس لو `$category` موجود.", "`when` adds the condition only when `$category` is set."],
          [22, "`shouldRender` = false يعني الـ component مش هيطلع خالص.", "`shouldRender` returning false skips rendering entirely."],
        ],
      }),
      code('blade', `
        {{-- usage --}}
        <x-recent-posts :limit="3" category="laravel" />

        {{-- resources/views/components/recent-posts.blade.php --}}
        <ul {{ $attributes->class(['recent-posts']) }}>
            @foreach ($posts as $post)
                <li><a href="{{ route('posts.show', $post) }}">{{ $post->title }}</a></li>
            @endforeach
        </ul>
      `, { notes: [[2, "الـ kebab-case في الـ tag بيتحول لـ camelCase في الـ constructor (`category-slug` → `$categorySlug`).", "kebab-case attributes map to camelCase constructor args (`category-slug` → `$categorySlug`)."]] }),
      warn("الـ class component بيعمل query في الـ constructor — لو اتحط جوه loop هيعمل query لكل iteration. استخدمه في أماكن ثابتة (sidebar) أو ابعتله الـ data جاهزة.",
        "A class component querying in its constructor runs that query per instance — inside a loop that means one query per iteration. Use it in fixed places (a sidebar) or pass data in."),
    ]),
    sec('layout-components', t("الـ Layouts كـ Components", "Layouts as components"), [
      p("الـ starter kits الحديثة بتستخدم الأسلوب ده بدل `@extends`: الـ layout نفسه component والصفحة بتلفه. الميزة: props واضحة و named slots بدل `@section` strings.",
        "Modern starter kits use this instead of `@extends`: the layout itself is a component the page wraps. Advantage: explicit props and named slots instead of `@section` strings."),
      code('blade', `
        {{-- resources/views/components/layouts/app.blade.php --}}
        @props(['title' => config('app.name')])
        <!DOCTYPE html>
        <html lang="{{ app()->getLocale() }}">
        <head>
            <title>{{ $title }}</title>
            @vite(['resources/css/app.css', 'resources/js/app.js'])
        </head>
        <body>
            @isset($header) <header>{{ $header }}</header> @endisset
            <main>{{ $slot }}</main>
        </body>
        </html>

        {{-- resources/views/dashboard.blade.php --}}
        <x-layouts.app title="Dashboard">
            <x-slot:header><h1>Welcome, {{ auth()->user()->name }}</h1></x-slot:header>
            <x-alert type="success">You have {{ $tasks }} tasks today.</x-alert>
        </x-layouts.app>
      `),
      table(
        [t("الجانب", "Aspect"), '@extends / @section', t("Layout component", "Layout component")],
        [t("تمرير data", "Passing data"), t("variables مشتركة ضمنياً", "Implicitly shared variables"), t("props صريحة", "Explicit props")],
        [t("أماكن المحتوى", "Content areas"), t("strings في `@yield('x')`", "Strings in `@yield('x')`"), t("named slots", "Named slots")],
        [t("التداخل", "Nesting"), t("مستوى واحد عادة", "Usually one level"), t("زي أي component", "Like any component")],
        [t("مين بيستخدمه", "Who uses it"), t("مشاريع قديمة", "Older projects"), t("Breeze و الـ starter kits الحديثة", "Breeze and modern starter kits")],
      ),
      mistake("تنسى `{{ $attributes }}` في الـ root element فالـ `class` و `wire:model` و `x-data` اللي المستخدم بيبعتهم بيضيعوا.",
        "Forgetting `{{ $attributes }}` on the root element, so `class`, `wire:model` or `x-data` passed by the caller silently disappear."),
      best("ابدأ بـ anonymous components لكل الـ UI primitives (button, input, card, modal) وخليهم design system صغير للمشروع، واستخدم class components بس لما تحتاج logic.",
        "Start with anonymous components for every UI primitive (button, input, card, modal) as a mini design system, and reach for class components only when you need logic."),
      info("الـ Livewire و Inertia بيبنوا فوق نفس الفكرة: Livewire components بتعيش في Blade و بتعمل re-render من السيرفر، و Inertia بتستبدل Blade بـ React/Vue pages.",
        "Livewire and Inertia build on the same idea: Livewire components live in Blade and re-render from the server, while Inertia replaces Blade with React/Vue pages."),
    ]),
  ],
  quiz: [
    { q: t("`<x-button :disabled=\"$isSaving\">` — الـ colon معناها إيه؟", "In `<x-button :disabled=\"$isSaving\">`, what does the colon mean?"),
      options: [t("القيمة PHP expression", "The value is a PHP expression"), t("named slot", "A named slot"), t("Alpine binding", "An Alpine binding"), t("required prop", "A required prop")],
      answer: 0, explanation: t("من غير colon القيمة بتتبعت كـ string حرفي `$isSaving`.", "Without the colon the value is passed as the literal string `$isSaving`."), difficulty: 'beginner' },
    { q: t("attribute مش متعرف في `@props` بيروح فين؟", "Where does an attribute not declared in `@props` go?"),
      options: [t("بيتجاهل", "Ignored"), t("`$attributes`", "`$attributes`"), t("`$slot`", "`$slot`"), t("Exception", "An exception")],
      answer: 1, explanation: t("وبتطبعه بـ `{{ $attributes }}` أو `merge`.", "You print it with `{{ $attributes }}` or `merge`."), difficulty: 'beginner' },
    { q: t("إمتى تختار class component؟", "When do you choose a class component?"),
      options: [t("دايماً", "Always"), t("لما يكون فيه logic أو dependency injection", "When there is logic or dependency injection"), t("للأزرار", "For buttons"), t("عشان الـ performance", "For performance")],
      answer: 1, explanation: t("الـ constructor بيتعمله resolve من الـ container فتقدر تحقن services.", "The constructor is resolved by the container so you can inject services."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("component لـ input بـ label و error", "An input component with label and error"), difficulty: 'intermediate',
      requirements: [
        t("`<x-forms.input name=\"email\" label=\"Email\" type=\"email\" />`", "`<x-forms.input name=\"email\" label=\"Email\" type=\"email\" />`"),
        t("يعرض `old()` ويعرض رسالة الـ error ويضيف class `is-invalid`", "Shows `old()`, the error message and adds an `is-invalid` class"),
        t("أي attribute إضافي (placeholder, autocomplete) يتطبق على الـ input", "Any extra attribute (placeholder, autocomplete) is applied to the input"),
      ],
      solution: { lang: 'blade', code: `{{-- resources/views/components/forms/input.blade.php --}}
@props(['name', 'label', 'type' => 'text', 'value' => null])

<div class="field">
    <label for="{{ $name }}">{{ $label }}</label>
    <input
        id="{{ $name }}"
        name="{{ $name }}"
        type="{{ $type }}"
        value="{{ old($name, $value) }}"
        {{ $attributes->class(['input', 'is-invalid' => $errors->has($name)]) }}
    >
    @error($name)
        <small class="error">{{ $message }}</small>
    @enderror
</div>

{{-- usage --}}
<x-forms.input name="email" label="Email" type="email" placeholder="you@example.com" autocomplete="email" />` },
      explanation: t("الـ props المعرفة بتتشال من `$attributes`، فالـ placeholder و autocomplete بس اللي بيتطبعوا على الـ input مع الـ classes الشرطية.", "Declared props are removed from `$attributes`, so only placeholder and autocomplete are printed on the input along with conditional classes."),
    },
  ],
  interview: [
    { q: t("إيه الفرق بين `@include` و Blade component؟", "What is the difference between `@include` and a Blade component?"),
      a: t("`@include` بيورث كل الـ variables بتاعة الـ parent ضمنياً ومفيش عقد واضح، ومش بيدعم slots. الـ component ليه scope معزول، props معرفة بـ defaults، attribute bag، و slots — يعني reusable ومستقل زي React component.",
        "`@include` implicitly inherits all parent variables with no explicit contract and no slots. A component has an isolated scope, declared props with defaults, an attribute bag and slots — reusable and self-contained like a React component."),
      level: 'junior', kind: 'concept' },
    { q: t("`$attributes->merge(['class' => 'btn'])` والـ caller بعت `class=\"big\"` و `type=\"submit\"`. الناتج؟", "`$attributes->merge(['class' => 'btn'])` and the caller passes `class=\"big\"` and `type=\"submit\"`. Result?"),
      a: t("`class=\"btn big\" type=\"submit\"` — الـ class بتتجمع، وباقي الـ attributes قيمة الـ caller بتكسب الـ default.", "`class=\"btn big\" type=\"submit\"` — classes are concatenated; for other attributes the caller's value overrides the default."),
      level: 'mid', kind: 'coding' },
  ],
  related: ['laravel-blade-templates', 'react', 'tailwind'],
  realWorld: [
    t("design system داخلي (buttons, modals, tables) لكل صفحات الـ admin", "An internal design system (buttons, modals, tables) for all admin pages"),
    t("Breeze/Livewire starter kits مبنية بالكامل على components", "Breeze/Livewire starter kits built entirely from components"),
  ],
};

const lessons: Lesson[] = [templates, components];
export default lessons;
