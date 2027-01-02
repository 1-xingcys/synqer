import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  Redirect,
  Req,
  Res,
  HttpStatus,
  HttpCode,
  UseGuards,
  InternalServerErrorException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthIdentity, User } from '@prisma/client';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { SessionAuthGuard } from './guards';
import { CurrentUser } from './decorators';
import {
  AuthUserResponseDto,
  LiffLoginDto,
  LogoutResponseDto,
} from './dto/auth.dto';
import { EnvVars } from '../config/env.validation';
import {
  SESSION_COOKIE_NAME,
  establishSession,
  sessionCookieOptions,
} from './session-cookie';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private usersService: UsersService,
    private config: ConfigService<EnvVars, true>,
  ) {}

  // Google OAuth routes
  @Get('google/start')
  @Redirect()
  googleStart(@Query('redirect') redirect: string) {
    const validatedRedirect = this.validateRedirectUrl(redirect);
    const url = this.authService.getGoogleAuthUrl(validatedRedirect);
    return { url };
  }

  @Get('google/callback')
  @Redirect()
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
  ) {
    try {
      const { user, redirect } = await this.authService.handleGoogleCallback(
        code,
        state,
      );

      await establishSession(req, user.id.toString());

      // Redirect to frontend
      const webOrigin = this.config.get('WEB_ORIGIN', { infer: true });
      const redirectUrl = redirect ? `${webOrigin}${redirect}` : webOrigin;

      return { url: redirectUrl };
    } catch (error) {
      console.error('Google OAuth error:', error);
      return {
        url: `${this.config.get('WEB_ORIGIN', { infer: true })}?error=auth_failed`,
      };
    }
  }

  // LINE OAuth routes
  @Get('line/start')
  @Redirect()
  lineStart(@Query('redirect') redirect: string) {
    const validatedRedirect = this.validateRedirectUrl(redirect);
    const url = this.authService.getLineAuthUrl(validatedRedirect);
    return { url };
  }

  @Get('line/callback')
  @Redirect()
  async lineCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
  ) {
    try {
      const { user, redirect } = await this.authService.handleLineCallback(
        code,
        state,
      );

      await establishSession(req, user.id.toString());

      // Redirect to frontend
      const webOrigin = this.config.get('WEB_ORIGIN', { infer: true });
      const redirectUrl = redirect ? `${webOrigin}${redirect}` : webOrigin;

      return { url: redirectUrl };
    } catch (error) {
      console.error('LINE OAuth error:', error);
      return {
        url: `${this.config.get('WEB_ORIGIN', { infer: true })}?error=auth_failed`,
      };
    }
  }

  // LIFF login with a LIFF access token
  @Post('liff/login')
  @HttpCode(HttpStatus.OK)
  async liffLogin(
    @Body() body: LiffLoginDto,
    @Req() req: Request,
  ): Promise<AuthUserResponseDto> {
    const { accessToken } = body;

    if (!accessToken) {
      throw new BadRequestException('accessToken is required');
    }

    try {
      const { user } = await this.authService.handleLiffLogin(accessToken);

      await establishSession(req, user.id.toString());

      // Fetch user with identities to get providers
      const userWithIdentities = await this.usersService.findUserById(user.id);

      if (!userWithIdentities) {
        throw new BadRequestException('User not found after LIFF login');
      }

      return this.toAuthUserResponse(userWithIdentities);
    } catch (error) {
      console.error('LIFF login error:', error);
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('LIFF login failed');
    }
  }

  // Get current user
  @Get('me')
  @UseGuards(SessionAuthGuard)
  async getMe(@CurrentUser() userId: string): Promise<AuthUserResponseDto> {
    const user = await this.usersService.findUserById(userId);

    if (!user) {
      throw new BadRequestException('User not found');
    }

    return this.toAuthUserResponse(user);
  }

  // Logout
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LogoutResponseDto> {
    // Convert callback-based session.destroy to Promise
    await new Promise<void>((resolve, reject) => {
      req.session.destroy((err: Error | null) => {
        if (err) {
          console.error('Session destruction error:', err);
          reject(new InternalServerErrorException('Logout failed'));
        } else {
          resolve();
        }
      });
    });

    // Clear the session cookie with the same domain as it was set
    const isProduction =
      this.config.get('NODE_ENV', { infer: true }) === 'production';
    res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions(isProduction));

    // Return response body (NestJS will serialize and send it)
    return { message: 'Logged out successfully' };
  }

  private toAuthUserResponse(
    user: User & { identities: AuthIdentity[] },
  ): AuthUserResponseDto {
    return {
      id: user.id,
      displayName: user.displayName,
      primaryEmail: user.primaryEmail,
      avatarUrl: user.avatarUrl,
      providers: user.identities.map((identity) => identity.provider),
      hasSeenVoteGuide: user.voteGuideSeenAt !== null,
      hasSeenResultsGuide: user.resultsGuideSeenAt !== null,
    };
  }

  // Validate redirect URL to prevent open redirect attacks
  private validateRedirectUrl(
    redirect: string | undefined,
  ): string | undefined {
    if (!redirect) {
      return undefined;
    }

    // Only allow relative paths that start with /
    if (redirect.startsWith('/')) {
      // Prevent protocol-relative URLs like //evil.com
      if (redirect.startsWith('//')) {
        throw new BadRequestException('Invalid redirect URL');
      }
      return redirect;
    }

    // Reject any other patterns (absolute URLs, javascript:, data:, etc.)
    throw new BadRequestException('Invalid redirect URL');
  }
}
