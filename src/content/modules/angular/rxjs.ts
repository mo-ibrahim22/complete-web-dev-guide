import type { Lesson } from '../../types';
import rxjsObservables from './lessons/rxjs-observables';
import rxjsSubjects from './lessons/rxjs-subjects';
import rxjsOperators from './lessons/rxjs-operators';
import rxjsFlattening from './lessons/rxjs-flattening';
import rxjsSubscriptions from './lessons/rxjs-subscriptions';
import rxjsInterop from './lessons/rxjs-interop';
import rxjsCombination from './lessons/rxjs-combination';
import rxjsErrors from './lessons/rxjs-errors';

export const rxjsLessons: Lesson[] = [
  rxjsObservables,
  rxjsSubjects,
  rxjsOperators,
  rxjsFlattening,
  rxjsCombination,
  rxjsErrors,
  rxjsSubscriptions,
  rxjsInterop,
];
