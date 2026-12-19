# W1 — W01–W34 acceptance matrix

Mã W kế thừa `taskdecomposition.md`, không phải TC khảo sát chính thức. Source W1 `4ccf4c8`; T00–T16 đã được Châu xác nhận. **T17 chốt 101/101 E2E Pass (một invocation cuối, 6,5 phút), 144/144 unit Pass**; toàn bộ W01–W34 được đối chiếu bằng các spec dưới đây. Không cộng số dòng acceptance vào số test executions.

DB riêng `petbacker_w1_final_test`; Owner/Backer/outsider dùng contexts độc lập, fixtures gọi API thật và khi cần query Prisma. Tên file liên kết vào test source; từng file có nhiều assertion quyền/state/data và có thể bao phủ nhiều W. Đầu vào là dữ liệu giả/ngày tương đối, không phải dùng lại ID của invocation trước.

| W | UC / FR | Input / trigger | Expected và actual được kiểm tra trong source | Spec thực tế | Kết quả |
|---|---|---|---|---|---|
| W01 | UC-01 / FR-01 | Guest đổi category trên Home | Category/kết quả đổi, giữ location/pet type; không bắt login; DB fail có Retry riêng | [home-discovery](../tests/e2e/home-discovery.spec.ts), [recovery](../tests/e2e/discovery-recovery.spec.ts) | Pass — T17 |
| W02 | UC-02 / FR-02 | HCMC + species/weight + sort hai chiều | Một policy khớp species/weight; price sort số, chỉ Listed | [service-search](../tests/e2e/service-search.spec.ts) | Pass — T17 |
| W03 | UC-02 / FR-02 | Detail → Back, URL/reload/tab, navigation chậm | Giữ filters/sort/page; response cũ không ghi đè mới | [service-search](../tests/e2e/service-search.spec.ts) | Pass — T17 |
| W04 | UC-02 / FR-02 | Nơi không có kết quả và lỗi DB/network | Empty có Clear; error có Retry, không hiện thành công/rỗng giả | [service-search](../tests/e2e/service-search.spec.ts), [recovery](../tests/e2e/discovery-recovery.spec.ts) | Pass — T17 |
| W05 | UC-03 / FR-03 | Result card → detail → Share | Giá chính/đơn vị/ảnh/policy và URL khớp, ảnh lỗi có fallback | [public-listings](../tests/e2e/public-listings.spec.ts) | Pass — T17 |
| W06 | UC-03 / FR-03 | Signed-in, guest login, guest registration Contact Now | Giữ đúng listing/category/Backer đích sau auth; không tạo general thay thế | [contact](../tests/e2e/contact.spec.ts) | Pass — T17 |
| W07 | UC-03 / FR-03 | Hide trước POST/PATCH/Submit hoặc auth return | Listed-only cho request đích mới; lock/recheck, không conversation/fallback; URL cũ chỉ đọc | [contact](../tests/e2e/contact.spec.ts) | Pass — T17 |
| W08 | UC-04 / FR-19 | Profile/listing, review nhiều hơn 50, closure review mới | Đúng Backer/public data; count/average toàn bộ; review hợp lệ xuất hiện một lần | [public-listings](../tests/e2e/public-listings.spec.ts), [layout](../tests/e2e/layout.spec.ts) | Pass — T17 |
| W09 | UC-08 / FR-05 | Pet fields đầy đủ và optional bỏ trống | Ảnh thuộc Owner, basic/sex/birthdate hợp lệ; optional null/omitted đúng; legacy ảnh trống vẫn sửa | [pet-profile](../tests/e2e/pet-profile.spec.ts) | Pass — T17 |
| W10 | UC-08 / FR-05 | Invalid fields/future birthdate, upload lỗi rồi sửa | Lỗi giữ input hợp lệ, retry/lưu/reload/update selector đúng; không trôi ngày theo timezone | [pet-profile](../tests/e2e/pet-profile.spec.ts) | Pass — T17 |
| W11 | UC-08 / FR-05 | O2 read/update/delete/select pet O1 và ảnh | Backend từ chối, không đổi record/media gốc hoặc lộ private fields | [pet-ownership](../tests/e2e/pet-ownership.spec.ts) | Pass — T17 |
| W12 | UC-08 / FR-05 | Delete pet chưa dùng / draft / có lịch sử | Confirmation; unused xóa, history archive; deselect chỉ xóa link; archived pet chặn Submit | [pet-ownership](../tests/e2e/pet-ownership.spec.ts), [summary](../tests/e2e/request-summary.spec.ts) | Pass — T17 |
| W13 | UC-09 / FR-06 | Save/remove, auth/reload/logout/login | Một Favorite, persist theo Owner, guest phải auth, lỗi không false success | [favorites](../tests/e2e/favorites.spec.ts) | Pass — T17 |
| W14 | UC-09 / FR-06 | Concurrent PUT/DELETE, hai tab, đổi user, Hidden | Idempotent; refresh cùng DB; không lẫn user; Hidden chỉ đọc/bỏ lưu, không đặt mới | [favorites](../tests/e2e/favorites.spec.ts) | Pass — T17 |
| W15 | UC-10 / FR-07/08 | Hai draft general/target và Make a request mới | ID/context độc lập, category/target bất biến, không ghi đè draft cũ | [request-draft](../tests/e2e/request-draft.spec.ts) | Pass — T17 |
| W16 | UC-10 / FR-07/08 | Chọn hai pet rồi bỏ một; thêm pet trong flow | RequestPet và Summary đúng, không xóa profile Pet; pet mới persist thật | [autosave](../tests/e2e/request-autosave.spec.ts), [summary](../tests/e2e/request-summary.spec.ts) | Pass — T17 |
| W17 | UC-10 / FR-07/08 | Thiếu nơi/pet/pickup, ngày đảo; pickup No/notes rỗng | Chặn thiếu/sai; false là No hợp lệ, notes tùy chọn; lỗi đúng field/step | [autosave](../tests/e2e/request-autosave.spec.ts), [submit](../tests/e2e/request-submit.spec.ts) | Pass — T17 |
| W18 | UC-10 / FR-07/08 | Nhập nhanh nhiều field rồi reload/exit | Save nối tiếp, latest input persist; không stale overwrite/Saved sớm | [autosave](../tests/e2e/request-autosave.spec.ts) | Pass — T17 |
| W19 | UC-10 / FR-07/08 | Lỗi PATCH/response chậm rồi phục hồi | Giữ input, Retry/Save and exit an toàn; không báo đã lưu khi chưa xác minh | [autosave](../tests/e2e/request-autosave.spec.ts) | Pass — T17 |
| W20 | UC-10 / FR-07/08 | Summary Edit từng field 390/768/1440 | Quay Summary sau save; duration/dữ liệu đúng, không Submit ngầm; hydration giữ input đầu | [summary](../tests/e2e/request-summary.spec.ts), [hydration](../tests/e2e/request-hydration.spec.ts) | Pass — T17 |
| W21 | UC-11 / FR-09 | Submit general, hai matched Backer | Cùng request xuất hiện thật trong Jobs, chưa tự quote/Hired | [submit](../tests/e2e/request-submit.spec.ts) | Pass — T17 |
| W22 | UC-11 / FR-09 | Target B1, thử B2 | Recipient/context đúng; B2 không nhận target; conversation đúng request/B1 | [submit](../tests/e2e/request-submit.spec.ts), [draft](../tests/e2e/request-draft.spec.ts) | Pass — T17 |
| W23 | UC-11 / FR-09 | Double/concurrent/lost Submit response | Một Submitted effect; read-before-retry; unknown chỉ Check; stale expectedReview 409 | [submit](../tests/e2e/request-submit.spec.ts) | Pass — T17 |
| W24 | UC-11 / FR-09 | O2 đọc/sửa/submit/hủy O1 | Owner scope server-side, không đổi dữ liệu người khác; unavailable/invalid ID rõ | [draft](../tests/e2e/request-draft.spec.ts), [history](../tests/e2e/request-history.spec.ts), [cancellation](../tests/e2e/request-cancellation.spec.ts) | Pass — T17 |
| W25 | UC-12 / FR-24 | Interest → B1 quote → B2 quote | Count 0→1→2; chỉ sent; đúng items/line rounding/total/currency/Backer và conversations | [owner-quotations](../tests/e2e/owner-quotations.spec.ts) | Pass — T17 |
| W26 | UC-12 / FR-24 | Edit/reorder rồi chọn B2, profile/chat rồi Back | Book It đúng ID/query version, không tạo Booking/Hired; live quote refresh đúng | [owner-quotations](../tests/e2e/owner-quotations.spec.ts) | Pass — T17 |
| W27 | UC-12 / FR-24 | v1 2×150k → v2 3×100k cùng 300k | Version/amount stale 409 trước payment; current items only; consent bỏ sau refresh/link cũ | [Owner versions](../tests/e2e/owner-quotation-versions.spec.ts), [handed versions](../tests/e2e/quotation-versions.spec.ts) | Pass — T17 |
| W28 | UC-12 / FR-24 + UC-14 dependency | Old Pending rồi edit, reconcile success | Khóa payment toàn request/Backer; snapshot/version/items/amount/currency cũ, một success | [Owner versions](../tests/e2e/owner-quotation-versions.spec.ts), [handed versions](../tests/e2e/quotation-versions.spec.ts) | Pass — T17 |
| W29 | UC-12 / FR-24 + UC-14 dependency | Old Failed rồi xem current và retry | Failed snapshot giữ nguyên; fresh consent/key cho version mới, cùng booking; lost-response giữ key cũ | [Owner versions](../tests/e2e/owner-quotation-versions.spec.ts), [handed versions](../tests/e2e/quotation-versions.spec.ts) | Pass — T17 |
| W30 | UC-16 / FR-25 | Keep rồi Cancel thật | Confirmation đúng RQ/service, Keep không ghi, Cancelled giữ history | [cancellation](../tests/e2e/request-cancellation.spec.ts) | Pass — T17 |
| W31 | UC-16 / FR-25 | Tab cũ quote/contact/pay/submit/patch/discard sau cancel | Server chặn hành động mới, chỉ history theo quyền; không quote sau commit cancel | [cancellation](../tests/e2e/request-cancellation.spec.ts), [workflows](../tests/e2e/workflows.spec.ts) | Pass — T17 |
| W32 | UC-16 / FR-25 | Pending đến muộn, quote đổi, cancel đua reconcile hai outcome | Pending 422; success Hired/View booking giữ paid snapshot; failure xét cancel lại; unknown phải check | [version cancellation](../tests/e2e/owner-version-cancellation.spec.ts), [cancellation](../tests/e2e/request-cancellation.spec.ts) | Pass — T17 |
| W33 | UC-16 / FR-25 | UC16 với Hired hoặc persisted Succeeded bị sai nhãn fixture | 409, không hủy request đã paid; không đổi Payment; dùng booking cancellation riêng | [cancellation](../tests/e2e/request-cancellation.spec.ts), [rules](../tests/e2e/rules.spec.ts) | Pass — T17 |
| W34 | UC-16 / FR-25 | Duplicate UI/API, hai tab, concurrent quote/pay/cancel | Một effect terminal nhất quán; không Cancelled + Succeeded; lỗi sau commit phục hồi không POST mù | [cancellation](../tests/e2e/request-cancellation.spec.ts), [version cancellation](../tests/e2e/owner-version-cancellation.spec.ts) | Pass — T17 |

