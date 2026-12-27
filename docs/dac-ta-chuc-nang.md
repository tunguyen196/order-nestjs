# Đặc tả chức năng hệ thống quản lý đơn hàng

## Mục tiêu và phạm vi

Xây dựng ứng dụng giúp khách hàng đặt hàng và theo dõi kết quả, nhân viên quản lý sản phẩm, tồn kho và đơn hàng. Dự án cũng là môi trường thực hành tách service, giao tiếp bất đồng bộ qua Kafka và xử lý lỗi trong hệ thống phân tán.

Đây là **đề xuất để thống nhất phạm vi**, chưa phải danh sách chức năng đã triển khai. Hiện repository có khung NestJS, schema, migration và API đăng ký/đăng nhập; chưa có API xử lý đơn hàng. Các quyết định về ranh giới service, thanh toán và quy trình vận hành cần được xác nhận trước khi triển khai.

## Người sử dụng

| Người dùng | Nhu cầu chính |
| --- | --- |
| Khách hàng | Đăng nhập, xem sản phẩm, đặt hàng, xem và hủy đơn của mình. |
| Nhân viên | Quản lý sản phẩm, tồn kho và theo dõi đơn hàng. |
| Quản trị viên | Thực hiện chức năng của nhân viên và quản lý tài khoản, vai trò. |

## Chức năng đề xuất cho MVP

| Nhóm | Chức năng | Điều kiện thành công và lỗi chính |
| --- | --- | --- |
| Tài khoản | Đăng ký, đăng nhập, đăng xuất, xem thông tin cá nhân. | Email hợp lệ và duy nhất; mật khẩu được băm; thông báo đăng nhập thất bại chung cho thông tin sai hoặc tài khoản bị khóa. |
| Phân quyền | Quản trị viên xem tài khoản, khóa/mở khóa và gán vai trò `ADMIN`, `STAFF`, `CUSTOMER`. | Người không đủ quyền bị từ chối; tài khoản bị khóa không được đăng nhập. |
| Sản phẩm | Khách hàng xem danh sách, tìm kiếm và xem chi tiết sản phẩm đang bán; nhân viên tạo, sửa và ngừng bán. | Tên, giá và trạng thái hợp lệ; sản phẩm ngừng bán không nhận đơn mới. |
| Kho | Nhân viên xem tồn kho, nhập và điều chỉnh số lượng; hệ thống giữ kho khi nhận yêu cầu đặt hàng. | Số lượng hợp lệ; không giữ vượt tồn kho khả dụng; ghi nhận lý do điều chỉnh. |
| Đơn hàng | Khách hàng tạo đơn từ sản phẩm và số lượng, xem danh sách/chi tiết đơn của mình. Nhân viên xem và lọc đơn. | Giá được lấy từ nguồn sản phẩm đáng tin cậy, không tin giá do client gửi; lưu snapshot tên, giá và tổng tiền tại thời điểm đặt. |
| Hủy đơn | Khách hàng yêu cầu hủy đơn của mình; nhân viên xử lý theo quyền. | Chỉ hủy ở trạng thái được phép; kho đã giữ phải được giải phóng một lần. Chính sách thời điểm hủy cần thống nhất. |
| Thông báo | Thông báo kết quả đơn được xác nhận hoặc bị hủy. | Có bản ghi trạng thái gửi và retry khi lỗi; kênh gửi cụ thể cần thống nhất. |

MVP dự kiến dùng VND, số lượng nguyên dương; tổng tiền là tổng giá tại thời điểm đặt nhân số lượng. Chưa đề xuất tích hợp thanh toán, vận chuyển, mã giảm giá hoặc hoàn tiền trong MVP.

## Kiến trúc service đề xuất

```mermaid
flowchart LR
  UI[Next.js] --> API[API Gateway hoặc API của từng service]
  API --> Auth[Auth / User]
  API --> Product[Product / Inventory]
  API --> Order[Order]
  Order --> Kafka[Kafka]
  Kafka --> Product
  Product --> Kafka
  Kafka --> Order
  Kafka --> Notify[Notification]
```

| Service | Trách nhiệm và dữ liệu sở hữu |
| --- | --- |
| Auth / User | Thông tin tài khoản, xác thực và vai trò. |
| Product / Inventory | Sản phẩm, giá, tồn kho và các lần giữ/giải phóng kho. |
| Order | Đơn hàng, snapshot sản phẩm, lịch sử trạng thái và sự kiện cần phát. |
| Notification | Nhận sự kiện, tạo và theo dõi thông báo. |

Mỗi service sở hữu dữ liệu của mình; service khác không truy cập trực tiếp database hoặc tạo khóa ngoại xuyên service. Đây là kiến trúc mục tiêu: bảng `users` hiện nằm trong schema Order Service như một lựa chọn MVP trước đó. Cần quyết định giữ chung tạm thời hay chuyển sang Auth / User Service trước khi thực hiện migration hoặc tạo API. Gateway là lựa chọn triển khai, chưa bắt buộc cho MVP.

