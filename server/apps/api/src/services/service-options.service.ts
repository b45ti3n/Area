import {
  ConnectorRegistry,
  type Option,
  OptionsQueryError,
  PermissionDeniedError,
} from '@app/connectors';
import {
  ConnectionRequiredError,
  ConnectionTokens,
  ProviderUnavailableError,
} from '@app/oauth';
import { Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/errors/api-error.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';

/** How long the provider may take to list the choices. */
const OPTIONS_TIMEOUT_MS = 10_000;
/** The longest query value passed on: ids and names are short. */
const MAX_QUERY_VALUE = 200;

/**
 * The choices of a param that names something in the user's account (a Discord server, a
 * channel…), read from the service with the user's connection.
 */
@Injectable()
export class ServiceOptionsService {
  private readonly logger = new Logger(ServiceOptionsService.name);

  constructor(
    private readonly catalog: CatalogService,
    private readonly connectors: ConnectorRegistry,
    private readonly tokens: ConnectionTokens,
  ) {}

  /**
   * The choices of `optionsId`, filtered by `q` (case ignored) when given. The other
   * query values go to the provider: the `x-options-params` of the param.
   */
  async list(
    userId: string,
    serviceId: string,
    optionsId: string,
    query: Record<string, unknown>,
  ): Promise<Option[]> {
    const known = this.catalog
      .getCatalog()
      .services.some((service) => service.id === serviceId);
    const provider = known
      ? this.connectors.findOptions(serviceId, optionsId)
      : undefined;
    if (!provider) throw ApiError.notFound();

    const values: Record<string, string> = {};
    for (const [name, value] of Object.entries(query)) {
      if (typeof value === 'string' && value.length <= MAX_QUERY_VALUE) {
        values[name] = value;
      }
    }

    let options: Option[];
    try {
      options = await provider(values, {
        accessToken: () => this.tokens.getAccessToken(userId, serviceId),
        signal: AbortSignal.timeout(OPTIONS_TIMEOUT_MS),
      });
    } catch (error) {
      throw this.toApiError(serviceId, error);
    }

    const q = values.q?.trim().toLowerCase();
    return q
      ? options.filter((option) => option.label.toLowerCase().includes(q))
      : options;
  }

  private toApiError(serviceId: string, error: unknown): ApiError {
    if (error instanceof ConnectionRequiredError) {
      return new ApiError(
        409,
        'connection_required',
        'The service is not connected, or needs a new consent',
      );
    }
    if (error instanceof OptionsQueryError) {
      return new ApiError(422, 'validation_failed', 'Invalid query', {
        detail: error.message,
      });
    }
    if (error instanceof PermissionDeniedError) {
      return new ApiError(
        403,
        'forbidden',
        'Missing permission at the service',
        {
          detail: error.message,
        },
      );
    }
    if (!(error instanceof ProviderUnavailableError)) {
      this.logger.warn(
        `Listing options of ${serviceId} failed: ${String(error)}`,
      );
    }
    return new ApiError(502, 'provider_error', 'The service failed or refused');
  }
}
