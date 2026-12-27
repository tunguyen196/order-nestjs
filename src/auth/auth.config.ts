export function getJwtSecret(value: string | undefined): string {
  if (!value || !value.trim() || Buffer.byteLength(value, 'utf8') < 32 || /^<.*>$/.test(value)) {
    throw new Error('JWT_SECRET chưa được cấu hình hợp lệ. Hãy đặt khóa ngẫu nhiên tối thiểu 32 byte trong .env hoặc biến môi trường.');
  }
  return value;
}
