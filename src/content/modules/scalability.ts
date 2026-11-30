import type { ModuleContent } from '../types';
import scaling from './scalability/scaling';
import loadBalancing from './scalability/load-balancing';

const mod: ModuleContent = {
  id: 'scalability',
  lessons: [scaling, loadBalancing],
};
export default mod;
