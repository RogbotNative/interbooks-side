import {
  type AuthSession,
  AuthSessionSchema,
  LoginRequestSchema,
  LogoutRequestSchema,
  type Me,
  MeSchema,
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

/** Contract for BKZ-10. Email + password for admin; mobile OTP arrives with the mobile contracts. */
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
