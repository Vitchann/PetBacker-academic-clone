# W1–W4 — Kiểm chứng bản ghép local của Châu

## Nghiệm thu cuối trên main và Vercel — 19/12/2026

**Trạng thái hiện hành — 19/12/2026:** tài liệu dựa trên main `c7585f2` (commit mới chỉ sửa README); runtime/test/schema/migration giữ nguyên. Branch W1 đã push, PR #1–#4 đã merged. **D-01 đã đồng bộ trạng thái; INT-TEST-01 Closed; I-01/11 conflict Resolved.** Nguyên đóng I-01 trên `6195f6e`: build/typecheck/lint Pass, **81/81 unit W1**, **41/41 unit W2**, **14/14 independent**, **17/17 regression** trong các invocation riêng theo bàn giao được Châu xác nhận. Không cộng thành một bộ test, không thay kết quả lịch sử hoặc live. [Evidence reviewer sau resolve](evidence/w1-live-final/nguyen-post-resolve-review.json).

**Nghiệm thu sau reset credential production — 19/12/2026:** **LIVE-CONFIG-01 Closed / Pass**. Owner, Backer và both đều login 200, đọc đúng nhóm màn hình trong matrix, giữ đúng danh tính ở các context độc lập và logout thành công; sau logout Profile chuyển về login, API được bảo vệ trả 401. Việt thực hiện reset production theo xác nhận của Châu; reviewer không sửa DB. [Evidence kết thúc](evidence/w1-live-final/demo-accounts-after-reset.json), [screenshot manifest](evidence/w1-live-final/manifest.json). Các lượt Blocked/Fail cũ giữ nguyên như lịch sử.

**Review PR #5 thực tế:** GitHub API trả APPROVED của Vitchann lúc 21:44:47 ngày 19/12/2026 (+07:00), review commit f128b3d; lúc kiểm tra PR open/unmerged, head 807abdd. Việt đồng ý Approve theo thông tin Châu; review cũ không tự chứng minh reviewer đã đọc các cập nhật sau đó. [Review gốc](https://github.com/Vitchann/PetBacker-academic-clone/pull/5#pullrequestreview-6424267871), [evidence](evidence/w1-live-final/final-review-risk-decision.json).

**T00–T18 Done; T19 Partial** chỉ còn đồng bộ UML/ERD/RTM/report Stage 3 (owner từng mô hình và nhóm) và final group sign-off (Châu/nhóm). **Phần triển khai, tích hợp và nghiệm thu chức năng web thuộc trách nhiệm Châu đã hoàn tất; không còn task phát triển hoặc kiểm thử web cần Châu thực hiện trong phạm vi đã thống nhất.** LIVE-CONFIG-01 và deployment provenance Closed; Prisma 6 giữ nguyên với advisory accepted known risk của Việt, tiếp tục theo dõi bởi Việt/Phong. Không cộng các invocation thành tổng test giả. Việt review delta tài liệu và merge PR #5 khi phù hợp; agent không merge/deploy.



**Xác nhận bổ sung của Việt:** **INT-TEST-01 Closed; I-01 (11 file conflict) Resolved** trên bản tích hợp bàn giao `ba90b60`, full gate chính thức **190/190 unit, 165/165 E2E Pass**. Tại lượt nghiệm thu trước, main là `1a633bc`, cùng runtime; không dùng branch W1 cũ để tiếp tục sửa tài liệu. Các mục lỗi/resolve cũ phía dưới chỉ giữ lịch sử theo commit, không chuyển lại thành việc cần Nguyên/Việt sửa.

**Phạm vi Backer/live đã hoàn tất, không chạy lại:** L03 tạo listing/own preview ở phiên Backer độc lập; L05 mở **Jobs → Job Summary**, gửi báo giá và Owner nhận đúng Backer/quotation; L10 Backer đã thuê đọc **Booking** qua API với snapshot v1. Lượt bổ sung **L11 Pass** mở đúng Booking bằng UI trong phiên Backer độc lập: thấy đúng Owner, milestone Scheduled, DB-status qua API Confirmed, v1/300000.00 VND, không tràn ngang tại 1440. [Evidence đọc UI bổ sung](evidence/w1-live-final/backer-booking-followup.json). L06–L08 đã chạy mock Failed → Retry Pending → revision cùng tổng tiền → reconcile success, xác minh **Booking Confirmed / Request Hired**, 300000.00 VND và items v1 giữ nguyên. Dùng lại [validation và ba hình live](evidence/w1-live-final/validation.json); không phát hiện lỗi chức năng live mới trong các ca đó. Giữ riêng kết quả live cũ 9 Pass/1 Blocked và L11 bổ sung 1/1 Pass; không cộng hoặc ghi đè invocation cũ. Blocked credential seed và giới hạn provenance ở invocation cũ giữ nguyên như lịch sử; trạng thái mới ghi ở đầu báo cáo, không reset password hoặc chạy lại dữ liệu test.

**Local migration bổ sung:** đọc `_prisma_migrations` trên hai DB loopback `petbacker`/`petbacker_test` phát hiện chỉ có init + Pet Profile, quotation_versions còn thiếu (những lượt W1 trước đã áp quotation trên DB sao chép riêng). Đã backup custom, kiểm tra TOC/SHA-256 rồi chỉ deploy **`20261218000000_quotation_versions`**; không apply lại Pet Profile, không reset/reseed. Sau deploy cả ba migration Applied và checksum khớp source main; 27 bảng mỗi DB giữ nguyên số dòng và digest trên mọi cột cũ. Payment backfill: demo 13 non-Failed có snapshot + 1 legacy Failed null pair; test 27 non-Failed + 8 legacy Failed null pair. Pet fields/history giữ nguyên. Vì local đã có Pet Profile từ trước, thứ tự áp thực tế là init → Pet Profile → quotation, không đổi tên/nội dung migration để sắp lại. Render không được truy cập. [Evidence local migration](evidence/w1-live-final/local-migration-update.json).

**Lịch sử lượt nghiệm thu đã nhận (main 1a633bc):** main đã fetch tại `1a633bc` (thêm README sau `6195f6e`), runtime/test/schema/migration không đổi từ `ba90b60`. Bốn PR đã merged theo GitHub API và ancestry; PR #4 merge vào integration rồi có trong main. W1 `a4b8582` chỉ có trên branch W1, nên phần docs còn thiếu đã được áp riêng lên worktree `handoff/chau-final-acceptance` từ main; không cherry-pick lại source hoặc ghi đè README/API/OpenAPI của Việt.

