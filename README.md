<p align="center">
  <img src="docs/images/logo.svg" alt="PetBacker Academic Prototype" width="460">
</p>

<p align="center">
  <b>Bản mô phỏng học thuật của sàn dịch vụ chăm sóc thú cưng PetBacker</b><br>
  Dựng từ báo cáo Object-Oriented Analysis and Design (Phân tích thiết kế hệ thống thông tin) của nhóm
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-24212b?logo=nextdotjs&logoColor=white">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-0ea5e9?logo=tailwindcss&logoColor=white">
  <img alt="PostgreSQL 14+" src="https://img.shields.io/badge/PostgreSQL-14%2B-4169e1?logo=postgresql&logoColor=white">
  <img alt="Prisma 6" src="https://img.shields.io/badge/Prisma-6-2d3748?logo=prisma&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-E2E-2ead33">
</p>

<p align="center"><b>Developer: Dinh Hoang Viet</b></p>

<p align="center">
  <a href="docs/report.pdf.pdf">Báo cáo Object-Oriented Analysis and Design (Phân tích thiết kế hệ thống thông tin)</a> ·
  <a href="docs/API.md">Tài liệu API</a> ·
  <a href="https://petbacker-academic-clone.vercel.app/api-docs">Swagger (bản đang chạy)</a> ·
  <a href="docs/TAI_LIEU_DA_REVIEW.md">Tài liệu đã review</a> ·
  <a href="#cài-đặt-và-chạy">Cài đặt</a> ·
  <a href="#kịch-bản-demo-chính-khoảng-10-thao-tác-lớn">Kịch bản demo</a>
</p>

> [!IMPORTANT]
> Đây là sản phẩm phục vụ môn học, **không phải trang chính thức của PetBacker** và không liên kết với PetBacker. Người dùng, thú cưng, bài đăng và đánh giá đều là dữ liệu hư cấu. Thanh toán là mô phỏng, không có tiền thật nào được chuyển hay hoàn.

![Trang chủ](docs/images/home.webp)

## Mục lục

