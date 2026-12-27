import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';
import { UsersRepository } from './users.repository.js';

describe('UsersRepository', () => {
  const create = vi.fn();
  const repository = new UsersRepository({ user: { create } } as unknown as PrismaService);

  beforeEach(() => vi.resetAllMocks());

  it('xử lý ràng buộc email duy nhất khi tạo trùng', async () => {
    create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('duplicate', { code: 'P2002', clientVersion: '7.10.1' }));
    await expect(repository.createCustomer({ email: 'user@example.test', passwordHash: 'hash' })).resolves.toBeNull();
  });

  it('không che giấu lỗi database khác', async () => {
    const error = new Error('database unavailable');
    create.mockRejectedValue(error);
    await expect(repository.createCustomer({ email: 'user@example.test', passwordHash: 'hash' })).rejects.toBe(error);
  });
});
