# Cơ sở dữ liệu Order Service

## Phạm vi

Database `order` là sở hữu của **Order Service**. Ngoài dữ liệu đơn hàng, nó
lưu tài khoản đăng nhập cho MVP; không tạo khóa ngoại sang dữ liệu của Product
Service.

Khi tạo đơn, dữ liệu sản phẩm (`productId`, tên và đơn giá) được lưu thành bản
chụp trong `order_items`. Vì vậy lịch sử đơn hàng vẫn chính xác nếu sản phẩm
đổi tên hoặc đổi giá sau này.

## Mô hình dữ liệu

```text
orders 1 ──── * order_items

orders (transaction nghiệp vụ)
  └── outbox_events (event chờ phát lên Kafka)

users (tài khoản đăng nhập trong MVP)

processed_events (event Kafka đã được một consumer group xử lý)
```

| Bảng | Mục đích |
| --- | --- |
| `orders` | Trạng thái và tổng tiền của đơn hàng. |
| `order_items` | Các dòng sản phẩm, đơn giá và thành tiền tại thời điểm đặt. |
| `users` | Email đăng nhập duy nhất, mật khẩu đã băm, tên hiển thị, vai trò, trạng thái hoạt động và thời điểm đăng nhập gần nhất. |
| `revoked_access_tokens` | Mã định danh và thời hạn của access token đã bị thu hồi khi đăng xuất. |
| `outbox_events` | Event được tạo cùng transaction với dữ liệu nghiệp vụ và phát lên Kafka sau đó. |
| `processed_events` | Khóa chống xử lý lặp theo cặp `eventId` và `consumerGroup`. |

Tiền được lưu bằng `Int` theo VND, ví dụ `125000`, không dùng `Float`.

## Tài khoản đăng nhập

`users.email` là duy nhất. `password_hash` chỉ được ghi giá trị tạo từ thuật
toán băm mật khẩu; không lưu hoặc ghi log mật khẩu gốc. Từ chối đăng nhập khi
`is_active` là `false`. Các vai trò hiện có là `ADMIN`, `STAFF` và `CUSTOMER`.
Phân quyền API sẽ được bổ sung cùng tính năng xác thực/phân quyền.

## Trạng thái đơn hàng

```text
PENDING ──(đủ tồn kho)──> CONFIRMED
   │
   └──(không đủ tồn kho / bị hủy)──> CANCELLED
```

Order Service tạo đơn ở `PENDING`. Product Service nhận event yêu cầu giữ kho
và phát kết quả qua Kafka. Order Service cập nhật sang `CONFIRMED` hoặc
`CANCELLED` sau khi nhận kết quả.

## Event Kafka

| Topic dự kiến | Producer | Consumer | Mục đích |
| --- | --- | --- | --- |
| `order.created` | Order Service | Product Service | Yêu cầu kiểm tra/giữ tồn kho. |
| `stock.reserved` | Product Service | Order Service | Xác nhận kho đã được giữ. |
| `stock.rejected` | Product Service | Order Service | Báo không đủ tồn kho. |
| `order.confirmed` | Order Service | Notification Service | Yêu cầu gửi thông báo. |

Mọi event cần có `eventId`, `occurredAt` và khóa nghiệp vụ như `orderId`.
Consumer kiểm tra `processed_events` trong cùng transaction xử lý để bảo đảm
event được gửi lại không gây hiệu ứng trùng lặp.

## Cấu hình môi trường

Tạo `.env` từ mẫu bên dưới và không commit file này:

```env
DATABASE_URL="mysql://<user>:<password>@localhost:3306/order"
```

## Lệnh Prisma

Các lệnh chạy trên Windows nên dùng đuôi `.cmd` nếu PowerShell chặn script:

```powershell
npx.cmd prisma validate
npx.cmd prisma migrate dev --name init_order_management
npx.cmd prisma generate
```

Môi trường production chỉ chạy migration đã được commit:

```powershell
npx.cmd prisma migrate deploy
```

Không chạy `migrate reset` với database có dữ liệu cần giữ.
