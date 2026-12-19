# W1 Châu — T11–T13, local

Ngày 18/12/2026. Branch `web/chau-owner`, tiếp tục baseline đã nghiệm thu `3e93376` (T00–T10: 115 unit, 62 E2E). Chỉ thực hiện T11–T13. Đã đối chiếu acceptance criteria trong taskdecomposition.md, Mandatory UI/UX Requirements và phần W1/C3, UC-10/11, quy tắc trạng thái/NFR-04 của đặc tả Stage 3. Không audit lại các module đã Pass.

## Commit sau từng task

| Task | Commit | Kiểm thử tập trung trước commit |
|---|---|---|
| T11 — Summary/Edit | `5b21e24` | 20/20 unit liên quan; 11/11 E2E T11 + autosave T10; lint/build Pass |
| T12 — Submit | `8767029` | 20/20 unit liên quan; 18/18 E2E T12 + Summary/Hidden; lint/build Pass |
| T13 — danh sách/chi tiết | `1d54663` | 7/7 unit; 3/3 E2E; lint/build Pass |
| Regression hydration wizard | `184f939` | 8/8 E2E gồm toàn bộ Pet Profile và test trì hoãn JS; lint/typecheck/136 unit/build Pass |

### T11

- Mọi đường trở về Summary, gồm Next và Back sau Edit, kiểm tra dữ liệu bắt buộc. Draft có thể thiếu trường; Summary không được coi là Submit. Bổ sung Service/Sent to bằng SummaryRow hiện có.
- Lỗi ngày/nơi/pet/notes/pickup từ server đưa về đúng bước, giữ khả năng quay thẳng về Summary sau sửa. Pet bị archive ở tab khác được làm mới từ API Owner để chọn pet còn hoạt động trên cùng draft.
- Kiểm thử sửa lần lượt ngày, nơi, nhiều pet, notes, pickup; đối chiếu Summary, DB và chi tiết sau Submit. Lỗi offline giữ input và không đưa bản cũ vào Summary. Giữ debounce, lưu tuần tự, Save and exit, partial PATCH và luồng Notes của T09–T10.

### T12

- Guard đồng bộ chặn bấm đôi trước khi React render pending. Các nút chỉnh sửa/rời draft bị khóa khi đang gửi hoặc chưa rõ kết quả.
- Đọc lại draft trước Submit. Nếu dữ liệu đổi, cập nhật từ API và yêu cầu Owner xem lại. Payload `expectedReview` được so sánh lại dưới khóa request trong transaction, bắt cả thay đổi giữa GET và POST; lệch trả 409, giữ Draft và không tạo hội thoại/booking. Đây là snapshot request, không phải quotation/payment version. Body trống của client API cũ vẫn hoạt động.
- Backend tiếp tục kiểm tra Owner, trạng thái, pet còn hoạt động, ngày/nơi/pickup và listing Listed trong transaction. Giữ nguyên thứ tự khóa và contract Hidden; không chuyển targeted thành general.
- Mất phản hồi POST: GET đúng ID để xác minh trạng thái thật. Nếu GET cũng lỗi, hiển thị Submission not confirmed/Check submission, không cho sửa hoặc tạo draft thay thế. Reload URL draft đã Submitted dẫn tới chi tiết. Không báo thành công chỉ từ frontend.
- E2E gửi sáu POST đồng thời cho cả general và targeted: đúng một 200, năm 409, submittedAt không đổi khi retry, một hội thoại targeted, không tự tạo quote/booking. Có test hai tab, bấm đôi, pending, mất phản hồi, mất cả phản hồi lẫn lần đọc trạng thái, sai Owner và race GET/POST.

### Phối hợp W3 đã chạy thật

Owner đăng ký riêng; Backer Linh và Bao đăng nhập trong hai browser context độc lập, mở Jobs của general request. Hai Backer gửi quote qua API interest/quotation đã có bằng phiên tương ứng; quote/item/tổng tiền được lưu và tính ở backend thật, không insert quote vào DB hoặc dựng quote frontend. Owner nhận đúng hai quote, vẫn Submitted/Receiving quotes. Backer Thao không phù hợp không đọc được job.

Targeted request đến Happy Paws/Linh: Linh đọc được, Bao không thấy trong Jobs và GET/interest/quotation đều 404. Test Hidden hiện có tiếp tục Pass trong bộ focused T12. Không phát hiện lỗi cần sửa Jobs/Matching/Quotation trong các case này, không sửa source W3.

### T13

