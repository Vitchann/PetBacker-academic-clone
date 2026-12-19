# Bàn giao W2 — Nguyên, cập nhật sau review

Branch `web/nguyen-service` · [PR #1](https://github.com/Vitchann/PetBacker-academic-clone/pull/1) · bản đã review `c23a6bd1d4436ea671af839dfa30875793937c3e`.

Đã xử lý finding Châu/Việt để **Châu retest**, Việt review tích hợp. Chưa tự resolve review, chưa được ghi nhận approve, chưa merge/deploy. Website là TO-BE của nhóm với quy ước **P**; không dùng test web để sửa kết quả khảo sát AS-IS hoặc khẳng định hành vi PetBacker thật.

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

## Review → sửa → regression

| Finding | Xử lý | Ca kiểm tra mới |
|---|---|---|
| F01 / UC-32 | `UpdateDialog` khóa ref đồng bộ tại submit, giải phóng ở finally. Giữ upload/state/time/role guards. | Hai submit cùng lượt chỉ một POST/một CareUpdate; HTTP lỗi giữ draft, retry vẫn lưu được. |
| F02 / UC-13 | Theo dõi revision của draft. Response A chỉ xóa draft nếu người dùng chưa sửa kể từ lúc gửi A. | Trì hoãn success/failure của A khi đang soạn B; giữ B. Sửa A→B→A vẫn là draft mới; hai lần gửi riêng cùng nội dung vẫn có hai ID. |
| F03 / UC-15 | POST lỗi/response không xác định → GET booking/review. Chỉ phục hồi thành công khi thấy Closed + Review. Nếu GET thất bại, giữ draft và khóa POST, hiện nút **Check saved result** chỉ thực hiện GET. Nếu xác nhận chưa Closed, giữ draft để người dùng retry rõ ràng. | Server commit thật rồi abort response; chưa commit rồi retry; server commit nhưng GET tạm lỗi, không POST lại khi chưa xác nhận; một Review và reload đúng. |
| Việt: contract Phong | Fixture N2/N3 đọc revision thực của booking nguồn, lọc đúng items, tạo quotation cùng revision; lấy version từ quotation fixture đã tạo cho booking/payment snapshot. Có model legacy trên main thì không gửi field model chưa có. Không cast any hoặc bỏ validation. | Cùng source fixture được chạy trên schema main và schema Phong; đối chiếu DB snapshots và thử thiếu pair bị `Payment_version_pair` từ chối. |
| Việt: UI/constant | Bỏ tiền tố `BR-10:` khỏi UI; giữ nội dung hai ngày. Xóa hằng `DISPUTE_WINDOW_DAYS` không dùng. | N3 kiểm tra nội dung quy tắc còn và mã nội bộ không hiện; không khôi phục enforcement 48h. |
| Việt: config/evidence | Một [playwright.w2.config.ts](../../playwright.w2.config.ts), ba project n1/n2/n3, workers=1, local + `_test` guard, trace/video off. Thay bộ bằng chứng lớn bằng một JSON và hai ảnh. | Chạy riêng ba project; hai URL không an toàn bị từ chối trước chuẩn bị DB; relative links được kiểm tra. |

Đã tái hiện trước sửa trên runtime c23a6bd: F01 nhận **2** CareUpdate thay vì 1; F02 draft mới bị xóa; F03 DB đã Closed + một Review nhưng dialog vẫn mở. Hai test N1 và một test N2 khi đó **Failed**, được giữ trong log local và tóm tắt trong JSON; không đổi thành Passed hồi tố.

## Kết quả và phiên bản

Chi tiết duy nhất: [results.json](evidence/w2/results.json), gồm refs, thời điểm/lượt chạy, baseline lỗi, kết quả mới, source hashes và migration checksums. Log/ảnh chi tiết giữ local, không đưa connection env vào Git.

| Môi trường | N1 | N2 | N3 | Unit | Kiểm tra khác |
|---|---|---|---|---|---|
| W2 độc lập, DB `petbacker_w2_review_test` | 17/17 | 15/15 | 16/16 | 71/71 | build/typecheck/lint exit 0 |
| Worktree tích hợp, DB `petbacker_w2_contract_test` | 17/17 | 15/15 | 16/16 | 79/79 | build/typecheck/lint exit 0; 2/2 payment-version |

Các suite là **lượt chạy riêng**, không gọi là một lượt tổng hợp. W2 được chạy từ c23a6bd cộng đúng file sửa có hash trong JSON; các file đó khớp blob commit cuối PR. Worktree tích hợp, build và các lượt test cuối cùng dùng snapshot `7f4777f1d0514e5d24bbc836b92a697c8eb86e35`, đã có main mới `f7fda25718623cecae447cdcfe448a793051ac02`; không push nhánh xác minh. Các lượt tích hợp trước main mới giữ riêng ở log local, không ghi đè kết quả lịch sử.

Thứ tự ghép **chỉ trong worktree tạm**, không ghép vào W2 hoặc main:

1. Main `6d2b24cf143c006b16bf8e8eaba5670e776fe26f`.
2. Phong `27b769d71824a4080d62b22c1933a2dd0d7f8f9c`.
3. Pet profile `156d5c6d18a6cf76f3e7ed4551fe678835f3ff80`.
4. W2 đã bàn giao `c23a6bd1d4436ea671af839dfa30875793937c3e`.
5. W4 `b1d82b3f13a17fbdaeffcf9e3b49e229473b1e7d`, rồi đúng patch W2 review và config kiểm tra tạm.
6. Snapshot patch W2 `075baf60a0d47c64a8c4e20cb836554ba50193d2`, tiếp nhận commit CSS/control của main `f7fda25718623cecae447cdcfe448a793051ac02` **chỉ trong worktree tạm** và chạy lại kiểm tra tích hợp. Nhánh W2 không merge main hoặc các nhánh Phong/W4.

Migration thực tế đối chiếu từ đúng nhánh: `20261216000000_init`, `20261218000000_quotation_versions` (Phong), `20261218010000_pet_profile` (nhánh pet profile riêng). Đã kiểm tra đúng checksum cả ba migration và 5 field Pet nullable trên DB test; 21 snapshot N2 và 23 snapshot N3 hợp lệ, DB vẫn chặn thiếu Payment version pair.

W2 N1/N2/N3 không gọi `/pay` trực tiếp. Helper `/pay` trong nhánh Phong đã truyền `expectedVersion: q.version` từ quotation đã xem; hai ca BR-05 payment-version của Phong đã chạy 2/2 Passed trong worktree tích hợp. Không sửa production payment hoặc thuật toán đặt lại quotation.version. Không coi 25 test lỗi fixture ở lượt Việt gộp thử là 25 lỗi nghiệp vụ; kết quả mới ở bảng trên thuộc các lượt mới.

Hai ảnh chọn lọc: [F02 giữ draft](evidence/w2/f02-draft.png), [F03 phục hồi review đã lưu](evidence/w2/f03-recovery.png). Bộ bằng chứng cũ vẫn truy cập trong [commit c23a6bd](https://github.com/Vitchann/PetBacker-academic-clone/tree/c23a6bd1d4436ea671af839dfa30875793937c3e/docs/handoffs/evidence/w2): N1 12/12, N2 12/12, N3 16/16, unit 71/71 ở các lượt tương ứng; không thay kết quả lịch sử.

## Quy ước P giữ nguyên, đang chờ nhóm chốt

- Care Update: hired Backer, Confirmed, `starts_at <= now < ends_at`; chưa đổi xử lý dịch vụ kéo dài quá giờ.
- Complete: hired Backer, Confirmed, `now >= starts_at`; cảnh báo trước `ends_at`. Backer → Owner review chỉ minh họa, không lưu/công khai/payout.
- Owner closure: Completed hoặc Confirmed đã tới `ends_at`; confirmation → review, lưu Closed + Review cùng transaction; một Owner Review/booking; Complete đến muộn không hạ Closed.
- Notice/report, cancellation và refund intake là ba thao tác riêng. BR-07 chỉ đúng nhánh Owner post-start complaint/dispute, notice đúng Owner/booking. `starts_at` thay check-in là P. BR-08 tách paid booking cancellation khỏi UC-16 request cancellation.
- BR-10 vẫn hiển thị hai ngày sau **job completion**, không tự enforce deadline. Chưa chốt timestamp/múi giờ/biên; không đổi thành 48h hoặc lấy Closed/review/scheduled end làm mốc. Tiếp nhận không xác nhận eligibility/resolution/refund.
- Việc giữ/hiển thị quotation mới hơn khi payment snapshot cũ thành công thuộc Phong/W4, chờ Châu; W2 không sửa thuật toán đó. So sánh tiền Decimal trong idempotency cũng giữ ownership Phong/Việt.
- Không sửa schema/migration, payment, money.ts, state.ts, http.ts, booking page frame; không thêm video, Dispute/Refund entity, admin, tiền thật hoặc thay khảo sát Stage 2.

## Châu tái kiểm tra và chạy local

Node 24.15.0, PostgreSQL 17.12, Prisma 6.19.3, Chrome trên Windows là môi trường đã chạy. Máy mới dùng [README setup](../../README.md#cài-đặt-và-chạy), `npm ci`; chỉ migrate/seed DB local mới. Không reset/seed demo đã có hoặc Vercel. Demo: `npm run dev`, http://localhost:3000; DB project dùng `npm run db:local` / `npm run db:local:stop` theo cấu hình local của máy.

Owner `owner@petcare.test`, hired Backer `backer@petcare.test`, outsider `sam@petcare.test`, other Backer `bao@petcare.test`; password lấy `DEMO_PASSWORD` từ local, không in/commit. Dùng browser context riêng. Các ca ghi dữ liệu dùng DB test riêng.

PowerShell từ project, terminal riêng: cấu hình `TEST_DATABASE_URL` cho một DB local mới đã tạo, tên kết thúc `_test`. Dừng dev bằng Ctrl+C trước build trên Windows, rồi:

```powershell
$testDb = [Uri]$env:TEST_DATABASE_URL
if ($testDb.Host -notin @('localhost','127.0.0.1','::1','[::1]') -or !$testDb.AbsolutePath.EndsWith('_test')) { throw 'Use a local _test database' }
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run build
npm run typecheck
npm run lint
npm test
$runDir = Join-Path '..\.local\verification\w2-retest' (Get-Date -Format 'yyyyMMdd-HHmmss')
foreach ($suite in @('n1','n2','n3')) {
  $env:W2_VERIFICATION_DIR = Join-Path $runDir $suite
  npx playwright test --config playwright.w2.config.ts --project $suite
  if ($LASTEXITCODE -ne 0) { throw "Suite $suite failed" }
}
```

Chạy riêng bằng `--project n1`, `n2` hoặc `n3`; không còn ba config cũ. Mỗi invocation chuẩn bị lại **DB test**, production server port 3100, chạy tuần tự. Raw JSON reporter có thể chứa env: giữ local và sanitize trước chia sẻ. Sau test đóng terminal này, mở terminal mới để chạy dev với cấu hình demo ban đầu.

Châu tập trung F01 double submit + retry; F02 trì hoãn response A khi soạn B và trường hợp gõ lại cùng nội dung; F03 forward POST để server commit rồi abort response, tiếp theo thử chặn cả GET và dùng Check saved result. Đồng thời kiểm tra lại quyền/state/time, ảnh private, public review, cancellation/notice/refund riêng. Bộ N1/N2/N3 đã giữ các ca này trên DB test.

## Tích hợp và trách nhiệm

Nguyên sửa/tự kiểm thử W2; **Châu cross-review và retest**; **Việt review tích hợp, merge, kiểm tra chung, áp migration Render rồi deploy**. Phong giữ schema/quotation. Hai migration ở hai nhánh riêng, không mặc định merge phong đã có pet profile. Sau khi nhóm quyết ba policy đang chờ mới đổi tương ứng; không dùng Vercel check xanh thay test chức năng.

W2 có thay component dùng chung, polling và media no-store từ bản trước; lượt review này không sửa backend transaction hay cache rule. `PhotoUploader.onBusyChange` vẫn là optional prop. `ReviewDialog` thêm GET recovery sau kết quả không rõ; Việt lưu ý thêm request đọc này khi tích hợp. Chưa kiểm thử chức năng preview/production, chưa tự merge/deploy.
