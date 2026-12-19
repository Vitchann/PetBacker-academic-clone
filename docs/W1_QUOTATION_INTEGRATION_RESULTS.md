# W1 — tích hợp quotation version, T14–T16

Ngày 19/12/2026. Branch `web/chau-owner`; checkpoint trước tích hợp `checkpoint/chau-before-qv-t14-t16` tại `af244a9`. Bảo toàn baseline T00–T13 `f91f36a` và bốn commit T14–T16 đã làm. Đây là kiểm thử bản ghép cho phạm vi W1, chưa phải nghiệm thu đầy đủ W1–W4.

**Kết quả chốt: T14, T15, T16 Pass trong phạm vi W1; 144/144 unit, 101/101 E2E Pass, không Fail/skip. Build, lint, typecheck và diff-check Pass. Không còn acceptance criteria Blocked của T14–T16 đã kiểm chứng; chưa nghiệm thu toàn bộ W1–W4 và chưa có xác nhận retest W2 F01–F03. Dừng sau T16.**

## Source và cách tích hợp

Đã `git fetch origin`, đọc commit, toàn bộ diff hai bản bàn giao và đối chiếu ancestry. Cả `27b769d71824a4080d62b22c1933a2dd0d7f8f9c` (Phong) và `b1d82b3f13a17fbdaeffcf9e3b49e229473b1e7d` (Việt) có merge-base với W1 là `6d2b24c`. Không merge cả branch hoặc cherry-pick cả commit.

| Nguồn | Phần được đưa vào W1 | Phần để ngoài phạm vi |
|---|---|---|
| Phong `27b769d` | Migration quotation nguyên bản; cộng thêm các trường version/snapshot vào schema đang có Pet Profile; validation expectedVersion và decimal; seed payment snapshot; revision append/history và DTO current version trong Jobs; checkout/page/payment snapshot nguyên bản; helper listingProblem cần cho payment | Calendar/search Jobs, preview/share listing, đổi matching của directed request và các phần UI/test không phục vụ T14–T16 |
| Phong, file dùng chung | Ghép riêng hunk quotation trong requests.ts, giữ lineTotal server và mọi guard Draft/Pet/submit/target/cancel W1. jobs.ts chỉ ghép version, giữ matching/concerns hiện có. UI Jobs chỉ thêm version và bỏ thông báo khóa quote lỗi thời | Không restore nguyên file requests.ts hoặc schema/schemas.ts từ branch Phong |
| Việt `b1d82b3` | Đọc và đối chiếu đủ bốn file thay đổi | Commit này chỉ sửa reset-password/log token/README/env example, không có diff payment. Không nhập thay đổi auth ngoài phạm vi T14–T16. Payment/checkout đang tích hợp thực tế là source trong `27b769d`, theo xác nhận tương thích Việt do Châu cung cấp |

`bookings.ts`, `checkout.tsx` và trang book lấy đúng source Phong, không tự sửa payment engine. Không nhập PR #1 Nguyên, không đổi nghiệp vụ W2, global CSS, layout hoặc shared UI. Không thêm package/schema/migration tạm. Hợp đồng và ownership theo `taskdecomposition.md`, Stage 3 BR-04/05/06/08; không đồng nhất test Pass với nghiệm thu toàn bộ nhóm.

Không có conflict Git: patch ba chiều của schema/schemas/unit áp dụng sạch. Xung đột hành vi cũ được xử lý có chủ đích: baseline rules.spec kỳ vọng khóa quote ngay sau payment Failed; đổi sang cho edit 200 theo BR-05 đã thống nhất, bổ sung assertion stale version trả 409. Giữ các assertion quyền, state, concurrency, một booking/một successful payment. Helper test gửi version thật từ server; hai assertion URL owner-quotations và một assertion Book It T13 cập nhật query version theo contract. Không bỏ test baseline.

## Migration và bảo vệ dữ liệu

Đã dừng dev trước generate/build; sao lưu cả DB local `petbacker` và `petbacker_test` bằng pg_dump custom, kiểm tra `pg_restore --list`, sau đó phục hồi backup demo vào DB test riêng. `.env` giữ nguyên; không chạy reset/seed/migrate lên DB demo hoặc test cũ trong đợt này.

