import type { ModuleContent } from '../types';
import intro from './testing/intro';
import unitVitest from './testing/unit-vitest';
import testDoubles from './testing/test-doubles';
import tdd from './testing/tdd';
import nodeApi from './testing/node-api';
import react from './testing/react';
import angular from './testing/angular';
import laravel from './testing/laravel';

const mod: ModuleContent = {
  id: 'testing',
  lessons: [intro, unitVitest, testDoubles, tdd, nodeApi, react, angular, laravel],
};
export default mod;
