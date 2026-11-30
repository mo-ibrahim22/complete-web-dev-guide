import type { Lesson } from '../../types';
import stateManagement from './lessons/state-management';
import ssr from './lessons/ssr';
import performance from './lessons/performance';
import i18n from './lessons/i18n';
import testing from './lessons/testing';
import architecture from './lessons/architecture';

export const platformLessons: Lesson[] = [
  stateManagement,
  ssr,
  performance,
  i18n,
  testing,
  architecture,
];