**Lịch sử snapshot nghiệm thu trước lượt bổ sung:** **T18 Done:** commit/push W1, PR #4 và cross-review chức năng đã hoàn tất, PR đã merged. **T19 Partial:** integration chính thức của Việt 190/190 unit, 165/165 E2E Pass; live của Châu **9 nhóm Pass, 1 Blocked**. Không cộng các bộ test khác tác giả/source/invocation. Blocked là đăng nhập tài khoản seed bằng mật khẩu được tài liệu hóa; live trả 400 VALIDATION, chưa có credential production riêng. Owner/Backer test mới đăng nhập và hoàn tất các luồng chính thành công. SHA deployment chỉ được Việt bàn giao, chưa xác minh độc lập qua marker công khai. Giữ gate advisory/model/final group sign-off.

[Evidence live/source/provenance](evidence/w1-live-final/validation.json), [ba hình live mới](evidence/w1-live-final/manifest.json). Không chạy lại T00–T17, full cross-review hoặc full regression; không sửa chức năng, truy cập DB Render trực tiếp, push main hoặc deploy. Các kết quả cũ bên dưới được giữ như lịch sử.

### Kết thúc LIVE-CONFIG-01 sau reset production

**Nghiệm thu sau reset credential production — 19/12/2026:** **LIVE-CONFIG-01 Closed / Pass**. Owner, Backer và both đều login 200, đọc đúng nhóm màn hình trong matrix, giữ đúng danh tính ở các context độc lập và logout thành công; sau logout Profile chuyển về login, API được bảo vệ trả 401. Việt thực hiện reset production theo xác nhận của Châu; reviewer không sửa DB. [Evidence kết thúc](evidence/w1-live-final/demo-accounts-after-reset.json), [screenshot manifest](evidence/w1-live-final/manifest.json). Các lượt Blocked/Fail cũ giữ nguyên như lịch sử.

| Tài khoản | Login / vai trò / session / logout | Màn hình đọc được | Ảnh |
|---|---|---|---|
| owner@petcare.test | Pass | My Pets, Requests, My Favorites; đúng danh tính Owner | [Profile](evidence/w1-live-final/demo-post-reset-owner-profile.png), [logout](evidence/w1-live-final/demo-post-reset-owner-logout.png) |
| backer@petcare.test | Pass | Jobs, Your listings; đúng Backer | [Profile](evidence/w1-live-final/demo-post-reset-recovery-backer-profile.png), [logout](evidence/w1-live-final/demo-post-reset-recovery-backer-logout.png) |
| both@petcare.test | Pass | My Pets, Requests, Jobs, Your listings; cả hai nhóm | [Profile mobile](evidence/w1-live-final/demo-post-reset-recovery-both-profile.png), [logout mobile](evidence/w1-live-final/demo-post-reset-recovery-both-logout.png) |

Owner đạt trọn matrix ở invocation A; cả ba login, session độc lập và logout/401 đạt ở A. Backer/both gặp selector trùng liên kết Profile/footer, nên chỉ hai trường hợp đó chạy lại ở B với locator trong main và đạt đầy đủ; không sửa ứng dụng, không chạy lại Owner, không gộp A/B thành một suite. Ảnh Profile mới được chụp lại riêng sau khi bỏ qua entrance animation để rõ chữ; không chạy lại matrix hoặc ảnh lịch sử. Chỉ đọc dữ liệu có sẵn, không business-data write, không reset/migrate DB từ reviewer. Phạm vi phân quyền là các màn hình/danh tính và protected-read sau logout theo matrix hiện tại; giữ nguyên kết quả ACL sâu đã nhận, không mở rộng thành kiểm chứng bảo mật mới.

### Lịch sử retest credential mới Việt xác nhận — 21:47 (+07:00)

Một invocation UI riêng 21:47:41–21:47:58 (+07:00), Playwright quản lý browser/context độc lập; chỉ POST login/logout được phép, còn lại GET. Cả ba bị từ chối ở login nên không có phiên để kiểm tra vai trò/session/logout. Không ghi password/token/cookie vào evidence.

| Tài khoản | UI login | Vai trò/session/logout | Screenshot mới |
|---|---|---|---|
| owner@petcare.test | Fail, HTTP 400 | Blocked | [Owner](evidence/w1-live-final/demo-retest-owner-failure.png) |
| backer@petcare.test | Fail, HTTP 400 | Blocked | [Backer](evidence/w1-live-final/demo-retest-backer-failure.png) |
| both@petcare.test | Fail, HTTP 400 | Blocked | [Both/mobile](evidence/w1-live-final/demo-retest-both-failure.png) |

Tái hiện: mở production login, nhập email tương ứng và đúng credential mới Việt xác nhận, nhấn Log in một lần. Expected vào đúng Profile rồi dùng nhóm chức năng phù hợp; actual vẫn ở login với “The email or password is not correct.”. Password đã xóa và che trước khi chụp; đã xem ba ảnh. Một API control Owner riêng lúc 21:48:21 cũng trả 400 VALIDATION với cùng credential, xác nhận server vẫn từ chối; không cộng control vào ba ca UI hoặc vào suite cũ. Root cause cấu hình/seed chưa xác định, Việt phụ trách; không tự sửa/reset DB/deploy. [UI evidence](evidence/w1-live-final/demo-accounts-retest.json), [API control](evidence/w1-live-final/demo-login-api-control.json).

### Lịch sử lượt demo bằng credential file — 21:41 (+07:00)

Một invocation riêng, 19/12/2026 21:41:48–21:42:00 (+07:00), Playwright tự quản lý Chrome/context; không dùng Chrome cá nhân. Email trong file khớp ba tài khoản, password được nhập nguyên giá trị từ file riêng; không sao chép credential vào repo/log. Chỉ thực hiện một lần login cho mỗi tài khoản, không retry cùng mật khẩu.

| Tài khoản | Login thực tế | Vai trò / session / logout | Screenshot |
|---|---|---|---|
| owner@petcare.test | Fail — HTTP 400 | Blocked, chưa tạo được phiên | [Owner](evidence/w1-live-final/demo-owner-failure.png) |
| backer@petcare.test | Fail — HTTP 400 | Blocked, chưa tạo được phiên | [Backer](evidence/w1-live-final/demo-backer-failure.png) |
| both@petcare.test | Fail — HTTP 400 | Blocked, chưa tạo được phiên | [Both/mobile](evidence/w1-live-final/demo-both-failure.png) |

