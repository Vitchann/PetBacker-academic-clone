# W1 Châu — tích hợp Pet Profile từ Phong

Ngày 18/12/2026. Tiếp tục trên `web/chau-owner`, từ `1070464`; giữ toàn bộ tiến độ T00–T08, W07 và W14 đã Pass. Chỉ mở phần Pet còn Blocked, không triển khai T09 hoặc quotation/payment.

## Kiểm tra nguồn và cách tích hợp

- Đã `git fetch origin`; branch `origin/web/phong-pet-profile` tại **`156d5c6d18a6cf76f3e7ed4551fe678835f3ff80`**. Commit chỉ thay `prisma/schema.prisma` và thêm migration **`20261218010000_pet_profile`**, dựa trực tiếp trên baseline main `6d2b24c`.
- Đã đọc toàn bộ diff và SQL: 5 cột nullable đúng tên/kiểu, CHECK sex Male/Female, CHECK health/behavior ≤1.000; birthdate DATE, giá trị cũ giữ NULL. Không có thay đổi dependencies, lockfile, seed, quotation hoặc migration quotation.
- Contract khớp `Phong_Ban_giao_Chau_Stage3.docx` mục 1/4 và Pet contract chính thức; không conflict, không đổi phạm vi.
- Cherry-pick đúng commit bằng `git cherry-pick -x 156d5c6` thành **`2d5616d`**, giữ tác giả Phong và nguồn commit trong message. Không chuyển branch làm việc, merge toàn bộ branch hoặc tạo migration trùng. `git diff 156d5c6 -- prisma` rỗng: schema/SQL giữ nguyên bản Phong.

## Backup và migration local

Đã dừng dev trước khi thao tác Prisma. Backup cả DB demo và test bằng pg_dump custom archive, kiểm tra exit code, pg_restore --list có dữ liệu Pet/Booking và SHA-256 trước migration. Backup chứa dữ liệu local, nằm trong `.local` được ignore, không commit.

| DB | File backup trước migration | Kết quả |
|---|---|---|
| petbacker | `.local/w1-pet-integration/backups/petbacker-2026-12-18T08-13-50-275Z.dump` | 79.597 bytes; TOC và checksum hợp lệ |
| petbacker_test | `.local/w1-pet-integration/backups/petbacker_test-2026-12-18T08-13-51-106Z.dump` | 3.255.883 bytes; TOC và checksum hợp lệ |

Manifest checksum/số dòng: `.local/w1-pet-integration/backup-manifest.json`. Đã chạy Prisma `migrate deploy` cho từng DB local và `generate` bằng CLI hiện có, không nâng dependencies. Cả hai chỉ áp dụng migration Pet mới; migration init giữ nguyên. Không reset/seed DB demo.

Kiểm tra ngay sau migration: số dòng User/Listing/Booking/Pet/PetMedia/RequestPet của mỗi DB bằng trước migration; 5 field mới NULL trên toàn bộ pet cũ, kể cả archived. Demo giữ **9 users, 11 listings, 13 bookings, 7 pets, 7 PetMedia, 22 RequestPet**. Log và kiểm chứng ở `migrate-petbacker.log`, `migrate-petbacker_test.log`, `generate.log`, `migration-verification.json` trong cùng thư mục bằng chứng. E2E sau đó chỉ reset/seed DB riêng `petbacker_test`, đã guard loopback và hậu tố `_test`.

## Phần W1 hoàn thiện

- `petSchema`: sex Male/Female/null; birthdate ngày thật YYYY-MM-DD không sau hôm nay Việt Nam, kiểm tra tại thời điểm nhận dữ liệu; clinic ≤160, health/behavior ≤1.000, nullable. Trim text, trắng thành null. POST bỏ field mới lưu NULL; PUT bỏ khóa giữ giá trị cũ, null/blank xóa. Giữ required name/species và photo policy đã Pass.
- `pets.ts`: lưu đúng 5 cột thật của Phong, chuyển birthdate sang DATE bằng UTC midnight và trả date-only. `ownerPetDto`/`OwnerPetDto` riêng cho GET list/detail Owner và form. `petDto` dùng chung Jobs/Request/Booking giữ whitelist cũ, không thêm ghi chú riêng.
- `PetForm`: dùng cùng form trong My Pets và request-wizard; thêm gender, ngày sinh, clinic, health và behavior. Dùng Field/Select/Input/Textarea/PhotoUploader/Button có sẵn, giữ pending/upload guard, lỗi theo field và retry. My Pets hiện gender hoặc Not specified, giữ card/grid gốc; không redesign hoặc sửa global CSS/shared UI/layout.
- Giữ quyền owner, ảnh, xóa/archive và lịch sử; bổ sung xác minh ghi chú còn trong DB sau archive nhưng không xuất qua JSON/HTML Jobs, Request hoặc Booking, kể cả Backer hợp lệ.

