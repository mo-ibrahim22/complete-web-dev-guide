import type { Lesson } from '../../types';
import reactSuspenseErrors from './lessons/suspense-errors';
import reactActionsServerComponents from './lessons/actions-server-components';

export const lessons: Lesson[] = [reactSuspenseErrors, reactActionsServerComponents];
export default lessons;
