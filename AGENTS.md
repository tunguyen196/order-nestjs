# Quy tắc chung cho toàn dự án

## Mục đích

Xây dựng ứng dụng quản lý đơn hàng theo hướng microservice, dùng TypeScript, NestJS, Prisma, MySQL, Kafka, Next.js, Redux Toolkit và shadcn/ui.

## Nguyên tắc làm việc chung

- Trao đổi, tài liệu mới, tên nghiệp vụ và thông báo lỗi hướng tới người dùng phải viết bằng tiếng Việt rõ ràng, trừ thuật ngữ kỹ thuật, tên mã nguồn và API chuẩn.
- Đọc cấu trúc, quy ước và các thay đổi hiện có trước khi sửa mã. Không ghi đè hoặc xóa thay đổi không thuộc phạm vi yêu cầu.
- Chỉ thay đổi trong phạm vi yêu cầu; ưu tiên giải pháp đơn giản, dễ bảo trì và phù hợp MVP.
- Trước khi triển khai tính năng có nghiệp vụ, đọc `.agents/rules/phan-tich-nghiep-vu.md`.
- Khi thay đổi backend NestJS, đọc `.agents/rules/nestjs-backend.md`; khi làm việc với Kafka, đọc thêm `.agents/rules/kafka.md`.
- Khi thay đổi hành vi, bổ sung hoặc cập nhật kiểm thử tập trung tương ứng, sau đó chạy các lệnh kiểm tra phù hợp.
- Không đưa bí mật, token, mật khẩu, khóa API hoặc thông tin cá nhân vào mã nguồn, log, tài liệu hay commit.

## Tổ chức quy tắc

`AGENTS.md` chỉ chứa nguyên tắc áp dụng cho mọi phần của dự án. Quy tắc theo nghiệp vụ hoặc công nghệ nằm trong `.agents/rules/` và chỉ được áp dụng khi công việc liên quan.
