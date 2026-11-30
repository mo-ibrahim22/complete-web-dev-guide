import type { ModuleContent } from '../types';
import choosingDatabase from './db-design/choosing-database';

const mod: ModuleContent = {
  id: 'db-design',
  lessons: [...choosingDatabase],
};
export default mod;
