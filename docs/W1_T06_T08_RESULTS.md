# W1 Châu — Kết quả T06–T08

Ngày thực hiện: 18/12/2026. Tiếp tục từ `b3e195a` trên `web/chau-owner`; giữ bốn commit T02–T05 và môi trường hiện có. Áp dụng Mandatory UI/UX Requirements trong `taskdecomposition.md`. Dừng trước T09.

## Kết quả và phần Blocked

| Task / ca thử | Trạng thái | Kết quả |
|---|---|---|
| T06 / W09–10, field hiện có | Pass phần độc lập | Create/edit/reload tên, loài, giống, weightBand, ảnh upload thật. Chặn Save khi upload và gửi lặp trong cùng thời điểm; lỗi giữ dữ liệu và retry. Hiện lỗi ảnh theo field, fallback ảnh danh sách khi tải thất bại. Pet đã sửa xuất hiện đúng ở bước chọn pet trong request. |
| T06 / phần thiếu của AUD-01 | **Blocked** | Chưa có sex, birthdate, clinic/health/behavior trong DB/API. Chưa xác nhận required-photo policy và required/optional của basic fields mới. Không thêm field giả, không lưu bằng frontend/localStorage; không đánh dấu Pet Profile đầy đủ. Contract chi tiết ở `W1_PET_PROFILE_CONTRACT.md`. |
| T07 / W11–12 | Pass | Quyền đọc/sửa/xóa, media và chọn pet theo user đăng nhập; tài khoản khác không thao tác được. Xóa pet chưa dùng, bỏ pet khỏi draft, archive pet có lịch sử; giữ tham chiếu request/booking và media. Giữ nguyên service đang chạy đúng, chỉ bổ sung regression test. |
| T08 / W13, W14 độc lập | Pass | Save/remove, persistence, phân tách tài khoản, lỗi/retry, idempotency và đồng bộ giữa hai tab. Trang Favorites có nút bỏ lưu trực tiếp, dùng button/card gốc. |
| T08 / W14 Hidden | **Blocked** | Cùng phụ thuộc contract Hidden với Phong như W07/AUD-02. Không thay chính sách xem listing, Contact hoặc targeted request. |
| W07 từ T05 | **Blocked, giữ nguyên** | Không bật lại ca test hoặc ghi Pass khi chưa có contract. |

## Thay đổi thực tế

### T06

- `src/frontend/components/pet-form.tsx`: khóa Save khi upload/chờ lưu, guard đồng bộ bằng ref chống submit lặp trước lần render kế tiếp, giữ form khi server lỗi; hiển thị lỗi `photos`/`photos.N` và lỗi chung không có control tương ứng. Input breed/weight dùng error style sẵn có.
- `src/frontend/components/photo-uploader.tsx`: thêm hai prop tùy chọn `disabled`, `onBusyChange`, chỉ PetForm truyền vào. Callback báo đúng vòng đời upload; PetForm khóa thay ảnh trong lúc upload/lưu. Default của listing/job-update/support uploader không đổi; không sửa giao diện uploader chung.
- `src/backend/schemas.ts`: chỉ sửa **Zod petSchema**, không phải Prisma schema. Từ chối ref ảnh rỗng/lặp và field chưa hỗ trợ/server quản lý thay vì silently strip rồi trả thành công. Giữ name/species bắt buộc, breed/weight nullable, ảnh tối đa sáu và optional theo API hiện hành.
- `src/frontend/components/pet-profile-photo.tsx`, `src/app/pets/page.tsx`: giữ thiết kế ảnh/initial gốc, xử lý lỗi tải ảnh gồm cả lỗi trước hydration; không sửa `ui.tsx` hay PetPhoto dùng chung.
- `docs/W1_PET_PROFILE_CONTRACT.md`: đối chiếu từng field hiện có, JSON/cột DB, kiểu/nullability, validation, endpoint/error và semantics PUT; đề xuất cụ thể sex, date-only birthDate và các nhóm optional để Phong duyệt, nêu rõ phần chưa đủ căn cứ. Không có migration hay API giả cho field mới.

### T07

Giữ `src/backend/services/pets.ts`, các route Pet và `requests.ts` hiện có vì các ca đã chạy cho kết quả đúng:

