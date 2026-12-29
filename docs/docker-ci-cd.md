# Docker, CI và tự xây dựng CD

## Các khái niệm

- **Dockerfile** mô tả cách đóng gói ứng dụng và các thư viện thành image. Container là một instance chạy từ image đó.
- **CI** tự cài dependencies, kiểm tra mã, chạy test và thử build/chạy container mỗi khi có thay đổi trên GitHub.
- **CD** đưa phiên bản đã kiểm tra tới nơi triển khai. Quy trình CD phụ thuộc registry, máy chủ và cách phát hành bạn chọn.

Repository có Dockerfile, Docker Compose, GitHub Actions CI và job `deploy-local` để thử CD trên runner Windows của bạn. Job này chỉ chạy khi push hoặc merge vào `main` sau khi hai job CI thành công; runner và Docker Desktop cần đang chạy.

## 1. Chuẩn bị môi trường

Cài Docker Desktop và bảo đảm Docker Engine đang chạy. Tại thư mục `order-nest`, kiểm tra `docker compose version`. Chuẩn bị MySQL và file `.env.docker` riêng, chứa `DATABASE_URL` và `JWT_SECRET` đủ mạnh theo [tài liệu API](./api-dang-nhap.md). Không commit file này, không đưa khóa vào Dockerfile hay build argument.

Nếu bạn đã có `.env` và chưa tạo `.env.docker`, tạo bản sao rồi chỉnh sửa bản sao:

```powershell
Copy-Item .env .env.docker
notepad .env.docker
```

Trong container, `localhost` là chính container. Nếu MySQL chạy trên máy Windows qua Docker Desktop, đổi hostname trong `DATABASE_URL` của môi trường container thành `host.docker.internal`; nếu MySQL chạy trong container khác, dùng tên service/container trên cùng Docker network. Tài khoản MySQL cần có quyền truy cập từ host tương ứng. Cần đặt URL phù hợp trong file env riêng cho container; không ghi đè URL đang dùng cho môi trường khác.

## 2. Build và chạy ứng dụng với Docker Compose

```powershell
docker compose up --build -d app
docker compose logs -f app
```

Khi ứng dụng chạy, mở `http://localhost:3000/`; phản hồi hiện tại là `Hello World!`. Nhấn `Ctrl+C` để thoát xem log; ứng dụng vẫn chạy nền. Dừng container bằng `docker compose stop app`, chạy lại bằng `docker compose start app`. Nếu cổng 3000 đã được dùng, đổi mapping trong `compose.yaml` thành `3001:3000` rồi truy cập cổng 3001.

Compose hiện dùng MySQL đã cấu hình trong `DATABASE_URL`; nó không tự tạo container MySQL. Nếu ứng dụng hoặc bảng chưa tồn tại, thực hiện bước migration bên dưới trước khi gọi API cần database.

Dockerfile dùng các stage riêng để cài dependencies, tạo Prisma Client, biên dịch và chạy ứng dụng bằng user `node`. Image runtime chỉ chứa dependencies production và mã đã build. `.dockerignore` loại `.env*`, `node_modules`, Git và output cũ khỏi build context.

## 3. Áp dụng migration

Migration là thao tác thay đổi database: xác nhận đã chọn đúng database, đã sao lưu phù hợp và xem nội dung các migration trước khi chạy. Build stage migration rồi chạy **một lần cho mỗi lần phát hành**, trước khi chạy phiên bản ứng dụng cần schema mới:

```powershell
docker compose build migrate
docker compose run --rm migrate
```

`migrate deploy` chỉ áp dụng migration đang chờ; nó không tạo migration mới. Service `migrate` thuộc profile `tools` và chỉ chạy khi được gọi rõ ràng, không chạy cùng `docker compose up`. Nếu triển khai nhiều instance, chỉ một bước phát hành thực hiện migration. Bản migration và ứng dụng phải được build từ cùng commit.

## 4. CI hiện có chạy như thế nào?

File `.github/workflows/node.js.yml` tự chạy khi push lên `main`, khi tạo/cập nhật pull request vào `main`, hoặc khi chạy thủ công trong tab **Actions**:

1. Dùng Node.js 24 và `npm ci` theo `package-lock.json`.
2. Kiểm tra Prisma schema, tạo client, chạy lint, unit test, HTTP test và build NestJS.
3. Khi bước trên thành công, tạo `.env.docker` thử nghiệm trên runner rồi dùng `docker compose build app migrate` để build cả hai image.
4. Dùng `docker compose up -d --no-build app` để khởi chạy ứng dụng, kiểm tra `GET /` rồi dừng các container kiểm thử.

URL database trong CI chỉ là placeholder để Prisma đọc cấu hình; kiểm thử HTTP hiện dùng repository giả lập. Kiểm tra container xác nhận ứng dụng khởi động, **không xác nhận kết nối MySQL hoặc migration**. Sau CI, job `deploy-local` build và cập nhật container `order-nest` trên máy Windows có runner; không publish image lên registry.

