import type { ModuleContent } from '../types';
import { lessons as fundamentals } from './react/fundamentals';
import { lessons as hooks } from './react/hooks';
import { lessons as rendering } from './react/rendering';
import { lessons as data } from './react/data';
import { lessons as advanced } from './react/advanced';

const mod: ModuleContent = {
  id: 'react',
  lessons: [...fundamentals, ...hooks, ...rendering, ...data, ...advanced],
};
export default mod;
