import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { UsersRepository } from './users.repository.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import { UserEntity } from './entities/user.entity.js';
import { RevokedTokensRepository } from './revoked-tokens.repository.js';

@Injectable()
export class AuthService {
  constructor(private readonly users: UsersRepository, private readonly passwords: PasswordHasher, private readonly tokens: TokenService, private readonly revokedTokens: RevokedTokensRepository) {}

  async logout(id: string, expiresAt: number) {
    await this.revokedTokens.removeExpired();
    await this.revokedTokens.revoke(id, new Date(expiresAt * 1000));
  }

  async register(input: RegisterDto) {
    const passwordHash = await this.passwords.hash(input.password);
    const user = await this.users.createCustomer({ email: input.email, fullName: input.fullName, passwordHash });
    if (!user) throw new ConflictException('Email đã được đăng ký');
    return new UserEntity(user);
  }

  async login(input: LoginDto) {
    const user = await this.users.findCredentials(input.email);
    const valid = await this.passwords.verify(input.password, user?.passwordHash);
    if (!valid || !user || !user.isActive) throw new UnauthorizedException('Email hoặc mật khẩu không hợp lệ');
    await this.users.updateLastLogin(user.id);
    const token = await this.tokens.issue(user.id, { method: 'password' });
    return { accessToken: token.accessToken, expiresIn: token.expiresIn, user: new UserEntity(user) };
  }
}
