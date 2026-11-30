import type { ModuleContent } from '../types';
import scaling from './scalability/scaling';
import loadBalancing from './scalability/load-balancing';
import databaseScaling from './scalability/database-scaling';
import apiGateway from './scalability/api-gateway';
import rateLimiting from './scalability/rate-limiting';
import idempotency from './scalability/idempotency';
import webhooks from './scalability/webhooks';

const mod: ModuleContent = {
  id: 'scalability',
  lessons: [scaling, loadBalancing, databaseScaling, apiGateway, rateLimiting, idempotency, webhooks],
};
export default mod;
