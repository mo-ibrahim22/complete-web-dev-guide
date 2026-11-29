import type { ModuleContent } from '../types';
import { fundamentalsLessons } from './angular/fundamentals';
import { modernLessons } from './angular/modern';
import { rxjsLessons } from './angular/rxjs';
import { routingHttpLessons } from './angular/routing-http';
import { formsUiLessons } from './angular/forms-ui';
import { platformLessons } from './angular/platform';

const mod: ModuleContent = {
  id: 'angular',
  lessons: [
    ...fundamentalsLessons,
    ...modernLessons,
    ...rxjsLessons,
    ...routingHttpLessons,
    ...formsUiLessons,
    ...platformLessons,
  ],
};
export default mod;