## Luồng đặt và hủy đơn

1. Khách hàng gửi sản phẩm và số lượng. Order Service kiểm tra đầu vào, lấy thông tin sản phẩm và giá hiện hành từ Product Service, rồi lưu đơn `PENDING` cùng snapshot và outbox event trong một transaction. API trả mã đơn và trạng thái `PENDING` để khách hàng theo dõi.
2. Order Service phát `order.created`; Product Service kiểm tra và giữ kho nguyên tử theo mã đơn. Service phát `stock.reserved` nếu giữ đủ hoặc `stock.rejected` nếu không đủ.
3. Order Service nhận kết quả, chuyển `PENDING` sang `CONFIRMED` hoặc `CANCELLED`, lưu thay đổi cùng outbox event. Notification Service nhận kết quả và gửi thông báo.
4. Khi hủy, Order Service phát yêu cầu hủy; Product Service giải phóng phần kho đã giữ nếu có. Việc hủy đồng thời với kết quả giữ kho cần được xử lý theo trạng thái giữ kho và mã đơn, để kết quả đến muộn không làm xác nhận lại đơn đã hủy.

Theo mô hình hiện tại, trạng thái lưu trong Order là `PENDING`, `CONFIRMED`, `CANCELLED`. Trước khi triển khai hủy, cần quyết định có thêm trạng thái đang giải phóng kho hay không, thời gian chờ xử lý và cách vận hành khi service không phản hồi. Khách hàng xem trạng thái qua API; không coi `PENDING` là đã đặt thành công.

## Kafka và độ tin cậy

Các topic sau là hợp đồng **dự kiến**, cần chốt schema và phiên bản trước khi lập trình:

| Topic | Producer | Consumer group dự kiến | Mục đích |
| --- | --- | --- | --- |
| `order.created` | Order | `product-stock-reservation` | Yêu cầu giữ kho. |
| `stock.reserved` | Product | `order-stock-result` | Báo giữ kho thành công. |
| `stock.rejected` | Product | `order-stock-result` | Báo không thể giữ kho. |
| `order.confirmed` | Order | `notification-order-result` | Thông báo đơn đã xác nhận. |
| `order.cancelled` | Order | `product-stock-release`, `notification-order-result` | Giải phóng kho và thông báo hủy. |

Mỗi message có `eventId`, `occurredAt`, phiên bản schema và `orderId`; key là `orderId` để các sự kiện cùng đơn được phân vùng theo cùng khóa. Nội dung `order.created` cần danh sách `productId`, số lượng; kết quả kho cần mã đơn và lý do thất bại an toàn khi có. Không đưa mật khẩu, token hoặc dữ liệu cá nhân không cần thiết vào event.

Mỗi consumer ghi nhận `eventId` đã xử lý cùng transaction với thay đổi dữ liệu để xử lý lặp an toàn; commit offset sau khi xử lý thành công. Dùng transactional outbox cho thay đổi nghiệp vụ và event cần phát; publisher có thể gửi lại nên consumer vẫn phải idempotent. Lỗi tạm thời được retry có giới hạn và có khoảng chờ; lỗi kéo dài chuyển sang hàng đợi lỗi để vận hành kiểm tra và xử lý lại. Với thông báo qua nhà cung cấp bên ngoài cần khóa idempotency hoặc cơ chế đối soát riêng: chỉ lưu `eventId` trong database không tự đảm bảo nhà cung cấp không gửi trùng.

## Thứ tự triển khai đề xuất

1. Thống nhất phạm vi và ranh giới service; chuẩn bị môi trường MySQL, Kafka, cấu hình và kiểm thử.
2. Xây dựng tài khoản, xác thực và phân quyền; quản lý sản phẩm, tồn kho.
3. Tạo và tra cứu đơn, triển khai outbox và luồng giữ kho qua Kafka.
4. Xử lý hủy, giải phóng kho, thông báo, retry và theo dõi lỗi.
5. Xây dựng giao diện Next.js cho khách hàng và nhân viên; kiểm thử các luồng từ đầu đến cuối.

## Cần thống nhất trước khi triển khai

- Tài khoản thuộc service riêng ngay từ đầu hay dùng chung database Order trong MVP?
- Ai được tạo hoặc thay đổi vai trò nhân viên? Hiện khách hàng có thể tự đăng ký với vai trò `CUSTOMER`.
- Khách hàng được hủy đơn ở trạng thái nào? Khi nào kho đã giữ được giải phóng?
- Thông báo hiển thị trong ứng dụng hay gửi email? Có cần thanh toán hoặc giao hàng trong phiên bản đầu không?
- Sản phẩm có nhiều biến thể, nhiều kho hoặc đơn vị tiền tệ ngoài VND không?
