import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bug, CodeXml, FilePlus2, FileText, Info, Languages, Lightbulb, ListChecks, PenLine, Route } from 'lucide-react';
import { modules, stages, totals } from '../content';
import type { Localized } from '../content/types';
import { useT } from '../i18n/useT';
import { ui } from '../i18n/ui';

const REPO_URL = 'https://github.com/mo-ibrahim22/complete-web-dev-guide';
const LINKEDIN_URL = 'https://www.linkedin.com/in/mo-ibrahim22/';
const GITHUB_URL = 'https://github.com/mo-ibrahim22';
const CV_URL = 'https://drive.google.com/drive/folders/1g-ZT3153Q3L0K5iYRhb48_5YnGUNFTGL';
// Served from public/; BASE_URL keeps it working under the GitHub Pages sub-path.
const PHOTO_URL = `${import.meta.env.BASE_URL}creator.jpg`;

const text = {
  lead: {
    ar: 'مسار تعليمي مجاني ومنظّم بياخدك من إزاي الويب شغال لحد الـ Frontend والـ Backend وقواعد البيانات والـ System Design والتحضير للإنترفيو — في مكان واحد، بترتيب واضح، بالإنجليزي وبالمصري.',
    en: 'A free, structured learning path that takes you from how the web works to frontend, backend, databases, system design and interview preparation — in one place, in a clear order, in English and Egyptian Arabic.',
  },
  audience: {
    ar: 'معمول للي لسه بيبدأ من الصفر، وكمان للمطوّر اللي عايز يسد الثغرات ويوصل لمستوى احترافي.',
    en: "It's built for complete beginners and for developers who want to fill the gaps and reach a professional level.",
  },
  explore: { ar: 'شوف مسار التعلم', en: 'Explore the learning path' },

  howTitle: { ar: 'الدليل بيعلّم إزاي', en: 'How the guide teaches' },
  howIntro: {
    ar: 'الـ tutorials المتفرّقة بتخلّي صعب تعرف تذاكر إيه بعد كده. عشان كده الدليل مبني على كام فكرة بسيطة:',
    en: 'Scattered tutorials make it hard to know what to learn next. The guide is built around a few simple ideas:',
  },
  pathTitle: { ar: 'مسار واضح ومترتّب', en: 'A clear, ordered path' },
  pathBody: {
    ar: 'سبع مراحل، كل مرحلة بتبني على اللي قبلها. وكل درس بيقولك محتاج تكون عارف إيه قبله، فدايمًا عارف انت فين.',
    en: 'Seven stages, each building on the one before. Every lesson lists what to know first, so you always know where you are.',
  },
  doTitle: { ar: 'اتعلّم بالتطبيق', en: 'Learn by doing' },
  doBody: {
    ar: 'أمثلة كود عملية مشروحة سطر بسطر، playgrounds حيّة لـ HTML و CSS و JavaScript، وتمارين حلولها مستخبية لحد ما تحتاجها.',
    en: 'Practical code examples explained line by line, live HTML, CSS and JavaScript playgrounds, and exercises with hidden solutions.',
  },
  checkTitle: { ar: 'اتأكد إنك فهمت', en: 'Check your understanding' },
  checkBody: {
    ar: 'Quizzes وتمارين على طول الدروس، أسئلة إنترفيو من المبتدئ للمتقدم، ووضع Mock Interview تتمرّن فيه على الإجابة.',
    en: 'Quizzes and exercises throughout, interview questions from beginner to advanced, and a mock interview mode to practise answering.',
  },
  langTitle: { ar: 'بالإنجليزي وبالمصري', en: 'English and Egyptian Arabic' },
  langBody: {
    ar: 'كل درس باللغتين، والمصطلحات التقنية بتفضل بالإنجليزي زي ما بنستخدمها في الشغل. وتقدر تغيّر اللغة في أي وقت من غير ما تسيب الدرس.',
    en: "Every lesson in both languages, with technical terms kept in English the way they're used at work. Switch at any time without leaving the lesson.",
  },

  learnTitle: { ar: 'هتتعلّم إيه', en: "What you'll learn" },
  learnIntro: { ar: 'من الأساسيات لحد الـ System Design والتحضير للإنترفيو.', en: 'From the fundamentals to system design and interview preparation.' },

  creatorTitle: { ar: 'صاحب المشروع', en: 'Meet the creator' },
  creatorName: { ar: 'محمد إبراهيم', en: 'Muhammad Ibrahim' },
  creatorRole: { ar: 'Frontend Software Engineer · Areeb Technology', en: 'Frontend Software Engineer · Areeb Technology' },
  creatorBio: {
    ar: 'تخصّص في Angular و TypeScript و RxJS، مع خبرة عملية في Areeb على منصة استثمار FinTech، و marketplace للمشتريات B2B، وأدوات داخلية — من بناء reusable components والـ internationalization بالعربي والإنجليزي، لحد تحسين الأداء والـ server-side rendering. بالإضافة لدور الـ Squad Lead في التنسيق بين فرق الـ web والـ mobile على الـ business requirements، مع خبرة في React و Node.js و Express و MongoDB.',
    en: 'Specializes in Angular, TypeScript and RxJS, with production work at Areeb across a FinTech investment platform, a B2B procurement marketplace and internal tools — from reusable component patterns and Arabic/English internationalization to performance optimization and server-side rendering. Also acts as squad lead, aligning web and mobile teams on business requirements, with additional experience in React, Node.js, Express and MongoDB.',
  },
  creatorGuide: {
    ar: 'فكرة الدليل جت من ملاحظة بسيطة: تعلّم الـ Web Development غالبًا معناه تجميع tutorials متفرّقة من غير ترتيب واضح. عشان كده الدليل بيجمع كل ده في مسار واحد منظّم وباللغتين — عشان اللي بيتكلم عربي يذاكر باللغة اللي بيفكّر بيها — وبيتحسّن باستمرار بدروس جديدة وتصحيحات.',
    en: 'The guide grew out of a simple observation: learning web development usually means piecing together scattered tutorials with no clear order. It brings everything into one structured, bilingual path — so Arabic speakers can study in the language they think in — and keeps improving with new lessons and corrections.',
  },
  creatorPhotoAlt: { ar: 'صورة محمد إبراهيم', en: 'Photo of Muhammad Ibrahim' },
  cv: { ar: 'السيرة الذاتية', en: 'CV' },
  newTab: { ar: '(بيفتح في تبويب جديد)', en: '(opens in a new tab)' },

  contribTitle: { ar: 'ساعد في تطوير الدليل', en: 'Help improve the guide' },
  contribIntro: {
    ar: 'الدليل مفتوح للمساهمات وبيتحسّن باستمرار. سواء لقيت غلطة أو عايز تكتب درس كامل، مساعدتك مُرحَّب بيها.',
    en: "The guide is open to contributions and keeps improving. Whether you've spotted a mistake or want to write a whole lesson, your help is welcome.",
  },
  wayAdd: { ar: 'تضيف دروس أو مواضيع جديدة', en: 'Add new lessons or topics' },
  wayFix: { ar: 'تصلّح الغلطات', en: 'Correct mistakes' },
  wayImprove: { ar: 'تحسّن الشرح والأمثلة', en: 'Improve explanations and examples' },
  wayIdea: { ar: 'تقترح features جديدة', en: 'Suggest new features' },
  contribHow: { ar: 'افتح issue أو pull request على GitHub.', en: 'Open an issue or a pull request on GitHub.' },
  contribCta: { ar: 'ساهم على GitHub', en: 'Contribute on GitHub' },
} satisfies Record<string, Localized>;

