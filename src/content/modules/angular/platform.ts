import type { Lesson } from '../../types';
import stateManagement from './lessons/state-management';
import ssr from './lessons/ssr';
import performance from './lessons/performance';
// PENDING (not written yet): ./lessons/i18n
// PENDING (not written yet): ./lessons/testing
// PENDING (not written yet): ./lessons/architecture

export const platformLessons: Lesson[] = [
  stateManagement,
  ssr,
  performance,
];
