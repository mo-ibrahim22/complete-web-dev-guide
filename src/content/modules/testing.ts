import type { ModuleContent } from '../types';
import intro from './testing/intro';
import unitVitest from './testing/unit-vitest';
import testDoubles from './testing/test-doubles';
import tdd from './testing/tdd';

const mod: ModuleContent = {
  id: 'testing',
  lessons: [intro, unitVitest, testDoubles, tdd],
};
export default mod;
