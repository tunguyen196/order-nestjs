import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { AuthService } from './auth.service.js';
import { UsersRepository } from './users.repository.js';
import { RevokedTokensRepository } from './revoked-tokens.repository.js';

describe('AuthService', () => {
  const users = { findCredentials: vi.fn(), updateLastLogin: vi.fn(), createCustomer: vi.fn() };
  const passwords = { verify: vi.fn(), hash: vi.fn() };
  const tokens = { issue: vi.fn() };
  const revokedTokens = { revoke: vi.fn(), removeExpired: vi.fn() };
  const service = new AuthService(users as unknown as UsersRepository, passwords as unknown as PasswordHasher, tokens as unknown as TokenService, revokedTokens as unknown as RevokedTokensRepository);
  const input = { email: 'user@example.test', password: 'test-password' };

  beforeEach(() => {
    vi.resetAllMocks();
    passwords.verify.mockResolvedValue(true);
    tokens.issue.mockResolvedValue({ accessToken: 'token', expiresIn: 900 });
  });

  it.each(['ADMIN', 'STAFF', 'CUSTOMER'])('đăng nhập với vai trò %s', async (role) => {
    users.findCredentials.mockResolvedValue({ id: '1', email: input.email, fullName: null, role, isActive: true, passwordHash: 'hash' });
    const result = await service.login(input);
    expect(result.user.role).toBe(role);
    expect(result).not.toHaveProperty('passwordHash');
    expect(users.updateLastLogin).toHaveBeenCalledWith('1');
  });

  it('băm mật khẩu trước khi tạo tài khoản và không trả mật khẩu', async () => {
    passwords.hash.mockResolvedValue('hash');
    users.createCustomer.mockResolvedValue({ id: '1', email: input.email, fullName: null, role: 'CUSTOMER', passwordHash: 'hash' });
    const result = await service.register(input);
    expect(users.createCustomer).toHaveBeenCalledWith({ email: input.email, fullName: undefined, passwordHash: 'hash' });
    expect(result).toEqual({ id: '1', email: input.email, fullName: null, role: 'CUSTOMER' });
  });

  it('từ chối email đã đăng ký', async () => {
    passwords.hash.mockResolvedValue('hash');
    users.createCustomer.mockResolvedValue(null);
    await expect(service.register(input)).rejects.toBeInstanceOf(ConflictException);
  });

  it('thu hồi token hiện tại cho đến thời điểm hết hạn', async () => {
    await service.logout('token-id', 1800000000);
    expect(revokedTokens.revoke).toHaveBeenCalledWith('token-id', new Date(1800000000000));
  });

  it('kiểm tra mật khẩu giả nếu tài khoản không tồn tại', async () => {
    users.findCredentials.mockResolvedValue(null);
    passwords.verify.mockResolvedValue(false);
    await expect(service.login(input)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(passwords.verify).toHaveBeenCalledWith(input.password, undefined);
  });

  it.each([{ valid: false, active: true }, { valid: true, active: false }])('từ chối sai mật khẩu hoặc tài khoản bị khóa', async ({ valid, active }) => {
    users.findCredentials.mockResolvedValue({ id: '1', isActive: active, passwordHash: 'hash' });
    passwords.verify.mockResolvedValue(valid);
    await expect(service.login(input)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tokens.issue).not.toHaveBeenCalled();
  });
});
