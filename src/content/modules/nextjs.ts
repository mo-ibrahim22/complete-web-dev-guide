import { lessons as basics } from './nextjs/basics';
import { lessons as rendering } from './nextjs/rendering';
import { lessons as production } from './nextjs/production';
import type { ModuleContent } from '../types';

const mod: ModuleContent = {
  id: 'nextjs',
  lessons: [...basics, ...rendering, ...production],
};
export default mod;
