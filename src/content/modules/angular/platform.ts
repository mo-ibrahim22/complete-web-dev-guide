import type { Lesson } from '../../types';
import stateManagement from './lessons/state-management';
// PENDING (not written yet): ./lessons/ssr
// PENDING (not written yet): ./lessons/performance
// PENDING (not written yet): ./lessons/i18n
// PENDING (not written yet): ./lessons/testing
// PENDING (not written yet): ./lessons/architecture

export const platformLessons: Lesson[] = [
  stateManagement,
];
