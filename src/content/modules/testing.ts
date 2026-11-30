import type { ModuleContent } from '../types';
import intro from './testing/intro';
import unitVitest from './testing/unit-vitest';
import testDoubles from './testing/test-doubles';

const mod: ModuleContent = {
  id: 'testing',
  lessons: [intro, unitVitest, testDoubles],
};
export default mod;