1. [Thông tin](#1-thông-tin)
2. [Quy trình phát triển và cách demo](#2-quy-trình-phát-triển-và-cách-demo)
3. [Những phần chưa rõ khi dựng lại](#3-những-phần-chưa-rõ-khi-dựng-lại)
4. [Code và tác dụng từng trang](#4-code-và-tác-dụng-từng-trang)
5. [Cần cải thiện và làm rõ để phát triển tiếp](#5-cần-cải-thiện-và-làm-rõ-để-phát-triển-tiếp)
6. [Quy trình test](#6-quy-trình-test)
7. [Bảng diagram ứng với thao tác](#7-bảng-diagram-ứng-với-thao-tác)

---

## 1. Thông tin

### Mục đích

Báo cáo Object-Oriented Analysis and Design (Phân tích thiết kế hệ thống thông tin) của nhóm khảo sát ứng dụng PetBacker rồi mô tả lại bằng use case, activity, sequence, class, ERD và state diagram. Project này biến các sơ đồ đó thành một web chạy được, để:

- kiểm tra thiết kế trong báo cáo có khép kín từ đầu đến cuối hay không;
- demo được từng use case trên cơ sở dữ liệu thật thay vì chỉ trình bày hình vẽ;
- chỉ ra những chỗ báo cáo còn thiếu hoặc chưa thống nhất.

### Người dùng

| Vai trò | Làm được gì |
|---|---|
| **Visitor** | Xem danh mục, tìm dịch vụ, xem bài đăng và hồ sơ Backer |
| **Pet Owner** | Quản lý thú cưng, gửi yêu cầu, so sánh báo giá, đặt và thanh toán, đóng booking, đánh giá, báo tranh chấp |
| **Backer** | Đăng dịch vụ, xem việc phù hợp, gửi báo giá, cập nhật tình hình thú cưng, hoàn thành việc |

Một tài khoản có thể vừa là Pet Owner vừa là Backer, đúng theo báo cáo.

### Phạm vi

Đã triển khai, đầy đủ hoặc một phần, **32 trong 33 use case** của Visitor, Pet Owner và Backer (UC-01 đến UC-33). Một số use case chỉ làm một phần, xem [mục 5](#5-cần-cải-thiện-và-làm-rõ-để-phát-triển-tiếp). Đây là mức triển khai, **không phải kết quả nghiệm thu**: từng use case được nghiệm thu riêng theo bảng RTM và bảng test web của nhóm.

| Không làm | Lý do |
|---|---|
| UC-28 Complete Approval Checklist | Phụ thuộc quy trình duyệt của Platform Operations, vốn không được mô hình hóa |
| UC-34 đến UC-40 (Platform Operations) | Báo cáo chỉ mô tả ở mức nghiệp vụ, không có giao diện, quyền hay bảng dữ liệu |

### Tech stack

| Lớp | Công nghệ | Dùng để |
|---|---|---|
| Giao diện | Next.js 16 (App Router), React 19, Tailwind CSS 4, Lucide | Trang, component, responsive, biểu tượng |
| API | Next.js Route Handlers, Zod 4 | 47 endpoint, kiểm tra dữ liệu đầu vào |
| Cơ sở dữ liệu | PostgreSQL 14+, Prisma 6 | Lưu trữ, migration, transaction |
| Đăng nhập | bcryptjs, jose | Băm mật khẩu, ký cookie phiên |
| Kiểm thử | Vitest 5, Playwright 1.66 | Test luật nghiệp vụ và test trên trình duyệt |
| Chất lượng code | TypeScript 5, ESLint 9 | Kiểm tra kiểu, giữ ranh giới giữa backend và frontend |

### Cài đặt và chạy

Cần có **Node.js 20.9+** và **PostgreSQL 14+** đã cài trên máy. Chạy test E2E thì cần thêm Google Chrome.

```bash
git clone https://github.com/Vitchann/PetBacker-academic-clone.git
cd PetBacker-academic-clone
npm install

npm run db:local     # tạo PostgreSQL riêng cho project ở cổng 55432 và tự ghi file .env
npm run db:migrate   # tạo bảng
npm run db:seed      # nạp dữ liệu demo
npm run dev          # mở http://localhost:3000
```

`npm run db:local` không đụng đến PostgreSQL có sẵn trên máy. Nếu muốn dùng server của bạn, copy `.env.example` thành `.env`, điền `DATABASE_URL` và `SESSION_SECRET`, rồi bỏ qua lệnh này.

| Lệnh | Tác dụng |
|---|---|
| `npm run build`, rồi `npm start` | Build và chạy bản production |
| `npm run db:reset` | **Xóa toàn bộ dữ liệu** rồi tạo lại bảng và nạp lại dữ liệu demo |
| `npm run db:local:stop` | Tắt PostgreSQL riêng của project |
| `npm test` | Unit test |
| `npm run test:e2e` | Test trên trình duyệt |
| `npm run lint`, `npm run typecheck` | Kiểm tra code |

> Trên Windows, hãy tắt `npm run dev` trước khi chạy `npm run build`. Nếu không, Prisma sẽ báo lỗi file đang bị khóa.

### Tài khoản demo

Mật khẩu chung là giá trị `DEMO_PASSWORD` trong file `.env` (mặc định lấy từ `.env.example`).

| Email | Tên | Dùng để demo |
|---|---|---|
| `owner@petcare.test` | Mai Tran | Pet Owner có request và booking ở mọi trạng thái |
| `backer@petcare.test` | Linh Pham | Backer có bài đăng, việc mới và booking đang chạy |
| `both@petcare.test` | Alex Le | Một tài khoản có cả hai vai trò |

### Bản đang chạy và cấu hình

| Mục | Giá trị |
|---|---|
| Bản demo | https://petbacker-academic-clone.vercel.app (Vercel). Trang Swagger: `/api-docs` |
| Phiên bản | Nhánh `main`, commit `6195f6e` ngày 19/12/2026. Mã ứng dụng ở `ba90b60` (đã ghép W1, W2, W3, W4); các commit sau đó chỉ đổi tài liệu. Vercel tự deploy từ `main` |
| Cơ sở dữ liệu | PostgreSQL của Render (Singapore), gói miễn phí, hết hạn khoảng giữa 01/2027. Đã áp đủ 3 migration ngày 19/12/2026 |
| Migration, theo thứ tự | `20261216000000_init`, `20261218000000_quotation_versions`, `20261218010000_pet_profile` |

Biến môi trường (xem [.env.example](.env.example), không đưa giá trị thật vào Git):

| Biến | Bắt buộc | Tác dụng |
|---|---|---|
| `DATABASE_URL` | Có | Chuỗi kết nối PostgreSQL 14+. `npm run db:local` tự tạo cho bản chạy trên máy |
| `SESSION_SECRET` | Có | Khóa ký cookie phiên |
| `APP_URL` | Có | Địa chỉ gốc, dùng trong liên kết chia sẻ và liên kết đặt lại mật khẩu |
| `DEMO_PASSWORD` | Có khi nạp dữ liệu | Mật khẩu chung của các tài khoản demo. Hãy đặt giá trị riêng trước khi nạp dữ liệu cho bản công khai |
| `PASSWORD_RESET_LINK_LOG` | Không | Liên kết đặt lại mật khẩu được ghi vào log khi chạy trên máy, không ghi trên Vercel trừ khi đặt `1` |
| `TEST_DATABASE_URL` | Khi chạy E2E | Database riêng, tên **kết thúc bằng `_test`**, bị xóa và nạp lại mỗi lần chạy |

**Dữ liệu mẫu** (sau `npm run db:seed` trên database trống): 9 người dùng, 11 bài đăng, 7 thú cưng, 22 yêu cầu, 15 báo giá, 13 booking, 14 lượt thanh toán, 9 đánh giá, 15 hội thoại, 1 yêu cầu hỗ trợ. Ngày trong dữ liệu mẫu tính theo thời điểm nạp.

**Giới hạn đã biết:**
- Thanh toán chỉ mô phỏng, không có tiền thật, không lưu thông tin thẻ.
- Không gửi email thật và không có đăng nhập mạng xã hội.
- Ảnh lưu trong PostgreSQL, tìm kiếm lọc trong bộ nhớ, chat hỏi lại server mỗi 4 giây.
- Bản Vercel dùng gói miễn phí và database sẽ hết hạn; chưa có giới hạn số lần gọi API.
- Bộ E2E chỉ chạy trên máy với database `_test`. Không chạy `npm run db:reset` hoặc E2E trên database demo hay database của Vercel.

---

## 2. Quy trình phát triển và cách demo

### Bám theo báo cáo như thế nào

Khi các nguồn khác nhau, thứ tự ưu tiên là: **báo cáo** (chức năng, quyền, dữ liệu, trạng thái), rồi **ảnh chụp ứng dụng trong báo cáo** (bố cục form, tên nút), rồi **wireframe desktop và bảng màu đề xuất**. Trang PetBacker công khai chỉ được tham khảo qua danh sách link, vì trang chặn truy cập tự động.

| Bước | Phần của báo cáo | Trở thành |
|---|---|---|
| 1. Xác định phạm vi | Hình 3.1-1, bảng FR, BR, NFR (2.5 đến 2.7) | Danh sách 32 use case và các luật BR-01 đến BR-07 |
| 2. Cơ sở dữ liệu | Data Dictionary 3.6, ERD 3.4-1 đến 3.4-4 | [prisma/schema.prisma](prisma/schema.prisma) |
| 3. Trạng thái | STD-01, STD-02 (Hình 3.5-1, 3.5-2) | [src/shared/state.ts](src/shared/state.ts) |
| 4. Luật nghiệp vụ | Đặc tả use case, activity diagram | [src/shared/](src/shared/) |
| 5. Xử lý nghiệp vụ | Sequence diagram SEQ-01 đến SEQ-06 | [src/backend/services/](src/backend/services/) |
| 6. API | Các thông điệp trong sequence diagram | [src/app/api/](src/app/api/) |
| 7. Giao diện | Hình 2.1 đến 2.4, 4.1, 4.2 | [src/app/](src/app/), [src/frontend/](src/frontend/) |
| 8. Kiểm thử | Bảng 4.1 và tiền/hậu điều kiện của use case | [tests/](tests/) |

Lịch sử Git đi từ nền tảng (database, luật nghiệp vụ, API) đến từng chức năng. Mỗi commit chức năng ghi kèm mã UC.

### Kiến trúc

```mermaid
flowchart LR
  B[Trình duyệt] --> P["src/app<br/>trang và API"]
  P --> F["src/frontend<br/>component"]
  P --> S["src/backend<br/>services, auth, db"]
  F -. "gọi /api" .-> P
  S --> R["src/shared<br/>luật nghiệp vụ, state machine"]
  F --> R
  S --> D[(PostgreSQL)]
  S --> G["payment-gateway<br/>mô phỏng"]
```

Frontend không được import code backend (chỉ được lấy kiểu dữ liệu), backend không được import frontend, còn `src/shared` không phụ thuộc framework nào. ESLint báo lỗi nếu vi phạm.

### Vòng đời chính

**Service Request (STD-01)**

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Submitted: gửi yêu cầu
  Submitted --> Hired: thanh toán thành công
  Submitted --> Cancelled: hủy yêu cầu
```

**Booking (STD-02)**

```mermaid
stateDiagram-v2
  [*] --> PendingPayment
  PendingPayment --> Confirmed: thanh toán thành công
  PendingPayment --> Cancelled: hủy yêu cầu
  Confirmed --> Completed: Backer hoàn thành
  Confirmed --> Closed: đóng sau khi hết thời gian
  Completed --> Closed: đóng và đánh giá
  Confirmed --> Cancelled: hủy booking
```

Giao diện còn hiển thị các mốc *Open*, *Receiving quotes*, *Scheduled*, *In service*, *Reviewed*. Các mốc này được **suy ra** từ dữ liệu (số báo giá, thời gian, đánh giá), không lưu thành cột riêng, đúng như mục 3.6 của báo cáo.

### Kịch bản demo chính (khoảng 10 thao tác lớn)

Mở hai cửa sổ: một cửa sổ thường cho **Pet Owner** và một cửa sổ ẩn danh cho **Backer** (`backer@petcare.test`).

| # | Ai | Thao tác | Kết quả cần thấy | Sơ đồ |
|---|---|---|---|---|
| 1 | Visitor | Ở trang chủ, tìm *Pet Boarding* tại *Ho Chi Minh City*, mở **Happy Paws Boarding** | Ảnh, giá, điều kiện nhận, đánh giá | Hình 3.1-1 |
| 2 | Visitor | Bấm **Contact Now**, rồi **Create an account** | Phải có tài khoản mới gửi được yêu cầu (BR-01) | Hình 3.1-1 |
| 3 | Owner | Nhập ngày, địa điểm. Để demo được cả phần hoàn thành, chọn **bắt đầu hôm nay, trước giờ hiện tại** | Form chặn ngày sai | Hình 3.2-1 |
| 4 | Owner | **Add a pet**, ghi chú, chọn đưa đón, xem **Request Summary**, sửa thử một mục, rồi gửi | Request ở trạng thái *Open* | Hình 3.2-2, SEQ-01 |
| 5 | Backer | Vào **Jobs**, mở việc mới, bấm **I am interested**, nhập giá, **Send quote** | Chủ nuôi thấy *Receiving quotes*, chưa phải *Hired* | Hình 3.2-6, SEQ-02 |
| 6 | Cả hai | Nhắn tin qua lại trong **Messages** | Tin mới tự hiện sau vài giây | SEQ-03 |
| 7 | Owner | Bấm **Book it**, chọn **Payment fails**, thanh toán | Không bị trừ tiền, request vẫn chưa *Hired* (BR-06) | Hình 3.2-3, SEQ-03 |
| 8 | Owner | **Try again** với **Payment succeeds** | Booking *Confirmed*, request *Hired* | STD-01, STD-02 |
| 9 | Backer | **Post job update** kèm ảnh, rồi **Complete job** | Chủ nuôi thấy cập nhật, booking *Completed* | Hình 3.2-7, SEQ-04 |
| 10 | Owner | **Review sitter and close booking**, chấm sao | Booking *Reviewed*, đánh giá hiện công khai | Hình 3.2-4, SEQ-04 |

Không muốn tạo từ đầu thì đăng nhập `owner@petcare.test`: dữ liệu mẫu đã có sẵn request nháp, đang nhận báo giá, đã hủy và booking sắp diễn ra, đang diễn ra, đã hoàn thành, đã đánh giá, đã hủy. Dữ liệu mẫu tính ngày theo hôm nạp, nên trước buổi demo hãy tắt web, chạy lại `npm run db:reset` (xóa hết dữ liệu cũ), rồi mở lại.

| So sánh báo giá | Đặt và thanh toán |
|---|---|
| ![So sánh báo giá](docs/images/request-quotes.webp) | ![Thanh toán mô phỏng](docs/images/checkout.webp) |
| **Booking đang diễn ra** | **Lịch việc của Backer** |
| ![Booking đang diễn ra](docs/images/booking-in-service.webp) | ![Lịch việc](docs/images/jobs-calendar.webp) |

![Giao diện trên điện thoại](docs/images/mobile.webp)

---

## 3. Những phần chưa rõ khi dựng lại

Phần này ghi lại những chỗ báo cáo không nói, nói khác nhau, hoặc không quan sát được trên ứng dụng thật, cùng cách project đang xử lý. Các cách xử lý đều là **giả định của project**, không phải hành vi đã xác nhận của PetBacker.

### Báo cáo chưa thống nhất

| Chỗ chưa rõ | Cách đang xử lý |
|---|---|
| `service_location` có trong Data Dictionary nhưng không có trong hình ERD | Theo Data Dictionary |
| UC-33 cho Backer đánh giá chủ nuôi, nhưng Bảng 3.6-6 nói đánh giá này nằm ngoài mô hình lưu trữ | Không làm phần đánh giá chủ nuôi |
| STD-02 vẽ "Report issue" dẫn thẳng đến Cancelled, trong khi BR-07 yêu cầu báo tranh chấp trước rồi mới hủy | Báo tranh chấp **không** đổi trạng thái booking; hủy là thao tác riêng sau đó |
| UC-24 nói đóng bài đăng sẽ xóa vĩnh viễn, R-08 yêu cầu giữ lịch sử giao dịch | Bài đăng biến mất khỏi trang công khai, lịch sử vẫn còn |
| BR-05 cho sửa báo giá trước khi thuê, mục 3.6 nói các dòng báo giá cố định khi booking đã tham chiếu | Theo W5, Backer được sửa đến khi Hired nếu request còn hiệu lực. Mỗi lần trả giữ phiên bản báo giá, số tiền và tiền tệ đã xác nhận. Xem [hướng dẫn nâng cấp W3](docs/W3.md). |
| Danh mục hình đánh số 3.2-1 đến 3.2-3, nội dung có 3.2-1 đến 3.2-7 | README dùng số trong nội dung |
| Đoạn kết Bảng 4.1 nói 11 tác vụ đã xác minh, bảng chỉ có 9 dòng Passed và 4 dòng Not executed | Dùng số liệu trong bảng |

### Báo cáo không có thông tin

| Chỗ chưa rõ | Cách đang xử lý |
|---|---|
| Tỷ lệ hoàn tiền khi hủy | Không tự đặt tỷ lệ. Trang hủy chỉ nêu cách xử lý theo từng nhánh, hoàn tiền là một yêu cầu gửi đi |
| Ai quyết định khi nào dịch vụ bắt đầu | Suy ra từ giờ bắt đầu, không có bước check-in hay mã QR |
| Thứ tự giữa "Backer hoàn thành" và "chủ nuôi đóng" | Chủ nuôi đóng được khi Backer đã hoàn thành **hoặc** đã hết thời gian đặt |
| Thanh toán treo (chưa rõ kết quả) | Giữ chỗ, chặn thanh toán mới cho đến khi lượt cũ có kết quả |
| Hai người cùng đặt chỗ cuối của một Backer | Khóa bài đăng lúc thanh toán, người thứ hai bị từ chối |
| Request có mở lại sau khi booking bị hủy không | Không. Request giữ *Hired*, muốn đặt lại thì tạo request mới |
| Cách ghép việc với Backer | Cùng loại dịch vụ, cùng thành phố, nhận loài và cân nặng đó, còn chỗ |
| Instant Booking hoạt động thế nào | Chỉ lưu cấu hình, đúng ghi chú dưới Hình 3.4-2 |
| Trạng thái của báo giá | Tự đặt: Draft, Sent, Accepted |
| Nơi lưu việc Backer từ chối, mật khẩu, ảnh tải lên | Thêm các bảng `JobDecline`, `AuthCredential`, `MediaObject` |
| Múi giờ | Cố định `Asia/Ho_Chi_Minh` |

### Không quan sát được trên PetBacker thật

Gửi yêu cầu, gửi báo giá, thanh toán và đóng booking đều là *Not executed* trong khảo sát. Vì vậy các bước này dựa trên tài liệu trợ giúp được trích trong báo cáo và thiết kế của nhóm, không dựa trên thao tác thật. Nội dung thông báo lỗi trong web cũng do project tự viết.

---

## 4. Code và tác dụng từng trang

### Cấu trúc thư mục

```text
prisma/               schema, migration, dữ liệu demo
scripts/local-db.mjs  tạo và chạy PostgreSQL riêng
src/
  app/                các trang (page.tsx) và API (api/**/route.ts)
  backend/            đăng nhập, database, Zod schema, services theo nghiệp vụ
  frontend/           component giao diện và hàm gọi API
  shared/             luật nghiệp vụ dùng chung, không phụ thuộc framework
tests/unit, tests/e2e
docs/                 báo cáo Object-Oriented Analysis and Design (Phân tích thiết kế hệ thống thông tin), API, tài liệu đã review, hình ảnh
```

### Các trang

| Trang | Tác dụng | Use case |
|---|---|---|
| `/` | Trang chủ, tìm kiếm nhanh, danh mục dịch vụ, Backer nổi bật | UC-01, 02 |
| `/services` | Kết quả tìm kiếm, lọc theo loại, nơi, loài, cân nặng, sắp xếp giá | UC-02 |
| `/services/[id]` | Chi tiết bài đăng, giá, điều kiện, đánh giá, lưu, chia sẻ | UC-03, 09, 25, 26 |
| `/backers/[id]` | Hồ sơ công khai của Backer | UC-04 |
| `/register`, `/login` | Đăng ký, đăng nhập bằng email | UC-05, 06 |
| `/forgot-password`, `/reset-password` | Đặt lại mật khẩu | UC-07 |
| `/pets`, `/pets/new`, `/pets/[id]` | Danh sách, thêm, sửa, xóa thú cưng. Thông tin phụ (giới tính, ngày sinh, phòng khám, sức khỏe, tính cách) không bắt buộc | UC-08 |
| `/favorites` | Bài đăng đã lưu | UC-09 |
| `/requests` | Danh sách yêu cầu và booking của chủ nuôi | UC-12 |
| `/requests/new` | Tạo yêu cầu từng bước, tự lưu nháp | UC-10, 11 |
| `/requests/[id]` | Chi tiết, so sánh báo giá, hủy yêu cầu | UC-12, 16 |
| `/quotations/[id]/book` | Xem chi phí theo đúng phiên bản báo giá, điều khoản, thanh toán mô phỏng (thành công, lỗi, chờ rồi đối soát) | UC-14 |
| `/bookings/[id]` | Trung tâm của một booking: cập nhật, hoàn thành, đóng, đánh giá, hủy | UC-15, 17, 32, 33 |
| `/jobs` | Việc phù hợp với Backer, dạng danh sách hoặc lịch | UC-29 |
| `/jobs/[id]` | Job Summary, quan tâm, từ chối, gửi và sửa báo giá | UC-29, 30, 31 |
| `/messages`, `/messages/[id]` | Trò chuyện theo từng yêu cầu và Backer | UC-13 |
| `/listings` | Bài đăng của Backer, tạm ngưng, ẩn, mở lại, đóng | UC-24, 25, 26 |
| `/listings/new`, `/listings/[id]/edit` | Tạo và sửa bài đăng, giá, ảnh, Instant Booking | UC-22, 23, 27 |
| `/profile`, `/profile/settings` | Hồ sơ, đổi tên, giới thiệu, đổi mật khẩu, đăng xuất | UC-20 |
| `/support`, `/support/new` | Hỏi hỗ trợ, yêu cầu hoàn tiền, báo tranh chấp | UC-18, 19, 21 |
| `/api-docs` | Trang Swagger gọi thử API, sinh từ `docs/API.md` | Tài liệu |

### File nên đọc trước

| File | Tác dụng |
|---|---|
| [src/shared/state.ts](src/shared/state.ts) | Các state machine. Mọi thay đổi trạng thái chính đều đi qua đây |
| [src/shared/booking-policy.ts](src/shared/booking-policy.ts) | Khi nào được hoàn thành, đóng, hủy, báo tranh chấp |
| [src/shared/matching.ts](src/shared/matching.ts) | So khớp thành phố, loài, cân nặng, sức chứa |
| [src/shared/money.ts](src/shared/money.ts) | Tính tiền bằng số nguyên để không lệch |
| [src/backend/services/bookings.ts](src/backend/services/bookings.ts) | Thanh toán, đối soát, hoàn thành, đóng, hủy |
| [src/backend/services/jobs.ts](src/backend/services/jobs.ts) | Ghép việc và báo giá |
| [src/backend/http.ts](src/backend/http.ts) | Khung chung của API: kiểm tra đăng nhập, dữ liệu vào, lỗi trả về |
| [src/backend/payment-gateway.ts](src/backend/payment-gateway.ts) | Cổng thanh toán giả, chỗ thay khi tích hợp cổng thật |
| [prisma/schema.prisma](prisma/schema.prisma) | 27 bảng dữ liệu |

Chi tiết từng endpoint: [docs/API.md](docs/API.md). Có thể gọi thử trên trang Swagger tại `/api-docs` (cần internet để tải giao diện Swagger). File mô tả là `public/openapi.json`, sinh từ `docs/API.md` bằng `npm run docs:openapi`; sửa `docs/API.md` xong thì chạy lại lệnh này.

---

## 5. Cần cải thiện và làm rõ để phát triển tiếp

### Cần nhóm chốt trước, vì ảnh hưởng đến thiết kế

1. **Chính sách hủy và hoàn tiền**: tỷ lệ theo thời điểm hủy, ai duyệt, bao lâu. Cần có trước khi làm UC-40.
2. **Platform Operations (UC-34 đến UC-40)**: giao diện quản trị, phân quyền, bảng dữ liệu cho duyệt hồ sơ, tranh chấp, hoàn tiền. Hiện yêu cầu hỗ trợ gửi vào hệ thống nhưng không có ai xử lý.
3. **Đánh giá hai chiều**: nếu giữ UC-33 đầy đủ thì phải thêm bảng và sửa ERD.
4. **Instant Booking**: khi bật thì bỏ qua bước nào, tính giá thế nào.
5. **Check-in, check-out**: tính theo giờ như hiện tại hay cần hai bên xác nhận.

### Việc kỹ thuật nên làm tiếp

| Ưu tiên | Việc | Hiện trạng |
|---|---|---|
| Cao | Gửi email thật | Link đặt lại mật khẩu chỉ in ra log khi chạy trên máy; bản Vercel không ghi token vào log (bật bằng `PASSWORD_RESET_LINK_LOG=1` khi cần demo) |
| Cao | Giới hạn số lần đăng nhập và gọi API | Chưa có |
| Cao | Triển khai chính thức | Đã có bản demo trên Vercel + PostgreSQL của Render (gói miễn phí, hết hạn khoảng giữa 01/2027) |
| Cao | Chạy test tự động trên GitHub Actions | Đang chạy tay |
| Vừa | Cổng thanh toán sandbox (VNPay, MoMo, Stripe test) | Người demo tự chọn kết quả |
| Vừa | Thông báo khi có báo giá, tin nhắn, cập nhật | Chưa có |
| Vừa | Chat thời gian thực bằng WebSocket hoặc SSE | Đang hỏi lại server mỗi 4 giây |
| Vừa | Lưu ảnh ở object storage | Ảnh đang nằm trong PostgreSQL |
| Vừa | Tìm kiếm và phân trang trong database | Đang lọc trong bộ nhớ, chỉ hợp với dữ liệu nhỏ |
| Thấp | Giao diện tiếng Việt | Giao diện đang bằng tiếng Anh để khớp ảnh khảo sát |
| Thấp | Phần còn lại của UC-05, 06, 20, 32 | Thiếu đăng nhập mạng xã hội, tùy chọn ngôn ngữ, tiền tệ và thông báo, xóa tài khoản, video trong cập nhật |

### Nên bổ sung vào báo cáo

- Sửa các điểm chưa thống nhất ở [mục 3](#báo-cáo-chưa-thống-nhất).
- Thêm các bảng phát sinh khi hiện thực vào ERD và Data Dictionary.
- Viết chương 5 (Conclusion), hiện chỉ có tiêu đề. Mục 5 và 6 của README này có thể dùng làm tư liệu.

---

## 6. Quy trình test

### Cách chạy

```bash
npm run typecheck && npm run lint
npm test              # unit test
npm run test:e2e      # E2E, cần TEST_DATABASE_URL (db:local đã tạo sẵn)
```

Test E2E dùng database riêng có tên kết thúc bằng `_test`, tự xóa và nạp lại mỗi lần chạy, nên không ảnh hưởng dữ liệu demo.

E2E chạy bản build bằng `next start`, nên phải chạy `npm run build` lại sau mỗi lần đổi code, nếu không test sẽ chạy trên bản cũ. Trên Windows, tắt `npm run dev` trước khi build. Một lượt chạy đầy đủ mất khoảng 12 phút (một luồng, tuần tự).

### Kết quả gần nhất (19/12/2026, bản gộp W1–W4, commit `ba90b60`)

Chạy trên máy cá nhân (Windows, PostgreSQL local, Chrome), E2E với database `_test` riêng. Các commit sau `ba90b60` chỉ đổi tài liệu và `public/openapi.json`, không đổi mã ứng dụng.

| Loại | Kết quả | Phạm vi |
|---|---|---|
| TypeScript, ESLint | Không lỗi | Toàn bộ code |
| Build | Thành công | `npm run build` |
| Unit test | 190/190 đạt (13 file) | State machine, chính sách booking, ghép việc, sức chứa, tiền, ngày, dữ liệu vào, tóm tắt và nháp request |
| E2E, một lượt chạy đầy đủ | 165/165 đạt, không bỏ qua, không chạy lại | Chạy tuần tự 12,5 phút, ba cỡ màn hình 1440, 768 và 390 px |

Lần chạy đầu trên bản gộp có 1 ca lỗi (`BR-03` trong `quotation-versions.spec.ts`): test tạo thú cưng không có ảnh, trong khi W1 bắt buộc có ảnh. Đã sửa dữ liệu test (tải ảnh lên trước khi tạo pet), không nới lỏng kiểm tra nào, rồi chạy lại toàn bộ. Nguyên chạy độc lập bản gộp trước khi có W1 (`2dd67a3`) cho kết quả 88/88; Châu chạy bản ghép của mình cho kết quả 190 unit và 165 E2E.

### Đã test những gì

| Nhóm file trong `tests/e2e` | Nội dung |
|---|---|
| `flow`, `contact`, `accounts` | Trọn luồng từ tìm dịch vụ đến đánh giá với hai tài khoản ở 3 cỡ màn hình; Contact Now giữ đúng listing qua đăng nhập; chuyển hướng khi chưa đăng nhập rồi quay lại đúng trang; tài khoản hai vai trò dùng được cả hai nhóm màn hình |
| `rules`, `workflows` | Quyền truy cập, chuyển trạng thái sai bị từ chối, bấm thanh toán hai lần chỉ tính một, không vượt sức chứa, hủy yêu cầu và hủy booking từng nhánh, tranh chấp rồi hủy rồi xin hoàn tiền, quản lý bài đăng, mật khẩu |
| `quotation-versions`, `owner-quotation*`, `w4` | Phiên bản báo giá, `expectedVersion` và `expectedAmount`, thanh toán lỗi rồi thử lại, kết quả chờ rồi đối soát, gửi lặp kết quả, một booking mỗi request, hai người đặt chỗ cuối chỉ một người thành công, chặn hủy request khi còn lượt chờ |
| `request-*`, `service-search`, `home-discovery`, `discovery-*`, `public-listings`, `favorites`, `pet-*` | W1: tìm kiếm và giữ bộ lọc, nháp tự lưu, Summary và Edit, gửi đích và gửi chung, hồ sơ pet, yêu thích |
| `n1`, `n2`, `n3` | W2: tin nhắn, cập nhật chăm sóc có ảnh, hoàn tất, đóng booking và đánh giá, hủy booking, hỗ trợ và hoàn tiền (chỉ tiếp nhận) |
| `layout` | Mọi màn hình ở 360, 390, 768 và 1440 px: không tràn ngang, không lỗi trình duyệt |

Test token đặt lại mật khẩu hết hạn và dùng lại nằm trong `tests/e2e/w4.spec.ts`.

### Kiểm tra bản Vercel (19/12/2026, sau khi gộp)

Đã kiểm tra bằng tay sau khi áp migration lên Render và deploy: trang chủ, tìm kiếm, chi tiết listing, `/api-docs`; đăng nhập `owner@petcare.test` rồi mở Profile, My Pets, Requests, so sánh báo giá (có nhãn phiên bản) và trang Book service and pay. Chưa bấm thanh toán trên bản Vercel, chưa thử vai Backer và màn hình hẹp trên bản Vercel.

### Đối chiếu Bảng 4.1 của báo cáo

Cột "Khảo sát" là kết quả trên PetBacker thật. Cột "Prototype" là kết quả trên web này, **không thay thế** cho kết quả khảo sát.

| Test case | Khảo sát | Prototype |
|---|---|---|
| TC-01 / UC-10 Sửa Request Summary | Passed | Đạt |
| TC-02 / UC-29 Xem Job Summary | Passed | Đạt |
| TC-03 / UC-11 Gửi yêu cầu | Not executed | Đạt |
| TC-04 / UC-30 Gửi báo giá | Not executed | Đạt |
| TC-05 / UC-14 Thanh toán, chuyển sang Hired | Not executed | Đạt, thanh toán mô phỏng |
| TC-06 / UC-15 Đóng booking và đánh giá | Not executed | Đạt |
| TC-07 đến TC-13 / UC-01 đến 04, 06, 08, 09 | Passed | Đạt |

### Chưa test

- Nút chia sẻ và xin giới thiệu (UC-26) chỉ kiểm tra mở và sao chép liên kết, không gửi gì thật.
- Chưa kiểm tra tải lớn, bảo mật chuyên sâu, và trình duyệt ngoài Chrome.
- Bộ E2E chỉ chạy trên máy với CSDL `_test` riêng, chưa chạy trên bản Vercel.
- `npm audit` báo 4 lỗ hổng mức cao, cùng một chuỗi phụ thuộc của công cụ dòng lệnh Prisma (`prisma`, `@prisma/config`, `deepmerge-ts`, `effect`). Cách sửa duy nhất là nâng Prisma lên bản chính 7, nên chưa nâng. Nhóm chưa đánh giá mức ảnh hưởng thực tế khi chạy.

---

## 7. Bảng diagram ứng với thao tác

Số trang là số trang của [file PDF báo cáo](docs/report.pdf.pdf). Nếu không ghi khác, Owner là `owner@petcare.test`, Backer là `backer@petcare.test`.

### Use case và activity diagram

| Sơ đồ | Trang | Cách thao tác trên web | Điểm cần chỉ ra khi demo |
|---|---|---|---|
| **3.1-1** Use Case tổng quát | 46 | Đi qua menu Explore, Requests, Jobs, Messages, Profile bằng `both@petcare.test` | Một tài khoản có cả hai vai trò |
| **3.2-1** UC-10 Prepare Service Request | 60 | Owner: **Make a request**, chọn dịch vụ, nhập ngày, thú cưng, ghi chú, đưa đón, tới **Request Summary** rồi bấm sửa một mục | Thiếu ngày hoặc thú cưng thì không qua bước; thoát ra vẫn còn bản nháp |
| **3.2-2** UC-11 Submit Service Request | 62 | Từ Request Summary, bấm gửi. Làm hai lần: bắt đầu từ một bài đăng, và từ **Make a request** | Từ bài đăng thì chỉ Backer đó nhận; từ nút chung thì mọi Backer phù hợp đều thấy |
| **3.2-3** UC-14 Book Service and Pay | 68 | Owner: mở request có 2 báo giá, **Book it**, thử lần lượt Payment fails, Result stays unresolved, Payment succeeds | Chỉ thanh toán thành công mới chuyển sang Hired |
| **3.2-4** UC-15 Close Booking and Review | 70 | Owner: mở booking *Completed* với Bao Do, **Review sitter and close booking**, **Confirm closure**, chấm sao | Đóng và đánh giá được lưu cùng lúc |
| **3.2-5** UC-17 Cancel Booking | 74 | Owner: booking *Scheduled* thì hủy ngay; booking *In service* thì chọn lý do tranh chấp | Nhánh tranh chấp bị chặn cho tới khi báo tranh chấp |
| **3.2-6** UC-30 Send and Manage Quotation | 95 | Backer: **Jobs**, mở việc *Available*, **I am interested**, nhập giá, **Send quote**, sau đó **Edit quote** | Quan tâm chưa phải là báo giá; báo giá sửa được khi request còn Submitted, kể cả trong lúc chờ đối soát |
| **3.2-7** UC-33 Complete Job | 99 | Backer: mở booking *In service*, **Complete job**, **The service is finished** | Chưa tới giờ bắt đầu thì không hoàn thành được |

### Sequence diagram

| Sơ đồ | Trang | Cách thao tác | Code tương ứng |
|---|---|---|---|
| **SEQ-01** Prepare and Submit (3.3-1) | 109 | Như 3.2-1 và 3.2-2 | [requests.ts](src/backend/services/requests.ts): `createDraft`, `updateDraft`, `submitRequest` |
| **SEQ-02** View Job and Send Quotation (3.3-2) | 110 | Như 3.2-6 | [jobs.ts](src/backend/services/jobs.ts): `getJob`, `expressInterest`, `sendQuotation`, `editQuotation` |
| **SEQ-03** Select, Book, Pay (3.3-3) | 111 | Như 3.2-3, thêm nhắn tin trước khi đặt | [bookings.ts](src/backend/services/bookings.ts): `getCheckout`, `payForQuotation`, `reconcilePayment` |
| **SEQ-04** Complete and Close (3.3-4) | 112 | Như 3.2-7 rồi 3.2-4 | [bookings.ts](src/backend/services/bookings.ts): `completeJob`, `closeBooking` |
| **SEQ-05** Cancel Service Request (3.3-5) | 112 | Owner: mở request *Open*, **Cancel request**. Backer tải lại trang Jobs | [requests.ts](src/backend/services/requests.ts): `cancelRequest`. Backer không báo giá được nữa |
| **SEQ-06** Cancel Paid Booking (3.3-6) | 113 | Owner: **Cancel booking**, sau đó **Request a refund** | [bookings.ts](src/backend/services/bookings.ts): `cancelBooking`; [support.ts](src/backend/services/support.ts): `submitEnquiry`. Hủy và hoàn tiền là hai việc tách biệt |

### State, class, ERD và deployment diagram

| Sơ đồ | Trang | Cách xem | Code tương ứng |
|---|---|---|---|
| **STD-01** Service Request (3.5-1) | 121 | Vào **Requests**: dữ liệu mẫu có đủ Preparing, Open, Receiving quotes, Hired, Cancelled | [state.ts](src/shared/state.ts): `requestMachine`, `requestMilestone` |
| **STD-02** Booking (3.5-2) | 122 | Mở lần lượt các booking của `owner@petcare.test` | [state.ts](src/shared/state.ts): `bookingMachine`, `bookingMilestone` |
| **3.3-7** Domain Class | 114 | So lớp và phương thức với code | `Quotation.calculateTotal()` là `quotationTotal` trong [money.ts](src/shared/money.ts), `ServiceListing.supports()` là `supports` trong [matching.ts](src/shared/matching.ts), `Payment.recordOutcome()` là `recordOutcome` trong [bookings.ts](src/backend/services/bookings.ts) |
| **3.4-1** ERD khái niệm | 115 | Chạy `npx prisma studio` để xem bảng và dữ liệu | [schema.prisma](prisma/schema.prisma) |
| **3.4-2** ERD tài khoản, thú cưng, bài đăng | 117 | **Pets**, **Your listings** | `User`, `BackerProfile`, `Pet`, `ServiceListing`, `ListingRate`, `InstantBookingSetting` |
| **3.4-3** ERD yêu cầu, báo giá, booking, thanh toán | 118 | Booking *Scheduled* của Owner có một lượt thanh toán hỏng và một lượt thành công | `ServiceRequest`, `RequestPet`, `Quotation`, `QuotationItem`, `Booking`, `Payment` |
| **3.4-4** ERD trò chuyện, yêu thích, đánh giá, hỗ trợ | 120 | **Messages**, **Favorites**, **Support** | `Conversation`, `Message`, `Favorite`, `Review`, `CareUpdate`, `SupportEnquiry` |
| **3.7-1** Deployment | 131 | Chạy `npm run build` và `npm start` | Web và API chung một server Next.js, PostgreSQL riêng, cổng thanh toán được thay bằng bản mô phỏng |

### Hình giao diện

| Hình trong báo cáo | Trang | Màn hình tương ứng |
|---|---|---|
| 2.1 Pet profile | 16 | `/pets/[id]` |
| 2.2 và 4.1 Request Summary | 18, 134 | Bước cuối của `/requests/new` |
| 2.3 Service listing | 19 | `/listings`, `/listings/[id]/edit` |
| 2.4 và 4.2 Job Summary | 21, 136 | `/jobs/[id]` |

---

## Ghi công

- Ảnh thú cưng: giấy phép CC0, nguồn từng ảnh ở [public/demo/credits.txt](public/demo/credits.txt).
- Biểu tượng: [Lucide](https://lucide.dev). Phông chữ: Inter.
- "PetBacker" là tên thương hiệu của chủ sở hữu tương ứng. Logo ở đầu trang do project tự vẽ, không phải logo chính thức.

**Developer: Dinh Hoang Viet**
