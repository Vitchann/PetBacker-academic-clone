# Bàn giao W2 — Nguyên

Branch: `web/nguyen-service`. Base: `6d2b24cf143c006b16bf8e8eaba5670e776fe26f`.

Đã triển khai và tự kiểm thử local, chờ cross-review và tích hợp. Châu (`hchaupanjcwtf06`) cross-review chức năng/nghiệp vụ và tái kiểm tra W2. Việt (`Vitchann`) review tích hợp, phụ trách merge vào main, kiểm tra chung, build và deploy. Danh tính được đối chiếu từ collaborator và tên hồ sơ GitHub. PR này không tự merge/deploy.

Website là bản demo của nhóm dựa trên báo cáo khảo sát. Quy ước **P** dưới đây là thiết kế website, không phải hành vi PetBacker thật đã được xác minh. Kết quả test web độc lập với khảo sát Stage 2; không thay đổi số Passed/Not Executed của khảo sát.

## Tám UC và code liên quan

| UC | Trang / API | File, hàm chính và kết quả |
|---|---|---|
| UC-13 Communicate with Backer | `/messages`, `/messages/[id]`; `/api/conversations`, `/api/conversations/[id]/messages` | [messages service](../../src/backend/services/messages.ts): `find`, `getThread`, `sendMessage`, `conversationDto`; [messages UI](../../src/frontend/components/messages.tsx): `ConversationList`, `Thread`; [usePolledData](../../src/frontend/lib/use-polled-data.ts). Hội thoại đúng request/Backer; ACL backend; hai phiên nhận tin qua polling; gửi riêng hai tin giống nội dung vẫn giữ cả hai. |
| UC-32 Post Job Update | Booking/chat; `POST /api/bookings/[id]/updates` | [booking service](../../src/backend/services/bookings.ts): `postUpdate`; [booking policy](../../src/shared/booking-policy.ts): `canPostUpdate`; [booking actions](../../src/frontend/components/booking-actions.tsx): `UpdateDialog`. Hired Backer đăng nội dung/ảnh thật trong khoảng thời gian P; Owner thấy sau reload/poll; chặn sai quyền/time/state/ref. |
| UC-33 Complete Job and Review Pet Owner | Booking; `POST /api/bookings/[id]/complete` | `bookings.ts::completeJob/mutate`; `booking-policy.ts::canComplete`; [booking-completion](../../src/frontend/components/booking-completion.tsx): `CompleteDialog`, `OwnerReviewIllustration`. Complete hợp lệ rồi mới mở review Owner minh họa, không lưu/công khai/payout. |
| UC-15 Close Booking and Review Backer | Booking; `POST /api/bookings/[id]/close` | `bookings.ts::closeBooking`; `booking-policy.ts::canClose`; `booking-completion.tsx::ReviewDialog`. Xác nhận closure rồi nhập review theo S17; lưu Closed + một Owner Review trong transaction; review xuất hiện trên [listing](../../src/app/services/[id]/page.tsx)/[Backer profile](../../src/app/backers/[id]/page.tsx). |
| UC-17 Cancel Booking | Booking; `POST /api/bookings/[id]/cancel` | `bookings.ts::cancelBooking/participantBooking/disputeReported`; `booking-policy.ts::cancellationOutcome`; `booking-actions.tsx::CancelDialog`. Actor/timing/reason đúng nhánh, paid + Confirmed, row lock, notice BR-07 đúng Owner/booking; giữ payment/request/quote history. |
| UC-18 Request Refund | `/support/new?kind=refund&booking=...`; `POST /api/enquiries` | [support service](../../src/backend/services/support.ts): `submitEnquiry`; `bookings.ts::listPaidBookings`; [account UI](../../src/frontend/components/account.tsx): `EnquiryForm`. Owner của paid booking gửi reason/context, chỉ tiếp nhận để xem xét; không xử lý tiền hoặc tự hủy. |
| UC-19 Report Service Dispute | `/support/new?kind=dispute&booking=...`; `POST /api/enquiries` | `support.ts::submitEnquiry`; `booking-policy.ts::canReportDispute`; `EnquiryForm`; [support page](../../src/app/support/page.tsx). Owner-only contextual notice theo đặc tả; report không tự cancel/resolve; hiển thị BR-10, không tự tính deadline. |
| UC-21 Submit Support Enquiry | `/support`, `/support/new`; `GET/POST /api/enquiries` | `support.ts::submitEnquiry/listEnquiries`; [schemas](../../src/backend/schemas.ts): `enquirySchema`; `EnquiryForm`; [media](../../src/backend/media.ts): `assertUsableRefs/readMedia`. Type/title/message, ảnh tùy chọn, draft khi lỗi, ticket list own-only, backend bảo vệ ảnh riêng. |

