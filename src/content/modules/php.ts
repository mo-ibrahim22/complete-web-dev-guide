import type { ModuleContent } from '../types';
import basics from './php/basics';
import advanced from './php/advanced';
import database from './php/database';

const mod: ModuleContent = {
  id: 'php',
  lessons: [...basics, ...advanced, ...database],
};
export default mod;
