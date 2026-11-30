import { lessons as architecture } from './fe-arch/architecture';
import { lessons as systems } from './fe-arch/systems';
import { lessons as performance } from './fe-arch/performance';
import type { ModuleContent } from '../types';

const mod: ModuleContent = {
  id: 'fe-arch',
  lessons: [...architecture, ...systems, ...performance],
};
export default mod;
