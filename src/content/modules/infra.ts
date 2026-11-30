import type { ModuleContent } from '../types';
import serversLinux from './infra/servers-linux';
import nginxReverseProxy from './infra/nginx-reverse-proxy';
import docker from './infra/docker';

const mod: ModuleContent = {
  id: 'infra',
  lessons: [serversLinux, nginxReverseProxy, docker].flat(),
};
export default mod;
