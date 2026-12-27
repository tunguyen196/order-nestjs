import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('Thiếu cấu hình DATABASE_URL');
    super({ adapter: new PrismaMariaDb(url) });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
