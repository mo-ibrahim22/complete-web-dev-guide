import type { ModuleContent } from '../types';
import scaling from './scalability/scaling';
import loadBalancing from './scalability/load-balancing';
import databaseScaling from './scalability/database-scaling';
import apiGateway from './scalability/api-gateway';

const mod: ModuleContent = {
  id: 'scalability',
  lessons: [scaling, loadBalancing, databaseScaling, apiGateway],
};
export default mod;
