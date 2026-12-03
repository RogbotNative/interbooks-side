import { hkdfSync, randomBytes } from 'node:crypto';
import type { Env } from '../../../config/env';

const HKDF_SALT = 'bookz-auth-v1';
const KEY_BYTES = 32;

/**
 * Keys derived from AUTH_SECRET with HKDF, one per purpose, so a key can never be used for
 * something it wasn't made for. Never logged, never returned.
 */
export class AuthKeys {
  private constructor(
    /** Signs and verifies access tokens (HS256). */
    readonly accessToken: Buffer,
    /** Keys the HMAC that stores OTP codes, so a database copy alone can't reveal them. */
    readonly otp: Buffer,
    /** True when no AUTH_SECRET was set and this process made up its own. */
    readonly ephemeral: boolean,
  ) {}

  static fromSecret(secret: string | Buffer, ephemeral = false): AuthKeys {
    const derive = (purpose: string) =>
      Buffer.from(hkdfSync('sha256', secret, HKDF_SALT, purpose, KEY_BYTES));
    return new AuthKeys(derive('access-token'), derive('otp-code'), ephemeral);
  }

  /**
   * From the environment. Production always has AUTH_SECRET (env.ts refuses to start without it);
   * dev and tests without one get random keys that last as long as the process.
   */
  static fromEnv(env: Pick<Env, 'AUTH_SECRET'>): AuthKeys {
    return env.AUTH_SECRET
      ? AuthKeys.fromSecret(env.AUTH_SECRET)
      : AuthKeys.fromSecret(randomBytes(KEY_BYTES), true);
  }
}
