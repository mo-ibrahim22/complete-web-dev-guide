import type { ModuleContent } from '../types';
import basics from './php/basics';
import advanced from './php/advanced';
import io from './php/io';
import database from './php/database';

const mod: ModuleContent = {
  id: 'php',
  lessons: [...basics, ...advanced, ...io, ...database],
};
export default mod;
