# W1 — Clean clone, migration and test runbook

Đối tượng: reviewer/nhóm tích hợp. Đọc cùng [final handoff](W1_FINAL_HANDOFF.md) và [API](API.md). Branch `web/chau-owner` đã push; [PR #4](https://github.com/Vitchann/PetBacker-academic-clone/pull/4) đã merged; snapshot được review có head `0bb77e6`, base lúc review `2dd67a3` trên `integration/stage3`. Theo kết quả Nguyên do Châu cung cấp ngày 19/12/2026, functional cross-review đạt **76/76 unit và 11/11 kiểm chứng UI/API/DB độc lập**, không phát hiện lỗi chức năng W1 chặn review trong phạm vi đã kiểm tra. Đây là kết quả reviewer riêng, không cộng vào baseline T17 hoặc coi là integration acceptance.

**Trạng thái hiện hành:** branch W1 đã push, PR #4 đã merged cùng ba PR còn lại; D-01 đã đồng bộ trong gói tài liệu này. INT-TEST-01 Closed và 11 conflict đã resolve; Nguyên đóng I-01 trên 6195f6e, build/typecheck/lint Pass, 81 unit W1 / 41 unit W2 / 14 independent / 17 regression Pass theo từng invocation riêng. Baseline docs main c7585f2, runtime như ba90b60; không cherry-pick lại source W1. T18 Done; T19 Partial cho đúng các gate còn mở trong handoff cập nhật. Deployment provenance đã đóng; LIVE-CONFIG-01 còn mở: ba demo login Fail HTTP 400; vai trò/logout Blocked, Việt cần xác minh credential/seed live. Evidence clean clone mục 7 và live giữ nguyên, không chạy lại.

## 1. Chuẩn bị

- Node.js tương thích package engines (>=20.9), npm; bộ đã kiểm thử dùng Node 24.22.0 và npm đi kèm.
- PostgreSQL có quyền tạo **database riêng**, hoặc các DB trống do người vận hành cấp. Server đã đo 16.16. Không cần đổi service/role/quyền của DB demo.
- Chrome phù hợp Playwright hoặc browser channel được cấu hình; bộ đã chạy Chrome 159.0.8154.110 trên Windows x64. Không thay `retry`, `skip` hoặc assertion để né lỗi.
- Không cần mở Chrome cá nhân. Playwright tự launch browser/context qua channel cấu hình; không attach CDP hay dùng profile cá nhân. Để runner quản lý đóng/mở browser; khi lỗi tiến trình, giữ log, kiểm tra nguyên nhân và chạy lại phần cần thiết. Châu đã xác nhận T17 Pass và sự cố Chrome cũ do Task Manager; không chạy lại T17 khi source/config/test không đổi.
- Dung lượng để `npm ci` cài Next.js/Prisma/browser dependencies. Không lấy node_modules hay `.next` của một nhánh khác làm bằng chứng cài sạch.

## 2. Lấy source đúng phiên bản

Source tích hợp cuối đã ở main; khi cần tái lập đúng bản bàn giao, clone riêng và pin commit đã đối chiếu:

```powershell
git clone --branch main https://github.com/Vitchann/PetBacker-academic-clone.git PetBacker-Stage3
Set-Location PetBacker-Stage3
git switch --detach c7585f2
git status --short --branch
git log -1 --oneline
```

Chỉ checkout `0bb77e6` khi cần snapshot functional review W1 lịch sử; đó không phải source integration cuối. Commit tài liệu W1 sau đó không thay runtime. Bằng chứng clean clone tại mục 7 là lượt lịch sử clone từ local ở `4ccf4c8`, giữ nguyên kết quả và nguồn đã đo. Không chạy lại clean clone/T00–T17 chỉ vì cập nhật tài liệu. File `.env`, backup, session và trace không được clone kèm.

Lịch sử D-01 trước bàn giao chính thức: integration acceptance được ghi riêng trong [báo cáo integration, mục I-01](W1_W4_LOCAL_INTEGRATION.md#i-01--bàn-giao-conflict-và-đối-chiếu-remote). Không gán kết quả local `bf83197` cho source resolve chính thức. Fetch mới thấy remote `6195f6e` chứa merge W1 `a529416`; đây là quan sát Git, không xác nhận thay Việt về trạng thái PR/approval hoặc nghiệm thu source cuối.

## 3. Cấu hình riêng, không ghi credentials vào tài liệu

Copy `.env.example` thành `.env` **chỉ trong clone mới** hoặc cấp environment cho process. Điền kết nối và secret qua kênh riêng; không chép `.env` vào tracked files/PR/comment hoặc in connection URL ra terminal/log. Không tái tạo/đổi secret hoặc mật khẩu của môi trường dùng chung.

| Biến | Yêu cầu |
|---|---|
| `DATABASE_URL` | DB phát triển/demo **mới, riêng** cho clone; không phải demo nhóm |
| `TEST_DATABASE_URL` | DB riêng để xóa/seed trong test, tên kết thúc `_test`; ưu tiên loopback cho fixtures W1 |
| `SESSION_SECRET` | Secret hợp lệ của môi trường local/test qua kênh riêng; giữ private, không ví dụ giá trị thật |
| `DEMO_PASSWORD` | Giá trị do người vận hành cung cấp cho fake seed accounts; không ghi giá trị vào handoff |
| `APP_URL` | URL local đúng port khi chạy; Playwright tự dùng localhost:3100 |

`.env.example` có sample demo mặc định được kế thừa, không phải private deployment secret; audit đã phân loại riêng. Người vận hành kiểm tra cấu hình môi trường của mình; agent không đổi credentials/security config của repo hoặc demo.

## 4. Kiểm tra migration trước, phân biệt DB đang có dữ liệu và DB trống

Với **DB local đã dùng trong W1**, không chạy nguyên block cài mới/seed bên dưới. Sau khi dependency đúng lockfile đã có, kiểm tra status bằng CLI cục bộ (không tải Prisma mới):

```powershell
& .\node_modules\.bin\prisma.cmd migrate status
```

Nếu đã Applied đủ thì dừng, không cần `npm run db:migrate`. Chỉ khi còn migration thiếu: backup custom ngoài repo, kiểm tra TOC/SHA-256, kiểm tra đúng DB/host rồi dùng `npm.cmd run db:migrate` (migrate deploy chỉ áp phần còn thiếu). Không chạy lại SQL của migration đã Applied, đổi migration đã bàn giao, `db:reset`, `migrate reset` hoặc `db:seed` trên DB demo có dữ liệu. Tên migration tăng dần là thứ tự cài mới; DB legacy đã có Pet Profile có thể nhận quotation sau đó, giữ nguyên lịch sử applied.

**Trạng thái local đã xác minh ở lượt bổ sung:** `petbacker` và `petbacker_test` ban đầu thiếu quotation_versions, còn init/Pet Profile đã Applied. Sau backup, chỉ áp `20261218000000_quotation_versions`; hiện đủ ba migration, checksum khớp, 27 bảng mỗi DB giữ nguyên dữ liệu cột cũ. Không reset/reseed hoặc thao tác Render. [Evidence trước/sau và metadata backup](evidence/w1-live-final/local-migration-update.json). Không chạy migrate lại chỉ vì đọc runbook này.

### Chỉ dành cho clone và DB mới trống

Windows PowerShell dùng `.cmd` để tránh execution-policy của npm.ps1:

```powershell
npm.cmd ci
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run build
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
```

Seed chỉ chạy với DB local/test riêng được xác nhận là mới hoặc disposable. Bộ migrations: `20261216000000_init` → `20261218000000_quotation_versions` → `20261218010000_pet_profile`. Không đổi tên/nội dung để “sắp lại”, không tạo migration trùng. Dùng CLI Prisma đã cài theo lockfile để kiểm tra applied list như hướng dẫn trên; không dùng migrate reset trên demo/DB dùng chung.

Với DB đã có dữ liệu: dừng process ghi liên quan, dùng pg_dump custom qua connection profile riêng, giữ backup **ngoài repo**, kiểm tra `pg_restore --list`, phục hồi vào DB trống khác rồi thử deploy migration. Đợt này đã thử trên bản sao có Pet Profile applied trước quotation; deploy chỉ áp migration thiếu, giữ 27 bảng dữ liệu cũ. Không seed lại bản sao cần đối chiếu lịch sử; không ghi đè DB cần giữ. Rollback an toàn bằng restore sang một DB trống khác và xác minh trước chuyển ứng dụng, không sửa migration đã áp dụng.

## 5. E2E chỉ trên DB test

Kiểm tra tên/host trước khi chạy; command không in URL/password:

```powershell
node -r dotenv/config -e "const u=new URL(process.env.TEST_DATABASE_URL); if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||!u.pathname.endsWith('_test')) throw Error('Use an isolated loopback _test DB'); console.log('Test DB guard passed')"
npm.cmd run test:e2e
git diff --check
```

Playwright chuẩn bị DB bằng migration deploy, truncate rồi seed **TEST_DATABASE_URL**, sau đó chạy production server port 3100. Không khởi chạy một server khác ở port này; không để app khác trỏ vào test DB trong suite. Dừng dev trước build trên Windows để tránh Prisma DLL lock. Với lỗi browser launch/hệ điều hành, lưu log và lý do, không sửa application/test để che lỗi; tách lượt thất bại với invocation chạy lại.

Baseline T17: 144 unit và 101 E2E trong invocation cuối; không bảo đảm main/base branch khác có cùng số. Các config W2 và test tích hợp thuộc gói T19/worktree riêng; không trộn kết quả hoặc coi 101+N là một lượt chạy.

## 6. Chạy app để reviewer xem

```powershell
npm.cmd run start
```

Hoặc `npm.cmd run dev` khi cần phát triển, với DATABASE_URL riêng đã migrate đầy đủ. Seed có Owner, Backer và dual-role accounts; xem email/role trong `prisma/seed.ts`, nhận `DEMO_PASSWORD` riêng. Không demo payment/refund/payout thật. Khi dùng DB clone từ demo, chỉ bản sao được phép thay đổi; user không đổi dữ liệu demo gốc để lấy screenshot.

## 7. Bằng chứng clean clone của đợt bàn giao

**Pass** tại `C:/Users/Windows/Documents/PetBacker-W1-clean-verify`, checkout code `4ccf4c8`, clone local không hardlink, không có node_modules/.next/.env ban đầu. DB mới `petbacker_w1_clean_clone_test`, env chỉ cấp cho child process. `npm ci`, migration, seed, build/typecheck/lint và 144 unit đều exit 0; ba migration đủ; 177 file runtime khớp; git status sạch, không tạo .env. Seed 9 user/11 listing/13 booking/14 payment. Home/API listings 200, bốn HCMC Pet Boarding, protected requests không có session trả 401. [Evidence](evidence/w1-final/clean-clone-validation.json). Không cộng thêm 101 E2E cho clean clone vì không chạy invocation E2E ở clone này.

Npm install thành công nhưng audit trả **4 High package entries từ hai advisory** qua Prisma/config/deepmerge-ts/effect; xem handoff và [dependency audit](evidence/w1-final/dependency-audit.json). Chưa xác minh exploit path của app; không gọi đây là security acceptance. Không chạy audit fix/force upgrade hoặc approve install scripts. Việt/Phong đánh giá dependency trước chốt deployment; agent giữ package/lockfile/security config nguyên trạng.
