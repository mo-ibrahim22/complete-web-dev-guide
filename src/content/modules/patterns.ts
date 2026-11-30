import type { ModuleContent } from '../types';
import intro from './patterns/intro';
import singleton from './patterns/singleton';
import factory from './patterns/factory';
import builder from './patterns/builder';

const mod: ModuleContent = {
  id: 'patterns',
  lessons: [intro, singleton, factory, builder],
};
export default mod;
