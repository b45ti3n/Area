import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
} from './auth.constants.js';
import { type LoginInput, loginSchema } from './dto/login.dto.js';
import { type RegisterInput, registerSchema } from './dto/register.dto.js';
import {
  type VerifyEmailInput,
  verifyEmailSchema,
} from './dto/verify-email.dto.js';
import { AuthService } from './auth.service.js';
import { Public } from '../../common/decorators/public.decorator.js';

interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  /** Only for `client: "mobile"`. The web client gets it in the `area_refresh` cookie. */
  refreshToken?: string;
}

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Create an account and send the confirmation email',
    description:
      'Always 202, even when the email is taken (that address gets a different email instead).',
  })
  @ApiResponse({ status: 202, description: 'Done. Body: `{}`' })
  @ApiResponse({ status: 422, description: '`validation_failed`' })
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
  ): Promise<object> {
    await this.auth.register(body);
    return {};
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Confirm the email with the emailed token' })
  @ApiResponse({ status: 204, description: 'Email confirmed' })
  @ApiResponse({
    status: 400,
    description: '`invalid_token`: unknown, used or expired token',
  })
  async verifyEmail(
    @Body({ schema: verifyEmailSchema }) body: VerifyEmailInput,
  ): Promise<void> {
    await this.auth.verifyEmail(body.token);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign in with email and password',
    description:
      'The refresh token is in the body for `mobile`, in the `area_refresh` cookie for `web`.',
  })
  @ApiResponse({ status: 200, description: 'Signed in' })
  @ApiResponse({ status: 401, description: '`invalid_credentials`' })
  @ApiResponse({ status: 403, description: '`email_not_verified`' })
  async login(
    @Body({ schema: loginSchema }) body: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponse> {
    const signedIn = await this.auth.login(body);
    const result = {
      accessToken: signedIn.accessToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    };

    if (body.client === 'mobile') {
      return { ...result, refreshToken: signedIn.refreshToken };
    }
    response.cookie(REFRESH_COOKIE, signedIn.refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: REFRESH_COOKIE_PATH,
      expires: signedIn.refreshTokenExpiresAt,
    });
    return result;
  }
}
