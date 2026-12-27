import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { PrismaService } from './prisma.service.js';
import { UsersRepository } from './users.repository.js';
import { RevokedTokensRepository } from './revoked-tokens.repository.js';

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 5 }])],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthProvider, PrismaService, UsersRepository, RevokedTokensRepository],
})
export class AuthModule {}