Runner cần đọc file `.env.docker` tại thư mục dự án `Desktop\New folder\order-nest` trong tài khoản Windows chạy runner. Job dùng file đó trong workspace của runner và kiểm tra `http://127.0.0.1:3000/`; nó không chạy migration hoặc rollback tự động. Nếu cổng 3000 đang do ứng dụng khác chiếm, cần giải phóng cổng trước khi deploy. Chỉ dùng self-hosted runner với code và người đóng góp đáng tin cậy: workflow có thể chạy lệnh trên máy runner.

Đưa các file lên GitHub, mở **Actions → Node.js CI** và chọn lần chạy để xem log từng bước. Nếu workflow thất bại, mở bước màu đỏ để xem lỗi; sửa trên nhánh rồi push lại. Không thêm `.env` hoặc secret vào log.

## 5. Tùy chọn: publish image lên GHCR

GitHub Container Registry (GHCR) là nơi lưu image, ví dụ `ghcr.io/<owner>/<repository>:<commit-sha>`. Publish image chưa có nghĩa là ứng dụng đã được triển khai lên server.

### Bước 5.1: Chọn thời điểm publish

Một lựa chọn đơn giản là publish khi có push lên `main` **sau khi CI thành công**. Trước khi bật, kiểm tra quyền Actions trong GitHub repository: **Settings → Actions → General → Workflow permissions**. Bước publish cần `packages: write` cho `GITHUB_TOKEN`; package có thể cần cấu hình quyền truy cập tùy tổ chức. Không dùng token cá nhân nếu `GITHUB_TOKEN` đã đủ quyền.

### Bước 5.2: Thêm job publish vào cuối `.github/workflows/node.js.yml`

Bạn tự thêm job sau vào cùng cấp với `kiem-tra` và `docker`, dưới `jobs:`. `needs: [kiem-tra, docker]` bảo đảm chỉ publish khi cả hai job đã qua; điều kiện `if` tránh publish pull request:

```yaml
  publish:
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    needs: [kiem-tra, docker]
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v6
      - name: Chuẩn hóa tên image
        run: echo "IMAGE=ghcr.io/${GITHUB_REPOSITORY,,}" >> "$GITHUB_ENV"
      - name: Đăng nhập GHCR
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - name: Build và publish theo commit
        env:
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -t "$IMAGE:$IMAGE_TAG" .
          docker push "$IMAGE:$IMAGE_TAG"
```

Job này build lại image từ đúng commit sau khi CI qua và gắn tag SHA đầy đủ. Muốn publish cả migration image, thêm một lệnh `docker build --target migrate` và push với tag riêng có cùng SHA. Chỉ cấp `packages: write` cho job publish. Để tăng độ an toàn chuỗi cung ứng, bạn có thể pin các action vào commit SHA đã kiểm chứng và cập nhật định kỳ.

### Bước 5.3: Kiểm tra

Push thay đổi, theo dõi **Actions**, sau đó mở **Packages** của repository/account để xem image và tag SHA. Chú ý quyền package: server cần quyền pull nếu package private. Đừng chạy `docker login` với token trong command line hoặc commit file cấu hình chứa token; dùng cách đăng nhập an toàn của registry trên server.

## 6. Tự triển khai lên server

Chưa có thông tin server nên chưa có job deploy cụ thể. Khi đã chọn VPS hoặc nền tảng cloud, thiết kế bước deploy theo trình tự:

1. Cấu hình database, network, `DATABASE_URL`, `JWT_SECRET` và quyền kéo image bằng cơ chế secret của môi trường đích. Không lấy `.env` trên máy cá nhân đưa lên Git.
2. Chọn **cùng commit SHA** của image ứng dụng và migration. Chạy migration image một lần với cấu hình database đích. Nếu thất bại, dừng phát hành và điều tra; không chạy `migrate reset`.
3. Kéo image ứng dụng theo SHA, cập nhật container/service với các biến môi trường cần thiết, sau đó kiểm tra `GET /` và thử luồng nghiệp vụ phù hợp.
4. Giữ lại image của phiên bản trước để rollback ứng dụng khi cần. Việc rollback image không tự hoàn tác migration; phải đánh giá tính tương thích schema trước mỗi lần phát hành.
5. Chỉ khi quy trình thủ công đã ổn định, chuyển các bước trên thành job deploy. Dùng GitHub Environment để quản lý secret và tùy chọn phê duyệt; hạn chế quyền truy cập server và tránh in bí mật trong log.

Endpoint `GET /` hiện chỉ chứng minh tiến trình trả HTTP, chưa phải readiness check cho MySQL. Việc kiểm tra đầy đủ database, cấu hình proxy, TLS, rate limit dùng chung và chiến lược rollback cần được thiết kế theo môi trường triển khai thực tế.