API chi tiết: [docs/API.md](../API.md). Những backend flow đã đúng được giữ lại: participant ACL, transaction/row lock, unique Owner Review/booking, review identity suy từ quan hệ booking, validation và media ownership.

## Gap đã sửa

- **N1:** conversation list chưa cập nhật tự động; snapshot poll đến muộn có thể ghi đè refresh sau send; state pending chưa chặn hai send cùng lượt. Dùng polling 4 giây khi visible, thay snapshot hoàn chỉnh và thứ tự response; khóa gửi bằng ref. Không dedupe theo nội dung. Care Update bổ sung guard `now < ends_at`, dùng cùng predicate ở booking/chat/API. Chờ upload trước submit; ảnh private dùng `private, no-store` để không tái dùng cache sau logout.
- **N2:** tách component completion/closure khỏi booking-actions; thêm bước review Owner minh họa có nhãn không lưu; khóa submit đồng bộ; diễn đạt rõ closure chỉ persist khi final review hợp lệ. Backend atomic/ACL/state đã đúng được giữ và kiểm thử lỗi unique thật để xác nhận rollback. Không tạo review chiều Backer → Owner.
- **N3:** notice trước hủy kiểm tra rõ author + booking + type; cancellation không chỉ tin nhãn Confirmed mà cần Succeeded payment; dropdown paid dùng payment thật. Khóa submit cancellation/support và chờ screenshot upload. Bỏ enforcement `completed_at + 48h` vì chưa có căn cứ BR-10; sửa câu chữ receipt/consideration và job completion. Không thay đổi Payment hay thực thi refund.

## Quy ước P và giới hạn

| Quy tắc | Áp dụng trong demo |
|---|---|
| Care Update | Chỉ hired Backer, booking Confirmed, `starts_at <= now < ends_at`. |
| Complete | Chỉ hired Backer, Confirmed, `now >= starts_at`; cảnh báo nếu trước `ends_at`, Backer xác nhận dịch vụ đã thực sự xong. Không tự buộc chờ scheduled end. |
| Owner closure | Owner-only; Completed, hoặc Confirmed đã tới `ends_at`. Không tự thêm điều kiện phải chờ Backer Complete. |
| Closure/review | Xác nhận rồi đánh giá; Closed và Review cùng transaction, tối đa một Owner → Backer Review/booking. Reviewer/subject suy từ booking, không tin client. Sai validation/lỗi lưu không có thành công giả hay partial write. |
| Late/repeated Complete | Không hạ Closed xuống Completed; duplicate/concurrent state change bị chặn sau khi đọc lại dưới lock. |
| Backer review Owner | Minh họa trong component state; không lưu/công khai và mất sau reload. Không payout thật/giả. |
| Notice / cancel / refund | Ba thao tác riêng. Report riêng giữ state; cancel hợp lệ mới Cancelled; refund request chỉ là SupportEnquiry đã tiếp nhận. |
| BR-07 | Owner complaint/dispute sau start cần Service dispute notice của chính Owner cho chính booking. Không áp chung cho pre-service/personal/other cancellation. Final refund amount xác định sau resolution, demo không quyết định. `starts_at` làm mốc sau check-in là P, không có sự kiện check-in thật. |
| BR-08 | UC-17 paid cancellation tách UC-16 request cancellation. Hired request bị UC-16 từ chối; hủy booking giữ lịch sử request/quote/payment. |
| BR-10 | Hiển thị **hai ngày sau job completion**, chỉ là thời hạn mở dispute; không phải thời hạn điều tra/nhận refund. Chưa enforce tự động vì timestamp, múi giờ và biên chưa chốt. Không quy đổi 48h hoặc lấy Closed/review/scheduled end làm mốc. `completed_at` còn được Owner closure ghi nên không đủ chứng minh job completion. |
| Dispute intake P | Owner-only theo UC-19 trong báo cáo. Cho Confirmed đã start, Completed hoặc Closed; chặn chưa start/PendingPayment/Cancelled. Tiếp nhận không xác nhận còn hạn hay được giải quyết. Backer có general support. |

Không thay schema/migration, money.ts, state.ts, http.ts hoặc payment implementation. Không video, Dispute/Refund entity, staff/admin resolution, thanh toán/hoàn tiền/payout thật. Giữ cơ chế media hiện có: upload support riêng mới chỉ uploader đọc; ảnh vốn được chủ ảnh công khai/chia sẻ ở ngữ cảnh khác vẫn theo ACL ngữ cảnh đó. Không có ticket detail endpoint: đổi ID `/api/enquiries/{id}` trả 404 do route không tồn tại; list backend vẫn lọc user.

## Validation và bằng chứng đúng source

