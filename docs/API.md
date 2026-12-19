# Tài liệu API

API của PetBacker Academic Prototype. **Developer: Dinh Hoang Viet** · [Quay lại README](../README.md)

| | |
|---|---|
| Địa chỉ gốc | `http://localhost:3000/api` |
| Định dạng | JSON (riêng tải ảnh dùng `multipart/form-data`) |
| Đăng nhập | Cookie `pc_session` |
| Số endpoint | 47 |

Code của từng endpoint nằm ở `src/app/api/**/route.ts`, dữ liệu vào được kiểm tra bằng [schemas.ts](../src/backend/schemas.ts).

## Mục lục

- [Quy ước chung](#quy-ước-chung)
- [Gọi thử](#gọi-thử)
- [Đăng nhập và tài khoản](#đăng-nhập-và-tài-khoản)
- [Thú cưng](#thú-cưng)
- [Bài đăng dịch vụ](#bài-đăng-dịch-vụ)
- [Yêu thích](#yêu-thích)
- [Yêu cầu dịch vụ](#yêu-cầu-dịch-vụ)
- [Việc và báo giá](#việc-và-báo-giá)
- [Thanh toán mô phỏng](#thanh-toán-mô-phỏng)
- [Booking](#booking)
- [Trò chuyện](#trò-chuyện)
- [Hỗ trợ, hoàn tiền, tranh chấp](#hỗ-trợ-hoàn-tiền-tranh-chấp)
- [Ảnh](#ảnh)
- [Giá trị cố định](#giá-trị-cố-định)
- [Thứ tự gọi cho luồng chính](#thứ-tự-gọi-cho-luồng-chính)

## Quy ước chung

**Thành công** luôn trả HTTP 200 với dạng:

```json
{ "data": { } }
```

**Lỗi**:

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "Choose a start date.",
    "fields": { "startsAt": "Choose a start date." }
  }
}
```

`fields` chỉ có khi lỗi gắn với ô nhập cụ thể.

| HTTP | `code` | Ý nghĩa |
|---|---|---|
| 400 | `VALIDATION` | Dữ liệu sai hoặc thiếu. Sai email hoặc mật khẩu khi đăng nhập cũng trả mã này |
| 401 | `UNAUTHENTICATED` | Chưa đăng nhập hoặc phiên hết hạn |
| 403 | `FORBIDDEN` | Không được phép, hoặc request ghi đến từ trang khác |
| 404 | `NOT_FOUND` | Không tồn tại, **hoặc không thuộc về bạn** |
| 409 | `INVALID_STATE` | Trạng thái hiện tại không cho phép thao tác này |
| 409 | `CONFLICT` | Trùng dữ liệu, hoặc dữ liệu vừa bị người khác đổi |
| 422 | `RULE` | Vi phạm luật nghiệp vụ |
| 500 | `INTERNAL` | Lỗi phía server |

- **Quyền**: 🌐 ai cũng gọi được, 🔒 phải đăng nhập, 👤 phải là Pet Owner của bản ghi, 🧰 phải là Backer của bản ghi.
- **Ngày giờ**: gửi chuỗi ISO 8601 có múi giờ, ví dụ `2026-12-28T09:00:00+07:00`. Kết quả trả về theo UTC.
- **Tiền**: trả về dạng chuỗi hai chữ số thập phân, ví dụ `"150000.00"`.
- **ID**: UUID. ID sai định dạng trả 404.
- **Phiên**: cookie `httpOnly`, hết hạn sau 7 ngày. Đổi mật khẩu làm các phiên cũ mất hiệu lực.

## Gọi thử

```bash
# Đăng nhập, lưu cookie vào file
curl -c cookie.txt -H "Content-Type: application/json" \
  -d '{"email":"owner@petcare.test","password":"<DEMO_PASSWORD>"}' \
  http://localhost:3000/api/auth/login

# Dùng cookie để gọi API cần đăng nhập
curl -b cookie.txt http://localhost:3000/api/requests
```

Thay `<DEMO_PASSWORD>` bằng giá trị trong file `.env`.

## Đăng nhập và tài khoản

UC-05, UC-06, UC-07, UC-20

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| POST | `/auth/register` | 🌐 | `email`, `displayName`, `password`, `confirmPassword` | `null`, đồng thời đăng nhập luôn |
| POST | `/auth/login` | 🌐 | `email`, `password` | `null`, kèm cookie |
| POST | `/auth/logout` | 🌐 | | `null`, xóa cookie |
| POST | `/auth/reset-request` | 🌐 | `email` | `null`, kể cả khi email không tồn tại |
| POST | `/auth/reset` | 🌐 | `token`, `password`, `confirmPassword` | `null` |
| PATCH | `/account` | 🔒 | `displayName`, `bio` | `{ saved }` |
| POST | `/account/password` | 🔒 | `currentPassword`, `password`, `confirmPassword` | `null` |

- Mật khẩu mới dài 8 đến 72 ký tự.
- Không có email thật. Khi chạy trên máy hoặc khi test, link đặt lại mật khẩu được ghi ra log của server. Trên Vercel, link **không** được ghi vào log, trừ khi đặt `PASSWORD_RESET_LINK_LOG=1` để demo. Link có hiệu lực 30 phút và dùng một lần.

## Thú cưng

UC-08

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| GET | `/pets` | 🔒 | | Mảng thú cưng của bạn |
| POST | `/pets` | 🔒 | Thú cưng | `{ id }` |
| GET | `/pets/{petId}` | 👤 | | Thú cưng |
| PUT | `/pets/{petId}` | 👤 | Thú cưng | `{ id }` |
| DELETE | `/pets/{petId}` | 👤 | | `{ archived }` |

```json
{
  "name": "Mochi",
  "species": "Cat",
  "breed": "British Shorthair",
  "weightBand": "1-5kg",
  "photos": ["/api/media/<uuid>"]
}
```

- Bắt buộc: `name`, `species`. Tối đa 6 ảnh, mỗi ảnh là `ref` lấy từ [`POST /media`](#ảnh).
- `archived: true` nghĩa là thú cưng từng có trong yêu cầu đã gửi, nên được ẩn đi thay vì xóa hẳn.

## Bài đăng dịch vụ

UC-01 đến UC-03, UC-22 đến UC-27

| Method | Đường dẫn | Quyền | Body hoặc query | Trả về `data` |
|---|---|---|---|---|
| GET | `/listings` | 🌐 | Query bên dưới | `{ total, page, pages, items }` |
| POST | `/listings` | 🔒 | Bài đăng | `{ id }` |
| PUT | `/listings/{listingId}` | 🧰 | Bài đăng | `{ id }` |
| POST | `/listings/{listingId}/status` | 🧰 | `action`: `pause`, `hide`, `relist`, `close` | `{ status }` |
| PUT | `/listings/{listingId}/instant-booking` | 🧰 | Cấu hình bên dưới | `{ saved }` |

**Query của `GET /listings`**, tất cả đều tùy chọn, mỗi trang 9 kết quả:

| Tham số | Ví dụ |
|---|---|
| `category` | `Pet Boarding` |
| `location` | `District 1, Ho Chi Minh City`, hiểu cả `HCMC`, `TP. Hồ Chí Minh` |
| `species` | `Cat` |
| `weight` | `1-5kg` |
| `sort` | `price-asc`, `price-desc`. Bỏ trống thì xếp theo đánh giá |
| `page` | `2` |

Chỉ trả về bài đăng đang *Listed*.

**Body của bài đăng:**

```json
{
  "category": "Pet Boarding",
  "title": "Nhà mèo yên tĩnh",
  "description": "Mô tả dịch vụ",
  "location": "Binh Thanh, Ho Chi Minh City",
  "capacity": 2,
  "currency": "VND",
  "petPolicies": [{ "species": "Cat", "weightBand": null }],
  "care": {
    "supervision": "Luôn có người ở nhà",
    "sleepingArrangement": null,
    "toiletBreaks": null,
    "walks": null,
    "housingType": "Căn hộ",
    "outdoorSpace": null,
    "emergencyTransport": true
  },
  "rates": [{ "label": "Pet Boarding", "amount": 150000, "unit": "night", "description": null }],
  "petPhotos": ["/api/media/<uuid-1>", "/api/media/<uuid-2>", "/api/media/<uuid-3>"],
  "placePhotos": ["/api/media/<uuid-4>"]
}
```

- Cần ít nhất 3 ảnh Backer hoặc thú cưng, 1 ảnh nơi chăm sóc, 1 mức giá, 1 loài được nhận.
- `weightBand: null` là nhận mọi cân nặng. `capacity: null` là không khai báo giới hạn.
- `PUT` thay toàn bộ nội dung. Không đổi được `category` khi đã có yêu cầu hoặc báo giá dùng bài này.
- `close` là vĩnh viễn. Lịch sử giao dịch vẫn được giữ.

**Body của Instant Booking** (chỉ lưu cấu hình, chưa có tác dụng khi đặt dịch vụ):

```json
{
  "enabled": true,
  "minimumNoticeHours": 24,
  "amount": 160000,
  "availability": [{ "startsAt": "2026-12-20T08:00:00+07:00", "endsAt": "2026-12-24T18:00:00+07:00" }]
}
```

## Yêu thích

UC-09

| Method | Đường dẫn | Quyền | Trả về `data` |
|---|---|---|---|
| PUT | `/favorites/{listingId}` | 🔒 | `{ favorite: true }` |
| DELETE | `/favorites/{listingId}` | 🔒 | `{ favorite: false }` |

## Yêu cầu dịch vụ

UC-10, UC-11, UC-16 · SEQ-01, SEQ-05 · STD-01

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| GET | `/requests` | 🔒 | | Mảng yêu cầu của bạn |
| POST | `/requests` | 🔒 | Bản nháp | `{ id }` |
| GET | `/requests/{requestId}` | 👤 | | Chi tiết yêu cầu |
| PATCH | `/requests/{requestId}` | 👤 | Phần cần sửa | Chi tiết yêu cầu |
| DELETE | `/requests/{requestId}` | 👤 | | `{ discarded }`, chỉ với bản nháp |
| POST | `/requests/{requestId}/submit` | 👤 | | `{ id, target, matchedBackers }` |
| POST | `/requests/{requestId}/cancel` | 👤 | | `{ status }` |

```json
{
  "category": "Pet Boarding",
  "targetListingId": null,
  "startsAt": "2026-12-28T09:00:00+07:00",
  "endsAt": "2027-01-01T09:00:00+07:00",
  "location": "District 1, Ho Chi Minh City",
  "petIds": ["<uuid>"],
  "notes": "Mochi hơi nhát.",
  "pickupRequired": true
}
```

- Bản nháp được phép thiếu dữ liệu. Khi gửi thì cần đủ ngày, địa điểm, ít nhất một thú cưng và lựa chọn đưa đón. Ghi chú không bắt buộc (BR-02).
- Có `targetListingId` thì chỉ Backer đó nhận được. Không có thì mọi Backer phù hợp đều thấy.
- `category` và `targetListingId` cố định sau khi tạo nháp.
- Đã *Hired* thì không hủy yêu cầu được nữa, phải hủy booking.

## Việc và báo giá

UC-12, UC-29, UC-30, UC-31 · SEQ-02

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| GET | `/jobs` | 🔒 | | Việc phù hợp và việc bạn đã báo giá |
| GET | `/jobs/{requestId}` | 🧰 | | Job Summary, kèm các bài đăng dùng để báo giá được |
| POST | `/jobs/{requestId}/interest` | 🧰 | | `{ quotationId }` |
| POST | `/jobs/{requestId}/decline` | 🧰 | | `{ declined }` |
| POST | `/jobs/{requestId}/quotation` | 🧰 | `listingId`, `items` | `{ quotationId, version, conversationId }` |
| PUT | `/quotations/{quotationId}` | 🧰 | `items` | `{ quotationId, version }` |

```json
{
  "listingId": "<uuid>",
  "items": [
    { "itemType": "Service rate", "unit": "night", "quantity": 4, "unitAmount": 150000 },
    { "itemType": "Pet pickup", "unit": "trip", "quantity": 1, "unitAmount": 80000 }
  ]
}
```

- `interest` chỉ ghi nhận quan tâm. Chủ nuôi **chưa** thấy gì và yêu cầu **không** chuyển sang *Hired* (BR-04).
- Mỗi báo giá có 1 đến 20 dòng. Server tự tính tổng.
- Mỗi lần sửa báo giá tạo một `version` mới. Backer được sửa khi yêu cầu còn *Submitted*, kể cả sau khi thanh toán thất bại hoặc trong lúc chờ đối soát. *Hired* và *Cancelled* chặn sửa.
- `quantity` và `unitAmount` nhận số hoặc chuỗi thập phân, tối đa hai chữ số sau dấu chấm. Số lượng phải dương, đơn giá có thể bằng 0. Không nhận `null`, boolean hoặc mảng.
- Yêu cầu gửi đích cũng phải khớp dịch vụ, thành phố, loài, cân nặng và sức chứa của listing. Máy chủ kiểm tra lại trước khi tạo lượt thanh toán.
- Đã gửi báo giá thì không từ chối việc được nữa.

> Hiện chưa có endpoint riêng để chủ nuôi lấy danh sách báo giá. Trang `/requests/[id]` đọc trực tiếp từ server. Nếu làm ứng dụng di động thì cần bổ sung `GET /requests/{requestId}/quotations`.

## Thanh toán mô phỏng

UC-14 · SEQ-03 · **Không có tiền thật, không nhận thông tin thẻ.**

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| GET | `/quotations/{quotationId}` | 👤 | | Các khoản phí, `version`, `currency`, `total` và các lượt thanh toán trước khi đặt |
| POST | `/quotations/{quotationId}/pay` | 👤 | Bên dưới | Kết quả thanh toán |
| POST | `/payments/{paymentId}/reconcile` | 👤 | `outcome`: `success`, `failure` | Kết quả thanh toán |

```json
{
  "attemptKey": "b2b0c1de-5a35-4f0b-9c53-0c1f6a7d2e11",
  "method": "Demo card",
  "outcome": "success",
  "expectedAmount": "680000.00",
  "expectedVersion": 1,
  "agreeTerms": true
}
```

| Trường | Ý nghĩa |
|---|---|
| `attemptKey` | Mã do client tự tạo cho mỗi lần thử, 16 đến 128 ký tự. Gửi lại cùng mã thì chỉ xử lý **một lần** |
| `method` | `Demo card`, `Demo e-wallet`, `Demo bank transfer` |
| `outcome` | Kết quả muốn mô phỏng: `success`, `failure`, `unresolved` |
| `expectedAmount` | Tổng tiền đã xem, dạng chuỗi thập phân hoặc số, tối đa 2 chữ số sau dấu chấm. `150000` và `"150000.00"` tương đương cả khi gửi lại cùng `attemptKey`. Sai số tiền hoặc phiên bản trả 409. |
| `expectedVersion` | Bắt buộc. Số nguyên dương từ `GET /quotations/{quotationId}`. Nếu phiên bản đã đổi, trả 409 kể cả khi tổng tiền bằng nhau. Tải lại và yêu cầu xác nhận trước khi thử lại. |

Kết quả khi thành công:

```json
{
  "data": {
    "paymentId": "<uuid>",
    "paymentStatus": "Succeeded",
    "bookingId": "<uuid>",
    "bookingStatus": "Confirmed",
    "requestStatus": "Hired"
  }
}
```

| `outcome` | Payment | Booking | Request |
|---|---|---|---|
| `success` | Succeeded | Confirmed | **Hired** |
| `failure` | Failed | PendingPayment | Submitted |
| `unresolved` | Pending | PendingPayment | Submitted |

- Thanh toán thất bại vẫn trả **HTTP 200**, vì request đã được xử lý đúng. Cần đọc `paymentStatus` để biết kết quả.
- Còn một lượt *Pending* thì không tạo lượt mới được. Gọi `reconcile` để chốt kết quả trước.
- Trả 422 nếu Backer đã hết chỗ trong khoảng ngày đó.

## Booking

UC-15, UC-17, UC-32, UC-33 · SEQ-04, SEQ-06 · STD-02

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| GET | `/bookings/{bookingId}` | 👤 🧰 | | Chi tiết booking |
| POST | `/bookings/{bookingId}/updates` | 🧰 | `body`, `mediaRef` (tùy chọn) | `{ id }` |
| POST | `/bookings/{bookingId}/complete` | 🧰 | | `{ status }` |
| POST | `/bookings/{bookingId}/close` | 👤 | `rating` từ 1 đến 5, `comment` (tùy chọn) | `{ status }` |
| POST | `/bookings/{bookingId}/cancel` | 👤 🧰 | `reason`: `personal`, `dispute`, `other`; `details` | `{ status, treatment }` |

| Thao tác | Điều kiện |
|---|---|
| Đăng cập nhật | Booking *Confirmed* và `starts_at <= now < ends_at` (Stage 3 N1, quy tắc P) |
| Hoàn thành | Booking *Confirmed*, `now >= starts_at`; Backer xác nhận dịch vụ đã xong, có cảnh báo nếu trước `ends_at` (N2/P) |
| Đóng và đánh giá | Booking *Completed*, hoặc *Confirmed* với `now >= ends_at`; không thêm điều kiện phải chờ Backer Complete (N2/P) |
| Hủy | Participant của booking *Confirmed* đã có payment *Succeeded*. Owner hủy vì tranh chấp sau start phải có notice đúng Owner/booking trước (BR-07, P) |

- `GET` trả kèm trường `can`, cho biết người gọi đang làm được gì và lý do nếu không được. Giao diện dùng trường này để hiện nút, còn server vẫn kiểm tra lại khi thực hiện.
- UC-15 giữ màn hình xác nhận closure rồi nhập rating/comment theo S17. Chỉ lần gửi review hợp lệ mới lưu closure và Owner → Backer Review trong cùng transaction; lỗi lưu rollback toàn bộ. Review tối đa một bản ghi/booking; author/Backer được suy ra từ quan hệ booking, không nhận từ client. Gửi lặp hoặc Complete đến sau Closed trả 409, không ghi lại hoặc hạ trạng thái.
- UC-33 sau Complete thành công mở bước review Pet Owner minh họa theo S18, ghi rõ không lưu/công khai. Bước này không gọi API ghi dữ liệu và không thông báo payout. Trạng thái Completed có thể mở lại minh họa; các giá trị minh họa không được giữ sau reload.
- Guard thời gian Complete và hai đường `Confirmed/Completed → Closed` là quy ước website P. Tài liệu S17/S18 không xác minh thứ tự giữa hai actor, tính độc lập hoặc việc bỏ qua/bắt buộc review của PetBacker thật. N2 giữ guard Complete hiện có theo xác nhận nhóm, không tự bắt chờ `ends_at`.
- `treatment` là câu mô tả cách xử lý tiền theo báo cáo. API **không** tính số tiền hoàn và không hoàn tiền.

## Trò chuyện

UC-13

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| GET | `/conversations` | 🔒 | | Mảng cuộc trò chuyện của bạn |
| GET | `/conversations/{conversationId}/messages` | 👤 🧰 | | `{ conversation, entries }` |
| POST | `/conversations/{conversationId}/messages` | 👤 🧰 | `body`, tối đa 4000 ký tự | `{ id }` |

- Cuộc trò chuyện được tạo tự động khi gửi yêu cầu thẳng cho một Backer, hoặc khi Backer gửi báo giá.
- `entries` gồm tin nhắn và cập nhật công việc, xếp theo thời gian.
- Yêu cầu đã hủy thì không gửi tin được nữa.

## Hỗ trợ, hoàn tiền, tranh chấp

UC-18, UC-19, UC-21

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| GET | `/enquiries` | 🔒 | | Mảng yêu cầu hỗ trợ của bạn |
| POST | `/enquiries` | 🔒 | Một trong ba dạng dưới | `{ id }` |

| `kind` | Trường riêng | Điều kiện |
|---|---|---|
| `general` | `type`: `General enquiry`, `Account and profile`, `Request or booking`, `Listing and jobs` | Đã đăng nhập |
| `refund` | `bookingId` | Là chủ nuôi của booking đã thanh toán |
| `dispute` | `bookingId` | Owner only; intake policy P allows a started Confirmed booking, Completed or Closed. BR-10 is displayed; no automatic deadline calculation. |

Cả ba dạng đều cần `title`, `message`, và có thể kèm `attachmentRef`.

```json
{
  "kind": "dispute",
  "bookingId": "<uuid>",
  "title": "Thiếu cập nhật",
  "message": "Hai ngày nay tôi chưa nhận được ảnh nào."
}
```

Gửi tranh chấp hoặc yêu cầu hoàn tiền **không** làm đổi trạng thái booking.

## Ảnh

| Method | Đường dẫn | Quyền | Body | Trả về |
|---|---|---|---|---|
| POST | `/media` | 🔒 | `multipart/form-data`, trường `file` | `{ ref }` trong `data` |
| GET | `/media/{mediaId}` | 🌐 hoặc người có quyền | | Nội dung ảnh |

- Nhận JPG, PNG, WebP, tối đa 4 MB. Server kiểm tra nội dung file, không tin phần mở rộng.
- Dùng `ref` trả về (`/api/media/<uuid>`) cho các trường ảnh khác. Chỉ gắn được ảnh do chính mình tải lên.
- Ảnh của bài đăng là công khai. Ảnh thú cưng và ảnh cập nhật chỉ người liên quan xem được, ảnh đính kèm hỗ trợ chỉ người gửi xem được.

## Giá trị cố định

| Trường | Giá trị |
|---|---|
| `category` | `Pet Boarding`, `Pet Daycare`, `Dog Walking`, `Pet Grooming`, `House Sitting`, `Pet Taxi` |
| `species` | `Dog`, `Cat`, `Rabbit`, `Bird`, `Other` |
| `weightBand` | `1-5kg`, `5-10kg`, `10-20kg`, `20-40kg`, `40kg+` |
| `currency` | `VND`, `USD` |
| `unit` của mức giá | `night`, `day`, `walk`, `visit`, `session`, `trip`, `item` |
| Trạng thái Request | `Draft`, `Submitted`, `Hired`, `Cancelled` |
| Trạng thái Booking | `PendingPayment`, `Confirmed`, `Completed`, `Closed`, `Cancelled` |
| Trạng thái Payment | `Pending`, `Succeeded`, `Failed` |
| Trạng thái Listing | `Listed`, `Paused`, `Hidden`, `Closed` |

`milestone` trong kết quả là mốc hiển thị được suy ra, ví dụ `Receiving quotes`, `Scheduled`, `In service`, `Reviewed`.

## Thứ tự gọi cho luồng chính

| # | Ai | Gọi | Trạng thái sau đó |
|---|---|---|---|
| 1 | Owner | `POST /pets` | |
| 2 | Owner | `POST /requests` | Request *Draft* |
| 3 | Owner | `POST /requests/{id}/submit` | Request *Submitted* |
| 4 | Backer | `GET /jobs`, rồi `POST /jobs/{id}/quotation` | Request vẫn *Submitted* |
| 5 | Owner | `GET /quotations/{id}` để lấy tổng tiền | |
| 6 | Owner | `POST /quotations/{id}/pay` | Booking *Confirmed*, request *Hired* |
| 7 | Backer | `POST /bookings/{id}/updates` | |
| 8 | Backer | `POST /bookings/{id}/complete` | Booking *Completed* |
| 9 | Owner | `POST /bookings/{id}/close` | Booking *Closed*, có đánh giá |

## Stage 3 N3: intake and cancellation conventions (P)

- UC-17 requires a successful stored payment and Confirmed booking, with participant authorization and a request-row lock. Owner complaint/dispute cancellation after start requires a Service dispute notice from this Owner for this booking (BR-07). Other cancellation branches do not acquire this notice requirement. Payment, request and quotation history remain unchanged. UC-16 request cancellation stays separate (BR-08).
- UC-18 records a refund request for consideration, separately from cancellation. Receipt does not imply a decision, amount or payment refund.
- UC-19 uses SupportEnquiry with booking context (Owner only per the report). Reporting alone does not cancel the booking or resolve a dispute. BR-10 says the Owner may open a dispute within two days after job completion; this is not an investigation or refund deadline. The demo displays this rule without deadline enforcement: timezone, boundaries and business timestamps remain unverified. In particular, completed_at is also written during Owner closure and is not used as proof of actual job completion. No 48-hour conversion, Closed/review or scheduled-end proxy is applied. Intake eligibility is a demo convention P, not evidence of real-platform enforcement.
- UC-21 GET /enquiries returns only the authenticated author's records, ignoring client user/booking query selectors. No ticket detail endpoint is exposed. A new support screenshot upload is private to its uploader; ownership is checked when attaching, and media authorization remains on GET /media. The form preserves drafts on errors, blocks accidental overlapping submissions and waits for an in-progress screenshot upload. Separate intentional enquiries are not deduplicated by their content.
- No new entity/enum, schema/migration, refund processing or staff-resolution workflow is introduced. Website verification is independent of the Stage 2 application survey.
