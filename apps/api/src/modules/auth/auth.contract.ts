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
import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiAcceptedResponse, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import {
  ANY_SIGNED_IN,
  ApiErrors,
  ApiPublic,
  ApiRoles,
  notImplemented,
} from '../../common/route.contract';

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

/** Contract for BKZ-10: email + password (admin, and subscriber sign-up), mobile OTP, tokens. */
@ApiTags('auth')
@Controller('auth')
export class AuthContract {
  @Post('login')
  @HttpCode(200)
  @ApiPublic()
  @ApiOperation({ summary: 'Sign in with email and password (5 failures lock for 15 minutes)' })
  @ZodResponse({ status: 200, description: 'Signed in', type: AuthSessionDto })
  @ApiErrors(400, 401, 429)
  login(@Body() _body: LoginRequestDto): AuthSession {
    return notImplemented('BKZ-10');
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiPublic()
  @ApiOperation({ summary: 'Swap a refresh token for new tokens (the old one stops working)' })
  @ZodResponse({ status: 200, description: 'New tokens', type: AuthSessionDto })
  @ApiErrors(400, 401)
  refreshSession(@Body() _body: RefreshRequestDto): AuthSession {
    return notImplemented('BKZ-10');
  }

  @Post('logout')
  @HttpCode(204)
  @ApiRoles(...ANY_SIGNED_IN)
  @ApiOperation({ summary: 'Sign out and revoke the refresh token' })
  @ApiNoContentResponse({ description: 'Signed out' })
  logout(@Body() _body: LogoutRequestDto): void {
    return notImplemented('BKZ-10');
  }

  @Get('me')
  @ApiRoles(...ANY_SIGNED_IN)
  @ApiOperation({ summary: 'The signed-in account and its role' })
  @ZodResponse({ status: 200, description: 'The signed-in account', type: MeDto })
  getMe(): Me {
    return notImplemented('BKZ-10');
  }

  @Post('otp/request')
  @HttpCode(202)
  @ApiPublic()
  @ApiOperation({
    summary: 'Text a 6-digit sign-in code (rate limited; the code is never in a response or log)',
  })
  @ZodResponse({ status: 202, description: 'Code sent', type: OtpChallengeDto })
  @ApiErrors(400, 429)
  requestOtp(@Body() _body: OtpRequestDto): OtpChallenge {
    return notImplemented('BKZ-10');
  }

  @Post('otp/verify')
  @HttpCode(200)
  @ApiPublic()
  @ApiOperation({
    summary:
      'Sign in with the code; a new number becomes a subscriber awaiting approval (OTP_INVALID, OTP_EXPIRED)',
  })
  @ZodResponse({ status: 200, description: 'Signed in', type: AuthSessionDto })
  @ApiErrors(400, 401, 429)
  verifyOtp(@Body() _body: OtpVerifyDto): AuthSession {
    return notImplemented('BKZ-10');
  }

  @Post('signup')
  @ApiPublic()
  @ApiOperation({
    summary: 'Subscriber sign-up with email and password (staff and agents are created by admins)',
  })
  @ZodResponse({ status: 201, description: 'Signed up and in', type: AuthSessionDto })
  @ApiErrors(400, 409, 429)
  signUpWithEmail(@Body() _body: EmailSignUpDto): AuthSession {
    return notImplemented('BKZ-10');
  }

  @Post('password-reset')
  @HttpCode(202)
  @ApiPublic()
  @ApiOperation({ summary: 'Email a single-use reset link (always 202, even for unknown emails)' })
  @ApiAcceptedResponse({ description: 'If the account exists, a link was sent' })
  @ApiErrors(400, 429)
  requestPasswordReset(@Body() _body: PasswordResetRequestDto): void {
    return notImplemented('BKZ-10');
  }

  @Post('password-reset/confirm')
  @HttpCode(204)
  @ApiPublic()
  @ApiOperation({ summary: 'Set a new password with the emailed token (valid 30 minutes)' })
  @ApiNoContentResponse({ description: 'Password changed; every session is signed out' })
  @ApiErrors(400, 401)
  confirmPasswordReset(@Body() _body: PasswordResetConfirmDto): void {
    return notImplemented('BKZ-10');
  }
}
