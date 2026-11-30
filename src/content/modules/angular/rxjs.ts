import type { Lesson } from '../../types';
import rxjsObservables from './lessons/rxjs-observables';
import rxjsSubjects from './lessons/rxjs-subjects';
import rxjsOperators from './lessons/rxjs-operators';
import rxjsFlattening from './lessons/rxjs-flattening';
// PENDING (not written yet): ./lessons/rxjs-subscriptions
// PENDING (not written yet): ./lessons/rxjs-interop
import rxjsCombination from './lessons/rxjs-combination';

export const rxjsLessons: Lesson[] = [
  rxjsObservables,
  rxjsSubjects,
  rxjsOperators,
  rxjsFlattening,
  rxjsCombination,
];