**Tái hiện:** mở `/login?next=%2Fprofile`, nhập email và password tương ứng từ credential được phép, nhấn **Log in** một lần. **Expected:** vào đúng Profile rồi đọc được màn hình Owner/Backer hoặc cả hai, kiểm tra phiên độc lập và logout. **Actual:** vẫn ở trang login, UI báo “The email or password is not correct.”; HTTP 400 cho cả ba. Trường password đã xóa và che trước khi chụp; đã xem trực tiếp ba ảnh. Không có giao dịch hay thay đổi hồ sơ/listing/booking. Bản live được liên hệ với c7585f2 theo evidence provenance tổng hợp, runtime không đổi từ ba90b60; không có marker SHA runtime độc lập.

**Kết luận tại invocation credential file (lịch sử):** **LIVE-CONFIG-01 vẫn mở — Việt phụ trách xác minh credential/auth live, phối hợp Phong nếu seed khác.** Chưa đủ căn cứ quy thành lỗi code; không tự sửa, reset password, reseed hoặc truy cập DB. Châu chỉ cần retest đúng phần login/vai trò/session/logout sau khi có credential đã xác minh. Không mở lại phát triển W1 hay các suite đã nghiệm thu. [Evidence chi tiết](evidence/w1-live-final/demo-accounts-followup.json); kết quả Blocked cũ và giải thích sai mật khẩu môi trường giữ nguyên như lịch sử, không thay invocation mới thành Pass.

### Bốn lớp kết quả giữ riêng

| Lớp bằng chứng | Source / người kiểm tra | Kết quả |
|---|---|---|
| W1 độc lập, đã nhận | runtime 4ccf4c8 / Châu | 144 unit, 101 E2E, build/typecheck/lint Pass; không chạy lại |
| W1 functional cross-review | PR #4 head 0bb77e6, base lúc review 2dd67a3 / Nguyên | 76 unit, 11 UI/API/DB Pass theo bàn giao; không có lỗi chức năng W1 chặn review trong phạm vi đã kiểm tra |
| Cross-review sau resolve của Nguyên | 6195f6e; I-01 Closed | Build/typecheck/lint Pass; 81/81 unit W1, 41/41 unit W2, 14/14 independent, 17/17 regression trong các invocation riêng, theo bàn giao Châu xác nhận |
| Full local của Châu, đã nhận | bf83197 | 190 unit, 165 E2E một invocation Pass; INT-TEST-01 đóng trên source đó |
| Integration chính thức của Việt | ba90b60, README tại 1a633bc | 190 unit/13 files, 165 E2E, không skip, 12,5 phút; build/typecheck/lint Pass theo Việt. Chưa nhận raw runner artifacts, không gán thành invocation mới của Châu |
| Live của Châu | URL Vercel, kết quả API/UI độc lập | 9 nhóm Pass, 1 Blocked; Chrome 1440/390, tài khoản/dữ liệu test mới. Không phải full E2E trên production |

### Đối chiếu source và conflict

GitHub API công khai xác nhận cả bốn PR merged: #1/#2/#3 vào main, #4 vào integration/stage3; main hiện chứa đủ merge commits và W1 head 0bb77e6. Main mới là 1a633bc, không còn dừng ở 6195f6e. Diff ba90b60→6195f6e chỉ README/API/OpenAPI và generator docs; tiếp đến 1a633bc chỉ README. Toàn bộ nhóm source/config/test/schema/migrations có cùng aggregate SHA-256 ở ba mốc; không mở lại full regression khi source này không đổi.

So với bf83197 đã test: schemas, bookings/Decimal idempotency, jobs, checkout, photo-uploader (disabled + onBusyChange), Pet ownership, messages/support/W2 guards, expectedReview schema/submit route và các test version/rules khớp. requests.ts chỉ đổi thứ tự import; service page thay cách đọc query và vị trí preview Notice. Live L01/L03 kiểm tra đúng return context/public preview, L04/L09 kiểm tra expectedReview/ownership/lifecycle/cancel, L06–L08 kiểm tra Decimal replay/Pending/snapshot. Ba migration chính thức khớp, không sửa/trùng migration; Render đã áp migration theo Việt, agent không đọc trực tiếp bảng migration Render.

### Kết quả live thực tế

| ID | Phạm vi | Kết quả |
|---|---|---|
| L01 | Public search/detail/Back to results desktop 1440, mobile 390 | Pass; không tràn ngang, ảnh tại các trang đã chọn tải được |
| L02 | Đăng nhập bằng tài khoản seed có sẵn | **Blocked**: Owner + documented default trả 400 VALIDATION; chưa có credential live riêng. Không kết luận lỗi auth, vì đăng ký/login Owner/Backer mới Pass |
| L03 | Owner/Backer mới, upload ảnh/listing test riêng, own public preview | Pass; không Contact listing của chính mình |
| L04 | Tạo Pet qua UI, date-only/sex/clinic, Summary/Edit/Submit, sai quyền | Pass; Pet persisted, Backer GET pet Owner trả 404; request Submitted |
| L05 | Backer báo giá; Owner xem đúng người/items/version/total/currency, Book It | Pass; quotation v1, 300000.00 VND, link đúng ID/version=1 |
| L06 | Mock payment Failed, Decimal replay cùng attemptKey, Retry Pending | Pass; 300000.0 replay cùng Payment ID; lịch sử Failed/Pending đúng v1 |
| L07 | Revision cùng tổng tiền, stale consent và Pending khóa cả request | Pass; v1→v2 cùng 300000.00; stale 409, pay mới/cancel khi Pending 422 |
| L08 | Owner mobile reconcile success và paid snapshot | Pass; Booking Confirmed/Request Hired, giữ v1 (2×150000), không lấy v2 (3×100000); không hủy UC16 hoặc sửa quote sau Hired |
| L09 | Request chưa thuê riêng: expectedReview, Owner confirmation/Keep/Cancel, duplicate/post-cancel | Pass; expectedReview sai 409, Backer cancel 404, duplicate cancel và interest mới sau Cancelled 409 |
| L10 | Xem lại Pet Profile ở 390/1440, hired Backer đọc booking snapshot | Pass; Pet fields giữ nguyên, Backer thấy v1/300000.00, listing test Paused |

### Dữ liệu, provenance và hạn chế

Chỉ tạo hai tài khoản acceptance mới (ID/email giả nằm trong validation), một listing, một pet, hai request và một booking test. Listing hiện Paused; booking Confirmed tương lai và request Cancelled được giữ làm lịch sử riêng để đối chiếu. Không sửa booking, pet, profile, quotation hoặc credentials seed có sẵn; không reset/seed/migrate hoặc nối trực tiếp DB Render. Persistence live được xác minh qua API có quyền và reload UI, không gọi là truy vấn DB trực tiếp. Các phiên Owner/Backer độc lập; Playwright tự quản lý Chrome.

