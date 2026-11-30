import type { Lesson } from '../../types';
import reactSuspenseErrors from './lessons/suspense-errors';
import reactActionsServerComponents from './lessons/actions-server-components';
import reactTesting from './lessons/testing';

export const lessons: Lesson[] = [reactSuspenseErrors, reactActionsServerComponents, reactTesting];
export default lessons;
