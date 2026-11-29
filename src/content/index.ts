/**
 * Content registry. Module files are discovered automatically, so adding a lesson
 * or a module never requires touching UI code.
 */
import { modules, stages } from './curriculum';
import type { Lesson, ModuleContent, ModuleMeta, Stage } from './types';

const loaders = import.meta.glob<{ default: ModuleContent }>('./modules/*.ts');

const contentById = new Map<string, ModuleContent>();

export interface LessonRef {
  lesson: Lesson;
  module: ModuleMeta;
  stage: Stage;
  /** Position in the global recommended order. */
  index: number;
}

export { modules, stages };

export const moduleById = new Map(modules.map((m) => [m.id, m]));
export const stageById = new Map(stages.map((s) => [s.id, s]));

/** Lessons of a module in authoring order. */
export function lessonsOf(moduleId: string): Lesson[] {
  return contentById.get(moduleId)?.lessons ?? [];
}

/** Every lesson in the recommended learning order. */
export const orderedLessons: LessonRef[] = [];
export const lessonById = new Map<string, LessonRef>();

/**
 * Loads every module file in parallel. Modules load independently so a single
 * broken content file never takes the whole site down (it is logged and skipped).
 */
export async function loadContent(): Promise<void> {
  const results = await Promise.allSettled(Object.entries(loaders).map(async ([path, load]) => [path, await load()] as const));
  for (const r of results) {
    if (r.status === 'fulfilled') {
      const mod = r.value[1].default;
      if (mod?.id) contentById.set(mod.id, mod);
    } else console.error('[content] failed to load a module:', r.reason);
  }
  orderedLessons.length = 0;
  lessonById.clear();
  for (const stage of stages)
    for (const moduleId of stage.moduleIds) {
      const module = moduleById.get(moduleId)!;
      for (const lesson of lessonsOf(moduleId)) {
        const ref = { lesson, module, stage, index: orderedLessons.length };
        orderedLessons.push(ref);
        if (!lessonById.has(lesson.id)) lessonById.set(lesson.id, ref);
      }
    }
  totals.lessons = orderedLessons.length;
  totals.minutes = orderedLessons.reduce((s, r) => s + r.lesson.minutes, 0);
  totals.quizzes = orderedLessons.reduce((s, r) => s + (r.lesson.quiz?.length ?? 0), 0);
  totals.exercises = orderedLessons.reduce((s, r) => s + (r.lesson.exercises?.length ?? 0), 0);
  totals.interview = orderedLessons.reduce((s, r) => s + (r.lesson.interview?.length ?? 0), 0);
}

export function neighbours(lessonId: string): { prev?: LessonRef; next?: LessonRef } {
  const ref = lessonById.get(lessonId);
  if (!ref) return {};
  return { prev: orderedLessons[ref.index - 1], next: orderedLessons[ref.index + 1] };
}

export function stageLessons(stageId: string): LessonRef[] {
  return orderedLessons.filter((r) => r.stage.id === stageId);
}

export function moduleLessonIds(moduleId: string): string[] {
  return lessonsOf(moduleId).map((l) => l.id);
}

/** Resolve an id used in prerequisites/related/links: lesson id first, then module id. */
export type Resolved =
  | { kind: 'lesson'; ref: LessonRef; path: string }
  | { kind: 'module'; module: ModuleMeta; path: string };

export function resolveRef(id: string): Resolved | undefined {
  const lesson = lessonById.get(id);
  if (lesson) return { kind: 'lesson', ref: lesson, path: `/lesson/${id}` };
  const module = moduleById.get(id);
  if (module) return { kind: 'module', module, path: `/module/${id}` };
  return undefined;
}

/** Group a module's lessons by their optional subcategory, preserving order. */
export function groupedLessons(moduleId: string) {
  const groups: { key: string; group?: Lesson['group']; lessons: Lesson[] }[] = [];
  for (const lesson of lessonsOf(moduleId)) {
    const key = lesson.group?.en ?? '';
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.lessons.push(lesson);
    else groups.push({ key, group: lesson.group, lessons: [lesson] });
  }
  return groups;
}

export const totals = { lessons: 0, minutes: 0, quizzes: 0, exercises: 0, interview: 0 };
