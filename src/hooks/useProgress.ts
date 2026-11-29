import { useMemo } from 'react';
import { moduleLessonIds, orderedLessons, stageLessons } from '../content';
import { useApp } from '../store/AppState';

/** Completion helpers derived from the persisted set of completed lesson ids. */
export function useProgress() {
  const { completed } = useApp();
  return useMemo(() => {
    const ratio = (ids: string[]) => (ids.length ? ids.filter((id) => completed.has(id)).length / ids.length : 0);
    const count = (ids: string[]) => ids.filter((id) => completed.has(id)).length;
    const allIds = orderedLessons.map((r) => r.lesson.id);
    return {
      overall: ratio(allIds),
      overallCount: count(allIds),
      module: (id: string) => ratio(moduleLessonIds(id)),
      moduleCount: (id: string) => count(moduleLessonIds(id)),
      stage: (id: string) => ratio(stageLessons(id).map((r) => r.lesson.id)),
      /** First not-completed lesson in recommended order. */
      nextUp: orderedLessons.find((r) => !completed.has(r.lesson.id)),
    };
  }, [completed]);
}
