import { isAdminRole, type Me, type Role } from '@bookz/schemas';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { PrismaTx } from '../../database/prisma.service';
import { AccessTokenService } from './access-token.service';
import { REFRESH_TOKEN_TTL_SECONDS } from './auth.constants';
import { AuthErrors } from './auth.errors';
import { type AuthUser, AuthRepository } from './auth.repository';
import { addSeconds, Clock } from './clock';
import { newOpaqueToken, sha256Hex } from './crypto/tokens';

/**
 * How a role's refresh token travels (ARCHITECTURE.md §3). The admin web (SUPER_ADMIN, STAFF) gets
 * it as an httpOnly cookie and never sees it; the mobile app (SUBSCRIBER, AGENT) gets it in the
 * body and keeps it in secure storage. A token that arrives the other way is refused.
 */
export type RefreshTransport = 'cookie' | 'body';

export const transportFor = (role: Role): RefreshTransport =>
  isAdminRole(role) ? 'cookie' : 'body';

/** A signed-in session, before the controller decides where the refresh token goes. */
export interface IssuedSession {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  transport: RefreshTransport;
  user: Me;
}

/** The account as the API shows it: never the password hash or lockout state. */
export const toMe = (user: AuthUser): Me => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

/**
 * Sessions: an access token plus a rotating refresh token. Every refresh token belongs to a family
 * (one sign-in). Rotation retires the token it was given; presenting a retired token again means a
 * copy exists somewhere, so the whole family is revoked and everyone holding it must sign in again.
 */
@Injectable()
export class SessionService {
  constructor(
    private readonly repo: AuthRepository,
    private readonly accessTokens: AccessTokenService,
    private readonly clock: Clock,
  ) {}

  /** A new session (a new family) for a user who just proved who they are. */
  async start(user: AuthUser, tx?: PrismaTx): Promise<IssuedSession> {
    return this.issue(user, randomUUID(), tx);
  }

  /**
   * Swaps a refresh token for a new session in the same family. Refuses, with one vague
   * TOKEN_INVALID, a token that is unknown, expired, revoked, already rotated (and then revokes its
   * family) or sent the wrong way for its role (also revoked: it leaked).
   */
  async rotate(presented: string, via: RefreshTransport): Promise<IssuedSession> {
    const now = this.clock.now();
    const stored = await this.repo.findRefreshToken(sha256Hex(presented));
    if (!stored || stored.revokedAt) throw AuthErrors.tokenInvalid();

    if (stored.replacedAt || transportFor(stored.user.role) !== via) {
      await this.repo.revokeRefreshFamily(stored.familyId, now);
      throw AuthErrors.tokenInvalid();
    }
    if (stored.expiresAt <= now) throw AuthErrors.tokenInvalid();
    if (!stored.user.active) {
      await this.repo.revokeRefreshFamily(stored.familyId, now);
      throw AuthErrors.accountInactive();
    }

    const session = await this.repo.transaction(async (tx) => {
      // Lost a race with another rotation of the same token: that's reuse too.
      if (!(await this.repo.markRefreshTokenReplaced(stored.id, now, tx))) return null;
      return this.issue(stored.user, stored.familyId, tx);
    });
    if (!session) {
      await this.repo.revokeRefreshFamily(stored.familyId, now);
      throw AuthErrors.tokenInvalid();
    }
    return session;
  }

  /**
   * Sign-out: ends the session the refresh token belongs to, if it is the caller's own. Unknown or
   * someone else's tokens are ignored, so sign-out always succeeds and reveals nothing.
   */
  /** The signed-in account, read fresh: a deleted or switched-off account is refused. */
  async me(userId: string): Promise<Me> {
    const user = await this.repo.findUserById(userId);
    if (!user) throw AuthErrors.tokenInvalid();
    if (!user.active) throw AuthErrors.accountInactive();
    return toMe(user);
  }

  async end(presented: string | undefined, userId: string): Promise<void> {
    if (!presented) return;
    const stored = await this.repo.findRefreshToken(sha256Hex(presented));
    if (stored && stored.userId === userId) {
      await this.repo.revokeRefreshFamily(stored.familyId, this.clock.now());
    }
  }

  private async issue(user: AuthUser, familyId: string, tx?: PrismaTx): Promise<IssuedSession> {
    const now = this.clock.now();
    const transport = transportFor(user.role);
    const refreshToken = newOpaqueToken();
    const refreshTokenExpiresAt = addSeconds(now, REFRESH_TOKEN_TTL_SECONDS[transport]);
    await this.repo.createRefreshToken(
      {
        userId: user.id,
        familyId,
        tokenHash: sha256Hex(refreshToken),
        expiresAt: refreshTokenExpiresAt,
      },
      tx,
    );
    const access = this.accessTokens.issue(user);
    return {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken,
      refreshTokenExpiresAt,
      transport,
      user: toMe(user),
    };
  }
}
