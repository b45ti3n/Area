import type { ApiClient } from '../api/client';
import type { Catalog, ServiceOption, ServiceState } from './types';

export type ServicesErrorCode =
  | 'not_found'
  | 'no_auth_needed'
  | 'connection_required'
  | 'forbidden'
  | 'validation_failed'
  | 'provider_error'
  | 'network'
  | 'unknown';

/** Problem codes the server sends that keep their own meaning here. */
const KNOWN_CODES: readonly ServicesErrorCode[] = [
  'no_auth_needed',
  'connection_required',
  'forbidden',
  'validation_failed',
  'provider_error',
];

export class ServicesError extends Error {
  readonly code: ServicesErrorCode;

  constructor(code: ServicesErrorCode) {
    super(code);
    this.name = 'ServicesError';
    this.code = code;
  }
}

export interface ServicesApi {
  /** GET /catalog: every service the server offers, in `language`. */
  catalog(language: string): Promise<Catalog>;
  /** GET /services: the user's subscription and connection for each service. */
  states(): Promise<ServiceState[]>;
  /** POST /services/{id}/connection/authorize: the provider URL to open. */
  authorizeConnection(serviceId: string): Promise<string>;
  /** DELETE /services/{id}/connection. Succeeds if there was no connection. */
  disconnect(serviceId: string): Promise<void>;
  /**
   * GET /services/{id}/options/{optionsId}: the choices of a param with
   * `x-options`, read from the user's account.
   *
   * @param query The params named by `x-options-params`, such as `guildId`.
   */
  options(
    serviceId: string,
    optionsId: string,
    query: Record<string, string>,
    signal?: AbortSignal,
  ): Promise<ServiceOption[]>;
}

/** The error code of anything thrown by a ServicesApi call. */
export function servicesErrorCode(error: unknown): ServicesErrorCode {
  return error instanceof ServicesError ? error.code : 'unknown';
}

/**
 * Turns a failed openapi-fetch answer into a ServicesError.
 *
 * @param response The response, or undefined when the server was unreachable.
 * @param body The parsed error body.
 */
function toServicesError(
  response: Response | undefined,
  body: unknown,
): ServicesError {
  if (!response) return new ServicesError('network');
  if (response.status === 404) return new ServicesError('not_found');
  const { code } = (body ?? {}) as { code?: unknown };
  return new ServicesError(
    KNOWN_CODES.find((known) => known === code) ?? 'unknown',
  );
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
        if (servicesErrorCode(error) !== 'not_found') throw error;
      }
    },
    options: (serviceId, optionsId, query, signal) =>
      run(() =>
        client.GET('/services/{serviceId}/options/{optionsId}', {
          params: { path: { serviceId, optionsId }, query },
          signal,
        }),
      ),
  };
}
