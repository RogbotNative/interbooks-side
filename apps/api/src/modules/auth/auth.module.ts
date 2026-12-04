import { Inject, Logger, Module, type OnModuleInit } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { ENV } from '../../config/config.module';
import type { Env } from '../../config/env';
import { AccessTokenGuard } from './access-token.guard';
import { AccessTokenService } from './access-token.service';
import { DevEmailSender, EmailSender } from './adapters/email-sender';
import { DevSmsSender, SmsSender } from './adapters/sms-sender';
import { IP_LIMITS } from './auth.constants';
import { AuthController } from './auth.controller';
import { AuthRepository } from './auth.repository';
import { Clock, SystemClock } from './clock';
import { PasswordHasher } from './crypto/password-hasher';
import { AuthKeys } from './crypto/secrets';
import { OtpService } from './otp.service';
import { PasswordAuthService } from './password-auth.service';
import { PasswordResetService } from './password-reset.service';
import { SessionService } from './session.service';
import { UnparseableBodyFilter } from './unparseable-body.filter';

/**
 * Sign-in, sessions and password reset (BKZ-10). Exports what BKZ-11's global guard needs to read
 * the caller from an access token.
 */
@Module({
  // In-memory per-IP limits for the auth routes only; the numbers are set per route.
  imports: [ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ...IP_LIMITS.default }] })],
  controllers: [AuthController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: AuthKeys, useFactory: (env: Env) => AuthKeys.fromEnv(env), inject: [ENV] },
    // Global: a body that isn't JSON fails before any route, and its 400 would quote the body.
    { provide: APP_FILTER, useClass: UnparseableBodyFilter },
    // DECISION-13 is pending: these send nothing. Swap in the real providers here.
    { provide: SmsSender, useClass: DevSmsSender },
    { provide: EmailSender, useClass: DevEmailSender },
    AuthRepository,
    PasswordHasher,
    AccessTokenService,
    AccessTokenGuard,
    SessionService,
    PasswordAuthService,
    OtpService,
    PasswordResetService,
  ],
  exports: [AccessTokenService, AccessTokenGuard],
})
export class AuthModule implements OnModuleInit {
  private readonly logger = new Logger('Auth');

  constructor(
    private readonly keys: AuthKeys,
    @Inject(ENV) private readonly env: Env,
  ) {}

  onModuleInit(): void {
    if (this.keys.ephemeral) {
      this.logger.warn('AUTH_SECRET is not set: using a random key, so sign-ins end on restart.');
    }
    if (this.env.NODE_ENV === 'production') {
      this.logger.warn(
        'No SMS or email provider yet (DECISION-13): OTP codes and reset links are not delivered.',
      );
    }
  }
}
