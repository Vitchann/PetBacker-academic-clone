# W1–W4 — Kiểm chứng bản ghép local của Châu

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

### INT-TEST-01 — Medium — Fixture W2 làm bão hòa capacity trong suite gộp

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

## Giới hạn nghiệm thu

Kết quả local không thay cross-review theo phân công, model/UML/ERD sign-off, review bảo mật dependency, công bố PR hoặc deploy/live acceptance. **T19 còn Partial** cho các gate đó, kể cả khi mọi kiểm tra tích hợp local đạt. Không tự sửa lỗi nghiệp vụ module của thành viên khác; nếu phát hiện phải ghi owner/bằng chứng và dừng phần phụ thuộc.

**Kết luận bản ghép: Request changes cho gate integration test / T19 Partial.** Chưa nghiệm thu full W1–W4 vì INT-TEST-01; độc lập W1 và W2 F01–F03 giữ kết quả Pass. Không thực hiện review GitHub, merge main, push hoặc deploy. Việc tiếp theo: Nguyên/Việt sửa isolation, Phong review matching/capacity/migrations, chạy lại full suite cùng source cuối; Châu xem evidence và reviewer sign-off, sau đó Việt mới triển khai khi được phép và Châu kiểm tra URL live.
