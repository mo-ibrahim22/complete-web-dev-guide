import type { Lesson } from '../../types';
import templateForms from './lessons/template-forms';
import reactiveForms from './lessons/reactive-forms';
import customDirectivesPipes from './lessons/custom-directives-pipes';
import dynamicComponents from './lessons/dynamic-components';

export const formsUiLessons: Lesson[] = [
  templateForms,
  reactiveForms,
  customDirectivesPipes,
  dynamicComponents,
];
