import {
  applyDecorators,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Redirect,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-request.interface.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { ApiProblem } from '../common/decorators/api-problem.decorator.js';
import {
  authorizationSchema,
  serviceOptionsSchema,
  userServicesSchema,
} from './dto/services.responses.js';
import { ServiceOptionsService } from './service-options.service.js';
import {
  type AuthorizeInput,
  authorizeSchema,
  type CallbackQuery,
  callbackQuerySchema,
  type OptionsQuery,
  optionsQuerySchema,
} from './services.schemas.js';
import { ServicesService, type UserServiceState } from './services.service.js';

/** On every route but the callback, which the provider calls without a token. */
function SignedIn() {
  return applyDecorators(ApiBearerAuth(), ApiProblem(401, '`unauthenticated`'));
}

@ApiTags('services')
@Controller('services')
export class ServicesController {
  constructor(
    private readonly services: ServicesService,
    private readonly options: ServiceOptionsService,
  ) {}

  @Get()
  @SignedIn()
  @ApiOperation({
    summary: 'Subscription and connection state of every service',
  })
  @ApiResponse({
    status: 200,
    description: 'Every service of the catalogue, in its order',
    standardSchema: userServicesSchema,
  })
  list(@CurrentUser() user: AuthenticatedUser): Promise<UserServiceState[]> {
    return this.services.list(user.id);
  }

  @Post(':serviceId/connection/authorize')
  @HttpCode(HttpStatus.OK)
  @SignedIn()
  @ApiOperation({ summary: 'Start connecting a service with OAuth2' })
  @ApiResponse({
    status: 200,
    description: 'URL of the consent page to open',
    standardSchema: authorizationSchema,
  })
  @ApiProblem(404, '`not_found`: unknown service')
  @ApiProblem(409, '`no_auth_needed`: the service needs no connection')
  @ApiProblem(422, '`validation_failed`')
  async authorize(
    @CurrentUser() user: AuthenticatedUser,
    @Param('serviceId') serviceId: string,
    @Body({ schema: authorizeSchema }) body: AuthorizeInput,
  ): Promise<{ authorizationUrl: string }> {
    const authorizationUrl = await this.services.authorize(
      serviceId,
      user.id,
      body.client,
    );
    return { authorizationUrl };
  }

  @Public()
  @Get(':serviceId/connection/callback')
  @Redirect()
  @ApiOperation({
    summary:
      'Called by the provider: store the tokens, then go back to the client',
  })
  @ApiResponse({
    status: 302,
    description:
      'Always, even on error: to the services page of the client, with `status=connected` or `error=<code>`',
    headers: {
      Location: {
        description: 'The client page to go back to',
        schema: { type: 'string' },
      },
    },
  })
  async callback(
    @Param('serviceId') serviceId: string,
    @Query({ schema: callbackQuerySchema }) query: CallbackQuery,
  ): Promise<{ url: string }> {
    return { url: await this.services.callback(serviceId, query) };
  }

  @Get(':serviceId/options/:optionsId')
  @SignedIn()
  @ApiOperation({
    summary: 'Choices for a param that names something in the account',
    description:
      'For a param with `x-options`. Pass the sibling params named by its `x-options-params` in the query (`?guildId=…`), and `q` to filter by label.',
  })
  @ApiResponse({
    status: 200,
    description: 'The choices',
    standardSchema: serviceOptionsSchema,
  })
  @ApiProblem(403, '`forbidden`: the user lacks a permission at the service')
  @ApiProblem(404, '`not_found`: unknown service or options id')
  @ApiProblem(409, '`connection_required`: not connected, or needs_reauth')
  @ApiProblem(422, '`validation_failed`: a query param is missing or wrong')
  @ApiProblem(502, '`provider_error`: the service failed or refused')
  listOptions(
    @CurrentUser() user: AuthenticatedUser,
    @Param('serviceId') serviceId: string,
    @Param('optionsId') optionsId: string,
    @Query({ schema: optionsQuerySchema }) query: OptionsQuery,
  ): Promise<{ value: string; label: string }[]> {
    return this.options.list(user.id, serviceId, optionsId, query);
  }

  @Delete(':serviceId/connection')
  @HttpCode(HttpStatus.NO_CONTENT)
  @SignedIn()
  @ApiOperation({ summary: 'Disconnect and revoke at the provider' })
  @ApiNoContentResponse({ description: 'Disconnected' })
  @ApiProblem(404, '`not_found`: unknown service, or not connected')
  async disconnect(
    @CurrentUser() user: AuthenticatedUser,
    @Param('serviceId') serviceId: string,
  ): Promise<void> {
    await this.services.disconnect(user.id, serviceId);
  }
}
