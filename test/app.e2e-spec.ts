import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from '../src/auth/prisma.service.js';
import { UsersRepository } from '../src/auth/users.repository.js';
import { PasswordHasher } from '@nestjs/authentication';
import { RevokedTokensRepository } from '../src/auth/revoked-tokens.repository.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const users = { findCredentials: vi.fn(), updateLastLogin: vi.fn(), findActiveById: vi.fn(), createCustomer: vi.fn() };
  const revokedIds = new Set<string>();
  const revokedTokens = {
    isRevoked: async (id: string) => revokedIds.has(id),
    revoke: async (id: string) => { revokedIds.add(id); },
    removeExpired: async () => {},
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    revokedIds.clear();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).overrideProvider(PrismaService).useValue({})
      .overrideProvider(UsersRepository).useValue(users)
      .overrideProvider(RevokedTokensRepository).useValue(revokedTokens)
      .overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('đăng nhập thành công và từ chối mật khẩu sai', async () => {
    const hash = await app.get(PasswordHasher).hash('mat-khau-thu-nghiem');
    users.findCredentials.mockResolvedValue({ id: 'user-1', email: 'user@example.test', fullName: null, role: 'ADMIN', isActive: true, passwordHash: hash });
    users.updateLastLogin.mockResolvedValue(undefined);
    const response = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'user@example.test', password: 'mat-khau-thu-nghiem' }).expect(200);
    expect(response.body.user.role).toBe('ADMIN');
    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(JSON.stringify(response.body)).not.toContain(hash);
    await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'user@example.test', password: 'sai' }).expect(401);
    await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'khong-hop-le', password: '' }).expect(400);
  });

  it('đăng ký khách hàng rồi đăng nhập, từ chối dữ liệu sai và email trùng', async () => {
    let saved: { id: string; email: string; fullName: string | null; role: 'CUSTOMER'; isActive: boolean; passwordHash: string } | undefined;
    users.createCustomer.mockImplementation(async (input: { email: string; fullName?: string; passwordHash: string }) => {
      if (saved) return null;
      saved = { id: 'user-1', email: input.email, fullName: input.fullName ?? null, role: 'CUSTOMER', isActive: true, passwordHash: input.passwordHash };
      return saved;
    });
    users.findCredentials.mockImplementation(async () => saved);
    const credentials = { email: 'customer@example.test', password: 'mat-khau-thu-nghiem', fullName: 'Khách hàng' };
    const response = await request(app.getHttpServer()).post('/auth/register').send(credentials).expect(201);
    expect(response.body).toEqual({ id: 'user-1', email: credentials.email, fullName: credentials.fullName, role: 'CUSTOMER' });
    expect(saved?.passwordHash).not.toBe(credentials.password);
    await request(app.getHttpServer()).post('/auth/login').send({ email: credentials.email, password: credentials.password }).expect(200);
    await request(app.getHttpServer()).post('/auth/register').send(credentials).expect(409);
    await request(app.getHttpServer()).post('/auth/register').send({ ...credentials, role: 'ADMIN' }).expect(400);
    await request(app.getHttpServer()).post('/auth/register').send({ ...credentials, password: 'ngan' }).expect(400);
  });

  it('đăng xuất thu hồi token hiện tại và giữ phiên đăng nhập khác', async () => {
    const passwordHash = await app.get(PasswordHasher).hash('mat-khau-thu-nghiem');
    const user = { id: 'user-1', email: 'user@example.test', fullName: null, role: 'CUSTOMER', isActive: true, passwordHash };
    users.findCredentials.mockResolvedValue(user);
    users.findActiveById.mockResolvedValue(user);
    const credentials = { email: user.email, password: 'mat-khau-thu-nghiem' };
    const first = await request(app.getHttpServer()).post('/auth/login').send(credentials).expect(200);
    const second = await request(app.getHttpServer()).post('/auth/login').send(credentials).expect(200);
    await request(app.getHttpServer()).post('/auth/logout').expect(401);
    await request(app.getHttpServer()).post('/auth/logout').set('Authorization', `Bearer ${first.body.accessToken}`).expect(204);
    await request(app.getHttpServer()).post('/auth/logout').set('Authorization', `Bearer ${first.body.accessToken}`).expect(401);
    await request(app.getHttpServer()).post('/auth/logout').set('Authorization', `Bearer ${second.body.accessToken}`).expect(204);
  });

  it('kiểm tra DTO: từ chối null, trường lạ và chuẩn hóa khoảng trắng', async () => {
    users.createCustomer.mockResolvedValue({ id: 'user-1', email: 'user@example.test', fullName: 'Tên', role: 'CUSTOMER' });
    const input = { email: '  user@example.test  ', password: 'mat-khau-thu-nghiem', fullName: '  Tên  ' };
    await request(app.getHttpServer()).post('/auth/register').send({ ...input, fullName: null }).expect(400);
    await request(app.getHttpServer()).post('/auth/register').send({ ...input, fullName: '  ' }).expect(400);
    await request(app.getHttpServer()).post('/auth/register').send({ ...input, role: 'ADMIN' }).expect(400);
    await request(app.getHttpServer()).post('/auth/register').send(input).expect(201);
    expect(users.createCustomer).toHaveBeenCalledWith(expect.objectContaining({ email: 'user@example.test', fullName: 'Tên' }));
  });

  afterEach(async () => {
    await app.close();
  });
});
