import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import { UsersRepository } from './users.repository.js';
import type { AuthenticatedUser } from './interfaces/authenticated-user.interface.js';
import { RevokedTokensRepository } from './revoked-tokens.repository.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthenticatedUser> {
  constructor(private readonly users: UsersRepository, private readonly revokedTokens: RevokedTokensRepository, registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  async validate({ sub, jti, exp }: JwtClaims) {
    if (!sub || !jti || jti.length > 64 || typeof exp !== 'number' || !Number.isFinite(exp)) return null;
    if (await this.revokedTokens.isRevoked(jti)) return null;
    return this.users.findActiveById(sub);
  }
}