## Kiểm thử và bằng chứng

| Kiểm tra cuối | Kết quả |
|---|---|
| Prisma migrate deploy / generate | Pass cả hai DB local; chỉ migration Pet, không mất dòng cũ |
| `npm.cmd run lint` | Pass |
| `npm.cmd run typecheck` | Pass |
| `npm.cmd test` | **101/101 Pass**, 7 file unit |
| `npm.cmd run build` | Pass, Next 16.5.1 |
| Focused Pet/Profile/ownership/flow | **14/14 Pass**, có cả desktop/tablet/mobile |
| `npm.cmd run test:e2e -- --max-failures=1` | **53/53 Pass**, không Fail, không skip/Blocked, 5,7 phút; toàn bộ regression T02–T08 và test cũ |
| `git diff --check`, kiểm tra phạm vi và ancestry | Pass; schema/migration giống nguồn Phong, commit W1 cũ giữ nguyên |

Không có lượt test Fail trong đợt tích hợp này. Chỉ điều chỉnh vị trí chụp screenshot về đầu trang sau lượt focused để tránh ảnh full-page đặt sticky header giữa trang; không thay source sản phẩm sau khi build/focused đã Pass.

Đã bật lại marker Pet bị Blocked và mở rộng thành các ca thực thi: Meo→Miu với ảnh/giống/gender/birthdate, bỏ qua optional groups, lỗi tương lai giữ form, full PUT và omitted/null/blank, timezone UTC/Vietnam/Los Angeles. Bổ sung field mới trong hành trình thêm Pet từ request-wizard ở cả desktop/tablet/mobile; giữ các assertion cũ. Các ca từ chối field tạm chưa hỗ trợ được cập nhật theo contract mới, vẫn từ chối field sai tên/quyền và dữ liệu nghiệp vụ không hợp lệ.

Privacy regression dùng Pet có dữ liệu thật trong DB test; thử O2, JSON/HTML Jobs và Booking, Request DTO, archive và hoàn tất/đóng booking theo implementation hiện có. Không sửa module Jobs/Booking/quotation/payment để phục vụ test.

Ảnh responsive Pet/Profile và log ở `.local/w1-pet-integration/`, suite layout vẫn chụp `docs/screenshots/{390,768,1440}/`, Playwright report ở `playwright-report/index.html`. Các dữ liệu trong ảnh mới đều là fixture, không phải ghi chú thật của người dùng.

Đã khởi động lại dev tại **http://localhost:3000**, giữ `.env`, cluster PostgreSQL và port 55432. Smoke cuối home 200, Pet Boarding/HCMC vẫn 4 kết quả, DB demo giữ 9 users/11 listings/13 bookings. Bằng chứng `.local/w1-pet-integration/final-smoke.json`. DB demo chỉ được migrate tăng cột; không reset hoặc seed lại.

## Trạng thái bàn giao

**T06–T08 Pass trong phạm vi local; không còn Blocked Pet.** Không có bước migration/cài đặt hay xác nhận contract Pet còn cần Châu làm tay. T14–T16 vẫn làm sau, cần bản ghép và Việt xác nhận W4 như đã ghi trong taskdecomposition; không lấy regression hiện tại làm nghiệm thu các task tương lai. Không mở thêm task hoặc sửa module ngoài phạm vi. Taskdecomposition cập nhật local, không commit; DOCX gốc và audit T00–T01 giữ nguyên.

Commit local:

1. `2d5616d` — bản cherry-pick có nguồn từ Phong `156d5c6`, chỉ schema/migration Pet.
2. `feat(owner): complete the official pet profile integration` — frontend/backend/DTO/validation, regression và tài liệu; hash tra git log.

Chưa push, merge vào main hoặc deploy.
