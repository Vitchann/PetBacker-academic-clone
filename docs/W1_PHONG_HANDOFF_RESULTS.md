# W1 Châu — xử lý bàn giao Phong, W07 và T06–T08

Ngày 18/12/2026. Giữ branch `web/chau-owner`, bắt đầu từ `5ae0dad`, bảo toàn 7 commit T02–T08 đã nghiệm thu. Chỉ hoàn thiện phần còn Blocked; dừng trước T09. Nguồn: toàn bộ `Phong_Ban_giao_Chau_Stage3.docx` (mục 1–4, cả bảng), `taskdecomposition.md`, ba báo cáo T00–T01/T02–T05/T06–T08 và source hiện có.

**Báo cáo lịch sử tại commit `1070464`.** Sau đó Phong bàn giao migration Pet ở `156d5c6`; trạng thái tích hợp mới được ghi riêng tại [W1_PET_PROFILE_INTEGRATION_RESULTS.md](W1_PET_PROFILE_INTEGRATION_RESULTS.md). Giữ nguyên kết quả/lý do Blocked của đợt cũ bên dưới.

## Kết quả hiện tại

| Phạm vi | Kết quả |
|---|---|
| T05 / AUD-02 / W07 | **Pass**. Chỉ Listed được tạo/PATCH/Submit request đích mới. Hidden giữ link xem, chặn Contact và wizard mới/mở nháp. Wizard đang mở nhận lỗi cũng dừng thao tác, cho Find another Backer. |
| Transaction | Dùng lockListing có sẵn rồi đọc lại status; PATCH/Submit khóa request trước listing. PATCH xét đích lưu trong DB, không nhận target mới từ client để vượt kiểm tra. Hidden trả 422 RULE và fields.targetListingId, không ghi thay đổi, giữ Draft và đích cũ, không hội thoại hoặc chuyển general. |
| Hidden và Jobs | Không sửa Jobs. Test kiểm tra Hidden vẫn nhận general job phù hợp ngay cả khi không còn Listed khác; targeted request Submitted trước Hide vẫn đúng Backer. Không hủy lịch sử/quote/booking vì Hide. |
| T06 / photo policy | **Pass phần độc lập**. POST cần 1–6 ảnh thật thuộc Owner; cùng PetForm cho My Pets và request-wizard. PUT vẫn sửa được hồ sơ cũ không ảnh (0–6), không tự áp min POST sang PUT. Giữ upload/error/retry/double-submit/fallback đã Pass. |
| T06 / 5 field mới | **Blocked do thiếu migration/schema Pet**, không còn thiếu quyết định contract. sex/birthdate/clinic/health/behavior chưa có persistence, DTO Owner, control và validation nghiệp vụ thật. Không tạo field giả hoặc lưu frontend. |
| T07 / W11–12 | Giữ implementation quyền và archive/history đã Pass; chỉ điều chỉnh fixture tạo mới để có ảnh thật theo contract, giữ mọi assertion quyền/lịch sử. |
| T08 / W14 Hidden | **Pass**. Favorites đã lưu vẫn mở link xem, có Notice không nhận request mới, gỡ được; không Contact/targeted request. Giữ account isolation, idempotency, persistence, lỗi/retry đã Pass. |
| T14–T16 | Chỉ ghi nhận contract version/snapshot/reconcile và ca cần chạy vào taskdecomposition; chưa sửa quotation/payment hoặc triển khai task tiếp theo. |

## Bằng chứng schema và contract

Đã fetch origin để kiểm tra, không merge/cherry-pick. `origin/main` vẫn `6d2b24c`; `origin/phong` là **`27b769d71824a4080d62b22c1933a2dd0d7f8f9c`**. Tài liệu mô tả bản local chưa commit tại 6d2b24c; remote thực tế đã có commit mới về quotation. Remote có migration `20261218000000_quotation_versions`, nhưng model Pet vẫn chỉ có pet_id/owner_id/name/species/breed/weight_band/archived_at, không có migration 5 cột Pet. Nhánh Châu và DB test vẫn chỉ có init; không tự lấy migration quotation vào phạm vi này.

