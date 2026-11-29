import type { ModuleContent } from '../types';
import { basicsLessons } from './web/basics';
import { httpLessons } from './web/http';
import { browserLessons } from './web/browser';

const mod: ModuleContent = {
  id: 'web',
  lessons: [...basicsLessons, ...httpLessons, ...browserLessons],
};
export default mod;
