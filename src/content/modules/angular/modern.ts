import type { Lesson } from '../../types';
import standalone from './lessons/standalone';
import signals from './lessons/signals';
import signalComponents from './lessons/signal-components';
import controlFlow from './lessons/control-flow';
import changeDetection from './lessons/change-detection';

export const modernLessons: Lesson[] = [
  standalone,
  signals,
  signalComponents,
  controlFlow,
  changeDetection,
];