Các kết quả E2E/build kế thừa đã đối chiếu với đúng source: tracked code/test diff khớp snapshot cuối N3; untracked N1/N2 khớp hash snapshot; ba file N3 mới khớp toàn bộ added-file patch. Lint/typecheck/unit được chạy lại trước commit. [tested-source.json](evidence/w2/tested-source.json) ghi SHA-256 (normalize CRLF → LF) cho 143 file code/test/config, để đối chiếu độc lập với commit đóng gói docs/evidence.

| Kiểm tra | Kết quả thực tế | Bằng chứng chọn lọc |
|---|---|---|
| N3 E2E | **16/16 Passed**, 0 skipped/flaky; một invocation riêng | [n3-results.json](evidence/w2/n3-results.json) |
| Regression N1 | **12/12 Passed**, 0 skipped/flaky; invocation riêng sau N3 | [n1-results.json](evidence/w2/n1-results.json) |
| Regression N2 | **12/12 Passed**, 0 skipped/flaky; invocation riêng sau N1 | [n2-results.json](evidence/w2/n2-results.json) |
| Unit | **71/71 Passed** | [unit.log](evidence/w2/unit.log) |
| Typecheck / lint | Exit 0 / 0 | [typecheck.log](evidence/w2/typecheck.log), [lint.log](evidence/w2/lint.log) |
| Build đã chạy trong N3 | Exit 0, cùng runtime source | [build.log](evidence/w2/build.log) |
| DB demo | 28/28 bảng giữ nguyên count/content digest trước và sau ba suite | [demo-integrity.json](evidence/w2/demo-integrity.json) |

Đây là **ba lượt E2E riêng (12, 12, 16)**, không phải một lượt 40 test. JSON trên là bản chọn lọc từ báo cáo Playwright gốc: giữ title/outcome/attempt/duration/start time, bỏ environment, machine path và raw request/response. Log đã chuẩn hóa encoding/đường dẫn và loại secrets. [validation.json](evidence/w2/validation.json) phân biệt kết quả kế thừa và kiểm tra lại khi đóng gói. Không đưa `.local`, `.env`, DB data, node_modules, .next hoặc trace chứa dữ liệu login vào Git.

Ảnh website thực tế:

| N1 | N2 | N3 |
|---|---|---|
| [Messages](evidence/w2/n1-messages.png) | [Owner review illustration](evidence/w2/n2-owner-review-illustration.png) | [Notice/refund intake riêng](evidence/w2/n3-separate-intakes.png) |
| [Owner xem care photo](evidence/w2/n1-care-update.png) | [Public review](evidence/w2/n2-public-review.png) | [BR-10](evidence/w2/n3-br10.png) |
| | [Lỗi lưu rollback](evidence/w2/n2-atomic-failure.png) | [Cancel lỗi giữ draft](evidence/w2/n3-cancel-error.png) |
| | | [Support lỗi giữ ảnh/draft](evidence/w2/n3-support-error.png), [ticket riêng](evidence/w2/n3-private-ticket.png) |

## Chạy local và tái kiểm tra — Châu

