import type { Lesson } from '../../types';
import reactRouter from './lessons/router';
import reactStateManagement from './lessons/state-management';

export const lessons: Lesson[] = [reactRouter, reactStateManagement];
export default lessons;
