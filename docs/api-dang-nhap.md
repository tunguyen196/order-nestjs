# API đăng ký và đăng nhập

`POST /auth/register` nhận JSON gồm `email`, `password` và `fullName` (không bắt buộc). Mật khẩu có từ 8 đến 128 ký tự; họ tên nếu gửi phải có từ 1 đến 120 ký tự sau khi bỏ khoảng trắng đầu và cuối. API không nhận vai trò từ client: tài khoản mới luôn là `CUSTOMER`.

Đăng ký thành công trả HTTP 201 với `id`, `email`, `fullName`, `role`. Sau đó dùng email và mật khẩu để gọi API đăng nhập. Dữ liệu không hợp lệ trả 400; email đã tồn tại trả 409. Giới hạn đăng ký là 5 lượt mỗi phút theo IP trên từng instance.

`POST /auth/login` dùng chung cho các tài khoản `ADMIN`, `STAFF` và `CUSTOMER` đang hoạt động. Gửi JSON gồm `email` và `password`. Vai trò được lấy từ cơ sở dữ liệu, không nhận từ client.

Đăng nhập thành công trả HTTP 200 với `accessToken`, `expiresIn` (giây) và `user` gồm `id`, `email`, `fullName`, `role`. Access token tồn tại 15 phút; API chưa hỗ trợ refresh token. Dùng token qua header `Authorization: Bearer <accessToken>` cho các endpoint được bảo vệ.

`POST /auth/logout` nhận access token qua header `Authorization: Bearer <accessToken>`, trả HTTP 204 nếu thành công. Token hiện tại bị thu hồi ngay; các phiên khác không bị ảnh hưởng. Token thiếu, hết hạn hoặc đã thu hồi nhận 401. Client cần xóa token khỏi nơi lưu trữ sau khi đăng xuất. Các mã token đã thu hồi hết hạn được dọn khi có lượt đăng xuất tiếp theo; database không lưu token thô.

Dữ liệu đầu vào không hợp lệ trả 400. Tài khoản không tồn tại, sai mật khẩu hoặc bị khóa trả 401 với cùng thông báo. Tối đa 5 lượt thử mỗi phút theo IP của từng instance; vượt giới hạn trả 429. Khi triển khai nhiều instance cần bộ lưu giới hạn dùng chung và cấu hình proxy đáng tin cậy.

Trước khi chạy, cấu hình `DATABASE_URL` và `JWT_SECRET` ngẫu nhiên ít nhất 32 byte trong `.env`, áp dụng các migration, sau đó chạy `npx.cmd prisma generate --config prisma7.config.ts`. Có thể tạo giá trị `JWT_SECRET` bằng `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"` rồi lưu vào `.env`; giữ bí mật và không dùng giá trị mẫu. Mật khẩu đăng ký được băm bằng `PasswordHasher` trước khi lưu. Công cụ tạo tài khoản `ADMIN` và `STAFF` chưa được triển khai. Không lưu hoặc chia sẻ mật khẩu thật trong mã nguồn hay tài liệu.
