import type { ModuleContent } from '../types';
import intro from './sd-basics/intro';
import availability from './sd-basics/availability';
import performance from './sd-basics/performance';
import capacityEstimation from './sd-basics/capacity-estimation';
import foundations from './sd-basics/foundations';
import method from './sd-basics/method';

const mod: ModuleContent = {
  id: 'sd-basics',
  lessons: [intro, availability, performance, capacityEstimation, ...foundations, ...method],
};
export default mod;
