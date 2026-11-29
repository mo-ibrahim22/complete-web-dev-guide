import { lessons as transport } from './http/transport';
import { lessons as application } from './http/application';
import type { ModuleContent } from '../types';

const mod: ModuleContent = {
  id: 'http',
  lessons: [...transport, ...application],
};
export default mod;
