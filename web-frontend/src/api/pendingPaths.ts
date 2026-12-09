import type { Catalog, ServiceState } from '../services/types';

type NoParams = {
  query?: never;
  header?: never;
  path?: never;
  cookie?: never;
};
type ServiceParams = {
  query?: never;
  header?: never;
  path: { serviceId: string };
  cookie?: never;
};
type Json<T> = {
  headers: { [name: string]: unknown };
  content: { 'application/json': T };
};
type Empty = { headers: { [name: string]: unknown }; content?: never };
type Problem = Json<{ status: number; code: string; title: string }>;

export interface PendingPaths {
  '/catalog': {
    parameters: NoParams;
    get: {
      parameters: NoParams;
      requestBody?: never;
      responses: { 200: Json<Catalog> };
    };
  };
  '/services': {
    parameters: NoParams;
    get: {
      parameters: NoParams;
      requestBody?: never;
      responses: { 200: Json<ServiceState[]>; 404: Problem };
    };
  };
  '/services/{serviceId}/subscription': {
    parameters: ServiceParams;
    put: {
      parameters: ServiceParams;
      requestBody?: never;
      responses: { 200: Json<ServiceState>; 404: Problem; 409: Problem };
    };
    delete: {
      parameters: ServiceParams;
      requestBody?: never;
      responses: {
        204: Empty;
        404: Problem;
        409: Json<{ code: string; workflowIds?: string[] }>;
      };
    };
  };
  '/services/{serviceId}/connection/authorize': {
    parameters: ServiceParams;
    post: {
      parameters: ServiceParams;
      requestBody: { content: { 'application/json': { client: 'web' } } };
      responses: {
        200: Json<{ authorizationUrl: string }>;
        404: Problem;
        409: Problem;
      };
    };
  };
  '/services/{serviceId}/connection': {
    parameters: ServiceParams;
    delete: {
      parameters: ServiceParams;
      requestBody?: never;
      responses: { 204: Empty; 404: Problem };
    };
  };
}
