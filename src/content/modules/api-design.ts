import type { ModuleContent } from '../types';
import restFundamentals from './api-design/rest-fundamentals';
import restGraphqlGrpc from './api-design/rest-graphql-grpc';

const mod: ModuleContent = {
  id: 'api-design',
  lessons: [
    restFundamentals,
    restGraphqlGrpc,
  ],
};
export default mod;
