import type { ModuleContent } from '../types';
import basics from './php/basics';
import advanced from './php/advanced';
import io from './php/io';
import composer from './php/composer';
import database from './php/database';

const mod: ModuleContent = {
  id: 'php',
  lessons: [...basics, ...advanced, ...io, ...composer, ...database],
};
export default mod;
