# W2 — Retest F01–F03 của Châu

Ngày 19/12/2026. Báo cáo bổ sung cho cross-review ban đầu trên `c23a6bd1d4436ea671af839dfa30875793937c3e`, không xóa hoặc viết lại kết quả Request changes lịch sử. Chỉ thực hiện local; chưa comment, submit review hay approve PR.

**Trạng thái hiện hành theo bàn giao chính thức Việt:** **INT-TEST-01 đã xử lý trên bản tích hợp `ba90b60`**, full regression Việt 190/190 unit và 165/165 E2E Pass; 11 conflict đã resolve và main hiện `1a633bc` có cùng runtime. PR #1 đã merged, không còn yêu cầu resolve isolation hoặc Approve PR đang mở. Kết quả độc lập tại `a4cf878`/`1d294b3` và local `bf83197` bên dưới giữ nguyên theo từng commit; các đoạn Request changes/147/153 là lịch sử `311409d`, không là blocker hiện tại. Xem [nghiệm thu cuối integration/live](W1_W4_LOCAL_INTEGRATION.md#nghiệm-thu-cuối-trên-main-và-vercel--19122026). Không chạy lại cross-review hoặc suite đã hoàn thành.

**Cross-review sau resolve — 6195f6e:** Nguyên đã đóng I-01; build/typecheck/lint Pass, 81/81 unit W1 và 41/41 unit W2, 14/14 independent, 17/17 regression trong các invocation riêng theo kết quả được Châu xác nhận. Đây là follow-up source đã resolve, tách khỏi retest a4cf878/1d294b3 và live. [Evidence](evidence/w1-live-final/nguyen-post-resolve-review.json). Không chạy lại test hoặc đóng các gate T19 còn mở bằng kết quả này.

## Cập nhật PR #1 — 1d294b3

Sau fetch, `refs/pull/1/head` khớp branch `web/nguyen-service`: **`1d294b36cf33b59702f2a1e7288edf44116ac7e4`**. Diff từ `a4cf878` chỉ gồm ba spec N1/N2/N3, helper `w2-fixtures.ts`, tài liệu và evidence; **không có thay đổi `src`/schema/migration/package**. Các sửa sản phẩm F01–F03 giữ nguyên.

Đã tái sử dụng worktree detached `PetBacker-W2-retest`, build sản phẩm a4cf878 còn phù hợp vì runtime không đổi; DB mới `petbacker_w2_chau_updated_test` trên local 55432. Chạy đúng ba ca reviewer cũ **CR01/CR02/CR06: 3/3 Pass**, 41 giây trong một invocation. Giữ nguyên assertion POST/row/draft/GET verification/review unique; chỉ đổi DB guard/path và bỏ lệnh chụp ảnh, không tạo lại bộ screenshot đã nghiệm thu. Không chạy lại toàn bộ cross-review hay T17.

Fixture mới dùng UUID/actor/listing/request/quotation/booking riêng cho từng test, listing Paused và location riêng từ khi tạo, không tham gia directory/matching của seed. `finally` đóng contexts trước cleanup theo FK, chỉ xóa graph sở hữu rồi assert 14 nhóm residual bằng 0. Ca mới mô phỏng failure còn kiểm tra graph khác không bị xóa. Scope N3 ticket count chuyển sang actor riêng, không làm nhẹ validation assertion.

**Regression gate INT-TEST-01: Closed trên bản ghép local `bf83197`.** Một full invocation **165/165 E2E Pass**, 0 fail/skip; build/typecheck/lint và **190/190 unit Pass**. 50 fixture scopes có audit isolated trước cleanup và 14 nhóm residual đều 0; seed Happy Paws vẫn Listed/capacity 4. Không đổi capacity, retry, skip hoặc assertion. Ba reviewer cases trên `1d294b3` **3/3 Pass**. [Evidence mới](evidence/w2-retest/latest-validation.json), [gate tích hợp](W1_W4_LOCAL_INTEGRATION.md). **Đề xuất Approve PR #1 tại `1d294b3`**; đây là đề xuất cho Châu, chưa submit review/approve.

## Source và phạm vi