| DB riêng localhost:55432 | Kiểm tra | Kết quả |
|---|---|---|
| `petbacker_w1_qv_upgrade_test` | Bản sao demo đã áp dụng Pet Profile, migrate deploy thêm quotation có timestamp sớm hơn | Pass; Prisma áp dụng migration còn thiếu, không replay Pet Profile |
| `petbacker_w1_qv_clean_test` | DB trống, migrate deploy rồi E2E chuẩn bị dữ liệu | Pass; init → quotation `20261218000000` → Pet Profile `20261218010000` |

So sánh 27 bảng dữ liệu trước/sau nâng cấp: đủ số dòng và nội dung cột cũ, bao gồm Pet và tiền/lịch/trạng thái. 13 Payment Succeeded cũ được backfill quotation/version=1; một Failed cũ giữ quotation/version null theo migration vì không thể suy ra Backer cũ. Không gán lịch sử giả. SHA-256 migration quotation `06719444c247f6ba05f1e38bbc57d3e4e3560950def2a98c1880359f6c3f7cc7`; Pet Profile `46102b691956d0eaad9cf45bd30bdcda5ae84c4b48d62b3747ed7e87febc867d`, đều khớp nguyên bản, không đổi tên/tạo trùng.

Bằng chứng local (không commit DB/password/session/trace): `.local/w1-qv-integration/`, gồm hai backup `.dump`, danh sách restore, protected-before.json, migration-verification.json, upgrade/clean logs. Báo cáo kiểm thử chốt và từng AC bổ sung ở commit nghiệm thu sau.

## Checkpoint tích hợp dependency

Migration/restore verification Pass; 144/144 unit (136 cũ + 8 validation Phong), build/typecheck/lint Pass. Hai ca BR-05 bàn giao đã tái chạy Pass trên bản ghép: cùng tổng vẫn đổi version, pending→success giữ dòng cũ; failed reconcile→revision→retry giữ hai snapshot. Các ca W1 độc lập và regression toàn bộ tiếp tục được ghi nhận riêng bên dưới khi chốt.

## Acceptance T14–T16 trên bản ghép

| Task/ca | Kết quả thực tế và bằng chứng | Trạng thái |
|---|---|---|
| T14, so sánh 0/1/2 quotation | Chỉ Sent/Accepted, loại Draft/interest, đúng request/Backer/profile/listing/conversation; server total/line rounding VND, decimal USD, missing unit; quyền Owner; owner-quotations.spec.ts | Pass |
| T14, current version | DTO lọc items theo q.version, không cộng các dòng lịch sử. DB giữ v1/v2; card và Book It cùng server version. B2 vẫn đúng ID sau đảo thứ tự; mở checkout không tạo booking/Hired | Pass |
| T15/W27 | v1 2×150k→v2 3×100k cùng 300k; form cũ và API version cũ đều 409, amount sai 409, DB chưa có Payment/Booking. Review latest charges và link `?version=1` tải v2, bỏ consent | Pass |
| T15/W28 | Lượt v1 150k Pending, sửa v2 180k. Lượt mới cùng quote hoặc quote Backer khác đều 422, cancel 422; checkout Backer khác chỉ cho đối soát. Success giữ v1/2×75k/150k/VND, Accepted v1 và Hired, đối soát lặp vẫn một payment/booking | Pass |
| T15/W29 | Lượt v1 150k Failed, không trả stale v1. Owner xem v2/180k, consent rỗng, chọn và đồng ý mới rồi Try again. Cùng booking, hai Payment giữ v1 Failed 150k và v2 Succeeded 180k, hai attemptKey khác nhau | Pass |
| T15, retry/mất mạng/quyền | Mất response sau commit Pending: gửi lại chính attemptKey/version/amount, chỉ một Payment. Key cũ dùng version khác 409. Backer, Backer khác và Owner lạ không đọc quotation hoặc reconcile của Owner | Pass |
| T16/W30–W34 cơ sở | Mười ca request-cancellation.spec.ts đã chạy lại trên schema mới, gồm Keep, quyền/state, pending xuất hiện sau modal, unknown/read-before-retry, response mất sau commit, double click/concurrent, quote/pay race, Hired và payment Succeeded | Pass |
| T16, version/reconcile race | owner-version-cancellation.spec.ts: Failed cho hủy lặp/concurrent mà giữ version/payment history; cancel chạy đồng thời reconcile success/failure sau revision. Ba ca đều Pass; success chỉ Hired với snapshot v1, failure chỉ Cancelled sau đủ điều kiện, không có Cancelled + Succeeded | Pass |

