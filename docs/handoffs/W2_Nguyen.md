# Bàn giao W2 — Nguyên

Branch `web/nguyen-service` · [PR #1](https://github.com/Vitchann/PetBacker-academic-clone/pull/1). Lượt này chỉ sửa fixture/test và bàn giao, tiếp nối `a4cf878`. Giữ toàn bộ F01–F03 và contract Phong; chờ Châu retest, Việt review tích hợp. Không tự resolve review, merge hoặc deploy.

Website là bản demo TO-BE với quy ước **P**. Kết quả web không thay kết quả khảo sát AS-IS/Stage 2 hoặc xác minh hành vi PetBacker thật.

## Phạm vi tám UC

| UC | File/hàm chính |
|---|---|
| UC-13 Messages | [messages service](../../src/backend/services/messages.ts): `find/getThread/sendMessage`; [messages UI](../../src/frontend/components/messages.tsx): `Thread/ConversationList`; [polling hook](../../src/frontend/lib/use-polled-data.ts). |
| UC-32 Care Update | [booking service](../../src/backend/services/bookings.ts): `postUpdate`; [policy](../../src/shared/booking-policy.ts): `canPostUpdate`; [booking actions](../../src/frontend/components/booking-actions.tsx): `UpdateDialog`. |
| UC-33 Complete Job | `bookings.ts::completeJob/mutate`; [completion UI](../../src/frontend/components/booking-completion.tsx): `CompleteDialog/OwnerReviewIllustration`. |
| UC-15 Owner closure/review | `bookings.ts::closeBooking`; `booking-policy.ts::canClose`; `booking-completion.tsx::ReviewDialog`. |
| UC-17 Cancel Booking | `bookings.ts::cancelBooking/disputeReported/participantBooking`; `booking-policy.ts::cancellationOutcome`; `booking-actions.tsx::CancelDialog`. |
| UC-18 Refund intake | [support service](../../src/backend/services/support.ts): `submitEnquiry`; `bookings.ts::listPaidBookings`; [account UI](../../src/frontend/components/account.tsx): `EnquiryForm`. |
| UC-19 Dispute notice | `support.ts::submitEnquiry`; `booking-policy.ts::canReportDispute`; [support page](../../src/app/support/page.tsx), `EnquiryForm`. |
| UC-21 Support Enquiry | `support.ts::submitEnquiry/listEnquiries`; [schemas](../../src/backend/schemas.ts): `enquirySchema`; [media](../../src/backend/media.ts): `assertUsableRefs/readMedia`; API `/api/enquiries`, `/api/media`. |

Các phần sẵn có tiếp tục được giữ: participant ACL backend; polling thay snapshot; transaction/row lock; tối đa một Owner Review/booking; reviewer/Backer suy từ booking; media ownership và private cache no-store. [API chi tiết](../API.md).

## Fixture pollution — tái hiện và sửa

Trên source a4cf878: [N1](../../tests/e2e/n1.spec.ts) dòng cũ 24–35 lấy booking đang chạy của seed và sửa state/time, thêm message/update; [N2](../../tests/e2e/n2.spec.ts) dòng cũ 17–55 và [N3](../../tests/e2e/n3.spec.ts) dòng cũ 18–56 nhân bản booking nhưng dùng lại listing/pet seed, afterAll chỉ disconnect. Toàn bộ ID, thời gian, trạng thái còn lại được lưu ở audit local. Sau full baseline: **48** booking N2/N3 còn trên Happy Paws Boarding (10 Confirmed, 15 Cancelled, 4 Completed, 16 Closed, 3 PendingPayment), **8** CareUpdate N1 trên seed. Capacity vẫn **4**, đỉnh occupancy **9** pet. PendingPayment chỉ giữ chỗ nếu có Payment Pending, không tính mọi dòng PendingPayment là occupancy.

Đây là lỗi fixture: `jobs.ts::occupancy/usableListings` và `fitsCapacity` chặn job đúng theo dữ liệu bị nhiễu. Baseline độc lập tái hiện **73 qua, đúng 4 lỗi** Việt nêu: rules invalid transitions; workflows dispute→cancel→refund; flow tablet; flow mobile. Bốn ca đều có request một pet từ hôm nay 00:00 tới ngày +2 lúc 09:00 theo giờ Việt Nam (rules bị ở booking running, sau nhánh future +60 ngày). Khoảng này bao các booking W2 đang giữ chỗ; audit lưu chính xác start/end theo UTC. Không sửa code sản phẩm để vượt guard.

- [w2-fixtures.ts](../../tests/e2e/w2-fixtures.ts): mỗi test sở hữu UUID, bốn actor đăng ký thật, pet/listing/request/quotation/booking/conversation riêng. Không ghi seed account, pet, listing hoặc booking.
- Listing **Paused**, capacity 1, khu vực duy nhất. Không tham gia directory hoặc matching Listed/Hidden ngay khi đang tồn tại; request PendingPayment dùng khu vực riêng. Không tăng capacity seed hay đổi search/matching sản phẩm.
- Booking/payment lấy version, amount, currency từ quotation/items vừa tạo; giữ cặp snapshot trên schema Phong, vẫn tương thích schema legacy. Không gọi pay trực tiếp hoặc bỏ constraint.
- N1 dùng booking riêng đang diễn ra và tự tạo update cần đọc sau hết giờ. N2/N3 giữ các thời điểm quá khứ, hiện tại, tương lai và biên trạng thái có ý nghĩa; không đẩy toàn bộ sang tương lai.
- Cleanup per-test trong finally: đóng context; xóa message/ticket/update/review/payment/booking rồi quote/conversation/request, listing/pet/media và actor/credential theo FK, bằng ID sở hữu. Ghi audit trước xóa và kiểm tra 14 nhóm residual = 0. Ca lỗi chủ động còn xác minh fixture khác vẫn đọc được. N3 đếm ticket theo actor riêng.

Lượt chuyển đổi chưa cuối **48/49**, một ca dựa vào CareUpdate seed bị lộ; đã sửa ca đó tạo update thật của nó và kiểm tra Owner còn xem được. Không đổi lượt lỗi này thành Passed hồi tố.

## Kết quả mới và cách tái hiện

[results.json](evidence/w2/results.json) chứa SHA đầy đủ, lệnh, thời điểm, hash bốn file test và kết quả. Log/ảnh/audit đầy đủ ở local `D:\PTTK-HTTT\.local\verification\stage3-w2-isolation`; Git chỉ giữ JSON và hai ảnh: [F02](evidence/w2/f02-draft.png), [F03](evidence/w2/f03-recovery.png).

Đây là **tái hiện độc lập**, chưa có SHA/lệnh gốc của Việt. Worktree `D:\PTTK-HTTT\.local\worktrees\w2-fixture-isolation`, branch tạm `verify/w2-fixture-isolation`, merge tuần tự:

1. Main `f7fda25718623cecae447cdcfe448a793051ac02`.
2. W2/PR #1 `a4cf878a6108755744b6bc4d16855d99d2079a79`.
3. W4/PR #2 `c503aaed129ff83ae6cce93d75e8017d2dad619d`.
4. Phong/PR #3 `5486ed34e7848f5875f30b7c24e9e37cd041d533`.
5. Pet profile `156d5c6d18a6cf76f3e7ed4551fe678835f3ff80`.

Baseline/build `92b54678e3ba83e2500fd202a1140d1e15f7c6a8`; snapshot test cuối `d866f16651b06cc93a4ac72d60a376babfad2ed9`, không có thay đổi chưa commit. Chênh lệch chỉ bốn file test/helper; tái dùng build sản phẩm không đổi. Không đưa merge/code/migration người khác vào commit W2.

| Lượt chạy | Kết quả thực tế |
|---|---|
| W2 chung một invocation | N1 **18/18**, N2 **15/15**, N3 **16/16**; tổng **49/49**, không skip/retry/flaky |
| Full repo chung một invocation | **78/78**, cả desktop-1440/tablet-768/mobile-390; không skip/flaky |
| Thứ tự cùng DB | W2 chạy xong trước cả bốn ca main từng lỗi; cả bốn qua, không reset/reseed giữa các file/project |
| Cleanup | 50 scope W2 và 50 scope full: isolated trước xóa, toàn bộ residual bằng 0; seed capacity vẫn 4, không còn booking/update W2 trên seed |
| Kiểm tra khác | Typecheck/lint exit 0; unit **79/79** trên bản tích hợp; count/content digest 28 bảng demo không đổi |

Node 24.15.0, PostgreSQL 17.12, Chrome Windows, port test 3100. Chỉ DB local `petbacker_w2_isolation_merge_test`. Chuẩn bị migrate/truncate/seed **một lần đầu mỗi invocation** theo webServer của repo; không reset/reseed giữa các file. Hai invocation W2 và full riêng biệt, không gọi chúng là một lượt liên tục. Chính invocation full kiểm tra thứ tự W2→main trên cùng DB.

Trong terminal riêng và worktree tích hợp đã npm ci/generate/build, đặt TEST_DATABASE_URL vào DB local riêng kết thúc _test, DATABASE_URL bằng URL đó, APP_URL=http://localhost:3100; không in connection/password. Tạo thư mục N1/N2/N3_VERIFICATION_DIR trước khi chạy default full (các spec lưu ảnh). Lệnh thực tế sau khi wrapper nạp env an toàn:

```powershell
node node_modules/@playwright/test/cli.js test --config playwright.w2.config.ts
node node_modules/@playwright/test/cli.js test --config playwright.config.ts --trace off --reporter list,json
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js .
node node_modules/vitest/vitest.mjs run
```

Giữ nguyên config: **workers=1 có sẵn**, không --workers override, không lọc project/test của full; trace off và JSON chỉ đổi việc lưu bằng chứng. Các kết quả trước lượt này là lịch sử ở [a4cf878](https://github.com/Vitchann/PetBacker-academic-clone/blob/a4cf878/docs/handoffs/evidence/w2/results.json): N1 17/N2 15/N3 16, unit standalone 71/integration 79, payment-version 2; đều là các invocation riêng khi đó.

## F01–F03, quy ước P và phối hợp

- F01: ref khóa submit Care Update đồng bộ, giải phóng sau lỗi để retry; F02: revision draft giữ B khi A trả về, cả A→B→A; hai tin riêng giống nội dung vẫn có hai ID. Test hiện tại giữ nguyên.
- F03: POST closure không rõ kết quả → GET booking/review; chỉ success khi xác nhận Closed + Review. GET lỗi giữ draft, khóa POST, nút Check saved result chỉ GET; xác nhận chưa lưu mới cho retry. Test lost response/unavailable reconciliation giữ nguyên; tối đa một Review.
- Care Update: hired Backer, Confirmed, `starts_at <= now < ends_at`. Complete: Confirmed, từ starts_at, cảnh báo trước ends_at; review Owner chỉ minh họa, không lưu/payout. Owner closure: Completed hoặc Confirmed tới ends_at, xác nhận→review, Closed + Review cùng transaction, late Complete không hạ Closed.
- BR-07 đúng Owner/booking, riêng post-start complaint/dispute; starts_at thay check-in là P. BR-08 paid cancellation khác request cancellation UC-16. Notice, cancel, refund intake riêng; không hoàn tiền thật. BR-10 vẫn hiển thị hai ngày sau job completion, không enforce/đổi 48h hoặc lấy Closed/review/scheduled end làm mốc.
- Giữ quyết định Châu; không sửa quotation rollback/Decimal idempotency thuộc Phong/W4, schema/migration, payment, media sản phẩm, policy hoặc khảo sát Stage 2. Ba migration init/quotation_versions/pet_profile của đúng nhánh được dùng trong worktree test.
- **Châu** cross-review/retest F01–F03. **Việt** đối chiếu SHA/lệnh gốc khi có, review bản gộp, merge/migration Render/deploy theo phân công. **Phong** giữ schema/quotation. Chưa có SHA/lệnh gốc Việt nên chưa khẳng định đã chạy lại chính xác bản đó; đã xác minh độc lập các head nêu trên.

Demo local vẫn http://localhost:3000; chạy/dừng theo README và PetBacker-LOCAL-REPORT.md. Không reset/seed DB demo/Vercel; không dùng build/test worktree để thay môi trường demo. Chưa kiểm thử chức năng preview/production hoặc tự merge/deploy.
