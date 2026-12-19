## Mandatory UI/UX Requirements

Bổ sung yêu cầu bắt buộc về UI/UX cho toàn bộ task W1 trong taskdecomposition.md:

1. Lấy giao diện hiện tại do Việt xây dựng làm chuẩn thiết kế duy nhất:
   - https://petbacker-academic-clone.vercel.app
   - Source code gốc trên nhánh main của repository.

2. Đọc và phân tích các layout, CSS, design tokens, shared components và quy tắc thiết kế hiện có trước khi chỉnh sửa UI.

3. Tất cả màn hình chỉnh sửa hoặc bổ sung phải đồng bộ với giao diện của Việt về:
   - Màu sắc, font chữ, typography.
   - Button, input, dropdown, modal, card, badge và icon.
   - Border radius, shadow, spacing, padding.
   - Header, footer, navigation và bố cục.
   - Responsive layout.
   - Loading, empty, error và success states.

4. Ưu tiên tái sử dụng component và CSS hiện có. Không tự tạo design system mới, không đổi theme, không redesign website theo phong cách khác.

5. Nếu cần tạo màn hình hoặc component mới, phải thiết kế dựa trên các màn hình tương tự đã có trong source của Việt.

6. Không tự ý chỉnh sửa global CSS, shared layout hoặc shared components theo cách ảnh hưởng đến module của các thành viên khác. Nếu cần thay đổi, báo cáo trước.

7. Giữ nguyên những giao diện đang hoạt động tốt. Chỉ chỉnh sửa khi cần đáp ứng đặc tả nghiệp vụ, sửa lỗi hoặc đảm bảo tính nhất quán.

8. Kiểm tra lại những task đã thực hiện để đảm bảo không có thay đổi UI lệch khỏi thiết kế gốc. Chỉ sửa những điểm chưa đồng bộ, không làm lại toàn bộ.

Hãy bổ sung các yêu cầu trên vào taskdecomposition.md dưới mục Mandatory UI/UX Requirements và áp dụng cho toàn bộ task còn lại. Giữ nguyên phạm vi 10 UC, phân công W1 và tiến độ đã thực hiện.

Tiếp tục công việc hiện tại, không reset branch, không xóa những thay đổi hợp lệ đã thực hiện.
# PetBacker Academic Prototype — W1 của Tô Huyền Châu

**Mục tiêu** — Chủ nuôi tìm được dịch vụ, chuẩn bị và gửi yêu cầu, so sánh đúng báo giá rồi chuyển sang Book It hoặc hủy yêu cầu khi còn đủ điều kiện. Dữ liệu phải nhất quán từ giao diện đến API và PostgreSQL.

