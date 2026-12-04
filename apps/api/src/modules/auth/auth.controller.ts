import {
  type AuthSession,
  AuthSessionSchema,
  EmailSignUpSchema,
  LoginRequestSchema,
  LogoutRequestSchema,
  type Me,
  MeSchema,
  type OtpChallenge,
  OtpChallengeSchema,
  OtpRequestSchema,
  OtpVerifySchema,
  PasswordResetConfirmSchema,
  PasswordResetRequestSchema,
  RefreshRequestSchema,
} from '@bookz/schemas';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ApiAcceptedResponse, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { ANY_SIGNED_IN, ApiErrors, ApiPublic, ApiRoles } from '../../common/route.contract';
import { ENV } from '../../config/config.module';
import type { Env } from '../../config/env';
import type { AccessClaims } from './access-token.service';
import { AccessTokenGuard, CurrentAuth } from './access-token.guard';
import { IP_LIMITS } from './auth.constants';
import { AuthErrors } from './auth.errors';
import { AuthExceptionFilter } from './auth-exception.filter';
import { OtpService } from './otp.service';
import { PasswordAuthService } from './password-auth.service';
import { PasswordResetService } from './password-reset.service';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './refresh-cookie';
import { type IssuedSession, type RefreshTransport, SessionService } from './session.service';

class LoginRequestDto extends createZodDto(LoginRequestSchema) {}
class RefreshRequestDto extends createZodDto(RefreshRequestSchema) {}
class LogoutRequestDto extends createZodDto(LogoutRequestSchema) {}
class PasswordResetRequestDto extends createZodDto(PasswordResetRequestSchema) {}
class PasswordResetConfirmDto extends createZodDto(PasswordResetConfirmSchema) {}
class AuthSessionDto extends createZodDto(AuthSessionSchema, { codec: true }) {}
class MeDto extends createZodDto(MeSchema, { codec: true }) {}
class OtpRequestDto extends createZodDto(OtpRequestSchema) {}
class OtpVerifyDto extends createZodDto(OtpVerifySchema) {}
class OtpChallengeDto extends createZodDto(OtpChallengeSchema, { codec: true }) {}
class EmailSignUpDto extends createZodDto(EmailSignUpSchema) {}

/**
 * BKZ-10: email + password (admin, and subscriber sign-up), mobile OTP, tokens, password reset.
 * The route decorators are BKZ-09's contract, unchanged except the 403s (ACCOUNT_INACTIVE, and
 * admins trying OTP). Every route is limited per IP, and every error leaves in the envelope.
 *
 * The admin web (SUPER_ADMIN, STAFF) gets its refresh token as an httpOnly cookie and never in a
 * body; the mobile app (SUBSCRIBER, AGENT) gets it in the body (ARCHITECTURE.md §3).
 */
@ApiTags('auth')
@Controller('auth')
@UseFilters(AuthExceptionFilter)
@UseGuards(ThrottlerGuard)
@Throttle({ default: IP_LIMITS.default })
export class AuthController {
  private readonly secureCookies: boolean;

  constructor(
    private readonly passwords: PasswordAuthService,
    private readonly sessions: SessionService,
    private readonly otp: OtpService,
    private readonly resets: PasswordResetService,
    @Inject(ENV) env: Env,
  ) {
    this.secureCookies = env.NODE_ENV === 'production';
  }

