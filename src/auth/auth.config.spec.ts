import { getJwtSecret } from './auth.config.js';

describe('cấu hình JWT', () => {
  it.each([undefined, '', 'ngan', '<chuoi-ngau-nhien-it-nhat-32-byte>'])('từ chối khóa thiếu hoặc không hợp lệ', (value) => {
    expect(() => getJwtSecret(value)).toThrow('JWT_SECRET');
  });

  it('giữ nguyên khóa hợp lệ', () => {
    const secret = 'chuoi-kiem-thu-co-do-dai-hon-32-byte';
    expect(getJwtSecret(secret)).toBe(secret);
  });
});
