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
- Link đặt lại mật khẩu chỉ in ra log của server, có hiệu lực 30 phút và dùng một lần.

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

- Bắt buộc: `name`, `species`. POST cần 1–6 ảnh; PUT vẫn cho hồ sơ cũ thiếu ảnh sửa được (0–6 ảnh). Mỗi ảnh là `ref` lấy từ [`POST /media`](#ảnh).
- `name` trim, 1–80 ký tự; `breed` trim, tối đa 80, bỏ qua/rỗng thành null. `weightBand` phải thuộc danh sách bên dưới hoặc null. Các ref ảnh không được rỗng hoặc lặp.
- Body nhận thêm `sex` (Male/Female/null), `birthdate` (ngày thật YYYY-MM-DD không sau hôm nay giờ Việt Nam), `clinic` (≤160), `health` và `behavior` (mỗi trường ≤1.000), đều nullable. Text trim, chuỗi trắng thành null. POST bỏ khóa mới lưu null; PUT **bỏ khóa giữ cũ, null xóa**. GET list/detail Owner trả cùng tên, birthdate date-only. Xem [Pet contract](W1_PET_PROFILE_CONTRACT.md); migration Phong `20261218010000_pet_profile` đã tích hợp từ `156d5c6`.
- Field không biết hoặc do server quản lý trả 400, không silently bỏ qua. Clinic/health/behavior chỉ có trong DTO Owner, không xuất qua petDto dùng chung Jobs/Request/Booking. Quyền owner và lỗi `400 VALIDATION` cùng `error.fields` giữ nguyên.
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

PUT/DELETE idempotent theo cặp user từ phiên và listing: PUT lặp không tạo thêm bản ghi, DELETE khi chưa lưu vẫn thành công. Trạng thái Saved/My Favorites lấy từ DB sau khi refresh; UI không xác nhận lưu khi API lỗi. Hidden vẫn xem được qua link/Favorites, hiện không nhận request mới và cho gỡ lưu. Không có Contact Now; không tạo/PATCH/Submit request đích mới. Hidden vẫn nhận job chung phù hợp theo module Jobs hiện có.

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
- PATCH khác category/recipient trả 400; không đổi luồng ngầm. Ngày giờ dùng ISO 8601 có múi giờ; omitted giữ giá trị cũ, null xóa mốc trong Draft. PATCH một mốc ghép với mốc đang lưu dưới khóa request để kiểm tra thứ tự. Location trống và pickupRequired null được phép ở Draft; null pickup khác false (đã chọn Không). Submit vẫn bắt buộc đủ ngày, nơi, pet và câu trả lời pickup.
- Wizard tự lưu sau 600 ms ngừng nhập và khi chuyển bước/Save and exit; chỉ hiện Saved sau xác nhận API. Các lần lưu chạy tuần tự, bản nhập mới chờ lần lưu kế tiếp, lỗi giữ input và cho Retry. Không lưu dữ liệu request trong localStorage hoặc URL; URL chỉ chứa draft ID để mở lại theo Owner.
- Submit của wizard gửi `{ expectedReview }`, chuỗi snapshot nghiệp vụ theo `requestReview` (không phải quotation/payment version). Server so sánh lại sau khóa request trong transaction; lệch trả 409 CONFLICT, giữ Draft, không tạo hội thoại/booking. Body trống vẫn được hỗ trợ cho client API hiện có; dữ liệu và quyền luôn được kiểm tra lại phía server. Submit lặp/concurrent chỉ một lần thành công, các lần sau trả 409. Khi mất phản hồi, UI GET đúng request ID để xác minh; nếu chưa đọc được trạng thái thì khóa chỉnh sửa và cho Check submission, không tạo draft thay thế.
- Theo bàn giao Phong mục 2: chỉ Listed nhận request đích mới. POST có target, PATCH nháp đích và Submit khóa listing rồi đọc lại trạng thái trong transaction; request hiện có khóa request trước listing. Hidden/Paused/Closed/đích mất trả 422 RULE, `error.fields.targetListingId`; giữ Draft, không tạo hội thoại, không tự chuyển sang general. PATCH đọc đích đã lưu, không dùng đích client gửi để vượt kiểm tra. Request đã Submitted trước Hide giữ nguyên.
- Đã *Hired* thì không hủy yêu cầu được nữa, phải hủy booking.

W1 T16: cancel kiểm tra Owner, request state và payment Pending/Succeeded dưới cùng request-row lock/transaction. Pending trả 422 RULE; Hired/đã có Succeeded trả 409; Draft/repeat Cancelled không được hủy lại. Không đổi lịch sử quote/pet/conversation/payment. UI confirmation có request reference và khóa submit đồng bộ. Nếu POST lỗi/mất phản hồi, GET đúng request để xác minh; chỉ retry khi xác nhận Submitted còn đủ điều kiện. Nếu chưa đọc được kết quả, chỉ Check request status; nếu có booking thì đọc API booking hiện có để xác minh paid/pending. Trang request hiển thị amount/currency đang Pending và dẫn Check payment result vào checkout hiện có, không tự reconcile/hoàn tiền. Ngày 19/12 đã tích hợp source version/payment snapshot Phong 27b769d theo contract Việt xác nhận: quote đổi trong lúc Pending vẫn chặn hủy; reconcile success dẫn booking/Hired và giữ snapshot đã trả, failure kiểm tra lại điều kiện hủy. Cancel/reconcile concurrent được kiểm thử trên DB test thật, không xuất hiện Cancelled + Succeeded. Chưa nghiệm thu toàn bộ W1–W4.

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
- Theo bàn giao Phong 27b769d: sửa Sent khi request còn Submitted, kể cả PendingPayment/Payment.Pending/Failed. Mỗi lần sửa tăng version, thêm QuotationItem cùng version mới và giữ dòng cũ; Hired/Cancelled chặn sửa.
- Đã gửi báo giá thì không từ chối việc được nữa.

> Hiện chưa có endpoint riêng để chủ nuôi lấy danh sách báo giá. Trang `/requests/[id]` đọc trực tiếp từ server. Nếu làm ứng dụng di động thì cần bổ sung `GET /requests/{requestId}/quotations`.

W1 T14: `getQuotations` chỉ đọc báo giá khác Draft của request thuộc Owner, kèm đúng listing/Backer/rating/conversation. DTO trả `version` thật và chỉ các items có cùng version hiện hành; `items[].lineTotal` và `total` tính tại server bằng money helpers cùng currency. Status Sent/Accepted và Quote vN hiển thị riêng; Book it dùng `/quotations/{id}/book?version={version}`, không dùng vị trí thẻ. Chỉ mở checkout không tạo Booking hoặc ghi Hired.

W1 T15: trang request đọc lại dữ liệu khi quay về/hiện lại tab hoặc Refresh quotes. Checkout đọc quotationId/version/items/total/currency từ server. Query version cũ hiện cảnh báo; payment version hoặc amount cũ trả 409 kể cả tổng không đổi, Review latest charges tải bản mới và bỏ consent bằng key version. Phải chọn phương thức và đồng ý bản mới trước trả tiếp. Hành vi được kiểm chứng trên bản ghép W1 với source quotation/payment trong Phong 27b769d; không suy ra nghiệm thu toàn bộ W1–W4.

## Thanh toán mô phỏng

UC-14 · SEQ-03 · **Không có tiền thật, không nhận thông tin thẻ.**

| Method | Đường dẫn | Quyền | Body | Trả về `data` |
|---|---|---|---|---|
| GET | `/quotations/{quotationId}` | 👤 | | quotationId/version/items/total/currency và payments của request trước khi đặt |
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
| `expectedAmount` | Tổng tiền người dùng đang thấy. Khác tổng hiện tại thì trả 409 |
| `expectedVersion` | Số nguyên dương bắt buộc từ GET quotation; lệch version trả 409 trước tạo Payment, kể cả tổng không đổi |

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
- Còn một lượt *Pending* thì không tạo lượt mới trên toàn request, kể cả khác quotation/Backer; 422 RULE. Gọi `reconcile` để chốt trước. Pending cũng chặn UC16 với 422.
- Payment giữ quotationId/version/amount/currency/attemptKey của chính lượt đó; Booking giữ quotationId/quotationVersion/amount/currency/lịch. Success dùng đúng snapshot, trả Hired/Confirmed/Accepted atomically, quote Accepted trỏ phiên bản đã trả; Failed giữ lịch sử và Submitted. API booking chỉ trả items thuộc quotationVersion đã chụp.
- Retry do mất response dùng lại attemptKey và cùng quotation/version/amount; đổi các charges này với key cũ trả 409. Chỉ tạo key mới cho lượt thử mới chủ động sau Failed và xem/xác nhận bản giá hiện hành. Legacy Failed trước migration có thể có quotation/version null, không suy đoán từ booking đã đổi Backer.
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
| Đăng cập nhật | Booking *Confirmed* và đã tới giờ bắt đầu |
| Hoàn thành | Booking *Confirmed* và đã tới giờ bắt đầu |
| Đóng và đánh giá | Booking *Completed*, hoặc *Confirmed* nhưng đã hết thời gian đặt |
| Hủy | Booking *Confirmed*. Chủ nuôi hủy vì tranh chấp khi dịch vụ đang diễn ra thì phải báo tranh chấp trước (BR-07) |

- `GET` trả kèm trường `can`, cho biết người gọi đang làm được gì và lý do nếu không được. Giao diện dùng trường này để hiện nút, còn server vẫn kiểm tra lại khi thực hiện.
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
| `dispute` | `bookingId` | Là chủ nuôi; dịch vụ đang diễn ra, hoặc trong vòng 2 ngày sau khi hoàn thành |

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
