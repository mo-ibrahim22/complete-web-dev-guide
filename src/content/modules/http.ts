import { lessons as transport } from './http/transport';
import { lessons as application } from './http/application';
import { lessons as webPlatform } from './http/web-platform';
import { lessons as realtime } from './http/realtime';
import type { ModuleContent } from '../types';

const mod: ModuleContent = {
  id: 'http',
  lessons: [...transport, ...application, ...webPlatform, ...realtime],
};
export default mod;