Node.js 20.9+ theo repo; đã tự kiểm thử bằng Node 24.15.0, PostgreSQL 17.12, Google Chrome trên Windows. Cài dependencies bằng `npm ci`. Với máy mới, làm phần setup trong [README](../../README.md#cài-đặt-và-chạy): chuẩn bị PostgreSQL local, `.env`, migration và seed **chỉ database local mới**. Với demo đã có dữ liệu, không reset/seed lại. Chạy `npm run db:local` nếu cluster project chưa chạy, rồi `npm run dev`; website http://localhost:3000. Dừng dev bằng Ctrl+C; `npm run db:local:stop` dừng cluster project khi không còn dùng.

| Tài khoản demo | Vai trò |
|---|---|
| `owner@petcare.test` | Mai Tran, Owner |
| `backer@petcare.test` | Linh Pham, hired Backer |
| `sam@petcare.test` | Người ngoài cuộc |
| `bao@petcare.test` | Backer khác |

Password lấy từ `DEMO_PASSWORD` trong cấu hình local, không ghi giá trị vào PR/log. Dùng hai browser profile hoặc thường/ẩn danh để không dùng chung cookie. Tạo dữ liệu thử trên DB test riêng; không dùng demo chung/Vercel cho các ca có ghi dữ liệu.

**Lệnh tự động** (PowerShell, chạy từ project): tạo trước một DB local riêng, ví dụ `petbacker_w2_test`; cấu hình `TEST_DATABASE_URL` trỏ đúng localhost và tên kết thúc `_test`. Dùng phiên terminal riêng, tắt dev bằng Ctrl+C trước build trên Windows để Prisma không bị khóa. Không lấy URL Vercel làm mẫu.

```powershell
# Điền URL DB test local của người review vào biến môi trường phiên này, không in/commit URL.
# TEST_DATABASE_URL phải có hostname localhost/127.0.0.1/[::1] và tên DB kết thúc _test.
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run build
npm run typecheck
npm run lint
npm test
npx playwright test --config playwright.n1.config.ts
npx playwright test --config playwright.n2.config.ts
npx playwright test --config playwright.n3.config.ts
```

Mỗi suite tự khởi động production server 3100, migrate/truncate/seed **DB test**, nên chạy tuần tự, không chạy chung port hoặc đồng thời trên một DB. Config và fixture W2 kiểm tra local + `_test`; prepare-db cũng kiểm tra `_test`. Không chạy base E2E với URL demo. Raw JSON reporter có thể chứa connection env: giữ local, loại env/secrets trước khi chia sẻ. Sau test, đóng terminal đó và khởi động dev bằng terminal mới với cấu hình demo local ban đầu; không để biến DATABASE_URL của phiên test trỏ nhầm DB khi demo.

**Tái kiểm tra chức năng:**

1. **N1:** Owner/Backer mở cùng chat gắn request, trao đổi hai chiều, gửi hai tin giống nội dung ở hai lần riêng; chờ polling và reload không trùng/mất. Giả lỗi HTTP/mạng bằng DevTools, kiểm tra draft/error. Backer đăng ảnh update từ booking/chat trong thời gian hợp lệ; Owner thấy ảnh sau reload. Thử người ngoài/Backer khác gọi API, đổi ID, đọc ảnh; thử sau logout và ngoài khoảng thời gian P.
2. **N2:** Backer Complete đúng booking sau start (có cảnh báo trước end), mở minh họa review Owner và reload để xác nhận không lưu. Owner xác nhận rồi review/close; sai rating/comment chưa đóng, review hợp lệ hiện trên public listing/profile sau reload. Test suite bao gồm sai quyền, gửi đồng thời, Review unique conflict rollback và Complete đến muộn sau Closed.
3. **N3:** Hủy trước start; Owner personal/other sau start; Backer trước/sau start. Owner post-start dispute bị chặn trước notice; notice booking khác không đủ; notice đúng giữ Confirmed, hủy riêng mới Cancelled, refund intake riêng chỉ báo đã nhận. Kiểm tra BR-10, wrong actor/state, failed send giữ draft/ảnh, concurrent submit, ticket và screenshot own-only, reload dữ liệu.

Các ca lỗi/đồng thời nên dùng bộ tự động trên DB test, không sửa thủ công timestamp/state trong DB demo.

## Việt review khi tích hợp

- `bookings.ts` là file chung: W2 chỉ đổi helper notice, DTO quyền cancel, `cancelBooking` và danh sách paid context. `getCheckout/payForQuotation/reconcilePayment` giữ nguyên byte nội dung hàm so với base. Row lock/complete/close/postUpdate backend sẵn có được giữ. Không thay booking page frame, state/http/config chung.
- `booking-actions.tsx` chuyển Complete/Review sang component mới `booking-completion.tsx`; cần mang cả file mới khi ghép, tránh hiểu dòng xóa là bỏ nghiệp vụ. N1/N2 guards đã regression sau N3.
- `PhotoUploader.onBusyChange` là prop tùy chọn, các nơi dùng cũ không cần đổi; UpdateDialog và EnquiryForm dùng để chờ upload. Private media route chuyển sang no-store, tăng số request đọc có xác thực; public cache không đổi. Rà tương tác các màn hình khác dùng ảnh khi tích hợp.
- Messages thêm `canPostUpdate` trong DTO cho frontend dùng đúng policy. Hook polling mới và cả ba Playwright config/spec phải đi cùng commit. Traces/video W2 tắt để không giữ request login chứa password; reporter JSON vẫn cần sanitize trước chia sẻ.
- Sau fetch trước bàn giao, `origin/main` vẫn là base `6d2b24c`; chưa có thay đổi main cần merge. Các branch Phong hiện diện riêng, chưa merge chúng vào W2. Châu/Phong/Việt tiếp tục theo ownership W1/W3/W4.
- UC-16 point-of-contact đã kiểm tra Hired request trả 409 hướng sang booking cancel; không nhận sửa toàn bộ W1 requests. Không cần schema change cho minimum N3. Nếu tự enforce BR-10 về sau, nhóm chốt timestamp/múi giờ/biên trước, Phong phụ trách field/ràng buộc/migration phù hợp, không suy mốc từ completed_at cũ.
- Chưa có blocker cho W2 local trong phạm vi trên. Chưa cross-review, chưa kiểm thử tích hợp với các branch khác, chưa xác nhận deploy/production. Việt quyết định merge và thực hiện kiểm tra chung/build/deploy sau review.
