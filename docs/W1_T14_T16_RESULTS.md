# W1 — Kết quả phần độc lập T14–T16

> Báo cáo lịch sử ngày 18/12. Đợt tích hợp source quotation version/payment ngày 19/12 được ghi riêng tại [W1_QUOTATION_INTEGRATION_RESULTS.md](W1_QUOTATION_INTEGRATION_RESULTS.md); xem báo cáo mới và taskdecomposition.md để biết trạng thái hiện tại. Các số liệu và blocker bên dưới phản ánh đúng thời điểm chưa tích hợp.

Ngày thực hiện: **18/12/2026**, giờ Việt Nam. Branch **web/chau-owner**, tiếp tục từ baseline đã nghiệm thu **f91f36a**, 136 unit và 78 E2E. Không merge PR #1 của Nguyên.

Căn cứ: `taskdecomposition.md`, contract mục 3–4 đã ghi nhận trong bàn giao Phong, [đặc tả website Stage 3 — W1/W5, UC12/16 và BR-04/05/06/08](https://docs.google.com/document/d/10KjgK_QvYNBMEyUKdMRaN_R3z9DB68Z_bdeuy1zsIIc/edit?tab=t.9bktjppxsslc) và hướng dẫn Next.js 16.5 đang cài. Bằng chứng chạy ở [thư mục local](../.local/w1-t14-t16/).

## Trạng thái bàn giao

**T14, T15, T16 đều Partial:** phần độc lập đã triển khai; các acceptance criteria gắn quotation version/payment snapshot và bản ghép Phong/Việt vẫn **Blocked**. Không đánh dấu toàn task Done. Không mở T17–T19.

| Phần | Pass trong implementation hiện có | Blocked riêng |
|---|---|---|
| T14 / UC12 / W25 | Chỉ quote đã gửi của đúng request/Owner; 0/1/2 báo giá; đúng Backer, listing, profile/review, conversation; Sent/Accepted; items, quantity, unit price, line total, total và currency từ server; VND/USD và màn hình hẹp | DTO và items theo quotation version thật; link Book It có version từ server; chưa nhập migration quotation hoặc dựng version giả |
| T15 / UC12 / W26 | Book It dùng đúng quotation ID/Backer sau đổi thứ tự; chỉ điều hướng, không tạo booking/Hired; refresh/quay về thấy toàn bộ quote live mới; chỉ payment success hiện có mới Accepted/Hired | W27 phần buộc xem/xác nhận lại version trước trả, kể cả hai version cùng tổng; W28–29 đổi giá khi pending, snapshot lượt cũ, expectedVersion và attemptKey theo version |
| T16 / UC16 / W30–31,33–34 | Confirmation có mã request; Keep không ghi; Owner-only, atomic/lock; chặn Draft/Hired/Pending/Succeeded; synchronous guard chống double submit; đọc lại sau lỗi/mất response; chưa rõ kết quả thì Check request status; giữ lịch sử; chặn quote/contact/pay/edit/submit mới sau cancel; race quote/payment và hai Owner tab | W32 phần tích hợp pending + quote revision + đối soát theo version/snapshot mới của Phong/Việt. Hai kết quả đối soát **không đổi giá** của API hiện có đã kiểm thử riêng, không coi đó là nghiệm thu snapshot contract |

## Thay đổi và lý do

### T14 — So sánh báo giá

- `getQuotations` vẫn authorize bằng request thuộc Owner và loại Draft; giữ query/filter hiện có. Bổ sung `items[].lineTotal` tính tại server bằng money helpers hiện có. Tổng/header/table dùng giá trị server của cùng quote; không để bảng Owner tự tính lại total tại browser.
- `owner-quotation.tsx` là component W1 riêng, tách khỏi editor/bảng dùng chung với Jobs/checkout. Hiển thị đúng status Sent/Accepted và thời điểm gửi. Dùng quotation ID làm key/link, item ID làm row key; không lấy thứ tự thẻ để chọn Backer.
- Giữ ảnh, avatar, rating, layout/card/button/type/color của Việt. Listing Closed giữ title lịch sử; profile và conversation có sẵn giữ đúng ID; không tạo chat mới.
- Test dùng Owner và hai Backer Linh/Bao trong contexts riêng, quote thật qua interest/quotation API. Kiểm tra 2×150.000 + 0,5×80.001 = **340.001 VND**, quote khác **360.000 VND**. Fixture USD đổi currency của **quote test riêng** rồi sửa items qua API, kiểm tra **0,30 + 0,20 = 0,50 USD**, không đổi seed/listing dùng chung và không tạo version.

### T15 — Chọn báo giá và đọc dữ liệu mới

- `RequestRefresh` chỉ thuộc trang request W1: refresh khi vào/quay về, tab visible, browser restore, hoặc bấm Refresh quotes. Không tự thêm bước Select, ghi Hired hoặc ghi Booking.
- Test sửa quote Linh làm đổi thứ tự danh sách; chọn Bao vẫn tới `/quotations/{baoQuoteId}/book`, Summary đúng Bao/total. Sau khi mở profile, Backer sửa items, quay về nhận đủ items/quantity/unit price/total live mới; mở chat cũng dùng đúng conversation và quay lại được.
- Kiểm tra Book It không tạo Booking, request vẫn Submitted. Payment thành công qua API có sẵn mới Accepted đúng quote B2; quote B1 vẫn Sent, không còn Book It sau Hired.
- Refresh live **không phải** cơ chế chấp nhận version cho payment. Không tạo expectedVersion giả, fingerprint tạm, schema/migration hoặc thay contract của Việt.

### T16 — Hủy request

- Backend `cancelRequest` giữ lock request, ownership và state transition trong transaction. Kiểm tra payment Pending/Succeeded dưới cùng lock; không chỉ dựa nhãn request/booking. Unpaid PendingPayment chỉ chuyển Cancelled khi đã xác minh không có Pending/Succeeded payment. Không sửa Payment, Quotation, schema, state machine hoặc luồng UC17.
- Confirmation ghi mã `RQ-...` và loại dịch vụ. Keep giữ request. Ref khóa ngay trong lượt click, không chờ React pending, nên double submit chỉ một POST.
- Khi POST lỗi hoặc response không xác định, đọc lại đúng request. Cancelled thì cập nhật kết quả, Hired thì về booking, Submitted chỉ retry sau khi kiểm tra booking/payment hiện có. GET lỗi thì chỉ có Check request status, không cho gửi lại mù.
- Nếu payment bắt đầu khi confirmation đã mở, backend chặn; UI đọc DTO booking đang có để hiển thị số tiền và link Check payment result. Sau đối soát Failed, Check request status xác minh lại rồi mới cho hủy. Không bổ sung DTO/payment contract tạm; chỉ **consume** `getBooking` và API booking của module hiện có.
- Trang request Pending hiện amount/currency đang chờ, dẫn đúng checkout đã có và disable Cancel request. Hired giữ View booking để đi vào UC17 hiện có; không hủy paid booking qua UC16, không refund hoặc reopen request.

## Kiểm thử và bằng chứng

**Full regression cuối: 136/136 unit và 92/92 E2E Pass, không Fail/skip; đủ 78 ca baseline và 14 ca mới.** Build production, typecheck, lint và diff-check Pass. Lượt E2E cuối là một invocation đầy đủ **6,4 phút**, bắt đầu 23:36:31 và kết thúc 23:42:56 ngày 18/12 giờ Việt Nam. Không lấy lượt tập trung hoặc cộng các invocation để thay số này.

| Invocation | Kết quả thực tế | Log local |
|---|---|---|
| T14 build/typecheck | Pass | `.local/w1-t14-t16/t14-first-checks.json`, `t14-build.log` |
| T14 lint/unit + focused T14/T13 | Lint Pass; **136/136 unit**, **4/4 E2E Pass** | `t14-verify-{lint,unit,e2e}.log` |
| T15 build/typecheck/lint/unit + focused T14/T15 | Pass; **136/136 unit**, **4/4 E2E Pass** | `t15-*.log`, `t15-checks.json` |
| T16 lượt đầu, 8 ca mới + T14/T15/T13 | **14/14 E2E Pass**, 136 unit, build/typecheck/lint Pass | `t16-first-e2e.log`, `t16-first-checks.json` |
| T16 mở rộng 2 biên payment | **15 Pass / 1 lỗi kỳ vọng test**: Backer không còn quyền xem job trả 404 khi cancellation thắng, test chỉ nhận 409 | `t16-e2e.log`, `t16-checks.json` |
| Full regression cuối | **136/136 unit, 92/92 E2E Pass**, 0 Fail/skip; typecheck/lint Pass | `regression-{typecheck,lint,unit,e2e}.log`, `regression-checks.json`, `last-run.json` |

Đã sửa kỳ vọng race theo ACL hiện có: Backer chưa có quote có thể nhận **404**, Backer còn lịch sử nhận **409**; cả hai phải không có ghi mới. Race cancel/payment có thể bị chặn **422** lúc Pending hoặc **409** sau Hired. Giữ nguyên assertion request/booking/payment cuối cùng nhất quán, không có Cancelled + Succeeded, và không nhận quote/contact/pay mới sau cancel. Không sửa Jobs/Payment để làm test Pass. Lượt regression cuối bao gồm test đã chỉnh này.

Một lượt full regression trước đó đã nạp test trước khi sửa kỳ vọng, nên kết quả là **91/92**, lỗi duy nhất là test race cũ; log/HTML/trace được giữ tại [bằng chứng trước chỉnh kỳ vọng](../../PetBacker-W1-evidence/t14-t16/regression-before-assertion-correction/regression-e2e.log). Lần xác minh tiếp theo dừng ở lint vì bản sao trace viewer có JavaScript nằm dưới `.local`; đã chuyển artifact sinh ra này ra thư mục evidence ngoài repo, không đổi lint rule hoặc source. Log lỗi công cụ: `regression-artifact-lint.log`, `regression-artifact-checks.json`. Sau đó chạy lại toàn bộ, kết quả cuối 92/92 nêu trên. Chưa sửa source runtime sau build T16 cuối.

Hai lỗi công cụ/test mới trước đó được giữ log: lint bắt helper `.local/run.cjs` theo rule no-require-imports, đã chuyển helper sang `.cjs.txt` và chạy lại, không đổi lint config; build T15 đầu gặp dấu ngoặc thừa trong test mới, đã sửa và chạy lại Pass. Không bỏ assertion, skip hoặc đổi timeout/retry/workers để lấy kết quả đạt.

### Các ca mới chạy trên DB thật

`tests/e2e/owner-quotations.spec.ts` có 4 ca T14/T15; `request-cancellation.spec.ts` có 10 ca T16:

1. Confirmation/Keep, double click một POST, list/detail và pet/quote/items/conversation history còn nguyên.
2. Sai Owner, Backer, anonymous, Draft và Hired bị chặn.
3. HTTP 503 và lỗi mạng trước commit: GET xác minh trạng thái trước khi cho retry, giữ mã request.
4. POST đã commit nhưng mất response: GET nhận Cancelled, không POST lần hai.
5. POST/GET cùng lỗi: khóa retry, Check request status phục hồi khi mạng trở lại.
6. Hai tab Owner, API concurrent/repeat: một lần thành công, stale tab phục hồi đúng Cancelled.
7. Pending: disable cancel/hiện amount; Failed cho kiểm tra lại rồi hủy, Succeeded dẫn booking và chặn UC16.
8. Cancel race với gửi quote và payment: terminal state đúng, giữ quote trước cancel và chặn thao tác mới sau cancel.
9. Payment bắt đầu sau khi confirmation mở: chặn, check payment, sau Failed kiểm tra lại rồi hủy.
10. Fault fixture trong DB test: có Succeeded payment nhưng request/booking bị gán nhãn chưa trả; cancel vẫn từ chối, payment không đổi. Fixture được phục hồi về Hired/Confirmed trong finally; không coi nhãn lỗi là luồng nghiệp vụ bình thường.

Không thêm unit mock để chứng minh concurrency; các kiểm tra quyền/lock/race/persistence dùng HTTP API + Prisma/PostgreSQL thật. **Giữ nguyên toàn bộ 136 unit và 78 E2E baseline**, chỉ thêm 14 E2E mới.

Ảnh local: `.local/w1-t14-t16/screenshots/quotes-{390,768,1440}.png`, `cancel-retry-390.png`; đã mở xem [bảng giá mobile](../.local/w1-t14-t16/screenshots/quotes-390.png) và [confirmation/error mobile](../.local/w1-t14-t16/screenshots/cancel-retry-390.png). Có assertion không tràn ngang ở các viewport của bảng giá. Bằng chứng DB chọn lọc: `cancel-history.json`, `cancel-race.json`, `db-review-final.json`; [HTML Playwright cuối](../../PetBacker-W1-evidence/t14-t16/final-playwright-report/index.html) và `last-run.json` đã giữ riêng. Trace lỗi có thể chứa thông tin login nên chỉ để local ignored/ngoài repo, không commit/chia sẻ raw trace.

## Dependency cần bàn giao để gỡ Blocked

| Người | Phần còn thiếu | Acceptance cần chạy khi có source |
|---|---|---|
| Phong | Quotation version + items theo version, chỉnh Sent trước Hired kể cả Booking.PendingPayment/Payment.Pending; schema/migration/seed chính thức | Owner nhận version/items/total/currency nhất quán; v1=2×150k và v2=3×100k cùng 300k vẫn phân biệt được; không trộn item cũ/tổng mới |
| Việt | Checkout nhận/version, expectedVersion + expectedAmount, snapshot riêng từng Booking/Payment, attemptKey và reconcile chính thức | Link version cũ yêu cầu xem lại, reset consent; sai version dù cùng amount bị từ chối trước Payment; retry mất response giữ key và snapshot cũ |
| Phong + Việt + Châu | Bản ghép thực thi W5/BR-05/06 | Pending v2=300k rồi quote v3=480k: success giữ đúng bản 300k, failed giữ attempt 300k rồi chỉ sau xem/xác nhận bản mới mới trả 480k; không tạo attempt thứ hai khi pending; cancel/reconcile race không để Cancelled + paid |

Source hiện tại `jobs.ts::editQuotation` vẫn từ chối sửa quote khi booking tham chiếu; `Quotation` không có version/items history theo contract mới. `Payment` đã có amount/currency của từng attempt nhưng chưa có binding quotation/version theo contract bàn giao. Đây là **blocker tích hợp đã biết của W3/W4**, không tự giải bằng migration đơn lẻ hoặc một contract frontend khác. Pet Profile đã tích hợp đúng baseline; không còn Blocked Pet.

Các test baseline trong `rules.spec.ts`/`workflows.spec.ts` còn kiểm tra khóa sửa quote khi đã bắt đầu payment. Đã giữ nguyên chúng theo yêu cầu bảo toàn regression; kết quả Pass của những assertion này chỉ xác nhận hành vi legacy, **không phải bằng chứng BR-05/W5 đã đúng**. Khi Phong/Việt bàn giao source, nhóm phải đối chiếu lại expectation này với contract chính thức rồi nghiệm thu trên bản ghép, không dùng test cũ để bác quy tắc đã thống nhất.

## Phạm vi, database và commit

- Chỉ sửa W1: request page, `requests.ts`, Owner quote component, RequestRefresh, CancelRequestButton và test/tài liệu W1. `getBooking`/booking API chỉ được gọi đọc theo contract hiện có.
- Không đổi schema/migration/seed, dependencies, Jobs/Matching/Quotation editor, money/state/http/auth, checkout/payment, booking/care updates/messages/support, global CSS/shared UI/layout. Không merge PR #1 hoặc bất kỳ branch khác.
- Test dùng **localhost:55432/petbacker_w1_t14_t16_test**, DB mới riêng cho đợt này. `.env` gốc không đổi; runner chỉ override DATABASE_URL/TEST_DATABASE_URL trong process test. Không reset/seed demo `petbacker` hoặc DB regression cũ `petbacker_test`.
- Snapshot bảo vệ demo và DB test cũ ở `.local/w1-t14-t16/protected-before.json`/`protected-after.json`; [protection-result.json](../.local/w1-t14-t16/protection-result.json) xác nhận **28 bảng/DB không đổi count/content digest**, baseline test source không đổi, DOCX/audit untracked nguyên hash, không có thay đổi source ngoài W1 và PR W2 không là ancestor. Query DB test cuối có **12 request Cancelled, 0 request Cancelled kèm payment Succeeded** trong tập Owner cancellation được kiểm tra. Source hashes của lượt cuối ở `source-hashes.json`. Các file DOCX và audit untracked có sẵn không được thêm vào commit.
- `taskdecomposition.md` trước đó untracked; phiên này được cập nhật và đưa vào commit theo yêu cầu, giữ nguyên lịch sử, đánh dấu baseline T09–T13 đã nghiệm thu và từng acceptance còn Blocked. Đợt 4/T14–T16 không được đánh dấu Done toàn bộ.

| Commit | Phần |
|---|---|
| `63017d8` | T14: Owner quote view, server line totals, status/currency/identity, tests và dependency version |
| `23c5a67` | T15 độc lập: refresh live quote, Book It đúng B2 sau reorder, không ghi booking/Hired, Blocked snapshot/version |
| `4b86453` | T16 độc lập: confirmation/recovery, atomic cancel guard, 10 E2E mới; cập nhật task/API, giữ Blocked INT-01 |

Đã khôi phục dev local tại `http://localhost:3000`, dùng cấu hình demo gốc; log `.local/w1-t14-t16/dev.stdout.log`/`dev.stderr.log`, PID cập nhật `.local/w1-audit/dev.pid`. Server test do Playwright quản lý đã dừng. Yêu cầu giữ máy thức chỉ tồn tại trong process kiểm thử, đã được giải phóng; `awake-verified.log` ghi requested/released True, không đổi cấu hình power của Windows.

Chưa push, merge hoặc deploy. Hoàn thành phần độc lập T14–T16 và dừng để chờ implementation Phong/Việt; không nhận thay các module đó. `taskdecomposition.md` giữ đầy đủ các Blocked QV-01/QV-02/PAY-01/PAY-02/INT-01; không đánh dấu toàn task Done.
