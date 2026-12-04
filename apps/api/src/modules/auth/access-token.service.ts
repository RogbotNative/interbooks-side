import { type Role, RoleSchema, UuidSchema } from '@bookz/schemas';
import { Injectable } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import {
  ACCESS_TOKEN_AUDIENCE,
  ACCESS_TOKEN_ISSUER,
  ACCESS_TOKEN_TTL_SECONDS,
} from './auth.constants';
import { Clock } from './clock';
import { AuthKeys } from './crypto/secrets';

/** Who is calling, from a verified access token. BKZ-11's guards decide on `role`. */
export interface AccessClaims {
  userId: string;
  role: Role;
}

/** The claims a valid access token must carry; anything else is refused. */
const AccessPayloadSchema = z.object({
  sub: UuidSchema,
  role: RoleSchema,
  typ: z.literal('access'),
  iat: z.int(),
  exp: z.int(),
});

/**
 * Short-lived JWT access tokens (HS256, 15 minutes). Verification pins the algorithm, issuer and
 * audience and requires an expiry, so `alg: none`, another key, a tampered or an expired token all
 * fail the same way. Not revocable: a role change or deactivation reaches the token within
 * 15 minutes, at the next refresh.
 */
@Injectable()
export class AccessTokenService {
  constructor(
    private readonly keys: AuthKeys,
    private readonly clock: Clock,
  ) {}

  issue(user: { id: string; role: Role }): { token: string; expiresAt: Date } {
    const iat = Math.floor(this.clock.now().getTime() / 1000);
    const exp = iat + ACCESS_TOKEN_TTL_SECONDS;
    const token = jwt.sign(
      { sub: user.id, role: user.role, typ: 'access', iat, exp },
      this.keys.accessToken,
      { algorithm: 'HS256', issuer: ACCESS_TOKEN_ISSUER, audience: ACCESS_TOKEN_AUDIENCE },
    );
    return { token, expiresAt: new Date(exp * 1000) };
  }

  /** The caller, or null for any token that isn't a valid, unexpired access token of ours. */
  verify(token: string): AccessClaims | null {
    try {
      const payload = jwt.verify(token, this.keys.accessToken, {
        algorithms: ['HS256'],
        issuer: ACCESS_TOKEN_ISSUER,
        audience: ACCESS_TOKEN_AUDIENCE,
        clockTimestamp: Math.floor(this.clock.now().getTime() / 1000),
      });
      const parsed = AccessPayloadSchema.safeParse(payload);
      return parsed.success ? { userId: parsed.data.sub, role: parsed.data.role } : null;
    } catch {
      return null;
    }
  }
}