- List và detail cùng dùng milestone request: Preparing/Open/Receiving quotes/Hired/Cancelled. Milestone booking hiển thị riêng, giữ cả nhãn Scheduled/In service/Completed/Reviewed hiện có và link tới booking đã trả tiền.
- Bổ sung người nhận và quote count trong lịch sử. Interest/Draft quotation không tính quote, PendingPayment chưa Hired; chỉ kết quả payment thành công từ API hiện có mới dẫn tới link booking/Hired. Chỉ gọi API Payment để kiểm chứng trạng thái, không triển khai/sửa payment hoặc T14–T19.
- Cancelled giữ quote và hội thoại cũ để xem lịch sử; không hiện Book it/cancel thêm, không Submit lại hoặc nhận interest mới. Link hội thoại lịch sử ghi View messages.
- Empty, request ID sai/khác Owner, list/detail sau reload, loading và read-error/retry đều có test. Fault injection giữ khóa tạm ServiceRequest và hủy SELECT đang chờ trong DB test để tạo lỗi đọc thật; không đổi schema/record, không dừng DB demo. Retry khôi phục cùng URL và dữ liệu. Error/loading chỉ thuộc `/requests`; dùng `retry` theo tài liệu Next 16.5 đang cài, không sửa error/layout chung.

## Regression cuối

**Pass cuối: 136/136 unit và 78/78 E2E (6,6 phút), không Fail, không skip/Blocked.** Gồm toàn bộ 62 test E2E baseline và 16 test mới. T11–T13 Done trong phạm vi local; dừng trước T14.

| Lệnh/kiểm tra | Thực tế |
|---|---|
| `npm.cmd run lint` | Pass |
| `npm.cmd run typecheck` | Pass |
| `npm.cmd test` | 136/136 Pass, 11 file |
| `npm.cmd run build` | Pass |
| `npm.cmd run test:e2e -- --max-failures=1` | 78/78 Pass, 6,6 phút; desktop/tablet/mobile đều Pass |
| `git diff --check`, phạm vi/ancestry | Pass; baseline và Pet migration còn nguyên, không sửa module ngoài W1 |

Toàn bộ log ở `.local/w1-t11-t13/`: `t11-{unit,lint-final,build-final,e2e-final}.log`, `t12-{unit-final,lint-final,build-final,e2e-final}.log`, `t13-{unit,lint-final,build,e2e-final}.log`, `hydration-e2e-final.log` và `regression-*-final.log`.

**Kết quả toàn bộ cuối cùng:** `regression-e2e-cleanup.log`; HTML giữ riêng ở `playwright-report/index.html` trong thư mục bằng chứng phiên này, cùng `last-run.json` và `verification-summary.json`. Các log E2E trước đó là lượt lỗi đã nêu bên dưới, không cộng dồn để báo Pass.

Lịch sử lượt chưa Pass được giữ: focused T12 đầu Pass 14 test rồi timeout tại Summary 1440px đang Saving (trace `t12-first-failure/`); chưa kết luận nguyên nhân từ một lượt timeout, chạy lại bộ focused cuối Pass 18/18. T13 lần đầu fixture dùng outcome `pending` thay vì giá trị API `unresolved`, đã sửa fixture, không sửa Payment (`t13-test-contract-correction/`). Lần fault injection đầu tham số socket_timeout không tạo lỗi query, đã đổi sang cancel SELECT thật (`t13-injection-first-attempt/`). Không skip/bỏ assertion hoặc tạo dữ liệu giả để lấy Pass.

Regression đầu Pass 22 test rồi phát hiện Start bị mất tại luồng request trong Pet Profile; trace cho thấy payload autosave đầu có startsAt null. Chạy riêng lại test Pass, phù hợp race lúc streamed HTML nhận input trước hydration. Bổ sung fieldset disabled đến khi useSyncExternalStore xác nhận hydration, không sửa module Pet. Test mới giữ JS chunks chưa tải, xác minh controls disabled rồi nhập/lưu/đọc lại ngày đầu tiên. Focused Pet + hydration 8/8 Pass, giữ nguyên test Pet cũ. Trace trước sửa ở `regression-start-input-failure/`; kết quả toàn bộ sau sửa ở `regression-e2e-final.log`. Một lệnh grep Windows sai escaping không chạy test (`hydration-e2e.log`); đã thay bằng chạy trọn hai file, không bỏ case.

Lượt sau hydration Pass 68 test rồi Chrome Target crashed tại browserContext.newPage trước thao tác UC-31. Giữ trace `regression-browser-crash/`, log `regression-e2e-final.log`; không kết luận lỗi Jobs từ sự cố khởi tạo browser page. Tạm dừng dev server trong lượt cuối để giảm tải, giữ nguyên toàn bộ case/assertion/workers. Log lượt cuối `regression-e2e-complete.log`.

Lượt kế tiếp Pass 32 test rồi timeout sau gián đoạn hệ thống hơn 2 giờ: tool chờ 30 giây thực tế trả sau 8.163 giây, log Playwright ghi 2,3 giờ ở thao tác Next. Giữ trace `regression-system-interruption/` và log `regression-e2e-complete.log`. Lượt xác minh sau đó dùng SetThreadExecutionState ES_SYSTEM_REQUIRED chỉ trong tiến trình PowerShell chạy E2E, giải phóng trong finally; không đổi cấu hình power/timeout/dependencies hoặc bỏ test. Bằng chứng `e2e-power-request.log`, kết quả lượt xác minh `regression-e2e-verified.log`.