function LinkedInMark() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

/** External button: icon + label, opens in a new tab. `primary` = accent tint, `solid` = filled accent. */
function ExternalButton({ href, icon, label, newTab, primary = false, solid = false, iconHover = '' }: { href: string; icon: ReactNode; label: string; newTab: string; primary?: boolean; solid?: boolean; iconHover?: string }) {
  const base = 'group inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors sm:h-9';
  const tone = solid
    ? 'border-transparent bg-accent font-semibold text-accent-fg hover:opacity-90'
    : primary
      ? 'border-transparent bg-accent-soft text-accent-text hover:bg-accent hover:text-accent-fg'
      : 'border-line bg-sunk text-muted hover:border-line-strong hover:text-fg';
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${base} ${tone}`}>
      <span className={`shrink-0 transition-colors ${iconHover}`}>{icon}</span>
      {label}
      <span className="sr-only"> {newTab}</span>
    </a>
  );
}

function SectionHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <>
      <h2 className="text-2xl font-bold">{title}</h2>
      {intro && <p className="mt-2 max-w-3xl text-muted">{intro}</p>}
    </>
  );
}

export function AboutPage() {
  const { tr, L, num, lang } = useT();
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  useEffect(() => {
    document.title = `${L(ui.about)} · ${L(ui.appShort)}`;
  }, [L]);

  const stats: [number, string][] = [
    [totals.lessons, tr('lessons')],
    [modules.length, tr('modules')],
    [totals.quizzes, tr('quizQuestions')],
    [totals.interview, tr('interviewLabel')],
  ];
  const principles: [ReactNode, Localized, Localized][] = [
    [<Route size={18} />, text.pathTitle, text.pathBody],
    [<CodeXml size={18} />, text.doTitle, text.doBody],
    [<ListChecks size={18} />, text.checkTitle, text.checkBody],
    [<Languages size={18} />, text.langTitle, text.langBody],
  ];
  const ways: [ReactNode, Localized][] = [
    [<FilePlus2 size={16} />, text.wayAdd],
    [<Bug size={16} />, text.wayFix],
    [<PenLine size={16} />, text.wayImprove],
    [<Lightbulb size={16} />, text.wayIdea],
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-10">
      {/* Intro — same hero treatment as the home page */}
      <section className="rounded-2xl border border-line bg-gradient-to-br from-accent-soft via-elev to-elev p-6 sm:p-10">
        <div className="flex items-center gap-2 text-sm font-semibold text-accent-text">
          <Info size={15} /> {tr('about')}
        </div>
        <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{tr('appName')}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted">{L(text.lead)}</p>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted">{L(text.audience)}</p>
        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([n, label]) => (
            <div key={label} className="rounded-xl border border-line bg-elev/70 px-4 py-3">
              <dt className="text-xs text-subtle">{label}</dt>
              <dd className="text-2xl font-bold">{num(n)}</dd>
            </div>
          ))}
        </dl>
        <Link to="/" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg hover:opacity-90">
          {L(text.explore)} <Arrow size={16} />
        </Link>
      </section>

      {/* Learning philosophy */}
      <section className="mt-14">
        <SectionHeading title={L(text.howTitle)} intro={L(text.howIntro)} />
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {principles.map(([icon, title, body]) => (
            <div key={title.en} className="rounded-xl border border-line bg-elev p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">{icon}</span>
                <h3 className="font-semibold">{L(title)}</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">{L(body)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Learning areas — straight from the curriculum data */}
      <section className="mt-14">
        <SectionHeading title={L(text.learnTitle)} intro={L(text.learnIntro)} />
        <ol className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {stages.map((s) => (
            <li key={s.id}>
              <Link to={`/module/${s.moduleIds[0]}`} className="group flex items-center gap-3 rounded-lg border border-line bg-elev px-3 py-3 transition-colors hover:border-line-strong">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-xs text-accent-text">{num(s.number)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{L(s.title)}</span>
                  <span className="block text-xs text-subtle">
                    {num(s.moduleIds.length)} {tr('modules')}
                  </span>
                </span>
                <Arrow size={16} className="shrink-0 text-subtle transition-colors group-hover:text-fg" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Creator */}
      <section className="mt-14">
        <SectionHeading title={L(text.creatorTitle)} />
        <div className="mt-6 rounded-xl border border-line bg-elev p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <img
              src={PHOTO_URL}
              alt={L(text.creatorPhotoAlt)}
              width={80}
              height={80}
              loading="lazy"
              decoding="async"
              className="h-16 w-16 shrink-0 rounded-full border border-line object-cover sm:h-20 sm:w-20"
            />
            <div className="min-w-0">
              <div className="text-lg font-semibold">{L(text.creatorName)}</div>
              <div className="text-sm text-subtle">{L(text.creatorRole)}</div>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">{L(text.creatorBio)}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{L(text.creatorGuide)}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <ExternalButton href={CV_URL} icon={<FileText size={15} />} label={L(text.cv)} newTab={L(text.newTab)} primary />
            <ExternalButton href={LINKEDIN_URL} icon={<LinkedInMark />} label="LinkedIn" newTab={L(text.newTab)} iconHover="group-hover:text-[#0A66C2] dark:group-hover:text-[#70B5F9]" />
            <ExternalButton href={GITHUB_URL} icon={<GitHubMark />} label="GitHub" newTab={L(text.newTab)} iconHover="group-hover:text-fg" />
          </div>
        </div>
      </section>

      {/* Contributions */}
      <section className="mt-14 rounded-2xl border border-line bg-accent-soft/40 p-6 sm:p-8">
        <SectionHeading title={L(text.contribTitle)} intro={L(text.contribIntro)} />
        <ul className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ways.map(([icon, label]) => (
            <li key={label.en} className="flex items-center gap-3 rounded-lg border border-line bg-elev px-3 py-2.5 text-sm">
              <span className="shrink-0 text-accent-text">{icon}</span>
              {L(label)}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          <ExternalButton href={REPO_URL} icon={<GitHubMark />} label={L(text.contribCta)} newTab={L(text.newTab)} solid />
          <span className="text-sm text-muted">{L(text.contribHow)}</span>
        </div>
      </section>
    </div>
  );
}
