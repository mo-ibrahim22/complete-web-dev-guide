import type { ModuleContent } from '../types';
import intro from './sd-basics/intro';
import availability from './sd-basics/availability';
import spof from './sd-basics/spof';
import performance from './sd-basics/performance';
import capacityEstimation from './sd-basics/capacity-estimation';
import tradeoffs from './sd-basics/tradeoffs';
import framework from './sd-basics/framework';

const mod: ModuleContent = {
  id: 'sd-basics',
  lessons: [intro, availability, spof, performance, capacityEstimation, tradeoffs, framework],
};
export default mod;
