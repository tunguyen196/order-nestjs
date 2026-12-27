# Quy tắc backend NestJS

Áp dụng khi thay đổi mã NestJS.

## Phân tách trách nhiệm

- Tổ chức mỗi module theo cấu trúc Nest CLI: controller, service và module ở thư mục chức năng; đặt DTO class trong `dto/` và entity cần dùng trong `entities/`. Dùng `class-validator` và `ValidationPipe` để kiểm tra DTO, giữ lại repository riêng cho truy vấn Prisma.
- DTO hoặc schema chỉ định nghĩa và kiểm tra dữ liệu vào; không chứa logic nghiệp vụ.
- Controller hoặc message handler chỉ xử lý giao thức: nhận dữ liệu, gọi service và trả kết quả hoặc xác nhận message.
- Service chứa quy tắc nghiệp vụ và điều phối luồng xử lý.
- Repository hoặc Prisma service chỉ thực hiện truy vấn dữ liệu. Không đặt truy vấn Prisma trong controller.
- Không trả trực tiếp Prisma model ra API; ánh xạ sang kiểu phản hồi phù hợp.

## Exception, validation và logging

- Kiểm tra mọi body, param, query và payload từ bên ngoài trước khi xử lý.
- Dùng HTTP exception phù hợp của NestJS cho REST API. Không trả stack trace, lỗi cơ sở dữ liệu, bí mật hoặc chi tiết nội bộ cho client.
- Ghi log bằng `Logger` của NestJS với mã request/event và ngữ cảnh an toàn như `orderId`. Không log mật khẩu, token hoặc toàn bộ dữ liệu cá nhân.
- Ghi log lỗi tại ranh giới xử lý phù hợp và giữ nguyên exception có ý nghĩa để lớp trên chuyển đổi thành phản hồi đúng.
