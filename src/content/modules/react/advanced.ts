import type { Lesson } from '../../types';
import reactSuspenseErrors from './lessons/suspense-errors';
import reactActionsServerComponents from './lessons/actions-server-components';
import reactTesting from './lessons/testing';
import reactArchitecture from './lessons/architecture';

export const lessons: Lesson[] = [reactSuspenseErrors, reactActionsServerComponents, reactTesting, reactArchitecture];
export default lessons;
