import { lessons as architecture } from './fe-arch/architecture';
import { lessons as performance } from './fe-arch/performance';
import type { ModuleContent } from '../types';

const mod: ModuleContent = {
  id: 'fe-arch',
  lessons: [...architecture, ...performance],
};
export default mod;
