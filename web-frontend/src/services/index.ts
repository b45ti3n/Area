import { api } from '../api/client';
import { createServicesApi } from './api';

export {
  createServicesApi,
  ServicesError,
  servicesErrorCode,
  type ServicesApi,
  type ServicesErrorCode,
} from './api';
export type * from './types';

export const services = createServicesApi(api);
