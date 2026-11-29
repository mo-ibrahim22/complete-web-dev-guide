import type { Lesson } from '../../types';
import intro from './lessons/intro';
import componentsTemplates from './lessons/components-templates';
import directivesPipes from './lessons/directives-pipes';
import servicesDi from './lessons/services-di';
import lifecycleHooks from './lessons/lifecycle-hooks';
import componentCommunication from './lessons/component-communication';

export const fundamentalsLessons: Lesson[] = [
  intro,
  componentsTemplates,
  directivesPipes,
  servicesDi,
  lifecycleHooks,
  componentCommunication,
];
