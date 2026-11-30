import type { ModuleContent } from '../types';
import intro from './testing/intro';
import unitVitest from './testing/unit-vitest';
import testDoubles from './testing/test-doubles';
import tdd from './testing/tdd';
import coverage from './testing/coverage';
import nodeApi from './testing/node-api';
import react from './testing/react';
import angular from './testing/angular';
import laravel from './testing/laravel';
import e2ePlaywright from './testing/e2e-playwright';

const mod: ModuleContent = {
  id: 'testing',
  lessons: [intro, unitVitest, testDoubles, tdd, coverage, nodeApi, react, angular, laravel, e2ePlaywright],
};
export default mod;