Nguồn chính thức tham chiếu: UC-01/TC-07; UC-02/TC-08; UC-03/TC-09; UC-04/TC-10; UC-08/TC-12,23; UC-09/TC-13; UC-10/TC-01; UC-11/TC-03; UC-16/TC-18. UC-12 chưa có direct TC khảo sát. Survey status vẫn 9 Passed/15 NE; bảng web này không sửa survey status.

Raw evidence và command timestamps của T17 ở `.local/w1-final-acceptance/`; bản summary portable và link screenshots được chốt cùng [W1_FINAL_HANDOFF.md](W1_FINAL_HANDOFF.md). Test engine dùng Chromium/Chrome; không ngoại suy sang thiết bị thật/trình duyệt khác.


## Lịch sử live/demo follow-up — 19/12/2026, 21:41 (+07:00)

Không chạy lại W01–W34 hoặc unit/full E2E; các dòng trên vẫn là kết quả T17 tại source W1. Lượt bổ sung chỉ thực hiện ba login UC-05 (W4 dependency); cả ba bị từ chối nên chưa mở được màn hình Owner UC-08/11, W3 hoặc kiểm tra logout/session. Không tạo TC khảo sát hoặc tăng số W1 test.

| Tài khoản | Kết quả lượt bổ sung | Phạm vi |
|---|---|---|
| owner@petcare.test | Fail | Login HTTP 400; vai trò/logout/phiên Blocked; screenshot đã xóa và che password |
| backer@petcare.test | Fail | Login HTTP 400; vai trò/logout/phiên Blocked; screenshot đã xóa và che password |
| both@petcare.test | Fail | Login HTTP 400; vai trò/logout/phiên Blocked; screenshot đã xóa và che password |

