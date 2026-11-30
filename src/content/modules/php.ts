import type { ModuleContent } from '../types';
import basics from './php/basics';
import advanced from './php/advanced';
import io from './php/io';
import composer from './php/composer';
import database from './php/database';
import dbPatterns from './php/db-patterns';
import security from './php/security';
import runtime from './php/runtime';
import restApi from './php/rest-api';

const mod: ModuleContent = {
  id: 'php',
  lessons: [...basics, ...advanced, ...io, ...composer, ...database, ...dbPatterns, ...security, ...runtime, ...restApi],
};
export default mod;
