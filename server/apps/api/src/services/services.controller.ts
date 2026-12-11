import {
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
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-request.interface.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import {
  type AuthorizeInput,
  authorizeSchema,
  type CallbackQuery,
  callbackQuerySchema,
} from './services.schemas.js';
import { ServicesService, type UserServiceState } from './services.service.js';

@ApiTags('services')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: '`unauthenticated`' })
@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  @ApiOperation({
    summary: 'Subscription and connection state of every service',
  })
  @ApiResponse({
    status: 200,
    description: 'Every service of the catalogue, in its order',
  })
  list(@CurrentUser() user: AuthenticatedUser): Promise<UserServiceState[]> {
    return this.services.list(user.id);
  }

  @Post(':serviceId/connection/authorize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start connecting a service with OAuth2' })
  @ApiResponse({ status: 200, description: 'URL of the consent page to open' })
  @ApiResponse({ status: 404, description: '`not_found`: unknown service' })
  @ApiResponse({
    status: 409,
    description: '`no_auth_needed`: the service needs no connection',
  })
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
    description: 'To the services page of the client',
  })
  async callback(
    @Param('serviceId') serviceId: string,
    @Query({ schema: callbackQuerySchema }) query: CallbackQuery,
  ): Promise<{ url: string }> {
    return { url: await this.services.callback(serviceId, query) };
  }

  @Delete(':serviceId/connection')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Disconnect and revoke at the provider' })
  @ApiResponse({ status: 204, description: 'Disconnected' })
  @ApiResponse({
    status: 404,
    description: '`not_found`: unknown service, or not connected',
  })
  async disconnect(
    @CurrentUser() user: AuthenticatedUser,
    @Param('serviceId') serviceId: string,
  ): Promise<void> {
    await this.services.disconnect(user.id, serviceId);
  }
}
