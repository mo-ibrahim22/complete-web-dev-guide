import type { ModuleContent } from '../types';
import intro from './patterns/intro';
import singleton from './patterns/singleton';
import factory from './patterns/factory';
import builder from './patterns/builder';
import adapterFacade from './patterns/adapter-facade';
import decoratorProxy from './patterns/decorator-proxy';
import observer from './patterns/observer';

const mod: ModuleContent = {
  id: 'patterns',
  lessons: [intro, singleton, factory, builder, adapterFacade, decoratorProxy, observer],
};
export default mod;
