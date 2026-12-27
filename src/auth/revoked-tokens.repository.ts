import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class RevokedTokensRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isRevoked(id: string): Promise<boolean> {
    return (await this.prisma.revokedAccessToken.findUnique({ where: { id }, select: { id: true } })) !== null;
  }

  async revoke(id: string, expiresAt: Date): Promise<void> {
    await this.prisma.revokedAccessToken.upsert({ where: { id }, create: { id, expiresAt }, update: {} });
  }

  async removeExpired(): Promise<void> {
    await this.prisma.revokedAccessToken.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  }
}
