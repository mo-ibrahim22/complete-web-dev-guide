import type { ModuleContent } from '../types';
import intro from './testing/intro';
import unitVitest from './testing/unit-vitest';

const mod: ModuleContent = {
  id: 'testing',
  lessons: [intro, unitVitest],
};
export default mod;
