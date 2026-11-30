import type { ModuleContent } from '../types';
import serversLinux from './infra/servers-linux';
import nginxReverseProxy from './infra/nginx-reverse-proxy';
import docker from './infra/docker';
import dockerCompose from './infra/docker-compose';
import kubernetes from './infra/kubernetes';
import cicd from './infra/cicd';
import observability from './infra/observability';
import deployNode from './infra/deploy-node';
import deployPhpLaravel from './infra/deploy-php-laravel';

const mod: ModuleContent = {
  id: 'infra',
  lessons: [serversLinux, nginxReverseProxy, docker, dockerCompose, kubernetes, cicd, observability, deployNode, deployPhpLaravel].flat(),
};
export default mod;