- Owner ID lấy từ phiên. O2 GET/PUT/DELETE pet O1 và mở trang sửa đều bị chặn; O2 không dùng được pet O1 trong POST/PATCH request. Payload cố gán owner bị từ chối.
- Ảnh pet owner xem được, O2/guest nhận 404.
- Bấm Keep pet không xóa; xác nhận Delete xóa pet chưa dùng và không ảnh hưởng pet khác.
- Xóa pet chỉ có trong draft loại liên kết của pet đó; bỏ chọn pet trong draft không xóa pet gốc. Draft không còn pet không Submit được, yêu cầu chọn pet active. Pet đã xóa không được gắn lại bằng ID cũ.
- Pet có request đã gửi được archive, biến mất khỏi My Pets và GET/PUT active; request lịch sử vẫn chứa đúng pet/ảnh, draft bỏ liên kết tương ứng. Booking giữ dữ liệu pet và RequestPet sau khi archive. Bộ test tiếp tục kiểm tra hoàn tất/đóng booking qua API W2 hiện có sau thao tác archive.

### T08

- `src/backend/services/listings.ts`: chỉ sửa `setFavorite` thuộc W1. PUT dùng insert với `skipDuplicates` trên khóa kép **đã có**, không thêm schema/migration. DELETE tiếp tục idempotent và theo user phiên.
- `src/frontend/components/discovery.tsx`: hiển thị lỗi Save/remove bằng Notice gốc, pending và chống bấm lặp; Saved lấy từ dữ liệu server sau refresh. Không giữ một bản favorite giả ở localStorage. BroadcastChannel chỉ gửi thông báo invalidation, không gửi dữ liệu pet/favorite hay thay thế DB; focus/visibility và lúc đăng ký đồng bộ đọc lại server để không bỏ lỡ thay đổi trước hydration.
- `src/app/favorites/page.tsx`: thêm Remove from favorites ngoài vùng link của card, dùng Button có sẵn; lỗi giữ card và cho bấm lại.
- `src/app/services/[id]/page.tsx`: đồng bộ control theo server và căn các nút ở đầu hàng để error Notice không kéo cao Share. Share và Contact logic giữ nguyên.
- `docs/API.md`: cập nhật validation Pet và tính idempotent Favorites, dẫn tới contract chờ Phong.

## Kiểm thử

| Lệnh | Kết quả cuối |
|---|---|
| `npm.cmd run lint` | Pass |
| `npm.cmd run typecheck` | Pass |
| `npm.cmd test` | **68/68 Pass**, năm file unit; tăng 25 ca so với T02–T05 |
| `npm.cmd run build` | Pass, Next 16.5.1 production build |
| `npm.cmd run test:e2e` | **44 Pass, 3 skipped/Blocked**, không Fail, tổng 47 test; tăng 14 test gồm hai marker Blocked mới |
| Favorites concurrent/two-tab với `--repeat-each=3` | **3/3 Pass** sau sửa lỗi hydration |
| `git diff --check` / kiểm tra stage | Pass |

Ba marker Blocked là W07 cũ, nhóm field/policy Pet chưa có contract, và W14 Hidden. Chúng không phải bằng chứng các nhánh bị chặn đã đạt. Lần full cuối chạy cả desktop/tablet/mobile theo config hiện có, không lọc bỏ test cũ.

Các test thêm mới, không xóa/sửa test cũ:

| File | Phạm vi |
|---|---|
| `tests/unit/pet-validation.test.ts` | Trim/nullable/giới hạn, enum sai, ref rỗng/lặp/quá số lượng, từ chối field chưa hỗ trợ và owner/archive do server quản lý. |
| `tests/unit/owner-api-errors.test.ts` | Offline, lỗi validation theo field và lỗi non-JSON không được coi là thành công. |
| `tests/e2e/owner-fixtures.ts` | Session cleanup, upload thật và Prisma chỉ tới loopback `_test`. |
| `tests/e2e/pet-profile.spec.ts` | Desktop/mobile create/edit, upload đang chạy, double submit, server lỗi/retry, upload sai định dạng/quá 4 MiB, form giữ dữ liệu, ảnh fallback, DTO và bước chọn pet; một marker Blocked contract mới. |
| `tests/e2e/pet-ownership.spec.ts` | Quyền, private media, hard delete/archive, draft selection và lịch sử request/booking. |
| `tests/e2e/favorites.spec.ts` | Guest auth return, persistence qua logout/login, account isolation, 20 PUT/10 DELETE đồng thời, hai tab, lỗi/offline/retry, Closed/invalid, một marker Blocked Hidden. |

Mọi E2E chỉ dùng `petbacker_test` loopback 55432, qua runner test sẵn có. Guard fixture xác minh hostname và suffix `_test` trước khi ghi. Runner migrate/reset/seed DB test; không đổi `prisma/seed.ts`, không reset DB demo hay thao tác Vercel. Dữ liệu mới đều là fixture/tài khoản test riêng; fixture listing được đóng sau ca để không làm nhiễu suite khác.

