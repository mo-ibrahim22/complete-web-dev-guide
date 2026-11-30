import type { ModuleContent } from '../types';
import serversLinux from './infra/servers-linux';
import platform from './infra/platform';
import operations from './infra/operations';

const mod: ModuleContent = {
  id: 'infra',
  lessons: [serversLinux, platform, operations].flat(),
};
export default mod;
