import type { Lesson } from '../../types';
import routing from './lessons/routing';
import http from './lessons/http';

export const routingHttpLessons: Lesson[] = [
  routing,
  http,
];
