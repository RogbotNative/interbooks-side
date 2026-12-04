import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { type AccessClaims, AccessTokenService } from './access-token.service';
import { AuthErrors } from './auth.errors';

export interface AuthenticatedRequest extends Request {
  auth?: AccessClaims;
}

/**
 * Requires a valid access token (`Authorization: Bearer <token>`) and puts the caller on the
 * request. Only `me` and `logout` use it for now. Roles, and the default-deny global guard every
 * route will sit behind, are BKZ-11's; this checks who, not what they may do.
 */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly accessTokens: AccessTokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    if (!header) throw AuthErrors.unauthenticated();

    const match = /^Bearer ([^\s]+)$/i.exec(header);
    const claims = match?.[1] ? this.accessTokens.verify(match[1]) : null;
    if (!claims) throw AuthErrors.tokenInvalid();

    request.auth = claims;
    return true;
  }
}

/** The verified caller on a route behind AccessTokenGuard. */
export const CurrentAuth = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AccessClaims => {
    const auth = context.switchToHttp().getRequest<AuthenticatedRequest>().auth;
    if (!auth) throw AuthErrors.unauthenticated();
    return auth;
  },
);