Lần focused đầu có một lỗi harness: reload trước khi navigation từ My Pets tới Edit hoàn tất; sửa test chờ control đúng trang, không sửa sản phẩm để che lỗi. Lần full đầu: 43 Pass, 3 Blocked, 1 Fail; ca hai tab phát hiện thiếu đọc lại server nếu thông báo đến trước hydration. Đã thêm refresh sau khi đăng ký listener và giữ trace để đối chiếu. Ảnh kiểm tra còn cho thấy Share bị kéo cao theo Notice; đã căn lại và thêm assertion chiều cao nút khi lỗi.

## UI/UX và bằng chứng

Giữ Inter, brand/lavender, spacing, card, input, button, Notice/Dialog, header/footer và navigation của Việt. Đọc lại source main tại baseline và dùng ảnh T00–T01 đã chụp từ thiết kế đó làm đối chiếu PetForm. Ảnh Add a pet desktop 1440×1097 sau sửa khớp ảnh baseline: **0 pixel khác biệt** ở trạng thái chưa nhập. Không coi việc này là chứng minh mọi trạng thái giống tuyệt đối; error/pending được bổ sung và kiểm tra riêng.

Đã chụp PetForm/Favorites/listing saved tại 390/1440 px; không tràn ngang. Layout suite cũ tiếp tục kiểm tra 360/390/768/1440 px cùng ảnh và browser errors; hành trình đầy đủ vẫn chạy desktop/tablet/mobile.

Bằng chứng local, không commit:

- `.local/w1-t06-t08/build.log`, `lint.log`, `unit.log`, `e2e-full.log` và log chạy focused/recheck.
- `.local/w1-t06-t08/first-focused-results/`, `first-full-results/`, `e2e-first-full.log`: lỗi harness và lỗi đồng bộ trước sửa, có trace/screenshot.
- `.local/w1-t06-t08/pet-form-*.png`, `favorites-*.png`, `saved-listing-*.png`, `ui-smoke.json`, `pet-design-comparison.json`.
- `.local/w1-t06-t08/report-text.txt`, ảnh trích trang 16: căn cứ khảo sát, chỉ lưu local, không đưa ảnh nguồn vào commit.
- `playwright-report/index.html` và `docs/screenshots/`: output suite hiện có, Git ignore.

Không đổi global CSS, shared layout, ui/overlays, auth/http/db/media, jobs/bookings/requests/state/money, package/lockfile hoặc Prisma schema/migration/seed. Shared uploader chỉ nhận các tùy chọn opt-in đã nêu, behavior mặc định giữ nguyên. Đã đọc hướng dẫn server/client và error của Next 16.5.1 trước sửa code; không nâng dependencies.

## Phối hợp thủ công

1. **Phong — Pet contract/AUD-01:** xác nhận bảng field/enum/nullability/required/photo minimum tại `W1_PET_PROFILE_CONTRACT.md`, shape các nhóm optional, privacy DTO trong request/job/booking; bàn giao migration/backfill null/hướng dẫn local-test. Ngày sinh invalid/future/leap-day và round trip nhiều múi giờ tiếp tục Blocked đến khi có schema/API date-only thật.
2. **Phong — Hidden/AUD-02:** thống nhất availability/Contact/draft/Submit/W3; giữ W07 và W14 Hidden Blocked riêng. Không chỉ giấu nút trong khi API còn nhận targeted request.

Đã khởi động lại dev ở `http://localhost:3000`, giữ PostgreSQL cluster/port 55432 và cấu hình `.env` hiện có. Smoke cuối home HTTP 200; DB demo giữ 9 users, 11 listings, 13 bookings, tìm Pet Boarding/HCMC có bốn kết quả như baseline. Bằng chứng: `.local/w1-t06-t08/final-smoke.json`.

Commit theo thay đổi thực tế:

1. `88e22c0` — `fix(owner): harden supported pet profile fields and document pending contract` — T06, validation/form/upload/fallback, contract và unit/E2E.
2. `2a386e5` — `test(owner): verify pet ownership deletion and preserved booking history` — T07 regression trên chức năng được giữ nguyên.
3. `fix(owner): make favorites mutations idempotent and synchronize saved state` — T08, regression và báo cáo này; hash tra bằng `git log` để tránh tự tham chiếu hash trong commit.

Chưa gửi tin nhắn hay sửa tài liệu Google của thành viên khác. Chưa push/merge/deploy. `taskdecomposition.md` giữ local, không commit. Chưa thực hiện T09 trở đi; việc gọi wizard/API request/W2 trong test chỉ xác minh Pet integration và history hiện có.
