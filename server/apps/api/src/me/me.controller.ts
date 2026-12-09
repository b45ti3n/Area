import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/guard/authenticated-request.js';
import { CurrentUser } from '../auth/guard/current-user.decorator.js';
import { ApiError } from '../common/api-error.js';
import {
  type UserProfile,
  UsersRepository,
} from '../users/users.repository.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private readonly users: UsersRepository) {}

  @Get()
  @ApiOperation({ summary: 'Profile of the signed-in user' })
  @ApiResponse({ status: 200, description: 'Profile' })
  @ApiResponse({ status: 401, description: '`unauthenticated`' })
  async profile(@CurrentUser() user: AuthenticatedUser): Promise<UserProfile> {
    const profile = await this.users.findProfile(user.id);
    // The token outlived the account.
    if (!profile) throw ApiError.unauthenticated();
    return profile;
  }
}
