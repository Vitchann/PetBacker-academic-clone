# W1 — PR draft and reviewer checklist

**Trạng thái hiện hành:** W1 đã push và PR #4 đã merged vào integration, merge commit a529416 có trong main mới nhất c7585f2; cả bốn PR merged đã được xác minh. D-01 đồng bộ trong nhánh handoff/chau-final-acceptance; [PR tài liệu #5](https://github.com/Vitchann/PetBacker-academic-clone/pull/5) đã được Châu mở vào main để Việt review; chỉ push cập nhật nhánh này, không tạo PR trùng. T18 Done, T19 Partial chỉ cho LIVE-CONFIG-01 (Việt xác minh credential/seed live; Châu chỉ retest login/vai trò/logout khi có credential đúng), advisory review (Việt/Phong), đồng bộ UML/ERD/RTM/report Stage 3 (owner từng mô hình và nhóm), final group sign-off (Châu/nhóm). Deployment provenance đã đóng. I-01 đã được Nguyên đóng trên 6195f6e; các invocation 81 W1 unit / 41 W2 unit / 14 independent / 17 regression và build/typecheck/lint Pass giữ riêng với lịch sử/live.

**INT-TEST-01 và 11 conflict đã xử lý** trên bản tích hợp `ba90b60` theo bàn giao Việt; không còn việc resolve/isolation phải làm lại. Các ghi chú merge/draft phía dưới giữ làm lịch sử theo source. Kết quả Backer Jobs/send quote/payment đã có, bổ sung L11 chỉ đọc UI Booking Pass; local đã kiểm tra và chỉ migrate quotation còn thiếu sau backup, không reset/reseed.

