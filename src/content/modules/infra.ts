import type { ModuleContent } from '../types';
import serversLinux from './infra/servers-linux';
import nginxReverseProxy from './infra/nginx-reverse-proxy';

const mod: ModuleContent = {
  id: 'infra',
  lessons: [serversLinux, nginxReverseProxy].flat(),
};
export default mod;
