import type { ModuleContent } from '../types';
import serversLinux from './infra/servers-linux';
import nginxReverseProxy from './infra/nginx-reverse-proxy';
import docker from './infra/docker';
import dockerCompose from './infra/docker-compose';

const mod: ModuleContent = {
  id: 'infra',
  lessons: [serversLinux, nginxReverseProxy, docker, dockerCompose].flat(),
};
export default mod;
