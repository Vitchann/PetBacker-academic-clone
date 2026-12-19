# W1 Châu — T09–T10, local

Ngày 18/12/2026. Branch `web/chau-owner`, tiếp tục từ baseline đã nghiệm thu `826913a`. Chỉ thực hiện T09–T10; dừng trước T11. Đã đọc phần W1/C3, UC-10, BR-02/03 và luồng Owner trong tab web của đặc tả Stage 3, taskdecomposition.md cùng Mandatory UI/UX Requirements, AUD-03/04 và API request hiện tại.

## Commit và kết quả từng task

| Task | Commit | Kết quả tập trung trước commit |
|---|---|---|
| T09 — khởi tạo draft | `ac5b85d` | 19/19 unit liên quan, 3/3 E2E, lint các file thay đổi và production build Pass |
| T10 — form và autosave | `161e427` | 9/9 E2E T09–T10 cuối, 115/115 unit toàn bộ, lint và production build Pass |

T09: general và targeted draft có ID/dữ liệu độc lập; query listing không đổi đích của draft đang mở. Owner lấy từ session; pet phải thuộc Owner, còn hoạt động. Backend lấy Backer/category từ listing. PATCH không được đổi category hoặc recipient. Các kiểm tra Hidden/Paused/Closed và khóa listing của T05 giữ nguyên, không chuyển ngầm sang general.

Cho phép draft thiếu ngày/địa điểm/pet/pickup; vẫn kiểm tra dữ liệu đã nhập. AUD-04 được sửa: PATCH một mốc ngày ghép với mốc đang lưu dưới khóa request trong transaction, rồi kiểm tra thứ tự. Submit vẫn dùng validation đầy đủ hiện có. Không sửa submit/cancel workflow hoặc Jobs.

T10: tự lưu sau 600 ms ngừng nhập, khi Next/Back cần lưu và khi Save and exit. Mỗi wizard chỉ gửi một lần lưu tại một thời điểm; thay đổi mới trong lúc autosave chờ sẽ được lưu tiếp, phản hồi cũ không thay input mới. Saved chỉ xuất hiện khi snapshot hiện tại đã được API xác nhận. Ngày trống lưu NULL, địa điểm trống được lưu trong Draft, pickup NULL phân biệt với false; timestamp phải là ISO có múi giờ. Không dùng localStorage hoặc đưa dữ liệu riêng vào URL/log.

AUD-03 được sửa: Save and exit chờ lưu thành công mới rời trang, thất bại giữ input và cho Retry. Khi lưu để chuyển bước/rời trang, khóa input đến khi có kết quả. Nếu POST đã xác nhận ID nhưng GET tiếp theo lỗi, retry PATCH đúng ID đó. Không retry vô hạn sau lỗi. Phản hồi của form đã unmount không thay URL của luồng mới. PATCH tới request đã Submitted trả 409, không thể đưa nó về Draft.

Reset wizard khi bắt đầu request mới, kể cả bấm Make a request ngay từ wizard chung đang mở và Next tái dùng cache điều hướng sau history.replaceState. Bản nháp trước đó được giữ nguyên. Phần này có regression E2E bổ sung trong T10.

Giữ nguyên PetForm chính thức của Phong, tái sử dụng trong dialog. Multi-pet thêm/bỏ và inline creation lưu liên kết thật, chống trùng. Giữ cảnh báo loài/cân nặng/sức chứa theo listing đích hiện có; Backer vẫn có thể decline, không sửa Matching. Form, Summary và detail dùng chung quy ước GMT+7 và durationLabel của repo.

## File thay đổi

| File | Nội dung |
|---|---|
| `src/app/requests/new/page.tsx` | Key theo draft hoặc luồng/category/listing |
| `src/backend/services/requests.ts` | Validation ngày nháp ghép dữ liệu trong transaction; category/recipient bất biến |
| `src/backend/schemas.ts` | ISO timestamp, field nháp được xóa/để thiếu, null pickup |
| `src/shared/request-rules.ts` | Rule ngày nháp riêng; giữ validation Summary/Submit đầy đủ |
| `src/frontend/components/request-wizard.tsx` | Autosave, trạng thái, retry, Save and exit, reset theo điều hướng, duration, deduplicate pet |
| `tests/unit/request-draft.test.ts` | 14 case draft/validation/null/date/timezone/duration |
| `tests/e2e/request-draft.spec.ts` | 3 test độc lập luồng/quyền/persistence/AUD-04, gồm đổi luồng trực tiếp |
| `tests/e2e/request-autosave.spec.ts` | 6 test autosave/đa pet/pickup/reload/latency/offline/retry/late PATCH/BR-03; có 3 viewport |
| `tests/e2e/flow.spec.ts` | Giữ nguyên hành trình/assertion, chọn đúng nút Next thay cho selector cũ khớp cả Save and exit |
| `docs/API.md` | Contract partial draft và hành vi autosave |
| `docs/W1_T09_T10_RESULTS.md` | Báo cáo này |

`taskdecomposition.md` đã cập nhật ngay sau từng task, giữ ngoài commit theo yêu cầu. Giữ nguyên hai file bàn giao/audit untracked của người dùng. Không sửa dependency, Prisma schema, migration, seed, global CSS, shared layout/component, Jobs, Matching, Quotation hoặc Payment. Commit Pet của Phong và toàn bộ baseline W1 vẫn là ancestor của HEAD.

