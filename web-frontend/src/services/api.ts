import type { ApiClient } from '../api/client';
import type { Catalog, ServiceState } from './types';

export type ServicesErrorCode =
  | 'not_connected'
  | 'service_in_use'
  | 'connection_required'
  | 'no_auth_needed'
  | 'network'
  | 'unknown';

export class ServicesError extends Error {
  readonly code: ServicesErrorCode;
  readonly workflowIds: string[];

  constructor(code: ServicesErrorCode, workflowIds: string[] = []) {
    super(code);
    this.name = 'ServicesError';
    this.code = code;
    this.workflowIds = workflowIds;
  }
}

export interface ServicesApi {
  /** GET /catalog: every service the server offers, in `language`. */
  catalog(language: string): Promise<Catalog>;
  /** GET /services: the user's subscription and connection for each service. */
  states(): Promise<ServiceState[]>;
  /** PUT /services/{id}/subscription, for services without an account. */
  subscribe(serviceId: string): Promise<void>;
  /** DELETE /services/{id}/subscription. Fails with `service_in_use`. */
  unsubscribe(serviceId: string): Promise<void>;
  /** POST /services/{id}/connection/authorize: the provider URL to open. */
  authorizeConnection(serviceId: string): Promise<string>;
  /** DELETE /services/{id}/connection. Succeeds if there was no connection. */
  disconnect(serviceId: string): Promise<void>;
}

/** The error code of anything thrown by a ServicesApi call. */
export function servicesErrorCode(error: unknown): ServicesErrorCode {
  return error instanceof ServicesError ? error.code : 'unknown';
}

/**
 * Turns a failed openapi-fetch answer into a ServicesError. A 404 means the
 * server doesn't have the route yet (`not_connected`); 409 bodies carry the
 * problem `code`, and `workflowIds` for `service_in_use`.
 *
 * @param response The response, or undefined when the server was unreachable.
 * @param body The parsed error body.
 */
function toServicesError(
  response: Response | undefined,
  body: unknown,
): ServicesError {
  if (!response) return new ServicesError('network');
  if (response.status === 404) return new ServicesError('not_connected');
  const { code, workflowIds } = (body ?? {}) as {
    code?: unknown;
    workflowIds?: unknown;
  };
  if (
    code === 'service_in_use' ||
    code === 'connection_required' ||
    code === 'no_auth_needed'
  ) {
    return new ServicesError(
      code,
      Array.isArray(workflowIds) ? (workflowIds as string[]) : [],
    );
  }
  return new ServicesError('unknown');
}

/**
 * Runs an openapi-fetch call and returns its data, or throws a ServicesError.
 *
 * @param call The request to send.
 */
async function run<T>(
  call: () => Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  let result: { data?: T; error?: unknown; response: Response };
  try {
    result = await call();
  } catch {
    throw toServicesError(undefined, undefined);
  }
  if (!result.response.ok) {
    throw toServicesError(result.response, result.error);
  }
  return result.data as T;
}

/**
 * ServicesApi over the server's catalogue and `/services` routes (docs/api.md,
 * sections 6 and 7). Requests go through the app's API client, so they carry
 * the access token and refresh it on a 401.
 *
 * @param client The API client to send requests with.
 */
export function createServicesApi(client: ApiClient): ServicesApi {
  const path = (serviceId: string) => ({ params: { path: { serviceId } } });

  return {
    catalog: (language) =>
      run(() =>
        client.GET('/catalog', { headers: { 'Accept-Language': language } }),
      ),
    states: () => run(() => client.GET('/services')),
    async subscribe(serviceId) {
      await run(() =>
        client.PUT('/services/{serviceId}/subscription', path(serviceId)),
      );
    },
    async unsubscribe(serviceId) {
      await run(() =>
        client.DELETE('/services/{serviceId}/subscription', path(serviceId)),
      );
    },
    async authorizeConnection(serviceId) {
      const { authorizationUrl } = await run(() =>
        client.POST('/services/{serviceId}/connection/authorize', {
          ...path(serviceId),
          body: { client: 'web' },
        }),
      );
      return authorizationUrl;
    },
    async disconnect(serviceId) {
      try {
        await run(() =>
          client.DELETE('/services/{serviceId}/connection', path(serviceId)),
        );
      } catch (error) {
        if (servicesErrorCode(error) !== 'not_connected') throw error;
      }
    },
  };
}
