import type { ModuleContent } from '../types';
import platform from './infra/platform';
import operations from './infra/operations';

const mod: ModuleContent = {
  id: 'infra',
  lessons: [...platform, ...operations],
};
export default mod;