Các file screenshot `stale-version-{390,768,1440}.png` và `pending-{success,failure}-{390,768,1440}.png` trong `.local/w1-qv-integration/screenshots/`; JSON snapshot đối chiếu Booking/Payment success/failure cũng tại đó. Đã xem trực quan ảnh checkout desktop/tablet và pending request mobile; cùng Inter, màu tím, Card/Notice/Button của Việt; không đổi CSS/layout/shared UI. Test kiểm tra không tràn ngang ở cả ba kích thước. Luồng gốc desktop/tablet/mobile đều Pass trong full regression.

## Các lượt kiểm thử và sai sót test

- Lượt focused đầu: 27/28 Pass; test mới nhánh Failed tìm nút /^Pay /, UI gốc dùng “Try again”. Sửa locator test sang /^Try again /, không sửa app/payment. Giữ log `focused-first-*` và report/trace cũ ngoài repo tại `C:/Users/Windows/Documents/PetBacker-W1-evidence/qv-integration/focused-first`.
- Lượt focused chốt: 27/27 Pass, 1,3 phút, không skip; gồm bốn ca W1 version độc lập, bốn ca quotation trước đó, hai ca bàn giao Phong, mười cancellation, bảy rules.
- Lint/typecheck/unit chạy lại sau bổ sung test: Pass, 144/144 unit. Một blank line thừa cuối file test trích từ bàn giao được diff-check phát hiện và đã bỏ ở commit T15; không thay source nghiệp vụ.
- Full regression đầu: 100/101 Pass, 7,2 phút; một assertion T13 còn kỳ vọng href không có query version. Trace xác nhận ID đúng và `?version=1` đúng yêu cầu mới. Cập nhật đúng một expected href bằng `${quote.version}`, không bỏ hoặc nới lỏng assertion. Đồng thời bỏ dòng trắng EOF trong test T16 mới để range diff-check sạch. Giữ report/trace đầu tại `C:/Users/Windows/Documents/PetBacker-W1-evidence/qv-integration/regression-first`, log `regression-first-*`. Source app không đổi; chạy lại toàn bộ 101 ca sau cập nhật test.
- **Full regression cuối: 101/101 Pass, 7,1 phút, không Fail/skip**, gồm 92 ca đã có trước tích hợp (78 baseline + 14 T14–T16 độc lập), hai ca Phong và bảy ca W1 version/cancel. Desktop 99 ca, tablet/mobile mỗi loại một flow; các test W1 cũng đổi viewport thực tế 390/768/1440. Không dùng số 83/83 và 79 unit của bản ghép thử do Việt báo để thay kết quả W1.

## Phụ thuộc và giới hạn nghiệm thu

| Phần | Kết luận/phụ thuộc |
|---|---|
| QV-01/QV-02/PAY-01/PAY-02/INT-01 trong W1 | Đã có source thật, kiểm thử chức năng và full regression 101/101; gỡ Blocked trong phạm vi W1 đã nghiệm thu |
| Nghiệm thu đầy đủ Stage 3 W1–W4 | Chưa thực hiện. `b1d82b3` không phải commit gộp quotation/payment/W2; 83 desktop/79 unit bàn giao là bằng chứng của bản ghép thử khác, không coi là bằng chứng cho branch này |
| PR #1 Nguyên | Giữ Request changes, chưa có xác nhận retest F01–F03; không nhập source PR, không tự đăng review/approve |
| Matching, Jobs calendar, listing preview/share khác của Phong | Đã đọc diff và chủ động để ngoài bản tích hợp quotation; không tuyên bố đã nghiệm thu toàn W3 hoặc toàn branch Phong |
| Payment prototype | Chỉ mô phỏng theo source bàn giao, không thêm cổng thật/refund tự động/nghiệp vụ W2. Không tự sửa engine nếu phát hiện lỗi ngoài W1; hiện chưa tìm thấy lỗi engine qua các ca đã chạy |
| T17–T19 | Chưa triển khai; dừng sau nghiệm thu phạm vi T16 |

