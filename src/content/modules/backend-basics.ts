import { lessons as foundations } from './backend-basics/foundations';
import { lessons as layers } from './backend-basics/layers';
import type { ModuleContent } from '../types';

const mod: ModuleContent = {
  id: 'backend-basics',
  lessons: [...foundations, ...layers],
};
export default mod;
