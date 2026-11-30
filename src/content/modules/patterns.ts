import type { ModuleContent } from '../types';
import intro from './patterns/intro';
import singleton from './patterns/singleton';
import factory from './patterns/factory';
import builder from './patterns/builder';
import adapterFacade from './patterns/adapter-facade';
import decoratorProxy from './patterns/decorator-proxy';
import observer from './patterns/observer';
import strategy from './patterns/strategy';
import command from './patterns/command';
import repository from './patterns/repository';
import dependencyInjection from './patterns/dependency-injection';

const mod: ModuleContent = {
  id: 'patterns',
  lessons: [intro, singleton, factory, builder, adapterFacade, decoratorProxy, observer, strategy, command, repository, dependencyInjection],
};
export default mod;