Các vị trí review chính: `src/backend/services/requests.ts::getQuotations`, `src/frontend/components/owner-quotation.tsx`, `src/backend/services/jobs.ts::editQuotation/jobDto`, `src/backend/services/bookings.ts::getCheckout/payForQuotation/recordOutcome/getBooking`, `src/frontend/components/checkout.tsx`, `src/app/quotations/[id]/book/page.tsx`. Cancellation W1 tiếp tục dùng request lock/transaction và state recovery đã hoàn thành ở `4b86453`; đợt này không cần đổi source cancellation sau khi tích hợp dependency, chỉ bổ sung bằng chứng version/reconcile thật.

## Kết quả kiểm tra cuối và bàn giao

| Kiểm tra | Kết quả/bằng chứng |
|---|---|
| Build | Pass; `build-build.log`, không đổi source ứng dụng sau build |
| Lint/typecheck/unit bản test chốt | Pass; `verify-*.log`, `verify-checks.json`; 11 file unit, 144/144 (đủ 136 cũ + 8 decimal validation) |
| E2E | Pass; `regression-e2e.log`, `regression-checks.json`, `last-run.json` passed/[]; không cấu hình skip/retry để che lỗi |
| Diff | `git diff af244a9 --check`, `git diff --cached --check` Pass ở bản chốt |
| Source | 177 file runtime/config/test khớp hash trước/sau full regression. Sáu file dependency kiểm tra nguyên bản Phong đều khớp, gồm ba file engine/checkout/book-page. W1 baseline vẫn là ancestor; PR W2 không phải ancestor |
| Phạm vi bảo vệ | Auth, message/support/booking actions W2, CSS/layout/shared UI, money/state, package/lockfile và Pet migration giữ nguyên so với af244a9; hai tài liệu untracked ban đầu giữ hash |
| DB gốc | `protectedDatabasesUnchanged: true`: 28 bảng/DB gồm migration metadata, count/content digest của demo và test cũ khớp trước–sau |
| DB test cuối | 0 Cancelled có Succeeded; 0 trùng booking/request; 0 trùng Succeeded/booking; 0 success snapshot lệch quotation/version/amount/currency. `verification-final.json`, `version-db-final.json` |
| Bằng chứng UI | Chín ảnh stale/pending mới 390/768/1440; ảnh compare quote và regression request cũ cũng được chạy lại. Không có tràn ngang trong các ca kiểm tra |

Toàn bộ log/backup/JSON local nằm tại `.local/w1-qv-integration/`. HTML cuối mở bằng `C:/Users/Windows/Documents/PetBacker-W1-evidence/qv-integration/final-playwright-report/index.html`, kèm final-test-results; giữ riêng cả hai lượt lỗi test và focused-final-report để kiểm toán, không đưa trace chứa session/backup DB vào Git.

Localhost `http://127.0.0.1:3000` đã mở lại trên **`petbacker_w1_qv_upgrade_test`**, bản sao demo đã migrate, không trỏ DB demo gốc. Smoke home/API listings 200, bốn listing Pet Boarding tại HCMC; `.env` không đổi, DB demo/test gốc chưa migrate. Khi chạy app bằng `.env` mặc định ở phiên khác, cần dùng DB test đã migrate hoặc thực hiện quy trình backup/migrate đã kiểm chứng trước; không reset demo.

| Commit | Nội dung |
|---|---|
| `3c179b1` | Tích hợp chọn lọc source quotation revisions/payment snapshot và migration chính thức |
| `6eab925` | T14 current version/items và Book It ID/query version |
| `ce19fe7` | T15 các ca stale consent, same-total, Pending và snapshot/retry |
| `ad2c3f7` | T16 ba ca cancellation với revision và reconcile race |
| `b98fdbb` | Cập nhật assertion href T13 theo contract version, bỏ blank line EOF test |

Checkpoint `checkpoint/chau-t14-t15-version-verified` tại ce19fe7; checkpoint cuối được tạo sau commit chốt báo cáo. Không push, merge, approve/comment PR hoặc deploy. Không triển khai T17–T19.
