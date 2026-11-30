import type { ModuleContent } from '../types';
import { cssBasicsLessons } from './css/basics';
import { cssBoxLessons } from './css/box';
import { cssLayoutLessons } from './css/layout';
import { cssAdvancedLessons } from './css/advanced';
import { cssArchitectureLessons } from './css/architecture';

const mod: ModuleContent = {
  id: 'css',
  lessons: [...cssBasicsLessons, ...cssBoxLessons, ...cssLayoutLessons, ...cssAdvancedLessons, ...cssArchitectureLessons],
};
export default mod;