  @Post('login')
  @HttpCode(200)
  @ApiPublic()
  @Throttle({ default: IP_LIMITS.login })
  @ApiOperation({ summary: 'Sign in with email and password (5 failures lock for 15 minutes)' })
  @ZodResponse({ status: 200, description: 'Signed in', type: AuthSessionDto })
  @ApiErrors(400, 401, 403, 429)
  async login(
    @Body() body: LoginRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSession> {
    const user = await this.passwords.signIn(body);
    return this.deliver(res, await this.sessions.start(user));
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiPublic()
  @ApiOperation({ summary: 'Swap a refresh token for new tokens (the old one stops working)' })
  @ZodResponse({ status: 200, description: 'New tokens', type: AuthSessionDto })
  @ApiErrors(400, 401, 403)
  async refreshSession(
    @Body() body: RefreshRequestDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSession> {
    const via: RefreshTransport = body.refreshToken ? 'body' : 'cookie';
    const presented = body.refreshToken ?? readRefreshCookie(req);
    if (!presented) throw AuthErrors.unauthenticated();
    try {
      return this.deliver(res, await this.sessions.rotate(presented, via));
    } catch (error) {
      if (via === 'cookie') clearRefreshCookie(res, this.secureCookies);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(204)
  @ApiRoles(...ANY_SIGNED_IN)
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: 'Sign out and revoke the refresh token' })
  @ApiNoContentResponse({ description: 'Signed out' })
  async logout(
    @Body() body: LogoutRequestDto,
    @CurrentAuth() auth: AccessClaims,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.sessions.end(body.refreshToken ?? readRefreshCookie(req), auth.userId);
    clearRefreshCookie(res, this.secureCookies);
  }

  @Get('me')
  @ApiRoles(...ANY_SIGNED_IN)
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: 'The signed-in account and its role' })
  @ZodResponse({ status: 200, description: 'The signed-in account', type: MeDto })
  getMe(@CurrentAuth() auth: AccessClaims): Promise<Me> {
    return this.sessions.me(auth.userId);
  }

  @Post('otp/request')
  @HttpCode(202)
  @ApiPublic()
  @Throttle({ default: IP_LIMITS.otpRequest })
  @ApiOperation({
    summary: 'Text a 6-digit sign-in code (rate limited; the code is never in a response or log)',
  })
  @ZodResponse({ status: 202, description: 'Code sent', type: OtpChallengeDto })
  @ApiErrors(400, 429)
  requestOtp(@Body() body: OtpRequestDto): Promise<OtpChallenge> {
    return this.otp.request(body.phone);
  }

  @Post('otp/verify')
  @HttpCode(200)
  @ApiPublic()
  @Throttle({ default: IP_LIMITS.otpVerify })
  @ApiOperation({
    summary:
      'Sign in with the code; a new number becomes a subscriber awaiting approval (OTP_INVALID, OTP_EXPIRED)',
  })
  @ZodResponse({ status: 200, description: 'Signed in', type: AuthSessionDto })
  @ApiErrors(400, 401, 403, 429)
  async verifyOtp(
    @Body() body: OtpVerifyDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSession> {
    const user = await this.otp.verify(body.challengeId, body.code);
    return this.deliver(res, await this.sessions.start(user));
  }

  @Post('signup')
  @ApiPublic()
  @Throttle({ default: IP_LIMITS.signUp })
  @ApiOperation({
    summary: 'Subscriber sign-up with email and password (staff and agents are created by admins)',
  })
  @ZodResponse({ status: 201, description: 'Signed up and in', type: AuthSessionDto })
  @ApiErrors(400, 409, 429)
  async signUpWithEmail(
    @Body() body: EmailSignUpDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSession> {
    const user = await this.passwords.signUp(body);
    return this.deliver(res, await this.sessions.start(user));
  }

  @Post('password-reset')
  @HttpCode(202)
  @ApiPublic()
  @Throttle({ default: IP_LIMITS.passwordReset })
  @ApiOperation({ summary: 'Email a single-use reset link (always 202, even for unknown emails)' })
  @ApiAcceptedResponse({ description: 'If the account exists, a link was sent' })
  @ApiErrors(400, 429)
  async requestPasswordReset(@Body() body: PasswordResetRequestDto): Promise<void> {
    await this.resets.request(body.email);
  }

  @Post('password-reset/confirm')
  @HttpCode(204)
  @ApiPublic()
  @ApiOperation({ summary: 'Set a new password with the emailed token (valid 30 minutes)' })
  @ApiNoContentResponse({ description: 'Password changed; every session is signed out' })
  @ApiErrors(400, 401)
  async confirmPasswordReset(@Body() body: PasswordResetConfirmDto): Promise<void> {
    await this.resets.confirm(body);
  }

  /** Puts the refresh token where the role keeps it, and stops anything caching the tokens. */
  private deliver(res: Response, session: IssuedSession): AuthSession {
    res.setHeader('Cache-Control', 'no-store');
    const body: AuthSession = {
      accessToken: session.accessToken,
      accessTokenExpiresAt: session.accessTokenExpiresAt.toISOString(),
      user: session.user,
    };
    if (session.transport === 'cookie') {
      setRefreshCookie(
        res,
        session.refreshToken,
        session.refreshTokenExpiresAt,
        this.secureCookies,
      );
      return body;
    }
    return { ...body, refreshToken: session.refreshToken };
  }
}
