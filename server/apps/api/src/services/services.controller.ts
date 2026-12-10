import {
  Body,
  Controller,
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
import { type AuthorizeInput, authorizeSchema } from './services.schemas.js';
import { type CallbackQuery, ServicesService } from './services.service.js';

@ApiTags('services')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: '`unauthenticated`' })
@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Post(':serviceId/connection/authorize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start connecting a service with OAuth2' })
  @ApiResponse({ status: 200, description: 'URL of the consent page to open' })
  @ApiResponse({ status: 404, description: '`not_found`: unknown service' })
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
    @Query() query: CallbackQuery,
  ): Promise<{ url: string }> {
    return { url: await this.services.callback(serviceId, query) };
  }
}
