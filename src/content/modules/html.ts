import type { ModuleContent } from '../types';
import { htmlBasicsLessons } from './html/basics';
import { htmlMediaLessons } from './html/media';
import { htmlFormsLessons } from './html/forms';
import { htmlAdvancedLessons } from './html/advanced';

const mod: ModuleContent = {
  id: 'html',
  lessons: [...htmlBasicsLessons, ...htmlMediaLessons, ...htmlFormsLessons, ...htmlAdvancedLessons],
};
export default mod;