- PR [#1](https://github.com/Vitchann/PetBacker-academic-clone/pull/1), branch `web/nguyen-service`, head mới `a4cf878a6108755744b6bc4d16855d99d2079a79`. `git ls-remote origin refs/pull/1/head` và ref branch sau fetch cùng hash. Không dùng nội dung trang PR cache cũ để suy head hiện hành.
- Commit mới có diff sửa rõ F01–F03, cập nhật `docs/handoffs/W2_Nguyen.md`, tám ca regression mới và fixture hỗ trợ schema có/không quotation version. Đã đọc source sửa và test, không chỉ dựa kết quả tác giả báo cáo.
- Worktree detached riêng `C:/Users/Windows/Documents/PetBacker-W2-retest`; cài mới bằng `npm ci`, không sửa code W2.
- PostgreSQL 16.16, cluster local 55439; DB mới `petbacker_w2_chau_retest_test`. Không dùng DB W1/demo hoặc DB review cũ. Phiên Owner/Backer/competing Backer độc lập; kiểm tra row thật bằng Prisma.
- Raw logs và independent harness: `C:/Users/Windows/Documents/PetBacker-W2-retest-evidence`. Giữ ngoài Git các output có session/network metadata.

## Tiêu chí retest và thay đổi source

| Finding cũ | Sửa tại head mới | Kiểm chứng độc lập bắt buộc |
|---|---|---|
| F01 Medium — submit Care Update liên tiếp lưu trùng | `booking-actions.tsx`, UpdateDialog dùng ref khóa đồng bộ trước await, mở khóa trong finally | Hai requestSubmit cùng tick, giữ POST rồi thả; đúng một POST/một CareUpdate và reload chỉ một bản |
| F02 Medium — response tin A xóa draft B | `messages.tsx`, Thread tăng revision khi soạn, chỉ xóa draft nếu revision khớp lượt gửi | Giữ response A; soạn B; thả A; A persist, B giữ nguyên |
| F03 Medium — closure đã commit nhưng mất response, UI stale | `booking-completion.tsx`, ReviewDialog kiểm tra booking/review sau lỗi chưa rõ outcome hoặc 409; chỉ reset khi xác nhận thành công, chặn gửi lại khi chưa xác minh; có Check saved result | POST đã commit rồi abort response; có GET xác minh, UI Reviewed/dialog đóng, DB Closed; một POST và một Review, reload giữ rating/comment |

Independent CR06 cũ chứa các assertion quan sát lỗi cũ (đợi alert rồi retry 409) trước assertion phục hồi mong đợi. Harness retest thay phần trung gian đó bằng assertion outcome đúng ở trên, đồng thời thêm đếm POST/GET, kiểm tra DB và reload. Không thay handed tests, không giảm acceptance criterion; bản harness cũ được giữ nguyên ở thư mục review ban đầu và bản sao trước retest. Đây là điều chỉnh harness của reviewer ngoài repo W2, không sửa source để làm Pass.

CR03 kiểm tra text-only care update/Owner retrieval/competing Backer; CR04 tạo request→quote→paid booking thật, từ chối Owner close sớm, Backer complete, concurrent close một thành công/một conflict và một review; CR05 kiểm tra W2 ở 1440/768/390, không horizontal overflow. Cùng bộ N1/N2/N3 bao phủ text/photo, authorization, time/state/media, BR-07/BR-10, report-only/cancel/refund/dispute/support và private attachments.

## Kết quả

Không cộng các bộ riêng thành một full-suite invocation.

| Invocation | Kết quả đã đo |
|---|---|
| npm ci / build / typecheck / lint | Pass, exit 0 |
| npm test | 71/71 Pass |
| playwright.w2.config.ts | 48/48 Pass |
| flow/layout/rules/workflows regression | 22/22 Pass, gồm desktop/tablet/mobile |
| Sáu ca reviewer độc lập | **6/6 Pass** trong invocation cuối, 24,8 giây; CR01/CR02/CR06 xác minh F01/F02/F03 |

Hai lượt harness trước ghi 5 Pass/1 Fail mỗi lượt: CR06 dừng ở selector Your review exact không khớp optional label; sau đó ở kỳ vọng badge Closed thay vì milestone Reviewed. Đây là lỗi harness của reviewer. Đã giữ cả hai raw invocation và sửa riêng harness ngoài source, không dùng chúng làm bằng chứng F03 Pass, không giảm assertion nghiệp vụ.

Source verification: 137 runtime/config/test/schema files có hash; git diff so với a4cf878 rỗng, git status sạch.

[Validation và tên từng ca](evidence/w2-retest/validation.json); [manifest/captions](evidence/w2-retest/manifest.json). Ba ảnh đã được xem trực tiếp: [F01](evidence/w2-retest/f01-one-update.png), [F02](evidence/w2-retest/f02-retained-draft.png), [F03](evidence/w2-retest/f03-recovered-closure.png). [DB F01](evidence/w2-retest/f01-db.json), [draft/DB F02](evidence/w2-retest/f02-db-and-draft.json), [closure DB F03](evidence/w2-retest/f03-persisted-closure.json). Harness/config thực tế được lưu dưới dạng `.txt` trong cùng thư mục để review, không đưa thành test W1; import paths trỏ worktree retest riêng đã nêu trên.

| UC | Kết quả local sau retest | Evidence chính |
|---|---|---|
| UC13 Messaging | Pass; F02 đã gỡ, giữ draft mới và conversation isolation | N1, CR02/03 |
| UC15 Closure/Owner review | Pass; F03 đã gỡ, DB Closed + một review, UI Reviewed | N2, CR04/06 |
| UC17 Paid cancellation | Pass trong prototype; đúng actor/state/BR-07, khác UC16 | N3, rules/workflows |
| UC18 Refund | Pass M-L intake, không xử lý hoàn tiền | N3 |
| UC19 Dispute | Pass M-L intake/report-only; BR-10 không tự áp 48h chưa thống nhất | N3 |
| UC21 Support | Pass; validation/context/private attachments và recovery | N3 |
| UC32 Care updates | Pass; F01 đã gỡ, text/photo, Owner retrieval và ACL | N1, CR01/03 |
| UC33 Backer completion | Pass M-L, illustration Owner review không persist | N2, CR04 |

**Kết luận local:** F01–F03 **đã sửa và retest Pass** trên đúng head `a4cf878`; không còn ba finding Medium này trong snapshot retest. Không phát hiện finding Critical/High/Medium/Low mới thuộc W2 trong phạm vi trên. Không suy rộng thành audit toàn bộ hệ thống hoặc nghiệm thu deploy. Advisory dependencies trong [handoff W1](W1_FINAL_HANDOFF.md) là finding tooling chung, không được đóng bởi retest W2.

**Lịch sử — đã được thay bằng kết quả `1d294b3` ở đầu báo cáo:** [INT-TEST-01 Medium](W1_W4_LOCAL_INTEGRATION.md) phát hiện fixtures N2/N3 không cleanup làm bão hòa capacity, khiến full suite ghép 147/153. Sáu execution lỗi Pass khi chạy riêng trên DB sạch, F01–F03 vẫn giữ Pass. Nguyên/Việt cần sửa isolation và retest full trước chốt integration. Vì vậy đề xuất Châu tiếp tục **Request changes cho gate tích hợp/test isolation**, không coi việc đóng F01–F03 là tự động approve PR.

## Nhận xét cũ trên a4cf878 — giữ lịch sử

> Đã retest head a4cf878 trên worktree và PostgreSQL test riêng. F01 (duplicate Care Update), F02 (draft tin nhắn mới bị xóa) và F03 (mất response sau closure commit) đều Pass bằng kiểm tra UI và DB thực. Bộ bàn giao 48/48, regression flow/layout/rules/workflows 22/22, harness reviewer cuối 6/6; unit 71/71 và build/typecheck/lint Pass. Các invocation được ghi riêng. Phạm vi BR-07/BR-10, report-only/cancellation/refund intake được giữ theo prototype đã thống nhất. Vui lòng dùng báo cáo W2_RETEST_CHAU.md và kết quả integration riêng khi quyết định review/merge; chưa có nghiệm thu live từ kết quả này.
>
> Còn INT-TEST-01 Medium trên bản ghép 311409d: fixture Confirmed N2/N3 dùng listing seed không cleanup tạo peak 9 pet trên capacity 4, làm sáu test sau lỗi ở setup. Full 147/153; chạy nguyên sáu execution lỗi cùng desktop đối chứng trên DB sạch đạt 7/7. Đề nghị Nguyên phối hợp Việt isolate/cleanup fixtures, giữ nguyên capacity guard/assertions và chạy lại full trước chốt integration. Chi tiết và ID DB trong W1_W4_LOCAL_INTEGRATION.md.

## Nội dung mới để Châu gửi PR #1

> Đã retest PR head 1d294b3: F01–F03 Pass cả ba ca reviewer độc lập (UI và DB). Runtime giữ nguyên fixes tại a4cf878. Fixture isolation mới đã qua full regression bản ghép W1–W4 bf83197: 165/165 E2E, 190/190 unit, build/typecheck/lint Pass; 50 scopes cleanup sạch, seed capacity vẫn 4. INT-TEST-01 được đóng trên source này. Đề xuất Approve trong phạm vi review W2; không thay nghiệm thu live hoặc các sign-off chung. Chi tiết W2_RETEST_CHAU.md và W1_W4_LOCAL_INTEGRATION.md.

## Quy tắc kết luận

Local retest Pass chỉ gỡ ba finding trong snapshot đã kiểm tra. Châu vẫn quyết định review trên GitHub. Retest standalone W2 không thay kết quả ghép W1–W4 hoặc nghiệm thu URL live; xem [báo cáo tích hợp local](W1_W4_LOCAL_INTEGRATION.md) và [handoff W1](W1_FINAL_HANDOFF.md).
