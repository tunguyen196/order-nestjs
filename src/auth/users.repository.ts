import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createCustomer(input: Omit<RegisterDto, 'password'> & { passwordHash: string }) {
    try {
      return await this.prisma.user.create({
        data: { email: input.email, fullName: input.fullName, passwordHash: input.passwordHash, role: 'CUSTOMER' },
        select: { id: true, email: true, fullName: true, role: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return null;
      throw error;
    }
  }

  findCredentials(email: string) {
    return this.prisma.user.findUnique({ where: { email }, select: { id: true, email: true, fullName: true, role: true, isActive: true, passwordHash: true } });
  }

  async findActiveById(id: string) {
    return this.prisma.user.findFirst({ where: { id, isActive: true }, select: { id: true, email: true, fullName: true, role: true } });
  }

  async updateLastLogin(id: string) {
    await this.prisma.user.update({ where: { id }, data: { lastLoginAt: new Date() } });
  }
}
