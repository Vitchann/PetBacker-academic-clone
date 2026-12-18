# W1 — PR draft and reviewer checklist

**Local preparation; chưa gửi GitHub.** T18 tổng thể Partial vì acceptance gốc còn push, mở PR và Nguyên review. Theo yêu cầu offline, không tự thực hiện các bước này. Châu chọn nhánh tích hợp đích cùng Việt; không mặc định target main. Nội dung dưới có thể copy sau khi Châu kiểm tra commit cuối và gói T19.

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

Local integration 311409d passed build/typecheck/lint and 190 unit tests, but its
single full E2E invocation finished 147/153 with six setup failures. W2 fixture
bookings saturated shared listing capacity (INT-TEST-01); Nguyen/Viet need to fix
test isolation and rerun the full suite. Nine independent integration checks on a
fresh DB passed. W2 F01-F03 passed independent retest at a4cf878. These results are
separate from W1's 101/101 and do not convert the combined suite into Pass.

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
- [ ] Xem kết quả clean clone và local integration/retest mới trong handoff.
- [ ] Chọn đúng source tip, base/target branch và kiểm tra whole PR diff trước công bố.
- [ ] Châu cho phép push, sau đó người được chỉ định push/create PR.
- [ ] Nguyên cross-review W1; fixes thuộc W1 được retest trước reviewer approval.
- [ ] Việt/Phong review shared files, migration/contract, nhận bản integration đã kiểm chứng.
- [ ] Merge/deploy/live acceptance chỉ sau phê duyệt đúng trách nhiệm.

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
