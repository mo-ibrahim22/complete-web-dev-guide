import type { ModuleContent } from '../types';
import monolithMicroservices from './backend-arch/monolith-microservices';
import layeredMvc from './backend-arch/layered-mvc';
import repositoryDi from './backend-arch/repository-di';
import cleanHexagonal from './backend-arch/clean-hexagonal';
import ddd from './backend-arch/ddd';
import eventDriven from './backend-arch/event-driven';
import cqrs from './backend-arch/cqrs';
import choosing from './backend-arch/choosing';

const mod: ModuleContent = {
  id: 'backend-arch',
  lessons: [monolithMicroservices, layeredMvc, repositoryDi, cleanHexagonal, ddd, eventDriven, cqrs, choosing],
};
export default mod;