LIVE-CONFIG-01 còn mở: ba ca login Fail bằng credential được cung cấp; vai trò/logout Blocked. Chưa đủ căn cứ quy thành lỗi runtime; Việt cần xác minh credential/seed live. Deployment provenance Closed bằng evidence GitHub/Vercel và Việt xác nhận; [evidence demo riêng](evidence/w1-live-final/demo-accounts-followup.json), [provenance](evidence/w1-live-final/deployment-provenance-followup.json). RTM W1 trong handoff giữ nguyên mã UC/FR/BR/W/TC, chỉ bổ sung trạng thái dependency live này; RTM/UML nhóm vẫn cần owner đồng bộ.


## Lịch sử retest credential mới Việt xác nhận — 19/12/2026, 21:47 (+07:00)

Ba UI login riêng: Owner **Fail 400**, Backer **Fail 400**, both **Fail 400**; vai trò/session/logout đều **Blocked**. Một API control Owner riêng **400 VALIDATION** xác nhận server từ chối cùng credential; không gộp invocation hoặc tăng số test W1. LIVE-CONFIG-01 chưa đóng. [Evidence UI](evidence/w1-live-final/demo-accounts-retest.json), [API control](evidence/w1-live-final/demo-login-api-control.json), [ảnh/captions/hash](evidence/w1-live-final/manifest.json). W01–W34, W1 144 unit/101 E2E và integration 190 unit/165 E2E giữ nguyên. Advisory đã được Việt chấp nhận như known risk, không phải kết quả test/security review mới; RTM/model Stage 3 vẫn do owner đồng bộ.