**Lịch sử PR đã mở:** [PR #4](https://github.com/Vitchann/PetBacker-academic-clone/pull/4), `web/chau-owner` → `integration/stage3`, snapshot được review head `0bb77e6` / base `2dd67a3`. Branch đã push thường. Theo kết quả Nguyên do Châu cung cấp, functional cross-review **76/76 unit và 11/11 UI/API/DB Pass**, không có lỗi chức năng W1 chặn review trong phạm vi đã kiểm tra. Không đồng nhất với GitHub Approve hoặc integration acceptance; [I-01 bàn giao Việt](W1_W4_LOCAL_INTEGRATION.md#i-01--bàn-giao-conflict-và-đối-chiếu-remote). Title/body dưới đây giữ làm nội dung draft lịch sử, không phải yêu cầu mở PR trùng.

Lịch sử: cơ chế phê duyệt tự động từng chặn lệnh lấy Git credential để gọi GitHub API, trả “blocked by policy”; agent không gửi thao tác tạo PR/comment/approve. PR #4 hiện đã tồn tại theo thông tin Châu, nên chặn cũ không còn là blocker mở PR. Không lấy credential, tạo PR trùng hoặc đổi security config trong lượt này.

## Suggested title

`W1: complete discovery and Owner request lifecycle with versioned quotations`

## Suggested description

```markdown
Owner flows now preserve the selected service and saved request across navigation,
authentication, validation errors and uncertain network results. Owners can manage
Pet Profiles and Favorites, submit general or targeted requests, compare the current
quotation revision, open the correct Book It link, and cancel an eligible unpaid
request without racing unresolved payments.

Scope: UC-01–04, UC-08–12 and UC-16 (W1 / C1–C3). Includes the officially handed-off
Pet Profile migration and selected quotation-version/payment-snapshot dependencies.
Quotation changes require fresh review even when the total stays the same; Pending
payments lock new attempts across the request and retain the paid revision on success.

Validation at the accepted W1 source 4ccf4c8, repeated for T17:
- 144/144 unit tests; 101/101 E2E tests in the final full invocation, no skips.
- Production build, TypeScript, ESLint and diff checks passed.
- Desktop/tablet/mobile flows; layout checks at 360/390/768/1440.
- Fresh and previously migrated test databases verified; original demo/shared DBs unchanged.
- The earlier browser interruption was confirmed by Chau as an accidental Task Manager
  termination, not an application failure; its evidence and the final passing run are retained.

Migration order: init -> 20261218000000_quotation_versions -> 20261218010000_pet_profile.
The two handed migrations are unchanged. Existing Pet Profile databases were tested
by restoring a backup into an isolated DB and deploying only the missing quotation migration.
Legacy Failed attempts may have null quotation/version because their original Backer
cannot be reconstructed from the current booking. Back up before any real migration.

Handoff / RTM / evidence: docs/W1_FINAL_HANDOFF.md,
docs/W1_FINAL_TEST_MATRIX.md, docs/evidence/w1-final/.
Clean-clone runbook: docs/W1_CLEAN_CLONE_RUNBOOK.md.
Payment/care/completion/support remain prototype scope; no real money moves.
This W1 PR does not by itself establish full W1–W4 or deployment acceptance.

Latest local full integration bf83197 (W1 360fb06, W2 1d294b3, W3 5486ed3,
remote integration 2dd67a3 including W4/main) passed 165/165 E2E in one invocation,
190/190 unit, build/typecheck/lint. INT-TEST-01 is closed: all 50 W2 fixture scopes
cleaned up, seed listing capacity remains 4. Three independent F01-F03 reviewer
cases passed on 1d294b3. Remote integration itself lacks W1 and was not executed;
these are local assembly results. No W1 runtime change or T17 rerun was needed.

Known dependency finding: npm audit reports four High package entries through the
Prisma/config chain from two advisories (deepmerge-ts/effect). Application-route
exploitability was not established. No dependency/config upgrade was made; Viet
and Phong need to assess this before final deployment/sign-off. See the handoff.

Reviewer: Nguyen (W1 cross-review); integrator: Viet.
Please review authorization, saved-state recovery, targeted-request visibility,
version/amount consent and request-wide Pending cancellation/payment gates.
```

Cập nhật đoạn validation/commit cuối nếu source đổi sau gói này; không dùng kết quả cũ cho source khác. Kết quả W2/T19 mới ghi riêng trong handoff, không sao chép số self-test hoặc gộp invocation. Không đính kèm `.env`, cookie/storage state, DB dump, raw trace hoặc mật khẩu demo.

## Pre-publish checklist cho Châu

- [x] Mười UC W1 và dependency được phân định, W01–W34 map đúng spec; khảo sát TC giữ 9 Passed/15 NE.
- [x] Commit T00–T16 được bảo toàn; T17 có full run mới và portable validation, 18 ảnh có English captions.
- [x] Migration source nguyên bản; Pet Profile không bị mất, chưa reset/migrate demo gốc.
- [x] Tracked audit không có private connection/session secret, backup hoặc raw trace; sample config kế thừa được phân loại riêng.
- [x] Châu đã xác nhận clean clone; latest local integration/retest có evidence mới trong handoff.
- [x] Châu xác nhận base `integration/stage3`, head `web/chau-owner`; diff/source và file nhạy cảm đã audit.
- [x] Đã được phép và push thường `web/chau-owner`; PR #4 đã mở đúng base.
- [x] Nguyên functional cross-review W1 Pass trên `0bb77e6`: 76 unit và 11 UI/API/DB độc lập; GitHub approval chưa được xác nhận.
- [x] Việt đã bàn giao integration, INT-TEST-01/11 conflict được xử lý và migration/contract source đã đối chiếu; advisory Việt/Phong vẫn tách riêng.
- [x] Việt xác nhận merge/deploy và áp migration Render; agent không thực hiện lại.
- [ ] Châu/nhóm chốt live acceptance và ngoại lệ credential/advisory/model; không coi deployment hoặc merged là tự động Pass mọi gate.

## Merge notes W1–W4

| Vùng chung | Cách giữ thay đổi |
|---|---|
| `schema.prisma`, migrations, seed | Giữ nullable Pet fields và cả hai migration chính thức; giữ quotation/version và seed Payment snapshot, không restore nguyên schema Phong làm mất Pet |
| `schemas.ts` | Giữ strict Pet/create-photo policy, partial request dates/expectedReview, handed decimal validation và expectedVersion; không dùng một phía ghi đè phía kia |
| `requests.ts` | Giữ W1 target Listed lock, draft/submit/cancel/recovery và lineTotal; ghép filter items theo version. Full W3 target-policy delta phải kiểm thử trên branch riêng |
| `jobs.ts` / quotation UI | Giữ revision append/history, current-version DTO/editability; full W3 matching/calendar/preview changes không được coi đã nhập chỉ vì T14 Pass |
| `bookings.ts` | Payment section/snapshot từ handoff Phong/Việt và lifecycle/DTO từ Nguyên phải cùng tồn tại; không chọn whole-file theirs/ours làm mất một phía |
| Shared components / private media | W2 PhotoUploader optional busy prop, private no-store, polling/completion components có ảnh hưởng upload/pet/chat/support; chạy lại regression |
| Auth | W4 b1d82b3 giới hạn log reset link trên deployment; giữ record-level ACL và local demo/test behavior. Không thay credentials/secrets |
| Tests/config | Giữ đủ assertion W1, handed version tests và W2 focused regressions. Fixtures phải cung cấp owner-owned photo và expectedVersion đúng contract, không nới validation để test Pass |

Thông tin W2 retest và integration source/commit/conflict cuối ở T19; chỉ nhập source vào integration worktree riêng, không merge thử vào W1/main.

## Tin nhắn lịch sử trước cross-review W1 (chưa gửi)

**Việt:** W1 đã push `web/chau-owner`, PR draft nhắm `integration/stage3`. Remote integration `2dd67a3` còn thiếu W1; bản ghép local `bf83197` đạt 165/165 E2E, 190/190 unit, build/typecheck/lint. INT-TEST-01 đã đóng bằng audit cleanup DB. Nhờ Việt review/nhận W1 và giữ các merge resolutions đã ghi; chưa merge/deploy tự động.

**Nguyên:** Retest `1d294b3` F01–F03 đạt 3/3 reviewer cases; full bản ghép 165/165, 50 fixture scopes sạch, capacity vẫn 4. Đề xuất Approve PR #1; Châu quyết định submit review. Nhờ Nguyên cross-review W1 theo PR draft và báo các finding trước khi chốt nhánh nhóm.
