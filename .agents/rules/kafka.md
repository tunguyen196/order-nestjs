# Quy tắc Kafka

Áp dụng khi tạo hoặc thay đổi producer, consumer hay event Kafka.

- Trước khi code, xác định producer, topic, consumer group, schema payload, khóa message và consumer chịu trách nhiệm xử lý event.
- Mỗi event phải có `eventId`, thời điểm phát sinh và định danh nghiệp vụ cần thiết, ví dụ `orderId`.
- Consumer phải idempotent: event bị gửi lại không được gây trừ kho, tạo đơn hoặc gửi thông báo trùng lặp.
- Log `topic`, `eventId`, mã định danh nghiệp vụ và nguyên nhân lỗi; không log dữ liệu nhạy cảm.
- Chỉ commit/ack message sau khi xử lý thành công. Xác định rõ chiến lược retry và xử lý message lỗi trước khi thêm cơ chế retry.
- Không dùng Kafka để che giấu phụ thuộc đồng bộ không cần thiết. Luồng cần phản hồi ngay cho người dùng phải có trạng thái rõ ràng, ví dụ `PENDING`, và API để kiểm tra kết quả.