| Thông tin | Giá trị |
|---|---|
| Phạm vi code | W1 · C1–C3 · S3-06–07 · 10 UC bắt buộc |
| Nhánh | `web/chau-owner` · Nguyên review W1 |
| Tài liệu | [Đặc tả web, mục W1, W5 và 1–8](https://docs.google.com/document/d/10KjgK_QvYNBMEyUKdMRaN_R3z9DB68Z_bdeuy1zsIIc/edit?tab=t.9bktjppxsslc) · [Stage 3](https://docs.google.com/document/d/10KjgK_QvYNBMEyUKdMRaN_R3z9DB68Z_bdeuy1zsIIc/edit?tab=t.nf48jukhzkta) |
| Mã nguồn và demo | [GitHub](https://github.com/Vitchann/PetBacker-academic-clone) · [Vercel](https://petbacker-academic-clone.vercel.app) |
| Mốc đối chiếu | Đặc tả rà ngày 18/12/2026, repo từng kiểm tra ở `6d2b24c`. Ghi lại HEAD thực tế trước khi làm. |

## 1. Cách dùng trong VS Code hoặc Codex

Nếu dùng Codex, mở thư mục gốc repo rồi giao từng nhóm task bằng đoạn sau.

> Đọc AGENTS.md, README, docs/API.md, taskdecomposition.md và code liên quan. Chỉ thực hiện W1 của Châu. Bắt đầu T00–T01, sau đó làm các task chưa hoàn thành theo thứ tự phụ thuộc. Với từng task, chạy thử hành vi hiện tại, giữ phần đúng, sửa phần lệch, bổ sung test và ghi bằng chứng. Nếu chỉ thiếu hợp đồng dữ liệu từ nhóm khác, ghi Blocked cho đúng nhánh kiểm thử rồi tiếp tục phần độc lập. Không tự chỉnh module ngoài W1, reset DB dùng chung, push, merge hoặc deploy. Cuối mỗi nhóm báo file đã đổi, test đã chạy, lỗi còn lại và đề xuất commit. Chỉ đánh dấu xong khi có bằng chứng.

- [x] **Đợt 1** · T00–T05 đã được nghiệm thu; W07 được mở lại theo bàn giao chính thức, kết quả đợt bổ sung ghi cuối file.
- [x] **Đợt 2** · T06–T08 Pass local sau tích hợp migration Pet Phong `156d5c6`; đã gỡ toàn bộ Blocked Pet, giữ commit hiện có. Kết quả kiểm thử mới nhất ở cuối file. W07/W14 Hidden tiếp tục Pass.
- [x] **Đợt 3** · T09–T13 đã nghiệm thu: 136/136 unit, 78/78 E2E Pass; giữ baseline `f91f36a`.
- [x] **Đợt 4** · T14–T16: Pass phạm vi W1 ngày 19/12/2026 sau tích hợp chọn lọc source Phong 27b769d, 144/144 unit và 101/101 E2E. QV/PAY/INT-01 của W1 đã gỡ bằng kiểm thử thật; chưa nghiệm thu toàn bộ W1–W4, chưa nhập W2 PR #1 vào W1. T17–T19 xem Đợt 5.
- [ ] **Đợt 5** · T17/T18 Done, **T19 Partial** cho LIVE-CONFIG-01 (Việt xác minh credential/seed live; Châu chỉ retest login/vai trò/logout khi có credential đúng), advisory review (Việt/Phong), đồng bộ UML/ERD/RTM/report Stage 3 (owner từng mô hình và nhóm), final group sign-off (Châu/nhóm). Deployment provenance Closed; LIVE-CONFIG-01 Open: ba login Fail 400, vai trò/logout Blocked. Các kết quả đã nghiệm thu giữ nguyên, không mở lại phát triển W1. [PR tài liệu #5](https://github.com/Vitchann/PetBacker-academic-clone/pull/5).

### Bảng truy vết cá nhân

| UC | FR | Việc Châu chịu trách nhiệm | Task | Ca thử |
|---|---|---|---|---|
| UC-01 | FR-01 | Explore và danh mục | T02 | W01 |
| UC-02 | FR-02 | Tìm kiếm, lọc, sắp xếp | T03 | W02–04 |
| UC-03 | FR-03 | Chi tiết dịch vụ, Contact Now | T04–05 | W05–07 |
| UC-04 | FR-19 | Hồ sơ và đánh giá công khai | T04 | W08 |
| UC-08 | FR-05 | Tạo, xem, sửa, xóa pet | T06–07 | W09–12 |
| UC-09 | FR-06 | Favorites | T08 | W13–14 |
| UC-10 | FR-07/08 | Chuẩn bị request | T09–11 | W15–20 |
| UC-11 | FR-09 | Gửi chung hoặc gửi đích | T12–13 | W21–24 |
| UC-12 | FR-24 | So sánh và chọn báo giá | T13–15 | W25–29 |
| UC-16 | FR-25 | Hủy request | T16 | W30–34 |

Các mã W là ca thử web đề xuất riêng cho W1. Giữ nguyên mã TC khảo sát trong RTM. Tên file, lệnh và dữ liệu mẫu bên dưới cần đối chiếu với nhánh đang làm. Dùng cấu trúc hiện có nếu repo đã đổi tên.

## 2. Chuẩn bị và xác định phần cần sửa

### T00 · Chạy bản gốc trên máy

- [ ] Nếu chưa có repo, chạy hai dòng sau trong CMD tại thư mục cha. Nếu đã clone, mở thẳng thư mục repo.

```bat
git clone https://github.com/Vitchann/PetBacker-academic-clone.git
cd PetBacker-academic-clone
```

- [ ] Kiểm tra trạng thái, nhánh và công cụ. README tại mốc rà soát dùng Node.js 20.9+, PostgreSQL 14+ và Chrome cho E2E.

```bat
git status --short --branch
git fetch origin
git branch -a
git log -1 --oneline
node --version
npm --version
npm run
```

- [ ] Giữ nguyên chỉnh sửa đang có. Nếu nhánh cá nhân đã tồn tại, dùng `git switch web/chau-owner`. Nếu chỉ có trên remote, dùng `git switch --track origin/web/chau-owner`. Nếu chưa có, tạo từ mốc nhóm đã thống nhất, ví dụ `git switch -c web/chau-owner origin/main` khi main đúng mốc. Ghi `git rev-parse HEAD` vào nhật ký.
- [ ] Đọc hướng dẫn repo. Với bản clone mới có lockfile đồng bộ, dùng `npm ci`. Chỉ chạy chuỗi dưới đây trên máy cá nhân khi chưa có cấu hình cần giữ. Theo README, `db:local` tạo PostgreSQL riêng cổng 55432 và ghi file .env. Nếu đã có .env, kiểm tra đích DB trước khi chạy migration hoặc seed. Không đưa giá trị bí mật vào log hay PR.

```bat
npm run db:local
npm run db:migrate
npm run db:seed
npm run dev
```

- [ ] Mở http://localhost:3000. Dùng tài khoản seed theo README và mật khẩu demo trong cấu hình local. Không thay dữ liệu thật trên Vercel. Ghi riêng lỗi môi trường nếu không kết nối được DB.

**Đạt khi** xác định được nhánh, commit, DB local, trang chủ tải được dữ liệu và tài khoản thử truy cập được màn hình Owner.

### T01 · Đọc code trước khi sửa

- [ ] Tìm route trong `src/app`, component trong `src/frontend`, API trong `src/app/api`, validation và service trong `src/backend`. Đọc `src/backend/services/requests.ts`, `src/shared/state.ts`, `prisma/schema.prisma`, `tests/unit`, `tests/e2e`. Tra cứu theo tên hàm nếu đường dẫn thay đổi.
- [ ] Theo một thao tác từ nút bấm → payload → API → service → dữ liệu trả về → UI sau reload. Ghi đường dẫn thật, điều kiện quyền và trạng thái lỗi cho từng UC. Không tạo endpoint thứ hai nếu API sẵn có đã đủ.
- [ ] Dùng W01–W34 bên dưới để phân loại từng hành vi thành **giữ**, **sửa**, **bổ sung** hoặc **bị chặn**. Với lỗi, lưu bước tái hiện trước khi chỉnh. Với chức năng đã đạt, chỉ thêm test còn thiếu.
- [ ] Chuẩn bị O1 là Owner có hai pet, O2 là Owner khác, B1 và B2 là hai Backer có listing phù hợp cùng khu vực, X là tài khoản ngoài cuộc. Có thể tận dụng owner@petcare.test, backer@petcare.test, both@petcare.test sau khi xác nhận vai trò. Bổ sung dữ liệu giả trong DB test nếu thiếu. Cần một listing hoạt động, một listing ẩn, một pet có lịch sử và một pet chưa dùng.

**Đầu ra** — Bảng 10 UC có hiện trạng, file liên quan, ca thử, hành động và phụ thuộc. Không lấy số test cũ trong README làm kết quả lần này.

## 3. C1 — Khám phá và xem dịch vụ

### T02 · Trang chủ và danh mục · UC-01

- [ ] Kiểm tra `/` lấy đúng danh mục khả dụng. Mỗi thẻ và lựa chọn trên form phải mở `/services` với đúng dịch vụ, kể cả tên có khoảng trắng.
- [ ] So sánh lựa chọn trên trang chủ và bộ lọc bên kết quả. Giữ location và pet type khi người dùng đã nhập. Có trạng thái đang tải, không có dữ liệu và thử lại khi lỗi.
- [ ] Kiểm tra khách chưa đăng nhập vẫn xem được trang công khai.

**Đạt khi** chọn danh mục hoặc tìm từ form cho ra kết quả đúng điều kiện và URL có thể mở lại.

### T03 · Kết quả tìm kiếm · UC-02

- [ ] Kiểm tra category, location, species, khoảng cân nặng và thứ tự đánh giá hoặc giá tăng/giảm theo lựa chọn hiện có. Đối chiếu với chính sách của từng listing, tránh lấy cân nặng cho phép của loài khác.
- [ ] Đồng bộ form, URL và dữ liệu hiển thị. Thử Back, Forward, reload và mở URL ở cửa sổ mới. Giữ bộ lọc khi quay từ chi tiết, kể cả khi dùng nút quay lại của ứng dụng.
- [ ] Loại listing không còn công khai. Xử lý kết quả rỗng bằng thông báo và Clear filters. Phân biệt lỗi tải với kết quả rỗng. Kiểm tra kết quả cũ không ghi đè truy vấn mới khi đổi bộ lọc nhanh.
- [ ] So sánh giá dạng số theo lựa chọn hiện có, hiển thị đúng tiền tệ và đơn vị. Không gắn cứng số kết quả. Mốc cũ có 4 dịch vụ Pet Boarding ở Ho Chi Minh City.

**Đạt khi** W02–04 chạy được với dữ liệu seed hiện tại, truy vấn và bộ lọc luôn khớp nhau.

### T04 · Listing và hồ sơ Backer · UC-03, UC-04

- [ ] Tại `/services/[id]`, đối chiếu tên, ảnh và ảnh dự phòng, mô tả, khu vực công khai, bảng giá, đơn vị, phụ phí, loài, cân nặng, sức chứa và điều kiện chăm sóc. Giá chính phải nhất quán với thẻ tìm kiếm.
- [ ] Tại `/backers/[id]`, kiểm tra đúng người cung cấp. Đối chiếu số sao, số lượt và nội dung review theo đúng phạm vi listing hoặc Backer. Trường hợp chưa có đánh giá hiển thị rõ. Không dùng review giả trong component.
- [ ] Kiểm tra listing ẩn hoặc ID không tồn tại qua URL cũ. Không lộ địa chỉ riêng, thông tin liên hệ riêng hay dữ liệu booking. Gắn component Share của Phong và kiểm tra link mở đúng listing công khai.
- [ ] Sau khi có review Owner → Backer hợp lệ từ W2, kiểm tra reload trên cả hai trang. Không tính trùng một review.

**Đạt khi** dữ liệu có thể đối chiếu với nguồn lưu, trang công khai không lộ thông tin riêng và không cho tạo request mới từ listing đã đóng.

### T05 · Contact Now qua đăng nhập · UC-03 → UC-10

- [ ] Bấm Contact Now từ listing A khi đã đăng nhập. Kiểm tra `/requests/new?listing=…` giữ đúng listing, dịch vụ và Backer.
- [ ] Lặp lại khi là khách. Kiểm tra đường dẫn quay về trong `next` qua login và đường dẫn đăng ký nếu có. Sau xác thực phải trở về đúng A. Nếu lỗi nằm ở cơ chế auth chung, gửi Việt URL tái hiện đã loại dữ liệu riêng.
- [ ] Thử A bị ẩn trước khi quay lại. Dừng luồng gửi đích, giải thích và cho chọn lại. Không tự đổi sang gửi chung.

**Contract thay thế AUD-02/W07 — Phong bàn giao mục 2:** chỉ Listed được nhận yêu cầu đích mới. Hidden vẫn mở link cũ, không Contact Now; `/requests/new?listing=…` và mở nháp kiểm tra sau đăng nhập, hiện “This listing is not accepting new requests.” và Find another Backer. Preview chủ listing luôn chỉ xem. Backend chặn POST target, PATCH đích đã lưu và Submit bằng 422 RULE. Khóa request hiện có rồi listing, đọc lại trạng thái trong cùng transaction trước ghi; giữ Draft, không hội thoại, không chuyển general. Hidden vẫn nhận Jobs chung phù hợp; request đã Submitted trước Hide giữ đúng Backer. Không sửa Jobs của Phong.

**Đạt khi** bắt đầu từ listing A luôn giữ đúng A hoặc có thông báo rõ khi A không còn khả dụng.

## 4. C2 — Hồ sơ thú cưng và yêu thích

### T06 · Tạo, xem, sửa pet · UC-08 · FE-P02–05

- [ ] Kiểm tra `/pets`, `/pets/new`, `/pets/[id]`. Đối chiếu form, validation client/server, dữ liệu gửi đi, trường lưu và dữ liệu khi mở lại.
- [ ] So khớp ảnh, tên, loài, giới tính, giống, khoảng cân nặng và ngày sinh. Kiểm tra quy tắc yêu cầu ảnh theo form khảo sát. Cho phép bỏ qua phòng khám, sức khỏe và hành vi. Nếu schema thiếu trường, ghi tên trường, kiểu, nullability và lý do gửi Phong trước khi tích hợp.

**Contract chính thức mục 1 thay đề xuất cũ:** name trim 1–80 và species thuộc SPECIES bắt buộc; POST photos cần 1–6 ref hợp lệ thuộc Owner, legacy thiếu ảnh vẫn sửa được. Breed nullable ≤80; weightBand nullable thuộc WEIGHT_BANDS. Phong bổ sung `sex String? @db.VarChar(6)` (Male/Female/null, thiếu hiện Not specified), `birthdate DateTime? @db.Date` (ngày thật YYYY-MM-DD ≤hôm nay giờ Việt Nam, trả date-only), `clinic String? @db.VarChar(160)`, `health String? @db.Text` và `behavior String? @db.Text` (mỗi ghi chú ≤1.000). Text trim, trắng thành null; không bắt buộc ba trường bổ sung. PUT gửi đủ ảnh/dữ liệu; **5 field mới bỏ khóa giữ cũ, null xóa**. POST trả id, GET/PUT chỉ Owner, lỗi 400 VALIDATION cùng error.fields. Không đưa clinic/health/behavior vào petDto dùng chung Jobs/Booking; tách DTO Owner sau migration.

**Lịch sử kiểm tra phụ thuộc lần đầu 18/12/2026:** `origin/phong` = `27b769d71824a4080d62b22c1933a2dd0d7f8f9c`; khi đó chưa có migration Pet nên Blocked persistence/DTO/form/validation nghiệp vụ 5 field mới. Sau đó Phong bàn giao riêng `web/phong-pet-profile` tại `156d5c6`, đã tích hợp migration đúng nguồn, không tự tạo trùng; trạng thái mới ở cuối file và `docs/W1_PET_PROFILE_CONTRACT.md`.
- [ ] Kiểm tra tên rỗng, ngày sinh không hợp lệ, ảnh lỗi và dữ liệu ngoài lựa chọn cho phép. Dùng giới hạn upload có sẵn. Hiện lỗi cạnh trường, giữ dữ liệu hợp lệ, tránh tạo hai pet khi bấm lặp.
- [ ] Sửa tên và ảnh, lưu, tải lại danh sách, chi tiết và bước chọn pet trong request. Kiểm tra ngày sinh không lệch ngày do múi giờ.

**Đạt khi** O1 tạo và sửa được pet, mở lại vẫn đúng, bỏ qua trường tùy chọn vẫn lưu được.

### T07 · Quyền và xóa pet · UC-08 · BR-01

- [ ] API lấy chủ sở hữu từ phiên đăng nhập. Kiểm tra quyền đọc, sửa, xóa và dùng pet trong request tại backend. Dùng hai tài khoản test riêng để xác nhận O2 không thao tác được trên pet O1.
- [ ] Giữ chức năng xóa hiện có. Thử pet chưa dùng và pet đã gắn request hoặc booking. Với lịch sử đã có, dùng cơ chế bảo toàn tham chiếu của repo. Nếu chưa hỗ trợ, chặn thao tác phá lịch sử và báo rõ cho người dùng.
- [ ] Kiểm tra draft chứa pet vừa bị xóa hoặc không còn hợp lệ. Yêu cầu chọn lại trước Submit. Bỏ pet khỏi draft chỉ thay liên kết RequestPet.

**Đạt khi** không mất lịch sử, không tạo liên kết sai chủ và dữ liệu pet gốc còn nguyên khi chỉ bỏ khỏi draft.

### T08 · Favorites · UC-09

- [ ] Đồng bộ trạng thái Save ở listing và `/favorites`. Thử thêm, bỏ, reload, đăng xuất rồi đăng nhập lại. Danh sách luôn theo tài khoản.
- [ ] Kiểm tra cặp user/listing duy nhất khi bấm nhanh hoặc mở hai tab. Nếu server từ chối, khôi phục trạng thái đúng và cho thử lại.
- [ ] Với listing đã ẩn, dùng quy ước hiển thị hiện có hoặc báo không khả dụng, chặn Contact Now và cho bỏ lưu nếu vẫn còn trên danh sách.

**W14 theo mục 2 bàn giao:** Favorites cũ chứa Hidden vẫn hiển thị link xem, thông báo không nhận request mới và gỡ được. Chi tiết Hidden chỉ xem, không Contact/draft/PATCH đích/Submit; vẫn phân tách tài khoản, giữ idempotency và persistence đã Pass. Không loại Hidden khỏi Jobs chung.

**Đạt khi** một tài khoản chỉ có tối đa một bản ghi cho mỗi listing và tài khoản khác không bị ảnh hưởng.

## 5. C3 — Request, báo giá và hủy

### T09 · Khởi tạo request · UC-10

- [x] Đọc `createDraft`, `updateDraft`, `submitRequest`, `cancelRequest` và route gọi chúng. Xác định UI đang giữ draft ID ở đâu và cách khôi phục theo Owner.
- [x] Từ Make a request tạo luồng gửi chung. Từ Contact Now giữ đích từ T05. Không mang listing cũ sang request chung hoặc ghi đè nháp khác.
- [x] Cho phép nháp thiếu trường. Kiểm tra lại listing khi mở và khi Submit. Backend xác định quan hệ listing–Backer, không dựa riêng vào giá trị client gửi.

**Đạt khi** hai luồng có dữ liệu và người nhận độc lập, mở lại nháp đúng tài khoản.

**Kết quả local T09 (18/12/2026): Done — ac5b85d.** Draft chung/đích độc lập, scope Owner, category/recipient cố định phía server; key wizard theo luồng. Cho phép ngày nháp còn thiếu, PATCH một mốc ghép dữ liệu trong transaction (AUD-04). Focused unit 19/19, E2E 3/3, lint và production build Pass. Log `.local/w1-t09-t10/t09-*`. AUD-03 tiếp tục ở T10.

### T10 · Form và tự lưu · UC-10 · BR-02, BR-03

- [x] Với Pet Boarding, kiểm tra dịch vụ, ngày và giờ vào/ra, thời lượng, địa điểm, ít nhất một pet thuộc Owner, lựa chọn đưa đón Có/Không và ghi chú tùy chọn. Giữ quy tắc riêng của các dịch vụ khác.
- [x] Từ chối thời gian kết thúc không sau bắt đầu. Dùng cùng quy ước múi giờ và cách tính thời lượng của repo ở form, Summary và chi tiết. Phân biệt chưa chọn đưa đón với đã chọn Không.
- [x] Thử thêm pet thứ hai, bỏ một pet, tạo pet mới trong hành trình rồi quay lại. Không trùng pet. Với request đích, đối chiếu đúng loài, cân nặng và sức chứa của listing.
- [x] Tự lưu từng bước trên cùng draft. Hiển thị đang lưu, đã lưu hoặc lỗi. Đảm bảo phản hồi cũ không ghi đè dữ liệu mới và lần lưu nháp đến muộn không đưa Submitted về Draft.
- [x] Khi mất kết nối, giữ dữ liệu đang nhập và cho thử lưu lại. Ưu tiên cơ chế repo đang dùng. Không ghi thông tin riêng vào URL hoặc log.

**Đạt khi** sau khi báo đã lưu, reload lấy lại đúng bản mới nhất, kể cả nhiều pet và lựa chọn Không.

**Kết quả local T10 (18/12/2026): Done — 161e427; regression cuối Pass.** Autosave debounce 600 ms, lưu tuần tự cùng draft; Saved sau API xác nhận; lỗi giữ input và Retry; Save and exit chờ lưu (AUD-03). Cho phép xóa field nháp; Submit vẫn đủ validation. Multi-pet, thêm trong flow, pickup No, timezone/thời lượng và cảnh báo BR-03 đã kiểm thử. Reset wizard khi Make a request qua cache điều hướng, không tái dùng draft cũ. E2E tập trung cuối 9/9, unit toàn bộ 115/115, lint/build Pass; screenshot 390/768/1440 ở `.local/w1-t09-t10/screenshots`. T11–T19 chưa triển khai. Regression cuối T00–T10: 115/115 unit, 62/62 E2E (6,3 phút), lint/typecheck/build/diff-check Pass. Không Blocked. Báo cáo `docs/W1_T09_T10_RESULTS.md`; DB demo và migration Phong giữ nguyên, dev localhost:3000 đã khôi phục.

### T11 · Summary → Edit → Summary · UC-10 · FE-P10

- [x] Kiểm tra dữ liệu bắt buộc trước Summary và kiểm tra lại phía server khi Submit. Lỗi phải dẫn về trường cần sửa. Xem Summary vẫn là Draft.
- [x] Hiển thị dịch vụ, đích nếu có, thời gian, thời lượng, địa điểm, danh sách pet, ghi chú, đưa đón. Bấm Edit từng mục, lưu xong quay thẳng về Summary và giữ nguyên các mục khác.
- [x] Đổi ngày hoặc pet phải tính lại dữ liệu phụ thuộc. Chặn dùng bản cũ khi lưu chưa xong hoặc bị lỗi. Đối chiếu dữ liệu nhập, Summary, payload cuối và chi tiết sau Submit.

**Đạt khi** sửa một mục không buộc đi lại toàn bộ wizard, không phát sinh request thứ hai.

**Kết quả local T11 (18/12/2026): Done — 5b21e24; bổ sung bảo vệ hydration 184f939.** Kiểm tra mọi đường về Summary, định tuyến lỗi server đúng bước, làm mới pet đã archive, hiển thị service/recipient. Edit từng mục giữ cùng draft, dữ liệu Summary/DB/detail nhất quán, lỗi offline giữ input. Focused unit 20/20; E2E cuối 11/11 gồm regression autosave T10 và 390/768/1440; lint/build Pass. Bằng chứng `.local/w1-t11-t13/t11-*`, `screenshots/summary-edited-*`. Không đổi schema/module phối hợp.

### T12 · Submit đúng một lần · UC-11

- [x] Xác nhận quyền, trạng thái Draft, dữ liệu mới nhất và tính hợp lệ của pet, listing ở phía server. Chuyển Draft → Submitted một lần. Chỉ hiện thành công sau phản hồi xác nhận.
- [x] Vô hiệu hóa gửi trong lúc xử lý và chặn lặp tại backend bằng kiểm tra trạng thái nguyên tử hoặc cơ chế tương đương. Thử bấm đôi, gửi từ hai tab và thử lại sau khi mất phản hồi.
- [x] Gửi chung cho các Backer phù hợp theo quy tắc demo. Cùng B1, B2 mở Jobs kiểm tra và chủ động gửi hai báo giá. Gửi đích đến B1 thì B2 không được xem hoặc báo giá cho request đó.
- [x] Nếu dữ liệu thay đổi ở bước cuối, báo lỗi cụ thể và cho sửa. Không tự tạo báo giá, không tự đổi đích và không tạo booking khi Submit.

**Đạt khi** duy nhất một request được gửi, đúng người nhận, có thể mở lại sau reload. Nếu chưa có W3, ghi rõ riêng phần xác nhận Jobs đang bị chặn.

**Kết quả local T12 (18/12/2026): Done — 8767029.** Submit có guard đồng bộ, kiểm tra draft mới nhất và expectedReview dưới khóa transaction; stale trả 409 và bắt xem lại. Mất phản hồi xác minh GET cùng ID, nếu chưa rõ thì Check submission, không tạo request khác. Concurrent/repeat, hai tab, quyền Owner, Hidden và race GET/POST đều kiểm thử. B1 Linh/B2 Bao dùng hai phiên độc lập nhận general Jobs và gửi 2 quote thật qua API; targeted chỉ B1, B2 không xem/interest/quote. Focused E2E cuối 18/18, unit 20/20, lint/build Pass. Lượt trước timeout Summary 1440px đã lưu trace và chạy lại Pass, chưa kết luận nguyên nhân từ một lượt timeout. Không sửa W3, không Blocked; log `.local/w1-t11-t13/t12-*`.

### T13 · Danh sách và chi tiết · UC-11, UC-12, UC-16

- [x] Tại `/requests` và `/requests/[id]`, đối chiếu dữ liệu của Owner, đích, số báo giá, trạng thái và liên kết booking nếu có. Thử danh sách rỗng, tải lỗi và ID không thuộc tài khoản.
- [x] Dùng quy tắc trạng thái của repo. Không tự thêm enum cho nhãn hiển thị.

| Trạng thái lưu | Hiển thị và thao tác W1 |
|---|---|
| Draft | Tiếp tục chỉnh sửa, chưa nhận báo giá |
| Submitted chưa có quote | Open, cho hủy khi đủ điều kiện |
| Submitted có quote | Receiving quotes, so sánh, Book It theo điều kiện thanh toán |
| Hired | Liên kết booking, ngừng hủy request và chọn báo giá mới |
| Cancelled | Giữ lịch sử, chặn gửi lại, báo giá, liên hệ mới và Book It |

- [x] Phân biệt Backer quan tâm, gửi giá, Owner chọn, thanh toán thành công. Chỉ trạng thái thanh toán thành công hợp lệ mới dẫn đến Hired.

**Đạt khi** danh sách và chi tiết cùng thể hiện một trạng thái sau mỗi thay đổi và khi tải lại.

**Kết quả local T13 (18/12/2026): Done — 1d54663; regression toàn bộ cuối 136/136 unit, 78/78 E2E (6,6 phút), lint/typecheck/build/diff-check Pass.** List/detail giữ milestone request, booking hiển thị riêng; recipient, quote count, đường dẫn booking, lịch sử Cancelled đúng DB. Interest chưa tính quote; PendingPayment chưa Hired. Loading/error/retry riêng requests dùng retry API Next 16.5, kiểm tra lỗi SELECT thật trong DB test, không thay schema/dữ liệu. Focused unit 7/7, E2E cuối 3/3, lint/build Pass; ảnh list/detail 390/768/1440 tại `.local/w1-t11-t13/screenshots`. Không sửa Payment/Quotation, chỉ gọi API có sẵn để xác minh trạng thái.

**Bàn giao T11–T13:** Không Blocked, không cần thao tác thủ công bắt buộc. Đã sửa race nhập trước hydration và thêm teardown context test; giữ mọi assertion cũ. Các lượt lỗi/gián đoạn hệ thống/browser crash đều có log, lượt cuối 78/78 Pass không skip. Báo cáo `docs/W1_T11_T13_RESULTS.md`, bằng chứng `.local/w1-t11-t13/`. DB demo/migration Phong giữ nguyên; test chỉ dùng petbacker_test, dev localhost:3000 đã khôi phục. T14–T19 chưa triển khai.

### T14 · So sánh báo giá · UC-12 · BR-04

- [x] Chỉ lấy quote đã gửi cho đúng request. Không hiển thị bản nháp của Backer. Mỗi báo giá hiển thị bản hiện hành trong implementation hiện có, đúng Backer, listing, từng dòng, số lượng, đơn giá, tổng và tiền tệ từ server.
- [x] Liên kết hồ sơ/review, listing và hội thoại đúng Backer có sẵn, không tạo luồng chat riêng. Đã kiểm tra 0/1/2 quote và quyền Owner; điều hướng đi/quay lại tiếp tục kiểm tra trong T15.
- [x] Book It dẫn đến `/quotations/[id]/book?version={version}` với đúng quote và version từ server. Không dùng vị trí trong danh sách làm ID. Không thêm bước Select dư hoặc tự ghi Hired.
  - [x] Phần hiện có: link đúng quotation ID/Backer sau khi đảo thứ tự, không tạo booking hoặc ghi Hired khi chỉ mở checkout; đã kiểm thử T15.
  - [x] **QV-01 đã gỡ ngày 19/12:** tích hợp version thật từ Phong 27b769d; DTO lọc items theo q.version, giữ lineTotal server. Card hiện Quote vN và link dùng version từ server; checkout nhận query version. Không tạo version/fingerprint thay thế.

**Contract ghi nhận trước T14, đã tích hợp ngày 19/12:** getQuotations chỉ trả bản đã gửi, hiện id/version/items/total/currency cùng một phiên bản; v1 là bản đầu, PUT của Phong tăng version và giữ QuotationItem cũ. Trang book GET quotation có quotationId/version/items/total/currency/payments; link cũ phải báo thay đổi, tải bản mới và bỏ dấu đồng ý. Đợt W07/T06–T08 trước đó không sửa quotation/payment.

**Đạt khi** hai Backer có báo giá khác nhau, chọn B2 luôn mở đúng giá B2 kể cả sau khi danh sách đổi thứ tự.

**T14 — Partial, phần độc lập Pass ngày 18/12/2026:** Tách OwnerQuotationCard thuộc W1, giữ giao diện Việt; trạng thái Sent/Accepted và thời điểm gửi rõ ràng, từng dòng/total/currency lấy từ server, dùng money helpers hiện có. Không sửa quotation editor/money/schema. Focused E2E T14 + regression T13 **4/4 Pass**, unit baseline **136/136 Pass**, build/typecheck/lint/diff-check Pass; ảnh 390/768/1440 ở `.local/w1-t14-t16/screenshots`. Lượt lint đầu bắt helper local `.cjs`; đã chuyển helper sang `.cjs.txt` (không sửa rule/config), lint chạy lại Pass. **Blocked riêng:** version thật trong DTO/link `?version=...`, dữ liệu items theo version và xác minh giá/version qua checkout cần implementation Phong/Việt. Link theo quotation ID hiện có được giữ, không gán version giả; T14 chưa Done toàn bộ. T15/T16 chưa hoàn tất ở commit T14.

**T14 — Pass ngày 19/12/2026, thay thế trạng thái Partial 18/12 ở trên:** Ghép dependency có chọn lọc tại `3c179b1`, bảo toàn Pet Profile/W1. Quote hiện đúng current version/items/tổng/currency/Backer, loại Draft; link ID + query version thật. Tái chạy bốn E2E Owner quotation Pass trên bản ghép, có 0/1/2 quote, USD/VND, đảo thứ tự, quay lại profile/chat, không tạo booking khi mở checkout. Ca W27 kiểm tra DB giữ items v1/v2, chỉ hiện v2 và không cộng dòng cũ Pass. 144/144 unit, build/typecheck/lint Pass. Bằng chứng và migration: `docs/W1_QUOTATION_INTEGRATION_RESULTS.md`; regression toàn bộ chốt riêng sau T16.

### T15 · Báo giá thay đổi trước Hired · UC-12 · BR-05, BR-06

- [x] Đã tích hợp chọn lọc Phong `27b769d` tại `3c179b1`, gồm migration `20261218000000_quotation_versions` và checkout/payment snapshot. Theo thông tin bàn giao mới, Việt xác nhận contract phù hợp. Backer sửa Sent khi Submitted kể cả PendingPayment/Payment.Pending, chặn Hired/Cancelled; đã kiểm thử trên bản ghép W1.
- [x] Hiển thị trọn quote live mới khi quay lại/tải lại/Refresh quotes trong implementation chưa có version; Book It chỉ điều hướng, không gửi số tiền do trình duyệt tự quyết định.
- [x] **QV-02 đã gỡ ngày 19/12:** W27 thay 2×150k thành 3×100k cùng tổng vẫn 409 trước khi tạo Payment/Booking; Review latest charges tải v2 và bỏ consent. Link query cũ cũng hiện cảnh báo và yêu cầu đồng ý mới.
- [x] Kiểm tra ví dụ 150.000 → 180.000 VND bằng hai phiên Owner/Backer độc lập và DB thật: Pending chặn lượt mới trên toàn request kể cả Backer khác; success giữ 150k/version/items/currency cũ; failure giữ Failed 150k và thử 180k sau xem/đồng ý bản mới. Đây là nghiệm thu phạm vi W1 trên source bàn giao, chưa phải nghiệm thu đầy đủ W1–W4.
  - [x] Pending không đổi quote: kiểm tra guard hiện có, chặn cancel 422, đối soát Failed rồi xét hủy lại / Succeeded dẫn booking và chặn UC16.
  - [x] **PAY-01/PAY-02 đã gỡ ngày 19/12:** source bàn giao cho edit append version/history; Payment/Booking giữ snapshot. Cùng attemptKey trả lại đúng attempt, đổi version với key cũ 409, mất response sau commit gửi lại cùng key chỉ một Payment; failed rồi trả phiên bản mới dùng key mới.
- [x] Gap khóa quote ngay sau khi booking tham chiếu của implementation cũ đã được thay bằng hunk revision chính thức Phong; không tự dựng version hoặc sửa engine ngoài source bàn giao.

**Contract payment snapshot, đã tích hợp và kiểm thử ngày 19/12:** POST /api/quotations/{id}/pay nhận expectedVersion và expectedAmount (chuỗi hai số lẻ), attemptKey, method, outcome, agreeTerms. Lệch version **hoặc** amount trả 409 CONFLICT, không Payment, kể cả hai version cùng tổng. Currency lấy server. Retry do mất kết nối giữ attemptKey; dùng key cho version khác trả 409; chỉ tạo key mới khi Owner chủ động thử lượt mới sau Failed. Booking giữ quotation_id/quotation_version/lịch/agreed_amount/currency; từng Payment giữ riêng quotation_id/quotation_version/amount/currency/attempt_key, không ghi đè lượt cũ. Response paymentId/paymentStatus/bookingId/bookingStatus/requestStatus; chỉ báo thành công sau server xác nhận.

**Regression T15:** Đã chạy hai ca bàn giao BR-05 và ca W1 độc lập: v1=2×150.000 và v2=3×100.000 VND cùng 300.000 vẫn chặn trả v1; v2 Pending rồi sửa v3=4×120.000: v2 Succeeded giữ 3×100.000, reconcile lặp không nhân đôi. Nhánh failure/retry kiểm thử snapshot 300k→260k (bàn giao) và 150k→180k (W1), khóa mới chỉ sau xem/xác nhận bản hiện hành. Không tuyên bố đã chạy tổ hợp failure 300k→480k riêng.

**Đạt khi** Owner luôn biết mình chọn phiên bản nào, không tự xác nhận giá mới và không thể tạo lần trả thứ hai khi kết quả cũ còn chờ.

**T15 — Partial, phần độc lập Pass ngày 18/12/2026:** RequestRefresh tải lại dữ liệu khi quay về trang, tab hiển thị lại hoặc bấm Refresh quotes. Kiểm thử hai Backer thật: chỉnh quote khiến đổi thứ tự, chọn B2 vẫn vào đúng ID/Backer/giá, không tạo booking/đổi Hired; từ profile/chat quay về thấy đầy đủ items/total mới của cùng quote. Accepted chỉ sau payment success hiện có. Focused T14/T15 **4/4 E2E Pass**, unit **136/136**, build/typecheck/lint Pass. Đã sửa một dấu ngoặc thừa trong test mới sau build đầu báo lỗi cú pháp; giữ log trước/sau. **Blocked:** link/version từ server, bắt xem lại quote đổi version (kể cả cùng tổng), edit trước Hired khi đã có PendingPayment/Failed attempt, giá 150k→180k trong lúc pending, snapshot Booking/Payment và attemptKey theo version. Không sửa checkout/payment/jobs/schema; không tạo payment/quotation contract tạm. T15 chưa Done toàn bộ; T16 chưa hoàn tất ở commit này.

**T15 — Pass ngày 19/12/2026, thay thế trạng thái Partial 18/12 ở trên:** Hai ca BR-05 bàn giao và bốn ca W1 độc lập (W27, pending success/failure 150k→180k, mất response) đã Pass. Đọc DB xác nhận snapshot, hai version items được giữ, một booking/request và một Succeeded. Build/typecheck/lint và 144/144 unit Pass; không sửa engine payment, cả ba file booking/checkout/book-page khớp source bàn giao. Regression và W32 race bổ sung chốt ở T16. Báo cáo `docs/W1_QUOTATION_INTEGRATION_RESULTS.md`.

### T16 · Hủy yêu cầu · UC-16 · BR-08

- [x] Chỉ cho Owner hủy request Submitted còn đủ điều kiện. Confirmation có mã request/loại dịch vụ, Keep không ghi. POST lỗi phải đọc lại trạng thái, chưa rõ thì chỉ Check request status trước khi cho retry.
- [x] Quyền/state/payment Pending/Succeeded được đọc dưới request lock cùng transaction. Consume API booking/reconcile hiện có: pending khóa hủy, Failed kiểm tra lại, Succeeded dẫn View booking; không tự triển khai payment hoặc thêm contract.
- [x] Giữ lịch sử, cập nhật list/detail; khóa duplicate UI đồng bộ, repeat/concurrent API một effect. Kiểm tra API quote/interest/chat/edit/submit/pay sau cancel và race với quote/payment trên implementation hiện có; không sửa W2/W3/W4.
- [x] UC16 từ chối paid/Hired và giữ View booking để dùng UC17 hiện có; không refund hoặc reopen Hired.
- [x] **INT-01 implementation W1 đã gỡ ngày 19/12:** source revision/payment snapshot bàn giao đã tích hợp và kiểm thử quote đổi trong lúc Pending; success giữ version/items/amount/currency đã trả, Failed cho xét hủy lại. Ba ca mới owner-version-cancellation.spec.ts Pass, gồm cancel concurrent và race với cả hai kết quả reconcile. Chưa đồng nhất kết quả này với nghiệm thu toàn bộ W1–W4; PR Nguyên vẫn chờ xác nhận retest F01–F03 và không được nhập.

**Contract mục 4 T16, đã tích hợp source bàn giao ngày 19/12:** khi Payment.Pending khóa trả tiếp trên toàn request dù đổi Backer; chặn hủy/retry 422 RULE, hiện số tiền chờ. POST /api/payments/{paymentId}/reconcile nhận outcome success/failure. Success kiểm tra booking/quote/version/amount/currency trong cùng transaction rồi Payment.Succeeded, Booking.Confirmed, ServiceRequest.Hired, Quotation.Accepted theo bản đã trả; mỗi request một booking, tối đa một Payment Succeeded. Failure giữ Failed và Submitted, tái sử dụng booking chờ, xác nhận quote hiện hành trước tạo Payment mới. Ba file engine/checkout/book-page lấy nguyên bản Phong 27b769d theo contract Việt xác nhận phù hợp; commit Việt b1d82b3 riêng chỉ sửa auth. Chưa nghiệm thu toàn bộ W1–W4.

**Đạt khi** server không chấp nhận hành động mới trên request đã hủy và không xuất hiện đồng thời request Cancelled với booking đã thanh toán thành công.

**T16 — Partial, phần độc lập Pass ngày 18/12/2026:** Confirmation có RQ/loại dịch vụ, synchronous ref chống double click; API giữ request lock/transaction và kiểm tra Pending/Succeeded. Sau lỗi/mất response, GET xác minh trước retry; unknown chỉ Check request status, Cancelled đồng bộ UI, Hired dẫn booking. Pending đọc amount/currency và checkout link từ DTO booking sẵn có, không tạo payment contract. Đã kiểm thử 10 ca T16 gồm sai quyền/state, Keep/history, repeat/concurrent/two-tab, lỗi mạng trước/sau commit, pending xuất hiện muộn, đối soát Failed/Succeeded không đổi quote, race quote/payment và paid-data fault fixture. **Full regression cuối 136/136 unit, 92/92 E2E Pass (6,4 phút), 0 Fail/skip; đủ 78 E2E baseline + 14 ca mới.** Build/typecheck/lint/diff-check Pass. Lượt focused đầu 14/14; lượt mở rộng có lỗi kỳ vọng 404/409 trong test mới, một regression đã nạp test cũ 91/92; đã giữ log và chạy lại toàn bộ bản test chốt Pass. Không sửa W2/W3/W4 hoặc bỏ assertion. DB demo và DB test cũ khớp 28 bảng/DB trước–sau; chỉ ghi `petbacker_w1_t14_t16_test`. **Blocked INT-01** vẫn giữ đúng phần version/snapshot khi đổi quote trong lúc pending; T16 không Done toàn bộ. Báo cáo `docs/W1_T14_T16_RESULTS.md`; bằng chứng `.local/w1-t14-t16/`.

**T16 — Pass ngày 19/12/2026, thay thế trạng thái Partial 18/12 ở trên:** Giữ nguyên cancellation W1 đã làm, tích hợp dependency version/payment chính thức và kiểm thử ba ca mới về Failed/cancel concurrent và cancel đua reconcile success/failure sau đổi quote. Full regression chốt **144/144 unit, 101/101 E2E Pass, 0 Fail/skip**, gồm đủ 78 baseline và 14 ca độc lập trước đó, thêm hai ca Phong và bảy ca W1 version/cancel. Build/lint/typecheck và range `git diff --check` Pass. Một assertion T13 href cũ được cập nhật đúng server version ở `b98fdbb`, giữ các kiểm tra còn lại và chạy lại toàn suite; source app không đổi. Dữ liệu 28 bảng/DB demo và test cũ khớp count/digest; 27 bảng dữ liệu upgrade giữ nội dung cũ, migration Pet Profile nguyên bản. Audit DB test: 0 Cancelled+Succeeded, 0 duplicate Booking, 0 duplicate Succeeded, 0 snapshot lệch. 177 file runtime/config/test khớp snapshot full regression. Báo cáo `docs/W1_QUOTATION_INTEGRATION_RESULTS.md`; bằng chứng `.local/w1-qv-integration/`. **Không còn AC Blocked trong T14–T16 phạm vi W1 đã kiểm chứng; nghiệm thu toàn bộ W1–W4 vẫn chưa thực hiện, W2 chờ retest F01–F03. Dừng sau T16.**

## 6. Điểm phối hợp và giới hạn sửa code

| Khi làm | Châu cần nhận hoặc xác nhận | Châu bàn giao |
|---|---|---|
| T03–05, T08 với Phong | Listing công khai/ẩn, giá chính, pet policy, nút Share | URL, ID mẫu và kết quả hiển thị từng trạng thái |
| T05 với Việt | Cách giữ next sau login/register, phiên hết hạn | Bước tái hiện và URL quay về đúng listing |
| T06–12 với Phong | Schema Pet, RequestPet, dữ liệu seed và tiêu chí nhận Jobs | Trường thiếu nếu có, hai request thử và người nhận dự kiến |
| T04, T14, T16 với Nguyên | Review công khai, liên kết hội thoại, quyền liên hệ sau hủy | ID request, Backer đúng và kết quả kiểm tra trước/sau hủy |
| T14–16 với Phong và Việt | Phiên bản báo giá, checkout, pending, kết quả đối soát | Ảnh giá cũ/mới, trạng thái Owner và bước tái hiện nếu sai |

Châu sửa UI, API, xử lý nghiệp vụ và test thuộc W1. Tra cứu các module dùng chung để dùng đúng hợp đồng. Phối hợp trước khi đổi schema, migration, seed chung, matching, money, auth, state, checkout, booking hay chat. Không tự triển khai các UC của người khác. Không mở rộng sang reminder, chia sẻ pet, admin, video, tiền thật hoặc sơ đồ và báo cáo trong đợt code này.

## 7. T17 · Kiểm thử W1

Dùng dữ liệu giả local, ngày giờ tương đối và context Owner/Backer độc lập. **T17 Done ngày 19/12/2026:** W01–W34 được đối chiếu đầy đủ với test source và kết quả mới, xem `docs/W1_FINAL_TEST_MATRIX.md`. 144/144 unit, 101/101 E2E invocation cuối Pass (6,5 phút), không skip; build/typecheck/lint/diff-check Pass. Lượt đầu 100/101 có Chrome launch đóng trước W06 vào ứng dụng, giữ log và chạy lại toàn bộ cùng source/config; không sửa assertion hoặc retry. 177 file runtime/config/test khớp hash. Các dòng dưới là acceptance catalogue gốc, không phải 34 execution bổ sung để cộng với E2E.

| ID | Thao tác | Kết quả mong đợi |
|---|---|---|
| W01 | Guest chọn Pet Boarding rồi chọn dịch vụ khác | Danh mục và kết quả đổi đúng, không bắt login |
| W02 | Chọn thành phố, loài, cân nặng, đổi sort giá hai chiều | Mọi listing thỏa bộ lọc, thứ tự giá đúng |
| W03 | Mở chi tiết rồi Back, reload và mở lại URL | Điều kiện và lựa chọn sort được giữ |
| W04 | Tìm nơi không có dữ liệu, Clear filters, thử lỗi tải | Phân biệt rỗng với lỗi, có đường phục hồi |
| W05 | So thẻ kết quả với listing và mở Share | Giá, đơn vị, chính sách, ảnh và link khớp |
| W06 | Guest Contact Now → login, thử lại khi đã login | Cả hai về đúng listing đích |
| W07 | Ẩn listing trước khi tiếp tục từ URL cũ | Không gửi được, không tự chuyển sang gửi chung |
| W08 | Xem Backer chưa có review rồi kiểm tra sau một review hợp lệ | Đúng người và số đánh giá, không lặp |
| W09 | Tạo pet đủ trường cơ bản, bỏ qua ba nhóm tùy chọn | Lưu được và tải lại đúng |
| W10 | Nhập sai dữ liệu, sửa lại, đổi ảnh và tên | Báo đúng lỗi, lưu xong danh sách và form chọn pet đồng bộ |
| W11 | O2 thử đọc, sửa, xóa hoặc chọn pet O1 trong môi trường test | Backend từ chối, dữ liệu gốc giữ nguyên |
| W12 | Xóa pet chưa dùng và thử xóa pet có lịch sử | Không mất lịch sử, không gửi được nháp có pet không hợp lệ |
| W13 | Save hai lần ở hai tab, reload, bỏ lưu | Chỉ một bản ghi, bỏ lưu đồng bộ |
| W14 | Đổi tài khoản rồi ẩn listing đã lưu | Không lẫn favorites, không đặt từ listing ẩn |
| W15 | Tạo nháp chung và nháp đích rồi mở lại từng nháp | Không lẫn đích hay ghi đè dữ liệu |
| W16 | Chọn hai pet rồi bỏ một pet | Summary đúng, hồ sơ pet vẫn còn |
| W17 | Thử thiếu nơi, pet, pickup, thời gian đảo ngược, sau đó chọn Không và bỏ ghi chú | Chặn dữ liệu sai, chấp nhận Không và ghi chú trống |
| W18 | Đổi liên tiếp nhiều trường, chờ đã lưu rồi reload | Phiên bản cuối được giữ |
| W19 | Giả lập lỗi lưu local, khôi phục kết nối và thử lại | Không hiện thành công giả, dữ liệu nhập còn nguyên |
| W20 | Summary → Edit lần lượt ngày, pet, nơi, pickup | Về thẳng Summary, thời lượng đúng, chưa Submit |
| W21 | Submit chung, B1 và B2 cùng đủ điều kiện mở Jobs | Cả hai thấy cùng request, chưa tự có báo giá |
| W22 | Gửi đích B1, dùng B2 kiểm tra | Chỉ B1 nhận trong hai Backer thử |
| W23 | Submit nhanh hai lần, thử lại sau mất phản hồi | Duy nhất một request Submitted, không quay về Draft |
| W24 | O2 mở, sửa, Submit hoặc hủy request O1 | Bị từ chối, O1 vẫn thấy dữ liệu cũ |
| W25 | B1 quan tâm, sau đó B1 và B2 lần lượt gửi giá | Số báo giá chuyển 0 → 1 → 2, đúng từng dòng và tổng |
| W26 | Chọn B2 sau khi đổi thứ tự danh sách | Book It đúng quote B2, request chưa Hired |
| W27 | B2 sửa giá trước khi trả, O1 đang mở bản cũ | Hiện thay đổi và yêu cầu xem lại |
| W28 | Lượt cũ pending, giá đổi rồi lượt cũ thành công | Không trả lặp, giữ giá đã xác nhận, Hired |
| W29 | Lượt cũ thất bại, O1 xem giá mới rồi thử lại | Giá cũ được bảo toàn, lượt mới dùng giá vừa xem |
| W30 | O1 quay lại từ xác nhận hủy rồi hủy thật | Lần đầu giữ nguyên, lần sau Cancelled và còn lịch sử |
| W31 | Từ tab cũ thử báo giá, liên hệ mới, Book It sau hủy | Các hành động mới bị chặn cả phía server |
| W32 | Hủy khi payment pending, thử hai kết quả đối soát | Thành công chuyển booking, thất bại xét lại điều kiện hủy |
| W33 | Thử UC-16 với request đã Hired | Không hủy được qua W1, lịch sử còn nguyên |
| W34 | Hủy lặp và thử gửi quote đồng thời với hủy | Trạng thái cuối nhất quán, không nhận giá mới sau thời điểm hủy |

### Kiểm tra kỹ thuật và giao diện

- [x] Unit/filter/draft/validation/quyền/state và API/DB guards đã có đủ test; tái chạy 144/144, không thêm test trùng implementation để tăng số lượng. W01–W34 mapping trong `docs/W1_FINAL_TEST_MATRIX.md`.
- [x] Layout/flow 360/390/768/1440 Pass, ảnh/console/overflow được kiểm tra; 18 screenshot sạch/caption English ở `docs/evidence/w1-final/screenshots`, đã xem trực quan. Label dùng trong thao tác thật, quan sát keyboard focus; không coi là chứng nhận screen reader/thiết bị thật.
- [x] Date/price/unit và date-only/timezone, VND/USD được kiểm tra; ảnh không có password/token/session/địa chỉ thật. Audit tracked source không tìm thấy private secret hoặc backup/raw trace; chỉ giữ sample demo có sẵn trong .env.example, không lặp mật khẩu trong handoff.
- [x] Đã đọc scripts; stop dev trước build, chạy đủ typecheck/lint/unit/build/E2E/diff trên DB riêng `petbacker_w1_final_test`, migrations chính thức đủ. Demo/test cũ 28 bảng mỗi DB giữ count/content digest; clean/upgrade migration verification Pass trước tạo dữ liệu ảnh.

```bat
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
git diff --check
git status --short
```

### Nhật ký kết quả

Nhân bản dòng mẫu cho từng ca. Dùng Pass, Fail, Blocked hoặc Chưa chạy. Với Fail ghi cách tái hiện và commit sửa. Với Blocked ghi phụ thuộc và người cần phối hợp. Sau khi sửa, giữ cả kết quả cũ và lần chạy lại.

| Ca | UC / FR | Commit, môi trường | Đầu vào | Kỳ vọng | Thực tế | Trạng thái | Ảnh, log hoặc PR |
|---|---|---|---|---|---|---|---|
| W01 | UC-01 / FR-01 | … | Guest chọn dịch vụ | Danh mục đúng | — | Chưa chạy | — |

## 8. T18 · Commit và PR cá nhân

Châu xác nhận T17 144/144 unit, 101/101 E2E và build/typecheck/lint Pass; Chrome interruption trước đó do Task Manager, không phải ứng dụng. W1 source giữ nguyên nên không chạy lại T17. Các ref mới W2 `1d294b3`, W3 `5486ed3`, main `f7fda25`, W4 `c503aae`, integration `2dd67a3` đã fetch/kiểm tra; INT-TEST-01 đã đóng sau full local regression mới.

Chia commit theo thay đổi thực tế. Có thể gộp hoặc bỏ các mục đã đúng và đủ test. Không tạo commit rỗng để đạt số lượng.

| Nhóm | Commit gợi ý |
|---|---|
| T01–02 | `test(discovery): cover category navigation and public access` |
| T03 | `fix(search): preserve filters and sorting across navigation` |
| T04 | `fix(listings): align public rates, policies and reviews` |
| T05 | `fix(requests): preserve the selected listing through login` |
| T06 | `fix(pets): validate and persist owner profile fields` |
| T07 | `fix(pets): enforce ownership and preserve request history` |
| T08 | `fix(favorites): prevent duplicates and handle hidden listings` |
| T09 | `fix(requests): separate general and targeted drafts` |
| T10 | `fix(requests): preserve the latest draft across reloads` |
| T11 | `fix(requests): return to summary after editing a field` |
| T12 | `fix(requests): validate recipients and prevent duplicate submission` |
| T13–14 | `feat(requests): show current quotations and link the selected offer` |
| T15 | `fix(quotations): require review when an offer changes` |
| T16 | `fix(requests): guard cancellation during payment reconciliation` |
| T17 | `test(owner): cover request lifecycle and cross-account permissions` |

- [x] Đã audit status/log/whole diff và dependency scope theo baseline 6d2b24c; chỉ add cụ thể tài liệu/evidence W1. Tracked scan không có private secret, backup/raw trace/session; hai file untracked ban đầu giữ nguyên. Clean clone thật source 4ccf4c8 install/migrate/seed/build/typecheck/lint/unit Pass, 177 source hash khớp, HTTP 200/401 đúng; xem `docs/W1_CLEAN_CLONE_RUNBOOK.md` và evidence.
- [x] Đã được phép và push thường `web/chau-owner` tại `360fb06`; commit báo cáo tiếp theo xem HEAD. Châu xác nhận base `integration/stage3`. Audit 243 history blobs mới không có private secret/artifact; bảo toàn runtime W1 và hai file untracked.
- [x] PR #4 đã mở đúng base `integration/stage3`; Nguyên functional review head `0bb77e6`, base lúc review `2dd67a3`: 76/76 unit, 11/11 kiểm chứng UI/API/DB độc lập Pass theo kết quả Châu cung cấp. D-01 sửa trạng thái handoff/runbook; giữ nguyên test lịch sử, không rerun T00–T17.
- [x] PR #4 đã merged và có trong main, cả bốn PR merged xác minh qua GitHub API/ancestry; không tự submit Approve hoặc merge lại. Giữ sự khác nhau giữa merged và formal review event, không khẳng định approval event chưa đọc.

**T18 Done — cập nhật cuối 19/12/2026:** package/clean clone/evidence lịch sử giữ nguyên; W1 đã push a4b8582, PR #4 merged, functional review Pass. D-01 còn thiếu trong main được áp riêng lên branch handoff từ main, không cherry-pick source hoặc ghi đè docs Việt. Advisory không được đóng bởi việc PR merged, Việt/Phong tiếp tục đánh giá.

### Mẫu nội dung PR

```markdown
## W1 — Discovery and Owner request lifecycle
- Commit gốc / commit cuối / môi trường
- UC và FR đã xử lý
- Phần giữ nguyên, lỗi đã sửa, phần bổ sung
- Trang, API và file thay đổi
- Dữ liệu thử và các bước tái hiện
- Kết quả mong đợi / thực tế / bằng chứng
- Typecheck, lint, unit, E2E, build
- Phụ thuộc hoặc giới hạn còn lại
- Reviewer Nguyên / kết quả kiểm tra lại
```

## 9. T19 · Phần Châu kiểm tra sau khi ghép

**Trạng thái hiện hành sau follow-up:** Ba tài khoản demo Owner/Backer/both đã kiểm tra bằng credential trong file riêng được Châu chỉ định: **login Fail cả ba, HTTP 400**, UI báo “The email or password is not correct.” Màn hình vai trò, logout và phiên tương ứng **Blocked** do không tạo được phiên đăng nhập. **LIVE-CONFIG-01 còn mở**; Việt cần xác minh credential/seed live, chưa đủ căn cứ quy thành lỗi runtime. Không reset mật khẩu hoặc thay dữ liệu. Deployment provenance Closed theo evidence mới, phân biệt GitHub status trực tiếp với Việt xác nhận production alias. T00–T18 Done; T19 Partial chỉ cho LIVE-CONFIG-01 (Việt xác minh credential/seed live; Châu chỉ retest login/vai trò/logout khi có credential đúng), advisory review (Việt/Phong), đồng bộ UML/ERD/RTM/report Stage 3 (owner từng mô hình và nhóm), final group sign-off (Châu/nhóm). **Implementation, integration regression, cross-review và các luồng live đã được Châu chấp nhận; không mở lại task phát triển W1.** Chưa chốt bổ sung nghiệm thu tài khoản seed; chỉ còn retest login/vai trò/logout khi Việt cung cấp credential đúng, không chạy lại các luồng đã đạt. D-01/I-01/INT-TEST-01 đã xử lý; W1, integration chính thức, cross-review và từng invocation live giữ riêng trong handoff. Không chạy lại unit/full E2E, không sửa code/schema/dependencies/DB/Google Docs, không approve/merge/deploy. PR tài liệu #5 đã mở, chỉ cập nhật cùng nhánh.

**Lịch sử bổ sung đã nghiệm thu tại 956adaa:** INT-TEST-01 Closed, 11 conflict I-01 Resolved trên ba90b60; main mới 1a633bc là baseline docs. Không chạy lại Jobs/send quote/mock payment đã Pass; bổ sung đọc Booking qua UI Backer L11 **1/1 Pass**, không phát hiện lỗi mới. Kiểm tra migration local thấy quotation_versions thiếu ở hai DB gốc; đã backup xác minh và deploy duy nhất migration đó, giữ Pet Profile, 27 bảng mỗi DB nguyên dữ liệu cột cũ, không reset/reseed/Render. Cả ba migration Applied/checksum đúng. Evidence bổ sung tại docs/evidence/w1-live-final/local-migration-update.json và backer-booking-followup.json; trạng thái T18 Done/T19 Partial không đổi vì credential seed/advisory/sign-off còn riêng.

**Lịch sử lượt nghiệm thu live: Partial.** Main 1a633bc chứa đủ bốn PR; I-01 source đã Việt resolve và bàn giao tại ba90b60. Runtime/test/schema/migration giống ba90b60 ở cả 6195f6e và 1a633bc. Integration 190/190 unit, 165/165 E2E, build/typecheck/lint Pass do Việt bàn giao/README, không gán thành lượt chạy mới của Châu. Live Vercel Châu 9 nhóm Pass, 1 Blocked: mật khẩu demo local/documented không đăng nhập được seed Owner; Owner/Backer test mới, Pet/request/quotation/payment/reconcile/cancel đều Pass ở 1440/390. T19 chưa Done vì credential seed, provenance SHA độc lập và các sign-off/ngoại lệ còn riêng. Báo cáo và evidence trong docs/W1_W4_LOCAL_INTEGRATION.md, docs/evidence/w1-live-final/. Không chạy lại T00–T17 hoặc full regression, không truy cập DB Render trực tiếp/approve/merge/deploy/push main.

Đây là phần nghiệm thu web của Châu. Có thể hoàn thành PR W1 trước khi bản ghép sẵn sàng.

**Lịch sử T19 trước bàn giao chính thức (không là trạng thái hiện hành).** Retest latest PR #1 `1d294b3` ba reviewer cases F01–F03 **3/3 Pass**, giữ fixes a4cf878. Remote integration `2dd67a3` chứa W2/W3/W4 mới nhưng thiếu W1; full source được ghép riêng tại `integration/chau-stage3-updated` / `bf83197` với W1 `360fb06`. **165/165 E2E trong một invocation**, 0 fail/skip; **190/190 unit**, build/typecheck/lint/diff-check Pass. INT-TEST-01 Closed: 50 fixture scopes cleanup sạch 14 nhóm, residual toàn DB 0, seed capacity vẫn 4. DB demo/test gốc 28 bảng digest/count giữ nguyên, ba migration chính thức không đổi. Không sửa W1 runtime, business module khác, dependency hoặc assertion. Đề xuất Approve PR #1, chưa submit; functional cross-review W1 đã Pass ở cập nhật D-01; official integration/model/dependency/live sign-off còn riêng. Lịch sử full 147/153 và probe vẫn giữ riêng ở báo cáo cũ.

Lịch sử phần local đã thực hiện: cross-review/retest, merge resolutions trong worktree thử, full regression xanh, DB audit và evidence đã nhận. Cập nhật I-01 chỉ đọc/đối chiếu 11 file conflict với local `bf83197`: fetch thấy integration/main `6195f6e` chứa merge W1 `a529416`; source chỉ khác service page preview/query/Notice và thứ tự import requests so với local. Không resolve/push trùng Việt, không gán kết quả local cho commit remote mới; bàn giao chi tiết ở `docs/W1_W4_LOCAL_INTEGRATION.md`. W1 functional review mới Pass, nhưng các checkbox nghiệm thu bản nhóm/URL live dưới đây vẫn tách riêng, không chạy lại công việc đã nhận chỉ vì D-01.

- [ ] Review W2 theo phân công. Kiểm tra đúng hội thoại, ảnh chăm sóc, review hiện công khai, hủy booking tách khỏi hủy request và báo vấn đề không tự hủy. Ghi lỗi vào PR liên quan, tránh sửa chồng module.
- [ ] Dùng hai phiên Owner và Backer trên bản nhóm đã ghép với dữ liệu demo được phép sử dụng. Chạy tìm dịch vụ → tạo pet → Summary/Edit → Submit → nhận giá → chat → Book It → thanh toán mô phỏng → booking → cập nhật → hoàn thành → đóng và đánh giá. Chạy hủy trên request riêng. Kiểm tra lại ở màn hình hẹp.
- [ ] Ghi URL, commit đã triển khai, ngày chạy và bằng chứng. Tổng hợp vào RTM hiện có, tách kết quả web khỏi 9 Passed và 15 Not Executed của khảo sát. Đối chiếu đủ 30 UC bắt buộc của nhóm và phần hiện có của UC-07, UC-26. Châu trực tiếp code 10 UC ở mục 1.
- [ ] Kiểm tra gói nộp có source, lockfile, schema, migration hoặc script khởi tạo DB, seed, .env.example sạch, README, hướng dẫn chạy, tài khoản giả, tài liệu API, kết quả test và bản demo tương ứng. Xác nhận có bằng chứng cài mới và không còn lỗi chặn demo.

**W1 hoàn tất** khi 10 UC có kết quả thực tế, các tiêu chí C1–C3 đạt hoặc có ngoại lệ được nhóm duyệt, PR được review, lỗi thuộc W1 đã kiểm tra lại và phần còn phụ thuộc được ghi chính xác. Không dùng kết quả local để kết luận bản deploy đã đạt.


## Kết quả thực hiện T02–T05 — 18/12/2026

- T02 / W01: Pass. Giữ location/pet type khi chọn danh mục; phân biệt home rỗng/lỗi và retry.
- T03 / W02–04: Pass. Bộ lọc, pagination, back link, history, reload/new tab, latest navigation, loading/error recovery.
- T04 / W05, W08: Pass phần độc lập. Ảnh fallback; rating toàn bộ review, preview 50; Share và privacy; review W2 không lặp. Chính sách Hidden tham chiếu W07.
- T05 / W06: Pass. Signed-in, login/register giữ đúng listing/service/Backer; Paused/Closed/invalid target không chuyển sang general request.
- T05 / W07, AUD-02: **Blocked** — chưa có contract Hidden thống nhất với Phong; một E2E skip có lý do, không tính Pass.
- Kiểm thử cuối: lint/typecheck/build Pass; 43 unit Pass; 32 E2E Pass, 1 Blocked.
- Báo cáo chi tiết: `docs/W1_T02_T05_RESULTS.md`. Giữ branch `web/chau-owner`, chỉ commit local; chưa push/merge. Dừng trước T06.


## Kết quả thực hiện T06–T08 — 18/12/2026

- T06 / W09–10: Pass phần độc lập trên schema hiện có — form/ảnh thật, validation, lỗi/retry, chống submit lặp, reload và bước chọn pet.
- T06 / AUD-01: **Blocked phần field/policy mới** — sex, birthDate, clinic/health/behavior và quy tắc ảnh chưa có contract Phong xác nhận. Không tạo field giả hoặc frontend-only persistence. Chi tiết `docs/W1_PET_PROFILE_CONTRACT.md`.
- T07 / W11–12: Pass — quyền owner/private media, xóa pet chưa dùng, archive giữ lịch sử, bỏ pet khỏi draft chỉ đổi liên kết, pet đã xóa không Submit được. Giữ service hiện có.
- T08 / W13, W14 độc lập: Pass — Save/remove, persistence, account isolation, lỗi/retry, 20 PUT/10 DELETE đồng thời, hai tab và Closed/invalid.
- T08 / W14 Hidden: **Blocked** cùng W07/AUD-02; chưa đổi quy tắc Contact/targeted request.
- Kiểm thử cuối: lint/typecheck/build Pass; 68 unit Pass; 44 E2E Pass, 3 marker Blocked gồm W07 cũ. Ca concurrent/two-tab repeat 3/3 Pass sau sửa.
- Báo cáo `docs/W1_T06_T08_RESULTS.md`. Giữ branch/environment và commit T02–T05; chỉ commit local, chưa push/merge/deploy. Dev localhost:3000 đã chạy lại; DB demo giữ baseline. Dừng trước T09.

## Cập nhật sau bàn giao chính thức Phong — 18/12/2026

Nguồn `docs/Phong_Ban_giao_Chau_Stage3.docx`, đọc toàn bộ mục 1–4. Đây là trạng thái hiện tại thay cho các mục Blocked lịch sử phía trên; giữ nguyên các báo cáo và commit đã nghiệm thu.

- T05 / AUD-02 / W07: **Pass**. Hidden link cũ chỉ xem; UI không Contact, chặn wizard mới/mở nháp và dừng wizard đang mở khi API báo không khả dụng. Backend POST/PATCH đích đã lưu/Submit chỉ nhận Listed, khóa request trước listing nếu có request, đọc lại status trong transaction. 422 RULE giữ Draft/đích cũ, không hội thoại hoặc chuyển general. Đã bật lại W07, kiểm tra Hide đồng thời. Không sửa Jobs; Hidden vẫn nhận general job phù hợp và giữ targeted Submitted cũ.
- T06 / photo policy: **Pass phần độc lập**. POST 1–6 ảnh thuộc Owner; PUT 0–6 để hồ sơ cũ thiếu ảnh sửa được. Reuse PetForm/PhotoUploader cho My Pets/request-wizard, không sửa seed. Các chức năng cũ đã Pass được giữ và regression.
- T06 / AUD-01: **Blocked đúng phần schema**. Contract đã chốt sex/birthdate/clinic/health/behavior, nullable/validation/photo/PUT theo mục 1. Remote Phong tại `27b769d` chỉ có migration quotation_versions, chưa có 5 cột hoặc migration Pet. Không thêm field giả, frontend persistence hoặc schema/migration của Phong. Chờ migration để tích hợp validation nghiệp vụ, DTO Owner riêng, controls và persistence; không đưa private notes vào petDto chung. Contract chi tiết đã thay bản đề xuất tại `docs/W1_PET_PROFILE_CONTRACT.md`.
- T07 / W11–12: giữ Pass quyền/xóa/archive/lịch sử; chỉ cập nhật fixture để tạo pet mới có ảnh thật.
- T08 / W14 Hidden: **Pass**. Favorite cũ còn link xem và Notice không nhận request mới, gỡ được, không lẫn tài khoản hoặc tạo request đích; giữ idempotency/persistence/lỗi và các test đã có.
- T14–T16: chỉ ghi contract quotation version, snapshot từng Payment/Booking, expectedVersion/expectedAmount, attemptKey và reconcile theo mục 3–4 vào đúng task để làm sau. Việt còn xác nhận W4. Chưa sửa quotation/payment/Jobs hoặc thực hiện T09 trở đi.
- Giữ thiết kế Việt, shared components và global CSS; kiểm tra Hidden/Favorites/Pet tại 390/768/1440, layout suite giữ 360. Ảnh/log `.local/w1-phong-handoff/`; báo cáo `docs/W1_PHONG_HANDOFF_RESULTS.md`.
- `taskdecomposition.md` tiếp tục chỉ lưu local, không commit; giữ branch, môi trường và các commit đã có. Không push/merge/deploy.
- Regression cuối: lint/typecheck/build Pass; **88 unit Pass; 50 E2E Pass, 1 Blocked (5 field Pet), 0 Fail**, tổng 51 ca gồm các test cũ. Đã phục hồi dev localhost:3000 và xác minh DB demo giữ 9 users/11 listings/13 bookings, Pet Boarding/HCMC 4 kết quả. Log/báo cáo nêu cả lượt lỗi fixture/assertion và lần chạy lại.
- Commit local W07 `84f1547`, W14 `311624c`, Pet/contract `1070464`. Dừng trước T09.

## Cập nhật tích hợp migration Pet Profile — 18/12/2026

Phần này thay trạng thái Blocked Pet của các đợt cũ; giữ nguyên lịch sử/commit đã nghiệm thu.

- Đã fetch và kiểm tra branch `web/phong-pet-profile`, commit `156d5c6d18a6cf76f3e7ed4551fe678835f3ff80`: chỉ Prisma schema thêm 5 field đúng contract và migration `20261218010000_pet_profile`, độc lập quotation, không đổi dependencies/seed. Không conflict/khác contract.
- Cherry-pick đúng commit bằng `-x` thành `2d5616d`, giữ tác giả Phong, branch `web/chau-owner` và toàn bộ commit W1. Không merge toàn bộ branch, không tạo migration trùng. Schema/migration giống hệt bản Phong.
- Đã dừng dev, backup cả DB demo/test local bằng pg_dump custom, kiểm tra TOC và SHA-256 trước migrate. Đã migrate deploy và generate Prisma Client. Trước/sau giữ nguyên số dòng cũ; 5 field mới NULL cho pet cũ, không reset/seed DB demo. Backup/manifest/log `.local/w1-pet-integration/`.
- T06: đã tích hợp database/backend/validation/DTO/form cho sex, birthdate, clinic, health, behavior. PUT omitted giữ cũ, null/blank xóa; date-only, ngày thật không sau hôm nay Việt Nam; limit 6/160/1.000 đúng bàn giao. OwnerPetDto riêng, petDto chung không có private notes. My Pets và request-wizard dùng cùng PetForm, field/UI hiện có; giữ photo policy và phần đã Pass.
- T07: giữ ownership/delete/archive/history; kiểm tra với 5 field thật và ghi chú còn trong DB sau archive, không lộ trong DTO/HTML Request/Jobs/Booking.
- Đã bật lại test Pet từng Blocked. Focused E2E **14/14 Pass**, gồm form 390/768/1440, optional skip, Meo→Miu, quyền/privacy/history, PUT semantics, timezone và hành trình modal Pet desktop/tablet/mobile. Unit **101/101 Pass**; full regression **53/53 E2E Pass, 0 Fail, 0 skip/Blocked**; lint/typecheck/build Pass. T06–T08 đã Pass local, không còn phụ thuộc Pet cần xử lý thủ công.
- Contract/API đã cập nhật; báo cáo `docs/W1_PET_PROFILE_INTEGRATION_RESULTS.md`. Không sửa Jobs/quotation/payment/checkout, seed chung, global CSS hoặc dependencies. T09 trở đi chưa thực hiện; T14–T16 vẫn theo kế hoạch đã ghi.
- `taskdecomposition.md` chỉ lưu local, không commit. Chưa push, merge vào main hoặc deploy.
- Commit local đợt tích hợp: `2d5616d` (cherry-pick Phong `156d5c6`) và `826913a` (W1 Pet Profile hoàn chỉnh, test và tài liệu). Dev localhost:3000 đã chạy lại; smoke home 200, Pet Boarding/HCMC 4 kết quả, DB demo 9 users/11 listings/13 bookings. Dừng trước T09.
