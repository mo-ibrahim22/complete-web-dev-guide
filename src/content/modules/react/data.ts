import type { Lesson } from '../../types';
import reactRouter from './lessons/router';
import reactStateManagement from './lessons/state-management';
import reactDataFetching from './lessons/data-fetching';

export const lessons: Lesson[] = [reactRouter, reactStateManagement, reactDataFetching];
export default lessons;
