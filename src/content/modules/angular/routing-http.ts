import type { Lesson } from '../../types';
import routing from './lessons/routing';
import http from './lessons/http';
import httpInterceptors from './lessons/http-interceptors';

export const routingHttpLessons: Lesson[] = [
  routing,
  http,
  httpInterceptors,
];
