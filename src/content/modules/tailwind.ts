import type { ModuleContent } from '../types';
import { lessons as basics } from './tailwind/basics';
import { lessons as advanced } from './tailwind/advanced';

const mod: ModuleContent = {
  id: 'tailwind',
  lessons: [...basics, ...advanced],
};
export default mod;