**LIVE-CONFIG-01 — Closed / Pass sau reset production:** ba tài khoản đã đạt login, màn hình vai trò, session và logout theo matrix. Lỗi 400 trước reset giữ nguyên trong lịch sử, không coi là lỗi code đã được reviewer sửa. [Evidence](evidence/w1-live-final/demo-accounts-after-reset.json).

**Deployment provenance — Closed / Pass:** GitHub commit status Vercel trực tiếp ghi Deployment has completed cho c7585f2 lúc 21:07:14 +07:00; liên kết deployment và diff được lưu trong evidence mới. Việt xác nhận production alias và mốc 21:06; không gọi hai thời điểm này là một. Runtime không đổi từ ba90b60; OpenAPI production khớp c7585f2. Không nhận ảnh Deployment, không có marker SHA công khai; liên kết production alias dựa xác nhận Việt có bằng chứng trực tiếp bổ trợ, không tuyên bố đã đọc dashboard hoặc tự deploy. [Evidence](evidence/w1-live-final/deployment-provenance-followup.json).

**Advisory — Accepted risk / known risk:** Việt xác nhận giữ Prisma 6 và chấp nhận rủi ro. Giữ nguyên bốn High package entries từ hai advisory trong audit lịch sử; không nâng cấp package/lockfile hoặc chạy audit mới. Cơ sở bàn giao là duy trì major version đã tích hợp/kiểm thử; đề xuất npm trước đó chuyển major Prisma, cần đánh giá tương thích riêng ngoài phiên chốt tài liệu. Đây là lý do phạm vi/tương thích được ghi trong handoff, không phải phân tích exploit mới do Việt cung cấp. Chưa chứng minh exploit path qua route W1; không suy ra advisory đã sửa, không ảnh hưởng hoặc bảo đảm an toàn. Gate quyết định advisory đã xử lý bằng risk acceptance, known risk tiếp tục do Việt/Phong theo dõi. [Quyết định và review](evidence/w1-live-final/final-review-risk-decision.json).

Hai ảnh đầu chụp giữa entrance animation đã loại khỏi portable evidence; ba hình live ổn định đã xem trực quan, không chỉnh ảnh hoặc thay thiết kế. Một check phụ của harness dùng nhầm GET /api/listings/{id} (route chỉ PUT), đã sửa cách kiểm chứng sang UI /listings và xác nhận Paused; không phải lỗi ứng dụng, không lặp lại thao tác nghiệp vụ. Lượt login seed ban đầu timeout được phân loại bằng response 400/VALIDATION, không tính thành lỗi chức năng mới.

**Nội dung sẵn để Châu gửi Việt (chưa gửi):** Đã retest sau reset: Owner/Backer/both đều Pass login, màn hình vai trò, session độc lập và logout; LIVE-CONFIG-01 đóng. Đã cập nhật evidence/screenshot và giữ riêng các lượt lịch sử. Provenance Closed, advisory Prisma 6 accepted known risk. W1 functional acceptance hoàn tất; T19 chỉ còn model/report/RTM và final group sign-off. Nhờ Việt review commit mới nhất của PR #5 và merge khi phù hợp. Không có sửa runtime/DB/dependencies hoặc deploy từ agent.

**Kết luận hiện hành:** D-01 đồng bộ; I-01/11 conflict Resolved; INT-TEST-01 Closed. **T00–T18 Done; T19 Partial** chỉ còn đồng bộ UML/ERD/RTM/report Stage 3 (owner từng mô hình và nhóm) và final group sign-off (Châu/nhóm). **Phần triển khai, tích hợp và nghiệm thu chức năng web thuộc trách nhiệm Châu đã hoàn tất; không còn task phát triển hoặc kiểm thử web cần Châu thực hiện trong phạm vi đã thống nhất.** LIVE-CONFIG-01 và deployment provenance Closed; Prisma 6 giữ nguyên với advisory accepted known risk của Việt, tiếp tục theo dõi bởi Việt/Phong. Không cộng các invocation thành tổng test giả. Việt review delta tài liệu và merge PR #5 khi phù hợp; agent không merge/deploy.

---

## I-01 — Bàn giao conflict và đối chiếu remote

**Lịch sử đối chiếu trước bàn giao chính thức; trạng thái hiện hành ở phần nghiệm thu cuối phía trên.**