Lượt giữ awake vẫn gặp Chrome Target crashed khi tạo guest page ở test quyền pet sau 18 test Pass (trace `regression-browser-crash-second/`). Rà soát harness thấy session() tạo browser context thủ công nhưng các suite layout/rules/workflows/flow chưa đóng sau case. Bổ sung registry và afterEach giải phóng các session đó, giống fixture Owner hiện có; không xóa bước/assertion hoặc đổi timeout/worker/retry. Lượt cuối với teardown ở `regression-e2e-cleanup.log`; yêu cầu awake được gỡ trong finally, log `e2e-power-request-final.log`.

## File và bằng chứng UI

| Nhóm | File |
|---|---|
| Summary/autosave/Submit UI | `src/frontend/components/request-wizard.tsx` |
| Validation/snapshot | `src/shared/request-rules.ts`, `src/shared/request-review.ts`, `src/backend/schemas.ts` |
| Submit backend/API | `src/backend/services/requests.ts`, `src/app/api/requests/[requestId]/submit/route.ts` |
| List/detail/loading/error | `src/app/requests/page.tsx`, `src/app/requests/[id]/page.tsx`, `src/app/requests/loading.tsx`, `src/app/requests/error.tsx`, `src/frontend/lib/request-display.ts` |
| Unit mới | `tests/unit/request-summary.test.ts`, `request-review.test.ts`, `request-display.test.ts` |
| E2E mới/helper | `tests/e2e/request-summary.spec.ts`, `request-submit.spec.ts`, `request-history.spec.ts`, `request-recovery.spec.ts`, `request-hydration.spec.ts`, `request-evidence.ts` |
| Regression giữ + bổ sung assertion | `tests/e2e/request-autosave.spec.ts` (thêm assertion bước Notes, giữ các bước/assertion cũ) |
| Teardown session test | `tests/e2e/helpers.ts`, `layout.spec.ts`, `rules.spec.ts`, `workflows.spec.ts`, `flow.spec.ts` (đóng context thủ công sau case; giữ toàn bộ assertion) |
| Tài liệu | `docs/API.md`, báo cáo này; `taskdecomposition.md` cập nhật sau từng task nhưng không commit |

Giữ thiết kế Việt: theme tím/Inter, spacing, Card/Field/Input/Button/Notice/SummaryRow/Skeleton, wizard và navigation. Không sửa global CSS, shared layout/component hoặc redesign. Đã kiểm tra thao tác và không tràn ngang tại 390/768/1440, xem ảnh thực tế mobile/tablet/desktop. Screenshot ở `.local/w1-t11-t13/screenshots/`:

- `summary-edited-{390,768,1440}.png`
- `submit-pending-1440.png`, `submit-unknown-390.png`, `general-two-backer-quotes-1440.png`
- `request-list-{390,768,1440}.png`, `request-detail-{390,768,1440}.png`
- `request-hired-list-1440.png`, `request-cancelled-390.png`
- `request-list-error-1440.png`, `request-detail-error-1440.png`

## Database, phạm vi và điểm bắt đầu tiếp theo

DB demo không reset/seed: **9 users, 11 listings, 13 bookings, 7 pets, 7 PetMedia, 22 RequestPet** trước/sau regression, đã đối chiếu baseline T10. Giữ hai migration `20261216000000_init` và `20261218010000_pet_profile` của Phong. Manifest không chứa connection string ở `.local/w1-t11-t13/db-before-regression.json` và `db-after-regression.json`. E2E chỉ reset/seed DB loopback `petbacker_test`; fault injection cũng guard đúng DB này, luôn giải phóng khóa và dừng server test phụ trong finally. DB test giữ dữ liệu lượt cuối để xem lại.

Không sửa Prisma schema/migration/seed, dependencies, Jobs, Matching, Quotation hoặc Payment. Các commit baseline và Pet của Phong vẫn là ancestor. Không push, merge hoặc deploy. **Không còn Blocked hoặc việc bắt buộc xử lý thủ công cho T11–T13.**

Dev server đã khôi phục tại `http://localhost:3000`, PID ở `.local/w1-audit/dev.pid`, log `dev.stdout.log`/`dev.stderr.log` trong thư mục bằng chứng. Smoke cuối home 200, Pet Boarding HCMC đúng 4 listing; `final-smoke.json`. Yêu cầu giữ hệ thống thức đã được gỡ khi E2E kết thúc, có log xác nhận; không thay cấu hình power của máy. Trong môi trường RAM thấp nên giữ teardown session test và tránh chạy dev song song với toàn bộ E2E.

T14–T19 chưa triển khai. Sau nghiệm thu, bắt đầu T14 và kiểm tra phần bàn giao quotation version/payment snapshot cùng Phong/Việt theo dependency đã ghi trong taskdecomposition.md; chưa tự nhập migration quotation hoặc đổi checkout trong phiên này.
