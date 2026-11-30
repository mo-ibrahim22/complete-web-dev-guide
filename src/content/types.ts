/**
 * Content model for the Complete Web Development Guide.
 *
 * Educational content lives in `src/content/modules/<module-id>.ts` and is
 * completely separate from UI components. Every human-readable string is a
 * `Localized` value with an Egyptian Arabic (`ar`) and an English (`en`) version.
 * Code, identifiers and diagrams source are shared between languages.
 */

export type Lang = 'ar' | 'en';

/** A string available in both languages. */
export interface Localized {
  ar: string;
  en: string;
}

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

/** Interview-question seniority level. */
export type InterviewLevel = 'beginner' | 'junior' | 'mid' | 'advanced';

export type InterviewKind = 'concept' | 'coding' | 'debugging' | 'scenario' | 'system-design';

export type CodeLang =
  | 'html' | 'css' | 'scss' | 'javascript' | 'typescript' | 'jsx' | 'tsx' | 'json'
  | 'bash' | 'php' | 'sql' | 'python' | 'yaml' | 'dockerfile' | 'nginx' | 'http'
  | 'ini' | 'xml' | 'graphql' | 'text' | 'blade' | 'mongodb' | 'diff';

export interface CodeNote {
  /** 1-based line number (or range "3-5") in the snippet this note explains. */
  line: string;
  text: Localized;
}

export type Block =
  /** Paragraph. Supports inline `code`, **bold**, *italic*, and [[lesson-or-module-id]] / [[id|label]] links. */
  | { type: 'p'; text: Localized }
  /** Sub-heading inside a section (h3). */
  | { type: 'h'; text: Localized }
  /** Bullet (or numbered) list. */
  | { type: 'list'; items: Localized[]; ordered?: boolean }
  | {
      type: 'code';
      lang: CodeLang;
      code: string;
      title?: Localized;
      /** Line-by-line explanation of important lines. */
      notes?: CodeNote[];
      /** Expected output (console output, rendered result, HTTP response…). */
      output?: string;
    }
  /** Mermaid diagram. Use a Localized source when labels must be translated. */
  | { type: 'diagram'; source: string | Localized; caption?: Localized }
  /** Comparison table. A cell can be a plain string (same in both languages) or Localized. */
  | { type: 'table'; head: (string | Localized)[]; rows: (string | Localized)[][] }
  | { type: 'callout'; kind: 'tip' | 'info' | 'warning' | 'mistake' | 'best' | 'version'; text: Localized; title?: Localized }
  /** Live, editable HTML/CSS/JS playground rendered in a sandboxed iframe. */
  | { type: 'playground'; html?: string; css?: string; js?: string; title?: Localized };

export interface Section {
  /** Unique within the lesson, kebab-case. Used for the table of contents and deep links. */
  id: string;
  title: Localized;
  blocks: Block[];
}

export interface QuizQuestion {
  q: Localized;
  /** A plain string is allowed for language-neutral options such as `O(n)` or code. */
  options: (string | Localized)[];
  /** Index into `options`. */
  answer: number;
  explanation: Localized;
  difficulty: Difficulty;
}

export interface Exercise {
  title: Localized;
  difficulty: Difficulty;
  requirements: Localized[];
  hints?: Localized[];
  expected?: Localized;
  solution: { lang: CodeLang; code: string };
  explanation: Localized;
}

export interface InterviewQuestion {
  q: Localized;
  /** Answer text (supports the same inline formatting as paragraphs). */
  a: Localized;
  level: InterviewLevel;
  kind?: InterviewKind;
  code?: { lang: CodeLang; code: string };
  followUps?: Localized[];
  mistakes?: Localized[];
}

export interface Lesson {
  /** Globally unique kebab-case id, prefixed by the module id, e.g. `html-forms`. */
  id: string;
  title: Localized;
  /** One-sentence summary shown in cards and search results. */
  summary: Localized;
  difficulty: Difficulty;
  /** Estimated reading time in minutes. */
  minutes: number;
  /** Optional subcategory inside the module (e.g. "RxJS", "Eloquent ORM"). */
  group?: Localized;
  /** Lesson ids or module ids that should be learned first. */
  prerequisites?: string[];
  objectives: Localized[];
  sections: Section[];
  quiz?: QuizQuestion[];
  exercises?: Exercise[];
  interview?: InterviewQuestion[];
  /** Lesson ids or module ids. */
  related?: string[];
  /** Where this concept is used in real projects. */
  realWorld?: Localized[];
}

/** What a module file under `src/content/modules/` default-exports. */
export interface ModuleContent {
  /** Must match an id declared in `curriculum.ts`. */
  id: string;
  lessons: Lesson[];
}

export interface ModuleMeta {
  id: string;
  number: number;
  stageId: string;
  title: Localized;
  description: Localized;
  /** lucide-react icon name used in the sidebar. */
  icon: string;
  /** Module ids that should be completed first. */
  prerequisites: string[];
  /** How this module builds on previous ones. */
  connections: Localized;
}

export interface Stage {
  id: string;
  number: number;
  title: Localized;
  objective: Localized;
  prerequisites: Localized[];
  checklist: Localized[];
  finalProject: Localized;
  moduleIds: string[];
}