**Cập nhật 19/12/2026:** Châu cung cấp functional cross-review W1 của Nguyên trên [PR #4](https://github.com/Vitchann/PetBacker-academic-clone/pull/4), head `0bb77e6`, base lúc review `2dd67a3`: **76/76 unit, 11/11 UI/API/DB độc lập Pass**, không có lỗi chức năng W1 chặn review trong phạm vi đã kiểm tra. Đây là kết quả reviewer được bàn giao, không phải suite chạy lại bởi agent hoặc integration acceptance.

Thông tin I-01 bàn giao nêu 11 file conflict do Việt xử lý. Fetch đọc mới nhất thấy `origin/integration/stage3` và `origin/main` ở **`6195f6e84380db69c5bde1183ebf95277d213da0`**, chứa merge **`a529416`** (parents `2dd67a3`, `0bb77e6`), fixture fix `ba90b60`, rồi API/OpenAPI docs `6195f6e`. PR #4 head qua Git ref vẫn `0bb77e6`. `git show --remerge-diff a529416` xác định đúng 11 file bên dưới. Quan sát ancestry không xác nhận PR đã merge/approve trên GitHub hoặc Việt đã bàn giao source cuối. Agent không tạo merge, resolve hoặc push source nào vào integration/main.

Đối chiếu source remote `6195f6e` với local **`bf83197` đã Pass 165/165** (giữ nguyên worktree/checkpoint):

| File conflict | Kết quả đối chiếu và điểm phải giữ |
|---|---|
| `docs/API.md` | Remote bổ sung lỗi 400/404/409/422 và rule payment đã chốt; giữ expectedVersion/amount, snapshot cũ, request-wide Pending/reconcile. Không lấy prose cũ ghi đè contract mới |
| `docs/W3.md` | Khớp local; giữ phạm vi và bàn giao W3 |
| `src/app/requests/[id]/page.tsx` | Khớp local: dùng Owner quotation component của W1; bỏ QuoteCard cũ trùng, giữ đúng request/Backer/version và trạng thái action |
| `src/app/services/[id]/page.tsx` | Remote đọc query một lần qua readQuery và đưa preview Notice lên trước Back to results. Giữ returnTo đã kiểm tra, Listed-only Contact, public preview không Save/Contact listing của chính mình |
| `src/backend/schemas.ts` | Khớp local: giữ Decimal input string/number tối đa hai decimals của base, expectedVersion; đồng thời strict Pet/photo, partial draft và expectedReview của W1 |
| `src/backend/services/bookings.ts` | Khớp local và base `2dd67a3`: giữ `Prisma.Decimal.equals` ở initial/reused attempt, W2 participant ACL/paid/state guards, snapshot quotation/version/items/amount/currency và idempotency; không thay bằng so chuỗi `toFixed(2)` |
| `src/backend/services/jobs.ts` | Khớp local: giữ matching/policy của W3, current-version items và revision chỉ trước Hired; W1 cancellation/visibility không bị bỏ |
| `src/backend/services/requests.ts` | Chỉ đổi thứ tự import. Giữ expectedReview dưới request lock, partial-date merge, Listed-only target lock, ownership, lifecycle, Pending/Succeeded cancellation guards và history |
| `src/frontend/components/photo-uploader.tsx` | Khớp local: giữ cả `disabled` của W1 và `onBusyChange` của W2; không ghi đè mất một prop |
| `tests/e2e/quotation-versions.spec.ts` | Khớp local sau `ba90b60`: fixture có ảnh Owner-owned, giữ same-total revision/Pending/snapshot/retry assertions và các ca W3 |
| `tests/e2e/rules.spec.ts` | Khớp local: giữ Failed cho phép revision và stale consent 409; không bỏ assertion để ghép Pass |

So toàn bộ `src`, `tests`, `prisma`, package/lockfile và Playwright config: chỉ khác **hai file source** là service page và thứ tự import requests nêu trên; test/schema/migrations/dependencies không đổi. Checkout, messages/support, completion/closure/paid cancellation và payment engine khớp local. Không tạo schema/migration hoặc sửa module thành viên khác.

**Gate tiếp theo thuộc Việt/Châu:** chốt commit resolve chính thức và xác nhận kết quả integration gắn đúng commit. Với diff hiện quan sát, ưu tiên kiểm tra public preview (own listing không Save/Contact) và Back to results giữ query/context; nếu source cuối có thêm delta thì mở rộng kiểm tra đúng phần ảnh hưởng và regression cần thiết. Không chạy lại T00–T17/full cross-review vì D-01, không gán 165/165 của `bf83197` cho `6195f6e`, không tự đánh I-01/integration acceptance Done. Không có lượt test mới, ảnh/RTM hoặc DB thao tác nào trong cập nhật tài liệu này.

**Nội dung sẵn để Châu gửi Việt (chưa gửi):** Đã retest sau reset: Owner/Backer/both đều Pass login, màn hình vai trò, session độc lập và logout; LIVE-CONFIG-01 đóng. Đã cập nhật evidence/screenshot và giữ riêng các lượt lịch sử. Provenance Closed, advisory Prisma 6 accepted known risk. W1 functional acceptance hoàn tất; T19 chỉ còn model/report/RTM và final group sign-off. Nhờ Việt review commit mới nhất của PR #5 và merge khi phù hợp. Không có sửa runtime/DB/dependencies hoặc deploy từ agent.

## Kiểm chứng local đã nghiệm thu — 19/12/2026

| Source đã fetch/xác minh | Commit và kết luận ancestry |
|---|---|
| W1 đã push origin/web/chau-owner | `360fb061b0cc05c87257f51ab38b775369a2af47`; runtime vẫn mốc đã được nghiệm thu |
| W2 PR #1 | `1d294b36cf33b59702f2a1e7288edf44116ac7e4`, sửa isolation, giữ F01–F03 |
| W3 PR #3 / phong | `5486ed34e7848f5875f30b7c24e9e37cd041d533` |
| Main / W4 nền | `f7fda25718623cecae447cdcfe448a793051ac02`; branch W4 thêm docs/API tại `c503aae` |
| Remote integration/stage3 | `2dd67a37fe4d445193c697d41ec1550e8c400b37`: chứa W2/W3/W4/Pet Profile/main nêu trên, **chưa có W1** |
| Bản ghép đủ W1–W4 được kiểm thử | **`bf83197a38ceda31554a809cfb7d0ae3dc414dde`**, branch local `integration/chau-stage3-updated`, cùng worktree cũ |

Không chạy E2E rồi gán kết quả local cho remote `2dd67a3`. Bản local giữ các xử lý conflict W1 đã review ở `311409d`, merge checkpoint W1 đã push thành `d510d4e`, rồi merge remote integration mới thành `bf83197`. Lượt merge mới chỉ conflict `docs/API.md`: nhận mô tả Decimal/expectedAmount và version chính thức, giữ các phần W1 khác. Runtime services/checkout/schema/migrations auto-merge; không sửa code thành viên khác để làm Pass.

### Đối chiếu contract W3/W4

- `5486ed3` so với `27b769d`: `expectedAmount` nhận string/number thập phân tối đa hai chữ số, chuyển chuỗi rồi so bằng `Prisma.Decimal.equals` ở cả initial pay và reused attempt. `150000`, `150000.0`, `150000.00` cùng giá trị; lệch amount/version vẫn 409, quá hai decimals/invalid trả 400. Có một test R-04 mới; không thêm/đổi migration hoặc checkout.
- Main `f7fda25` riêng lẻ có pending/reconcile/retry nhưng chưa gửi expectedVersion. Remote integration đã có checkout version-aware từ W3/W4: expectedVersion/expectedAmount, request-wide Pending, giữ attemptKey khi outcome chưa rõ, paid quotation/version/items/amount/currency snapshot và reconcile success/failure. Không dùng checkout legacy trên main để ghi đè W1.
- W1 hiện gửi expectedAmount dạng chuỗi hợp lệ và expectedVersion đúng contract, nên **không cần sửa source W1**. Schema/migrations đúng ba file đã nghiệm thu; không tạo migration trùng, không chạy lại upgrade acceptance đã có vì migration source không đổi.
- Giữ motion/control styling bàn giao trên main trong bản ghép thử; không dựng lại UI, screenshot hoặc RTM. Lockfile/dependencies không đổi, tái sử dụng node_modules riêng của worktree; Prisma generate/build/typecheck/lint đều chạy lại trên source ghép mới.

DB mới sạch `petbacker_stage3_final_test`, local 55432; prepare-db chỉ migrate/truncate/seed DB này một lần đầu full invocation. DB demo/test gốc được snapshot read-only trước/sau. Cụm local có sẵn đã được khởi động lại, không init/reset hoặc sửa env/credentials. Raw evidence mới: `C:/Users/Windows/Documents/PetBacker-Stage3-final-evidence`.

**Kết quả mới: Pass local regression.** Build/typecheck/lint, **190/190 unit (13 files)** và **165/165 E2E trong một full invocation**, 0 fail/skip; desktop/tablet/mobile. Owner discovery→request→quotation→payment, same-total revision, Pending→reconcile success/failure→retry/cancel và các regression W1–W4 đều có trong suite. Playwright tự tạo/quản lý browser; không dùng phiên Chrome cá nhân. [Evidence mới](evidence/w1-w4-integration/latest-validation.json).

**INT-TEST-01: Closed trên `bf83197`.** Đọc DB sau suite: **50 fixture scopes**, tất cả isolated trước cleanup, **14 nhóm residual mỗi scope đều 0**; toàn DB không còn user/listing/request fixture W2. Happy Paws vẫn Listed/capacity **4**. Các invariant cancelled-paid, duplicate booking/success/review và snapshot mismatch đều **0**. Không tăng seed capacity, retry, skip hoặc nới assertion. Source integration sạch sau suite; root W1 177 source/config/test files vẫn khớp baseline được nghiệm thu.

**Migration/DB protection:** DB sạch áp dụng đúng init → `20261218000000_quotation_versions` → `20261218010000_pet_profile`, cả ba source giữ nguyên. DB demo và test gốc đều 28 bảng có digest/count trước–sau khớp; `.env` và hai file untracked ban đầu giữ nguyên. Không reset DB demo. Lần khởi động đầu phát hiện PostgreSQL local đã dừng, khởi động lại cluster có sẵn; chưa test nào chạy trước đó. Không đổi ứng dụng hoặc dependency để khắc phục.

**Kết luận tại lượt kiểm chứng local (lịch sử):** đề xuất **Approve PR #1 `1d294b3`**; local full regression đã xanh. Remote `integration/stage3` vẫn chưa có W1 nên chưa được gán Pass từ lượt local này. Việt cần nhận/review PR W1 và tái hiện merge resolutions theo báo cáo trước khi chốt nhánh nhóm; Nguyên cross-review W1, Việt/Phong đánh giá advisory, Châu/nhóm giữ các gate model/reviewer/live. T19 vẫn Partial cho các gate đó. Không tạo GitHub review, merge remote hoặc deploy.

Phần bên dưới là **lịch sử bản ghép `311409d`**, gồm 147/153 và Request changes tại thời điểm cũ; kết luận hiện hành ở mục cập nhật này.

---

Ngày 19/12/2026. Worktree `C:/Users/Windows/Documents/PetBacker-W1-W4-integration`, branch `integration/chau-stage3-local`. Đây là thử tích hợp riêng, không nhập các merge vào `web/chau-owner`, không merge main hoặc remote. Source W1 được bảo toàn.

## Source tham gia

| Workstream | Source |
|---|---|
| W1 Châu | `1d79906` (app/runtime như baseline đã nhận `4ccf4c8`; T17/T18 chỉ docs/evidence) |
| W3 Phong | `27b769d71824a4080d62b22c1933a2dd0d7f8f9c` |
| W4 Việt | `b1d82b3f13a17fbdaeffcf9e3b49e229473b1e7d` |
| W2 Nguyên | `a4cf878a6108755744b6bc4d16855d99d2079a79`, chỉ ghép sau khi retest độc lập F01–F03 có kết quả |

Fetch refs và kiểm tra diff/ancestry; merge-base chung `6d2b24cf143c006b16bf8e8eaba5670e776fe26f`. W1 đã có tích hợp chọn lọc quotation source nên merge full W3 phát sinh overlap thực tế. Không dùng ours/theirs nguyên file để bỏ mất phần đã nghiệm thu.

## Conflict và quyết định giữ source

| File/vùng | Xử lý trong worktree riêng |
|---|---|
| `requests.ts` | Giữ W1 partial draft, expectedReview, Listed-only target, row lock, cancellation transaction và lineTotal; thêm handed listingProblem/pet_policies ở Submit. Listed-only là contract W1 đã thống nhất trong bàn giao Phong; không hồi quy về Hidden được tạo request mới từ nhánh cũ |
| Owner request page | Giữ OwnerQuotationCard đã tách của W1, query version/ID và pending/reconcile/cancel controls; không thêm lại QuoteCard inline trùng lặp từ W3 |
| Public service page | Giữ search return/context, keyed FavoriteButton và Listed-only Contact; thêm preview read-only của Phong (Save/Contact disabled cho listing của chính Backer) |
| `jobs.ts` | Giữ BR-05 revisions, nhận matching/policy delta chính thức từ Phong; calendar/status/search UI cùng bản bàn giao |
| `docs/API.md` | Giữ mô tả W1 request/payment/cancellation; bổ sung decimal validation và matching của W3, không mất expectedVersion/item snapshot |
| `quotation-versions.spec.ts` | Giữ hai ca version W1 và teardown, thêm bốn ca W3 policy/calendar/preview/decline. Fixture Pet mới dùng `uploadPetPhoto(owner)` thay photos rỗng để tuân photo contract W1; giữ nguyên assertion nghiệp vụ |
| `rules.spec.ts` | Giữ cả sửa quote sau Failed và assertion stale pay 409 của W1 |
| W4 | Auto-merge bản auth/reset-link logging được bàn giao; không đổi credentials hoặc giá trị env local. `.env.example` chỉ nhận comment của source chính thức |
| W2 PhotoUploader | Conflict duy nhất khi ghép W2: giữ signature gồm cả `disabled` của W1 và `onBusyChange` của W2; giữ upload callback/finally và disabled input/remove controls. Bookings auto-merge đã kiểm tra giữ payment snapshot của Phong cùng guard lifecycle/notice của Nguyên |

Config timeout cold start và test timeout là thay đổi đã có trong source bàn giao Phong; không tăng retry, skip hay làm nhẹ assertion để vượt lỗi. Schema/migration/seed được đối chiếu riêng; không tạo migration trùng, không sửa migration đã bàn giao.

Local merge commits: `c49cf31` (W3 + conflict resolution), `6f41779` (W4), **`311409d185b3ef76d1843c94aa3a823061512b73`** (W2 sau retest Pass). Có ancestry đủ bốn source; không đưa các commit này vào W1. Tổng cộng tám file conflict qua hai lần merge, không conflict ở schema/migration.

## Môi trường và kiểm thử

DB riêng local 55432: `petbacker_w1_w4_integration_test` (clean/test) và `petbacker_w1_w4_upgrade_test` (restore từ backup demo chỉ đọc). Backup được xác minh trước migration; không reset/seed DB gốc. Cài mới dependencies riêng trong worktree, không dùng Prisma client/generated output của W1. Mọi lệnh ghi có guard đúng DB test.

Probe bổ sung dùng `petbacker_w1_w4_independent_test` và `petbacker_w1_w4_diagnostic_test`, đều mới và cùng cluster riêng local. DB full giữ nguyên dữ liệu sau 153 executions để kiểm tra lỗi, không bị probe truncate. Không tạo `.env` trong worktree; env override chỉ cho child process test.

Raw logs/evidence ngoài repo: `C:/Users/Windows/Documents/PetBacker-W1-W4-integration-evidence`. Full invocation **147/153 E2E Pass, 6 Fail (8,6 phút)**; không được ghi full regression Pass. Build/typecheck/lint Pass, **190/190 unit Pass**. Các probe trên DB khác được ghi riêng, không cộng để thay kết quả full.

| Kiểm tra độc lập | Kết quả |
|---|---|
| Clean install worktree / build / typecheck / lint | Pass, exit 0 |
| Unit | 190/190 Pass trong một invocation |
| Full E2E | **147 Pass / 6 Fail / 153**, 0 skip; INT-TEST-01 chưa xử lý |
| CR01–06 + INT07–09, DB riêng | **9/9 Pass**, 30,5 giây |
| Chạy nguyên source sáu execution lỗi + desktop flow đối chứng, DB sạch | **7/7 Pass**, 1,2 phút; không biến full thành 153/153 |
| Git diff-check / source status | Pass; integration worktree sạch, không đổi runtime/test sau merge commit |
| Clean migrations | Đủ init→quotation_versions→pet_profile; nguyên nội dung source chính thức |
| Upgrade bản sao demo | 27/27 bảng bảo toàn dữ liệu cột cũ; 13 Succeeded backfill v1, 1 Failed legacy null pair; Pet migration không replay |
| Integrity sau full và từng probe | 0 Cancelled request có Succeeded; 0 duplicate booking/request, duplicate Succeeded/booking, mismatched paid snapshot hoặc duplicate Review |

Một lần gọi diagnostic qua shell bị quote sai `--grep` nên **No tests found**, không có execution. Đã lưu lỗi lệnh và gọi trực tiếp Node CLI bằng argument array để chạy đúng bảy ca; không sửa test/config/assertion. Raw log reset link local được che token sau khi kiểm tra, không copy token/cookie vào repo.

Evidence portable: [validation](evidence/w1-w4-integration/validation.json), [occupancy và ID fixture](evidence/w1-w4-integration/full-occupancy-diagnosis.json), [full source/migration/invariants](evidence/w1-w4-integration/full-verification.json), [independent verification](evidence/w1-w4-integration/independent-verification.json), [upgrade](evidence/w1-w4-integration/upgrade-verification.json), [remote refs](evidence/w1-w4-integration/remote-refs.json). Hash runtime/migration trong verification được chuẩn hóa LF để so Git; checksum Prisma ghi riêng là checksum byte thực đã áp dụng, không đổi migration vì CRLF của Windows.

Hai ảnh đã xem trực tiếp và có [caption/hash](evidence/w1-w4-integration/manifest.json): [care + paid v1](evidence/w1-w4-integration/combined-care-snapshot.png), [public review](evidence/w1-w4-integration/combined-public-review.png). [Lifecycle DB](evidence/w1-w4-integration/combined-lifecycle.json), [capacity race](evidence/w1-w4-integration/capacity-race.json), [reset outcome không token](evidence/w1-w4-integration/reset-outcome.json). Harness/config chạy thật lưu `.txt` cùng evidence để reviewer đối chiếu; không nhập thành test W1.

### INT-TEST-01 — Medium — Lịch sử lỗi fixture tại 311409d; đã đóng ở bản tích hợp bàn giao

- **Owner xử lý:** Nguyên (fixtures N2/N3) và Việt (integration runner/isolation); phối hợp Phong xác nhận matching. Chưa có bằng chứng lỗi capacity engine của Phong hoặc mất tiến độ W1.
- **Vị trí:** [`n2.spec.ts:16`](https://github.com/Vitchann/PetBacker-academic-clone/blob/a4cf878a6108755744b6bc4d16855d99d2079a79/tests/e2e/n2.spec.ts#L16), [`n3.spec.ts:17`](https://github.com/Vitchann/PetBacker-academic-clone/blob/a4cf878a6108755744b6bc4d16855d99d2079a79/tests/e2e/n3.spec.ts#L17): helper `fixture()` ghi trực tiếp booking Confirmed dùng chung listing seed, thiếu cleanup cho từng fixture; afterAll ở dòng 68/69 chỉ disconnect DB. `tests/e2e/prepare-db.ts:15` chỉ dọn một lần trước toàn invocation. `jobs.ts::listingMatches/usableListings` và `matching.ts::fitsCapacity` là nơi từ chối đúng điều kiện sau khi dữ liệu tích lũy.
- **Tái hiện:** checkout `311409d`, DB test trống, migrate/seed theo config rồi chạy toàn `npm run test:e2e`. Không chạy N1/N2/N3 thành suite riêng ở giữa. Cả 48 ca W2 đều Pass nhưng để lại nhiều Confirmed fixtures chồng thời gian trên Happy Paws Boarding.
- **Mong đợi:** mỗi test có precondition độc lập, các fixture thử sai state/time không chiếm slot của test khác; full suite chạy hết hành trình mỗi ca và đạt regression gate.
- **Thực tế:** DB read-only xác nhận listing Listed, **capacity 4**, peak **9 pet Confirmed** trong khoảng request mặc định hôm nay→hai ngày tới, **11 row overlap**. Có notes `N2 test fixture`/`N3 test fixture`. Sáu ca sau thất bại ở setup/interest/quotation bằng 404 NOT_FOUND hoặc 422 RULE; chưa tới assertion của nghiệp vụ đang kiểm tra.
- **Sáu execution Fail:** `pet-ownership.spec.ts:84` W12; `public-listings.spec.ts:87` W08; `rules.spec.ts:84` invalid transitions; `workflows.spec.ts:68` dispute→cancel→refund; `flow.spec.ts:7` ở tablet768 và mobile390. Desktop flow trước các fixture W2 Pass. Không kết luận tablet/mobile UI bị lỗi từ setup failure này.
- **Đề xuất:** cleanup đúng ID fixture sau từng test, kể cả test thất bại, hoặc isolate DB cho các nhóm fixture. Giữ capacity/state guard và mọi assertion; không tăng capacity seed, bỏ test hoặc đổi retry để vượt gate. Agent không tự sửa tests/module của Nguyên/Việt.
- **Evidence:** `full-occupancy-diagnosis.json`, full log/error-context/trace ở gói local; bản portable và probe clean DB được đóng gói cùng báo cáo. DB full được giữ nguyên để nhóm đối chiếu; probe dùng DB mới, không truncate DB full.

**Chẩn đoán đã kiểm chứng:** cả sáu execution lỗi chạy lại trên DB sạch đều Pass; invocation chẩn đoán còn có desktop flow đối chứng, tổng 7/7. Source/config/assertion giống full, runtime worktree sạch. Nhận định lỗi isolation dựa trên cả diff, row DB và thí nghiệm DB sạch; vẫn cần Nguyên/Việt sửa và chạy lại **toàn bộ** suite để đóng finding.

### Catalogue kiểm chứng theo UC của nhóm

Đối chiếu [đặc tả Stage 3](https://docs.google.com/document/d/10KjgK_QvYNBMEyUKdMRaN_R3z9DB68Z_bdeuy1zsIIc/edit?tab=t.9bktjppxsslc): 30 UC bắt buộc = 23 M + 7 M-L; thêm UC07/26 E giữ phần có sẵn. Bảng dưới là **phạm vi kiểm tra local**, không phải 32 chứng nhận nghiệm thu hoặc 32 testcase cộng thêm. W1 có RTM chi tiết riêng; các module khác cần đúng reviewer theo phân công xác nhận.

| UC | Owner/mức triển khai | Test source hoặc kiểm tra tích hợp liên quan |
|---|---|---|
| UC01 | W1 · M | home-discovery, layout, flow |
| UC02 | W1 · M | service-search, discovery-recovery, flow |
| UC03 | W1 · M | public-listings, contact, flow |
| UC04 | W1 · M public profile | public-listings, layout |
| UC05 | W4 · M | flow đăng ký mới/confirm password; rules/ACL |
| UC06 | W4 · M | contact auth return; workflows login/logout, invalid credentials |
| UC07 | W4 · E | INT08: request link local, reset một lần, old password/session vô hiệu. Không coi test đổi password cũ là reset link đã kiểm tra |
| UC08 | W1 · M | pet-profile, pet-ownership, flow |
| UC09 | W1 · M | favorites persistence/ACL/concurrency |
| UC10 | W1 · M | request-draft/autosave/summary/hydration/recovery, contact, flow |
| UC11 | W1 · M | request-submit/history, flow |
| UC12 | W1 · M | owner-quotations, owner-quotation-versions, quotation-versions |
| UC13 | W2 · M | n1, flow, CR02/03 |
| UC14 | W4 · M-L mock payment | owner-quotation-versions, quotation-versions, rules, INT07/09 |
| UC15 | W2 · M | n2, flow, CR04/06, INT07 |
| UC16 | W1 · M | request-cancellation, workflows; Pending/reconcile guard |
| UC17 | W2 · M-L | n3, workflows; paid cancellation khác UC16 |
| UC18 | W2 · M-L intake | n3, workflows; không refund engine |
| UC19 | W2 · M-L intake | n3, workflows; BR-07/10 và report-only |
| UC20 | W4 · M | workflows profile/password/logout; không suy mọi account setting đã có |
| UC21 | W2 · M | n3 validation/private screenshot/intake |
| UC22 | W3 · M | workflows tạo listing/ảnh rồi tìm được từ W1 |
| UC23 | W3 · M | workflows edit rates/reload |
| UC24 | W3 · M | workflows pause/list/close; W07 Hidden/history |
| UC25 | W3 · M | quotation-versions preview read-only và share public URL |
| UC26 | W3 · E | quotation-versions Get more recommendations dùng public link; không gửi/nhận recommendation thật |
| UC27 | W3 · M-L config | workflows Save Instant Booking; chỉ configuration, không tự book/pay |
| UC29 | W3 · M | flow Jobs, quotation-versions calendar/search/status, policy tests |
| UC30 | W3 · M | quote revisions/decimal/policy, same-total/Pending/Failed snapshot tests |
| UC31 | W3 · M-L | workflows decline; quotation-versions hai Backer, một decline không chặn người kia |
| UC32 | W2 · M text/photo | n1, flow, CR01/03, INT07 |
| UC33 | W2 · M-L | n2, flow, CR04, INT07; Owner review illustration không lưu |

UC28 và UC34–40 không giao code. UC07 local reset không chứng minh delivery email thật hoặc thời gian hết hạn bằng đồng hồ thực; UC26 chỉ link/interface. Kết quả survey vẫn 9 Passed/15 Not Executed; bảng này không đổi khảo sát AS-IS.

Harness reviewer ngoài source chạy lại CR01–06 trên bản ghép và bổ sung INT07–09. INT07 giữ v1/300000 VND khi v2 đổi items nhưng cùng tổng, Pending chặn payment/cancel, reconcile success rồi text/photo care → complete → review → public listing; kiểm tra DB/ACL/review unique. INT08 chỉ thay mật khẩu của account fixture mới trong DB disposable, không thay tài khoản/credentials demo hoặc config; token chỉ đọc từ server log private, không đưa vào evidence tracked. INT09 dùng hai Owner khác nhau, mỗi người hai pet với listing capacity hai: chỉ một thanh toán/booking Confirmed/Hired. Đây là kiểm chứng bổ sung, không sửa module W4/W3/W2.

## Giới hạn nghiệm thu bản local — lịch sử

Kết quả local không thay cross-review theo phân công, model/UML/ERD sign-off, review bảo mật dependency, công bố PR hoặc deploy/live acceptance. **T19 còn Partial** cho các gate đó, kể cả khi mọi kiểm tra tích hợp local đạt. Không tự sửa lỗi nghiệp vụ module của thành viên khác; nếu phát hiện phải ghi owner/bằng chứng và dừng phần phụ thuộc.

**Kết luận lịch sử bản ghép `311409d` (được thay bằng cập nhật đầu báo cáo): Request changes cho gate integration test / T19 Partial.** Chưa nghiệm thu full W1–W4 vì INT-TEST-01; độc lập W1 và W2 F01–F03 giữ kết quả Pass. Không thực hiện review GitHub, merge main, push hoặc deploy. Việc tiếp theo: Nguyên/Việt sửa isolation, Phong review matching/capacity/migrations, chạy lại full suite cùng source cuối; Châu xem evidence và reviewer sign-off, sau đó Việt mới triển khai khi được phép và Châu kiểm tra URL live.