## Regression cuối trên bản đã commit

**Pass toàn bộ regression cuối: 115/115 unit và 62/62 E2E, không Fail, không skip/Blocked.** Lượt E2E cuối mất 6,3 phút, bao gồm toàn bộ 53 test baseline và 9 test mới; giữ các test cũ, chỉ sửa selector Next trong hành trình chung. T09–T10 Done trong phạm vi local.

| Kiểm tra | Thực tế |
|---|---|
| `npm.cmd run lint` | Pass |
| `npm.cmd run typecheck` | Pass |
| `npm.cmd test` | 115/115 Pass, 8 file |
| `npm.cmd run build` | Pass |
| `npm.cmd run test:e2e -- --max-failures=1` | 62/62 Pass, 6,3 phút; flow desktop/tablet/mobile đều Pass |
| `git diff --check` và kiểm tra phạm vi | Pass; không đổi schema/module phối hợp/dependencies; baseline và Pet migration còn nguyên |

Log ở `.local/w1-t09-t10/`: `t09-unit.log`, `t09-e2e-final.log`, `t09-lint.log`, `t09-build.log`; `t10-unit-focused.log`, `t10-e2e-verified.log`; các file `regression-{lint,typecheck,unit,build}.log`, `regression-e2e-final.log`. Báo cáo HTML Playwright được giữ riêng tại `.local/w1-t09-t10/playwright-report/index.html`, cùng `last-run.json` và `verification-summary.json`.

Lịch sử xử lý lỗi được giữ minh bạch: lượt T09 đầu lỗi selector trùng link Make a request, sửa selector trong main rồi Pass. Test bổ sung phát hiện lỗi cache điều hướng dùng lại wizard; đã sửa và test cuối Pass, log `intent-e2e-retry.log` và trace/screenshot trước sửa ở `.local/w1-t09-t10/failed-intent-before-fix/`. Một lượt chạy grep sai quoting Windows không tìm thấy test (`intent-e2e-final.log`); đã chạy lại đúng test và bộ focused cuối. Không bỏ/skip test để lấy Pass.

Lượt regression đầu dừng ở flow.spec.ts sau 13 test Pass vì selector `/next|save/i` cũ khớp thêm nút Save and exit đã được sửa thành button. Chỉ thu hẹp selector thành nút Next chính xác, không bỏ bước/assertion. Log lượt đầu `regression-e2e.log`, trace ở `.local/w1-t09-t10/failed-flow-selector/`; kết quả chạy lại toàn bộ được ghi ở bảng trên sau khi kết thúc.

## UI/UX và bằng chứng

Tái sử dụng Field, Input, Textarea, Notice, Button, Card, Dialog, PetForm/PhotoUploader và các component hiện có. Giữ theme tím, Inter, spacing, wizard, navigation và responsive layout của Việt. Chỉ thêm trạng thái lưu và dòng duration cần cho T10; không redesign hoặc đổi CSS/layout chung.

Test mới chạy đầy đủ luồng tại **390, 768, 1440 px**: validation ngày/nơi, multi-pet, bỏ một pet, tạo pet trong dialog, notes tùy chọn, pickup chưa trả lời so với No, Saved và reload cùng draft. Kiểm tra không tràn ngang, thao tác Next bằng trình duyệt thật. Đã xem ảnh thực tế mobile/tablet/desktop, bao gồm Saved, pending và lỗi offline; ảnh chụp sau khi toast thêm pet biến mất.

Ảnh trong `.local/w1-t09-t10/screenshots/`:

- `dates-validation-{390,768,1440}.png`
- `pets-saved-{390,768,1440}.png`
- `summary-{390,768,1440}.png`
- `notes-saving-1440.png`, `notes-offline-1440.png`, `target-policy-1440.png`

## Database, môi trường và bàn giao

Không có migration mới trong T09–T10; giữ init và `20261218010000_pet_profile` của Phong. Không reset/seed demo. Trước và sau regression, demo vẫn **9 users, 11 listings, 13 bookings, 7 pets, 7 PetMedia, 22 RequestPet**; manifest an toàn không chứa connection string ở `.local/w1-t09-t10/db-before-regression.json` và `db-after-regression.json`. E2E chỉ migrate/reset/seed DB riêng **petbacker_test** trên loopback; đã kiểm tra khác DB demo. DB test giữ dữ liệu của lượt regression cuối để xem lại.

Đã khôi phục dev server ở `http://localhost:3000`, PID lưu tại `.local/w1-audit/dev.pid`; log `dev.stdout.log`/`dev.stderr.log` trong thư mục bằng chứng phiên này. Smoke home HTTP 200, search Pet Boarding HCMC trả đúng 4 listing, demo giữ 9 users/11 listings/13 bookings; kết quả `final-smoke.json`. Chưa push, merge hoặc deploy. **Không còn Blocked và không cần người dùng xử lý thủ công cho T09–T10.** Không có phụ thuộc schema/contract mới trong hai task. Input chưa lưu khi offline giữ trong wizard đang mở; chỉ dữ liệu đã được API xác nhận Saved mới cam kết reload khôi phục.

Phiên tiếp theo bắt đầu **T11 — Summary → Edit → Summary**, sau khi người dùng nghiệm thu T09–T10. T12–T19, contract quotation version và payment snapshot giữ đúng kế hoạch đã có, chưa triển khai trong phiên này.