## LIVE-CONFIG-01 — Closed sau reset production, 19/12/2026

| Tài khoản | Login | Vai trò/màn hình đọc | Session | Logout và chặn protected read |
|---|---|---|---|---|
| owner@petcare.test | Pass 200 | Pass: Pets/Requests/Favorites | Pass, đúng Owner | Pass; Profile → login, API 401 |
| backer@petcare.test | Pass 200 | Pass: Jobs/own Listings | Pass, đúng Backer | Pass; Profile → login, API 401 |
| both@petcare.test | Pass 200 | Pass: Pets/Requests và Jobs/own Listings | Pass, cả hai nhóm độc lập | Pass; Profile → login, API 401 |

Đây là kết luận theo từng account: Owner từ invocation A; Backer/both từ B sau sửa phạm vi locator trùng footer trong harness. A cũng xác minh ba session đồng thời đúng danh tính và logout độc lập. Không cộng A/B, assertion hoặc lần chụp ảnh thành số test/suite mới. Scope phân quyền theo matrix hiện hành: đúng màn hình và danh tính/context, protected-read sau logout; không thay kết quả record-level ACL regression đã nhận. [Evidence và nguồn từng invocation](evidence/w1-live-final/demo-accounts-after-reset.json), [ảnh/caption/hash](evidence/w1-live-final/manifest.json). W01–W34, W1 144 unit/101 E2E và integration 190 unit/165 E2E giữ nguyên. T19 Partial chỉ còn đồng bộ model/report/RTM và final group sign-off; W1 functional acceptance hoàn tất.