`W1_PET_PROFILE_CONTRACT.md` đã thay toàn bộ đề xuất cũ bằng tên/kiểu/validation chính thức: sex varchar(6), birthdate date-only, clinic varchar(160), health và behavior tối đa 1.000; nullable, trim/blank→null. PUT 5 field mới bỏ khóa giữ giá trị, null xóa. Không dùng birthDate/*Notes hoặc giới hạn cũ. Hiện API từ chối field chưa hỗ trợ để không báo lưu thành công giả; không tính việc từ chối này là kiểm thử nghiệp vụ field mới.

Giữ whitelist petDto dùng chung trong Jobs/Request/Booking. Unit regression truyền thêm private keys để xác minh DTO không xuất clinic/health/behavior hay owner_id; không thêm các field này vào DTO chung. Sau migration phải tạo DTO/type riêng có quyền Owner và chạy privacy integration thật.

## Kiểm thử

| Kiểm tra cuối | Kết quả |
|---|---|
| `npm.cmd run lint` | Pass |
| `npm.cmd run typecheck` | Pass |
| `npm.cmd test` | **88/88 Pass**, 7 file; thêm 20 unit so với đợt trước |
| `npm.cmd run build` | Pass, Next 16.5.1; dừng dev trước build |
| `npm.cmd run test:e2e -- --max-failures=1` | **50 Pass, 1 skipped/Blocked, 0 Fail**, 51 ca, 5,3 phút; chạy toàn bộ suite gồm regression T02–T08 và các test cũ, desktop/tablet/mobile |
| `git diff --check`, kiểm tra phần stage và đường dẫn ngoài phạm vi | Pass |

Marker duy nhất còn skip là persistence/validation nghiệp vụ của 5 field Pet thiếu migration, không phải W07 hoặc W14. So với 44 Pass/3 Blocked đợt trước, đã bật lại hai marker Hidden và thêm các regression mới. Không xóa test đã có; fixture được cập nhật ảnh thật khi chính sách tạo Pet thay đổi.

Lượt focused đầu: 20 Pass, 1 marker Blocked. Lượt full đầu: 49 Pass, 1 Fail, 1 Blocked. Ca layout Owner chọn nháp mới nhất trên tài khoản seed; fixture W07 lúc đó tạo nháp đích rồi đóng listing fixture, nên layout mở đúng trang 404 thay vì wizard. Đã cô lập các ca W07 có ghi dữ liệu sang tài khoản/pet test riêng, giữ nguyên layout test và mọi assertion cũ. Trace/log lỗi được giữ trong `.local/w1-phong-handoff/first-full-layout-failure/` và `e2e-first-full.log`.

Lượt tiếp theo dừng sớm sau khi phát hiện hai assertion UI cần cập nhật theo bố cục responsive: `.first()` chọn bản thông báo bị ẩn trên desktop, và cuộn nearest còn để tiêu đề dưới fixed mobile navigation. Test chọn bản đang visible và cuộn center trước khi kiểm tra che phủ; không bỏ assertion. Log/trace ở `e2e-second-partial.log` và `second-partial-results/`. Lượt cuối dùng `--max-failures=1` để dừng ngay nếu còn lỗi; không lọc test khỏi suite.

- Unit: khóa request trước listing, đọc status sau khóa; Hidden/Paused/Closed/missing chặn POST/PATCH/Submit không ghi; photo min chỉ create; whitelist DTO.
- E2E W07: auth return, link cũ, preview chủ listing, POST/PATCH/Submit trực tiếp, target giả trong PATCH, wizard stale, Hide đồng thời, Draft/conversation invariants, Jobs chung và request đã gửi.
- E2E Pet/Favorites: ảnh upload thật, CRUD/reload/error/retry, legacy không ảnh, quyền và lịch sử, Favorites Hidden và account scope, toàn bộ test cũ.
- E2E chỉ chạy loopback **petbacker_test:55432**, runner migrate/reset/seed DB test. Không reset hoặc ghi nghiệp vụ vào DB demo.

Đã khởi động lại dev tại **http://localhost:3000**, giữ cluster PostgreSQL, port 55432 và `.env` hiện có. Smoke cuối home HTTP 200, Pet Boarding/HCMC vẫn 4 kết quả; DB demo vẫn **9 users, 11 listings, 13 bookings**. Bằng chứng `.local/w1-phong-handoff/final-smoke.json`; log lint/typecheck/unit/build/E2E cùng thư mục. Không có bước cài lại môi trường hoặc chạy migration demo cần Châu làm tay.

## UI và giới hạn thay đổi

Dùng lại Field/Select/Input/PhotoUploader/Notice/Button/LinkButton, tokens/theme/layout của Việt. Không sửa global CSS, shared UI/layout hay redesign. Kiểm tra 390/768/1440 cho Hidden, Favorites và Pet; layout cũ còn kiểm tra 360. Khi xem screenshot mobile, đã đưa thông báo/chọn Backer khác của listing không khả dụng lên Notice, tránh thanh sticky nhiều dòng che nội dung. Luồng Listed giữ nguyên thanh Contact cũ.

Đã xem ảnh Hidden mobile/desktop và PetForm; kiểm tra riêng PetForm ở 390/768/1440 ghi overflow 0, font Inter Variable và nút Save cao 44 px. Bằng chứng không commit: `.local/w1-phong-handoff/ui-inspect.json`, `screenshots/pet-form-*.png`, `hidden-*.png`, `pet-selection-*.png`; ảnh layout ở `docs/screenshots/{390,768,1440}/`. Favorites có assertion theo từng viewport trong E2E log. Playwright report tại `playwright-report/index.html`.

Không sửa Prisma schema/migration/seed, Jobs, quotation/payment/checkout/bookings, auth/http/db/media/matching/state/money hoặc dependencies. Các test booking/payment có sẵn chỉ chạy regression, không triển khai W3/W4.

## Việc cần phối hợp

1. **Phong:** bàn giao commit và migration Pet 5 cột đúng contract, giữ dữ liệu cũ null, hướng dẫn sao lưu/migrate/generate/seed DB test. Đây là phụ thuộc duy nhất còn Blocked trong phạm vi T06–T08.
2. **Khi tới T14–T16:** Việt xác nhận contract W4 và nhóm cung cấp bản tích hợp version/snapshot/reconcile. Đã ghi nhận; chưa thực hiện hoặc đánh dấu nghiệm thu các ca đó.

Các báo cáo cũ giữ nguyên để bảo toàn kết quả/lý do Blocked lịch sử; báo cáo này và contract chính thức là trạng thái mới. `taskdecomposition.md` đã cập nhật local, không commit. Tài liệu bàn giao gốc và báo cáo T00–T01 untracked được giữ nguyên. Chỉ commit local; không push, merge hoặc deploy.

## Commit local đợt này

1. `84f1547` — `fix(owner): block new targeted requests to hidden listings` — guard UI/API, transaction, fixture riêng có ảnh thật, unit/E2E W07.
2. `311624c` — `fix(owner): keep hidden favorites viewable and removable` — Notice, link xem và remove, regression W14.
3. `fix(owner): apply the official pet photo policy and handoff contract` — photo policy, fixture/test Pet, privacy regression, API/contract/báo cáo. Tra hash qua git log để tránh tự tham chiếu hash trong chính commit.
