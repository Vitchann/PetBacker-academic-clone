# W1 — Final handoff and report source

Châu · Team Leader / W1 · ngày 19/12/2026 · source W1 `web/chau-owner`; gói nghiệm thu cuối trên `handoff/chau-final-acceptance` từ main mới nhất `c7585f2`.

Bản này tổng hợp implementation thực tế để dùng viết final report; không thay thế sign-off của reviewer hoặc nghiệm thu bản deploy. Mốc được Châu xác nhận trước T17: `4ccf4c8` (T14–T16), giữ baseline T00–T13 `f91f36a`. Kết quả T17, clean-clone và T19 được chốt ở mục E/I; không dùng kết quả W1 để mặc định nghiệm thu W1–W4.

**Trạng thái hiện hành — 19/12/2026:** tài liệu dựa trên main `c7585f2` (commit mới chỉ sửa README); runtime/test/schema/migration giữ nguyên. Branch W1 đã push, PR #1–#4 đã merged. **D-01 đã đồng bộ trạng thái; INT-TEST-01 Closed; I-01/11 conflict Resolved.** Nguyên đóng I-01 trên `6195f6e`: build/typecheck/lint Pass, **81/81 unit W1**, **41/41 unit W2**, **14/14 independent**, **17/17 regression** trong các invocation riêng theo bàn giao được Châu xác nhận. Không cộng thành một bộ test, không thay kết quả lịch sử hoặc live. [Evidence reviewer sau resolve](evidence/w1-live-final/nguyen-post-resolve-review.json).

**Cập nhật nghiệm thu sau phản hồi Việt — 19/12/2026:** retest ba tài khoản bằng mật khẩu mới được Việt xác nhận vẫn **login Fail — HTTP 400**; vai trò/session/logout **Blocked** vì chưa có phiên đăng nhập. Một API control Owner riêng cũng trả **400 VALIDATION** với cùng credential. **LIVE-CONFIG-01 còn mở**, cần Việt kiểm tra credential/seed production; chưa quy thành lỗi code. [Retest riêng](evidence/w1-live-final/demo-accounts-retest.json), [API control](evidence/w1-live-final/demo-login-api-control.json). Deployment provenance giữ **Closed / Pass**; Việt bổ sung xác nhận c7585f2 / Ready, không deploy lại.

**Review PR #5 thực tế:** GitHub API trả APPROVED của Vitchann lúc 21:44:47 ngày 19/12/2026 (+07:00), review commit f128b3d; lúc kiểm tra PR open/unmerged, head 807abdd. Việt đồng ý Approve theo thông tin Châu; review cũ không tự chứng minh reviewer đã đọc các cập nhật sau đó. [Review gốc](https://github.com/Vitchann/PetBacker-academic-clone/pull/5#pullrequestreview-6424267871), [evidence](evidence/w1-live-final/final-review-risk-decision.json).

**T00–T18 Done; T19 Partial** chỉ cho LIVE-CONFIG-01 (Việt xác minh credential/seed production; Châu chỉ retest phần login/vai trò/session/logout sau khi có thông tin đúng), đồng bộ UML/ERD/RTM/report Stage 3 (owner từng mô hình và nhóm), final group sign-off (Châu/nhóm). Advisory đã có quyết định chấp nhận risk của Việt; giữ known risk. W1 implementation, integration regression và các luồng đã nghiệm thu không mở lại. Không còn task phát triển W1; chỉ retest demo có mục tiêu sau khi Việt xử lý thông tin credential live. [PR #5](https://github.com/Vitchann/PetBacker-academic-clone/pull/5) có APPROVED thật của Vitchann tại f128b3d; không gán review đó cho các commit tài liệu mới hơn. Giữ riêng mọi invocation, không cộng tổng giả.

**Lịch sử lượt nghiệm thu đã nhận (main 1a633bc):** main đã fetch tại `1a633bc` (thêm README sau `6195f6e`), runtime/test/schema/migration không đổi từ `ba90b60`. Bốn PR đã merged theo GitHub API và ancestry; PR #4 merge vào integration rồi có trong main. W1 `a4b8582` chỉ có trên branch W1, nên phần docs còn thiếu đã được áp riêng lên worktree `handoff/chau-final-acceptance` từ main; không cherry-pick lại source hoặc ghi đè README/API/OpenAPI của Việt.

**Lịch sử snapshot nghiệm thu trước lượt bổ sung:** **T18 Done:** commit/push W1, PR #4 và cross-review chức năng đã hoàn tất, PR đã merged. **T19 Partial:** integration chính thức của Việt 190/190 unit, 165/165 E2E Pass; live của Châu **9 nhóm Pass, 1 Blocked**. Không cộng các bộ test khác tác giả/source/invocation. Blocked là đăng nhập tài khoản seed bằng mật khẩu được tài liệu hóa; live trả 400 VALIDATION, chưa có credential production riêng. Owner/Backer test mới đăng nhập và hoàn tất các luồng chính thành công. SHA deployment chỉ được Việt bàn giao, chưa xác minh độc lập qua marker công khai. Giữ gate advisory/model/final group sign-off.

[Evidence live/source/provenance](evidence/w1-live-final/validation.json), [ba hình live mới](evidence/w1-live-final/manifest.json). Không chạy lại T00–T17, full cross-review hoặc full regression; không sửa chức năng, truy cập DB Render trực tiếp, push main hoặc deploy. Các kết quả cũ bên dưới được giữ như lịch sử.

**Lịch sử D-01 — 19/12/2026:** W1 đã push thường đến `0bb77e6` lên [web/chau-owner](https://github.com/Vitchann/PetBacker-academic-clone/tree/web/chau-owner); [PR #4](https://github.com/Vitchann/PetBacker-academic-clone/pull/4) đã mở, head được review `0bb77e6`, base lúc review `2dd67a3` (`integration/stage3`). Theo kết quả Nguyên do Châu cung cấp: **functional cross-review Pass, 76/76 unit và 11/11 kiểm chứng UI/API/DB độc lập**, không có lỗi chức năng W1 chặn review trong phạm vi đã kiểm tra. Không diễn giải thành GitHub Approve hoặc integration acceptance. W1 runtime giữ nguyên; không chạy lại T17/clean clone, chụp lại ảnh hoặc tạo lại RTM.

Kết quả lịch sử giữ riêng: W2 `1d294b3` reviewer **3/3 Pass**; local full assembly `bf83197` **165/165 E2E**, **190/190 unit**, build/typecheck/lint Pass; **INT-TEST-01 Closed trên bản local đó**. `2dd67a3` chưa có W1 tại thời điểm kiểm thử. Fetch mới thấy integration/main đã đến `6195f6e`, có merge W1 `a529416`; chưa dùng các số local để xác nhận source remote mới. [Evidence đã nhận](evidence/w1-w4-integration/latest-validation.json), [I-01: đối chiếu 11 file và bàn giao Việt](W1_W4_LOCAL_INTEGRATION.md#i-01--bàn-giao-conflict-và-đối-chiếu-remote).

## A. Implementation overview

W1 phụ trách mười UC: **UC-01, UC-02, UC-03, UC-04, UC-08, UC-09, UC-10, UC-11, UC-12 và UC-16**, theo C1–C3 / S3-06–07. Guest khám phá dịch vụ và Backer; Owner quản lý pet/favorites, chuẩn bị và gửi request, so sánh quotation rồi mở đúng Book It hoặc hủy request chưa thuê.

Đã hoàn thiện bộ lọc và lịch sử điều hướng, empty/error/retry, thông tin công khai và review; quyền sở hữu pet và lịch sử khi xóa; favorites idempotent; general/targeted draft độc lập; autosave, Summary/Edit/Submit và phục hồi kết quả chưa rõ; quotation current version, snapshot payment và cancellation guards tại điểm giao.

| Phần | Ownership và dependency thực tế |
|---|---|
| W1 — Châu | Public pages, Pet/Favorites, request wizard/list/detail, Owner quotation cards, request cancellation; giữ thiết kế Việt |
| W2 — Nguyên | Participant messages, Care Update, completion, closure/review, paid cancellation, refund/dispute/support intake. Các UC này có trong regression nền nhưng không vì vậy coi PR W2 mới đã được tích hợp |
| W3 — Phong | Listing/Jobs/matching/quotation editor, schema/migration/seed. W1 đã nhập Pet Profile và chọn lọc quotation revision source |
| W4 — Việt | Auth/session, payment simulation, checkout và shared UI/integration. Quotation/payment engine tương thích được bàn giao trong Phong `27b769d`; `b1d82b3` riêng chỉ thay đổi reset-password/logging |

Prototype không phải PetBacker chính thức. Không có thanh toán/refund/payout thật, admin investigation, video updates, pet sharing hoặc reminder engine. UC-07 và UC-26 là phạm vi mở rộng/interface theo đặc tả, không cộng vào mười UC W1. Không khẳng định Listed là Approved, hoặc Instant Booking settings tự tạo Booking.

## B. Requirements Traceability Matrix

Nguồn mã định danh: [Đặc tả website Stage 3](https://docs.google.com/document/d/10KjgK_QvYNBMEyUKdMRaN_R3z9DB68Z_bdeuy1zsIIc/edit?tab=t.9bktjppxsslc), paragraphs indexes 10145–12519, 18388; [baseline khảo sát và RTM](https://docs.google.com/document/d/10KjgK_QvYNBMEyUKdMRaN_R3z9DB68Z_bdeuy1zsIIc/edit?tab=t.7jdeypt7m61), indexes 68731–77500, 102743–102908. Đã đọc lại nguồn qua connector, không sửa Google Docs. `W01–W34` là **mã kiểm thử web nội bộ đã có trong taskdecomposition.md**, không phải TC khảo sát mới.

Kết quả từng dòng là phạm vi W1 được triển khai/đã nghiệm thu T00–T16; T17 full run mới được ghi riêng ở mục E. Một UI có thể dùng nhiều component; cột dưới ghi điểm vào và service chính. Không có endpoint thì ghi SSR, không tự tạo API trên giấy.

| UC ID | Functional Requirement | Business Rule | Implementation Status | UI Route | Component | API Endpoint | Database Entity | Test Case ID | Test Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| UC-01 Browse Service Categories | FR-01 | Public scope; không gán BR mới | Implemented | `/` | `home-discovery.tsx`, home page | GET `/api/listings`; SSR home | ServiceCategory, ServiceListing | W01; tham chiếu TC-07 | Pass W1 | `home-discovery.spec.ts`, `discovery-recovery.spec.ts`; ảnh 01 |
| UC-02 Search Services by Type and Location | FR-02 | BR-03 khi đọc pet policies | Implemented | `/services` | `discovery.tsx`; `listings.ts::searchListings` | GET `/api/listings` | ServiceListing, ListingPetPolicy, ListingRate | W02–04; TC-08 | Pass W1 | `service-search.spec.ts`, recovery; ảnh 02/15 |
| UC-03 View Service Listing Details | FR-03 | BR-01 tại Contact; BR-03; AC-01 | Implemented | `/services/[id]` | service page, Gallery/ShareButton | GET `/api/listings/{id}` | ServiceListing, ListingRate, ListingMedia, ListingCarePolicy | W05–07; TC-09 | Pass W1 | `public-listings.spec.ts`, `contact.spec.ts`; ảnh 03 |
| UC-04 View Backer Profile and Reviews | FR-19 (public profile/review part) | Không có BR riêng; privacy theo NFR-03 | Implemented | `/backers/[id]` | backer page, `reviews.tsx` | SSR `getBackerProfile`; không có Backer API riêng | User, BackerProfile, Review → Booking → Quotation | W08; TC-10 | Pass W1 | public-listings tests aggregate/public review; ảnh 04 |
| UC-08 Manage Pet Profile | FR-05 | BR-01 ownership; contract Pet Profile | Implemented | `/pets`, `/pets/new`, `/pets/[id]` | `pet-form.tsx`, `pet-profile-photo.tsx`; `pets.ts` | GET/POST `/api/pets`; GET/PUT/DELETE `/api/pets/{id}`; `/api/media` | Pet, PetMedia, RequestPet, MediaObject | W09–12; TC-12 limited, TC-23 reference | Pass W1 | `pet-profile.spec.ts`, `pet-ownership.spec.ts`; ảnh 05/18 |
| UC-09 Manage Favorites | FR-06 | BR-01 | Implemented | `/favorites` | FavoriteButton; `listings.ts` | PUT/DELETE `/api/favorites/{listingId}`; SSR list | Favorite(User,ServiceListing) | W13–14; TC-13 | Pass W1 | `favorites.spec.ts`; ảnh 06 |
| UC-10 Prepare Service Request | FR-07/08 | BR-01/02/03 | Implemented | `/requests/new?draft=...` | `request-wizard.tsx`, `request-rules.ts`, `request-review.ts` | POST/GET `/api/requests`; GET/PATCH/DELETE `/api/requests/{id}` | ServiceRequest, RequestPet, Pet, target listing | W15–20; TC-01 | Pass W1 | draft/autosave/summary/hydration tests; ảnh 07/08/17 |
| UC-11 Submit Service Request | FR-09 | BR-01/02/03/04 | Implemented | `/requests`, `/requests/[id]`, wizard Submit | request pages; `requests.ts::submitRequest` | POST `/api/requests/{id}/submit` | ServiceRequest, RequestPet, Conversation | W21–24; TC-03 | Pass W1 | `request-submit.spec.ts`, `request-history.spec.ts`; ảnh 09 |
| UC-12 Review Quotations and Select Backer | FR-24 | BR-01/04/05; BR-06 qua payment dependency | Implemented W1 + verified handed dependency | `/requests/[id]` → `/quotations/[id]/book?version=N` | `owner-quotation.tsx`, `request-refresh.tsx`; handed checkout | SSR `getQuotations`; GET `/api/quotations/{id}`; payment endpoint thuộc W4 | Quotation, QuotationItem, Conversation; Booking/Payment snapshot dependency | W25–29; không có direct TC khảo sát cho UC-12 | Pass W1 | owner-quotations/version specs, handed quotation-versions; ảnh 10–12/16 |
| UC-16 Cancel Service Request | FR-25 | BR-01/08; pending gate theo payment contract | Implemented | `/requests/[id]` | `request-actions.tsx`; `requests.ts::cancelRequest` | POST `/api/requests/{id}/cancel` | ServiceRequest, Booking, Payment; history retained | W30–34; TC-18 | Pass W1 | cancellation/version-cancellation/workflows tests; ảnh 13/14 |

**Không thay đổi baseline khảo sát:** 24 TC = 13 gốc + 11 đề xuất, 9 Passed / 15 Not Executed. TC-12 khảo sát chỉ xác minh tạo/xem/đổi tên; TC-23 chưa chạy trong khảo sát. TC-03 và TC-18 khảo sát vẫn NE, dù luồng tương ứng của website được kiểm thử Pass. TC-21 thuộc UC-30 và TC-05/16/17/22 thuộc UC-14 là tham chiếu dependency, không gán thành direct TC mới cho UC-12. BR-09 là verification note, không là rule đang thực thi.

## C. Business rules and workflows

### Discovery, visibility và public reviews

Guest không cần login cho Explore/Search/Detail/Profile. Search chỉ lấy Listed, chuẩn hóa location, áp species và weight trong **cùng một pet policy**, sort theo rating hoặc giá chính bằng số, phân trang chín listing. URL giữ category/location/species/weight/sort/page qua app Back, browser Back, reload và tab mới. Empty có Clear filters; lỗi DB/network có lỗi riêng và Retry, không biến lỗi thành “không có kết quả”. Latest navigation không bị response cũ ghi đè.

Hidden/Paused không hiện search mới nhưng URL cũ vẫn đọc được; Closed không công khai cho người ngoài. Contact Now, tạo target draft, PATCH target draft và Submit đều kiểm tra lại target đang Listed, đúng category, không phải listing của chính người gửi. Request đích đã Submitted trước Hide vẫn giữ lịch sử. Không fallback từ target hỏng sang general. Price sort dùng quy đổi USD→VND cố định 25.000 của prototype; không phải tỷ giá trực tiếp. Giá/đơn vị chính đứng trước add-on.

Review public được suy ra từ booking/listing/Backer, aggregate toàn bộ review hợp lệ thay vì chỉ 50 dòng preview. Không lộ booking/payment/private pet data qua public output. W1 đọc review; persistence Owner→Backer thuộc closure W2, một Review/Booking.

### Pet Profile và Favorites

Pet thuộc user đăng nhập; đọc/sửa/xóa/chọn pet và ảnh kiểm tra record ownership ở server. Có ảnh, name/species, breed/weight và sex/birthdate theo contract; clinic/health/behavior tùy chọn. Birthdate là date-only, không ở tương lai theo ngày Việt Nam; không làm trôi ngày khi đổi timezone. PUT omitted giữ trường cũ, null/blank hợp lệ xóa trường tùy chọn; API strict không nhận field giả. Pet mới cần ít nhất một ảnh upload thuộc Owner; legacy profile không ảnh vẫn sửa được. Ảnh người khác không được gắn vào pet.

Xóa pet chưa dùng xóa record/liên kết thích hợp. Pet có lịch sử Submitted/Booking được archive, không mất booking/request/media lịch sử; không được chọn để Submit mới. Loại pet khỏi request chỉ đổi RequestPet, không xóa Pet. Favorites dùng khóa ghép User/Listing, PUT/DELETE idempotent và state refresh giữa hai tab; mỗi tài khoản chỉ thấy của mình. Favorite Hidden còn đọc/bỏ lưu, không được tạo booking request mới từ listing không khả dụng.

### Request preparation, Summary và Submit

General request có `target_listing_id=null`; targeted request giữ đúng listing/Backer qua login/register. Draft có ID riêng, không tái dùng ID cũ khi Make a request từ luồng khác. Category/target cố định sau tạo; server không nhận thay category/recipient ngầm. Dữ liệu người dùng không cất trong URL/localStorage, ngoài draft ID dùng mở lại theo Owner.

Draft cho phép thiếu trường nhưng mốc thời gian đã cung cấp phải hợp lệ với mốc đang lưu. Summary/Submit cần start/end hợp lệ, location, ít nhất một active Owner pet và lựa chọn pickup rõ ràng. `false` là câu trả lời **Không** đã được chọn và hợp lệ; `null` là chưa chọn. Notes không bắt buộc. Start không trước đầu ngày Việt Nam, end sau start và chưa hết hạn; thời lượng dùng helper ngày/giờ thống nhất.

Autosave debounce 600 ms, ghi tuần tự; input mới chờ lượt sau, chỉ Saved khi API xác nhận. Lỗi giữ input, có Retry/Save and exit chờ kết quả. Summary → Edit quay lại đúng Summary, không tự Submit. Server render wizard chặn thao tác trước hydration để không làm mất input đầu tiên.

Submit kiểm tra Owner và validation dưới request lock/transaction, đối chiếu `expectedReview` snapshot mà UI vừa xem; lệch 409 giữ Draft, bắt xem lại. Legacy API body trống vẫn được hỗ trợ nhưng luôn kiểm tra dữ liệu/quyền. Submit lặp/concurrent chỉ một lần chuyển Submitted; target tạo đúng một conversation, general chỉ tới matched Jobs và chưa tự tạo quotation. Mất response thì GET đúng request ID để phục hồi; chưa đọc được trạng thái thì chỉ Check submission, không tạo nháp thay thế.

### Quotation comparison, selection, revision và payment dependency

Interest/Draft không phải sent quotation hoặc hire. Owner chỉ thấy Sent/Accepted đúng request; q.version chọn đúng nhóm QuotationItem.version. Card dùng server lineTotal/total/currency và đúng listing/Backer/profile/review/conversation. Book It dùng quotation ID + server version, không dựa thứ tự thẻ và không tạo Booking/Hired khi chỉ điều hướng. Quay về từ profile/chat, tab hiển thị lại hoặc Refresh quotes tải dữ liệu hiện hành.

Phong cho edit Sent khi request Submitted, kể cả Booking.PendingPayment hoặc Payment.Pending/Failed; mỗi lần append version và giữ items cũ. Hired/Cancelled chặn edit. Checkout nhận query version, bản cũ hiện cảnh báo. POST pay nhận `expectedVersion`, `expectedAmount` hai chữ số lẻ, attemptKey, method, outcome, agreeTerms. Lệch version **hoặc** amount trả 409 trước tạo Payment, kể cả 2×150k và 3×100k cùng 300k. Tải bản mới bỏ consent, Owner phải xem/đồng ý lại.

Booking giữ quotation ID/version, starts/ends, agreed amount/currency; mỗi Payment giữ snapshot ID/version/amount/currency/attemptKey riêng. Pending khóa lượt mới trên **toàn request**, kể cả quotation/Backer khác, và khóa UC-16 với 422. Response mất gửi lại đúng key, không tự tạo lượt khác. Dùng key cũ cho charges/version khác 409. Failed giữ lịch sử, Owner xem/xác nhận version hiện hành rồi chủ động thử bằng key mới.

Success đối soát dùng đúng snapshot đã trả, atomically Payment.Succeeded / Booking.Confirmed / Request.Hired / Quotation.Accepted; Accepted trỏ phiên bản đã trả, không phải bản edit muộn hơn. Reconcile lặp idempotent; terminal Failed không chuyển lại Success. Một Booking/request, tối đa một Succeeded/booking trong các ca kiểm tra. Những guard payment này là dependency bàn giao đã kiểm chứng, không nhận là payment engine tự viết bởi W1.

### Request cancellation và state transitions

Owner chỉ hủy Submitted còn đủ điều kiện. Draft dùng Discard; Hired/đã có Succeeded phải dùng paid booking cancellation W2. Confirmation có request reference và service, Keep không ghi. UI ref khóa double submit đồng bộ; server request lock/transaction serialize cancel với quote/pay/reconcile, kiểm tra Pending/Succeeded thực tế rồi mới cập nhật. Booking chờ không còn payment pending được đánh Cancelled cùng request; quote/pet/conversation/payment history vẫn còn.

POST lỗi/mất response → GET request, khi cần đọc booking/payment. Cancelled phục hồi thành công, Hired dẫn View booking, Pending dẫn Check payment result; unknown chỉ cho kiểm tra trước retry. Sau cancel, server chặn quote/interest mới, edit quotation, message mới, Book It/pay/Submit/PATCH/DELETE sai state. View messages chỉ đọc lịch sử theo participant permission; report-only/refund intake không dùng để thay UC-16.

```mermaid
stateDiagram-v2
  [*] --> Draft: createDraft
  Draft --> Submitted: validated Submit
  Draft --> [*]: discard
  Submitted --> Cancelled: eligible Owner cancel
  Submitted --> Hired: successful valid payment
  Hired --> Hired: request remains hired during booking lifecycle
```

Request DB states: Draft/Submitted/Hired/Cancelled. “Open” và “Receiving quotes” là milestone hiển thị, không thêm state DB. Booking states thuộc dependency: PendingPayment/Confirmed/Completed/Closed/Cancelled; Scheduled/In service là milestone theo thời gian. Không reopen Cancelled, không downgrade Closed. Report-only không là transition sang Cancelled.

## D. Technical implementation

Stack đo từ lockfile/runtime: Node **24.22.0**, Next.js **16.5.1** App Router, React/React DOM **19.3.1**, TypeScript **5.9.3**, Prisma/client **6.19.3**, Tailwind **4.3.5**, Zod **4.6.7**, ESLint **9.39.5**, Vitest **5.1.2**, Playwright **1.66.0**. `SELECT version()` đo PostgreSQL server **16.16**; browser capture đo Chrome **159.0.8154.110**, Windows x64. Không dùng yêu cầu tối thiểu hoặc con số kế thừa từ báo cáo cũ thay phiên bản đo được.

| Vị trí | Trách nhiệm |
|---|---|
| `src/app` | Server pages, App Router API route handlers; `loading.tsx`/`error.tsx`/not-found và auth page guards |
| `src/frontend/components` | Component Owner và shared UI; client state/retry/toast/dialog; giữ Inter và brand #7959AD |
| `src/frontend/lib` | API error wrapper, hooks; refresh không được coi là bằng chứng đã lưu |
| `src/backend/services` | listings/pets/requests và các dependency jobs/bookings/messages/support |
| `src/backend` | Prisma transaction/row locks, session/auth, validation schemas, media object handling, mock gateway |
| `src/shared` | money/date/search/request rules/review, constants/state/policy dùng chung |
| `prisma` | Relational schema, official migrations, fake demo seed |
| `tests/unit`, `tests/e2e` | Unit rules và browser/API/DB verification, nhiều context Owner/Backer/outsider |

API W1 và dependency xem [API.md](API.md), RTM ở mục B. Favorites list và quotations list của request đọc qua server service; không bịa GET endpoint riêng. HTTP error envelope và permission dùng framework hiện có; lỗi validation không được báo thành công. Dữ liệu giao dịch dùng DB thật, không hardcode kết quả UI.

### Entities và integrity

User 1–N Pet; Pet N–M ServiceRequest qua RequestPet. ServiceRequest có optional target listing; Quotation thuộc request + listing, QuotationItem thuộc quote + version. Booking unique request_id và quotation_id; Payment thuộc Booking và snapshot Quotation/version, unique attempt_key/external_ref. Favorite unique user/listing; Conversation unique request/Backer; Review unique booking_id; CareUpdate/SupportEnquiry thuộc phạm vi W2. MediaObject là storage kỹ thuật, không cloud bucket giả định.

Pet owner FK/archived_at và media ownership bảo vệ dữ liệu cá nhân. FK restrict và archive giữ transaction history. Decimal tiền/quantity, fromCents/lineCents tránh cộng float ở UI. Positive version checks có trong migration. Request-row lock serialize các thao tác cùng request; listing lock bảo vệ kiểm tra target/capacity. Auth/session dùng signed JWT cookie HttpOnly/SameSite=Lax, secure theo HTTPS; protected operation kiểm tra server record ownership, cross-site writes bị Origin guard. Đây là kiểm tra chức năng, không phải pentest/chứng nhận bảo mật.

| Migration chính thức | Mục đích và lưu ý |
|---|---|
| `20261216000000_init` | Schema prototype ban đầu |
| `20261218000000_quotation_versions` | Quotation/Item.version; Booking.quotation_version; Payment quotation/version snapshot. Legacy Failed có thể null pair vì không suy ra Backer cũ từ booking đã đổi |
| `20261218010000_pet_profile` | Nullable sex/birthdate/clinic/health/behavior; giữ dữ liệu Pet cũ |

Hai migration bàn giao không đổi nội dung/đổi tên/tạo trùng. Fresh DB: init → quotation → Pet. Upgrade bản sao đã có Pet: deploy chỉ migration quotation còn thiếu dù timestamp sớm hơn; không replay Pet. Backup custom + restore đã kiểm chứng; không reset/seed/migrate demo gốc hoặc DB dùng chung trong đợt này. Quotation migration hash `06719444c247f6ba05f1e38bbc57d3e4e3560950def2a98c1880359f6c3f7cc7`, Pet `46102b691956d0eaad9cf45bd30bdcda5ae84c4b48d62b3747ed7e87febc867d`.

Dependency nhập trước T17: Pet Profile theo contract Phong; quotation version source `27b769d`, ghép schema/schemas/requests theo hunk, không ghi đè W1. `bookings.ts`, checkout và trang book giữ nguyên source payment bàn giao. W2 mới và full branch Phong/Việt chỉ được thử tại T19 trong worktree riêng, không nhập vào W1 vì chạy test tích hợp.

## E. Testing and acceptance

**T17 Done — 144/144 unit (11 file), 101/101 E2E Pass trong invocation cuối 6,5 phút; 0 Fail/skip.** Build/typecheck/lint/diff-check Pass, 177 file runtime/config/test khớp snapshot. [Validation portable](evidence/w1-final/t17-validation.json) ghi từng command/timestamp, 101 test executions và môi trường; [manifest source](evidence/w1-final/runtime-source-sha256.json) dùng so sánh cùng code. Lượt E2E đầu 100/101: Chrome đóng ngay tại browserType.launch trước khi W06 chạy; không có assertion nghiệp vụ thất bại ở ca đó. Giữ log/report, chạy lại toàn bộ bằng cùng source/test/config, không skip hoặc auto retry.

Nguồn kiểm thử `.local/w1-final-acceptance/`; DB `petbacker_w1_final_test`, thêm bản sao nâng cấp `petbacker_w1_final_upgrade_test`, localhost:55432. Chỉ DB test riêng bị prepare-db truncate/seed. Upgrade verification trước tạo dữ liệu ảnh: 27 bảng giữ nguyên cột cũ/count/content; 13 Succeeded backfill v1, một legacy Failed giữ null pair. DB demo/test gốc so sánh cả 28 bảng gồm migration metadata ở đầu/cuối.

Mapping đầy đủ W01–W34 và actual expected/test file: [W1_FINAL_TEST_MATRIX.md](W1_FINAL_TEST_MATRIX.md). Các testcase W là nhóm acceptance, không cộng 34 nhóm với 101 executions. Một spec có thể bao phủ nhiều W và một W có nhiều assertion/invocation. Không cộng focused/regression/ảnh tự động để tạo “tổng test” giả.

### Lỗi và cách xử lý đã có căn cứ

| Phát hiện | Xử lý và retest / giới hạn |
|---|---|
| Home/search mất context hoặc hiển thị lỗi như empty | Giữ filters trong URL/Back; phân biệt loading/error/empty và Retry; discovery/search/contact regression |
| Ảnh listing lỗi, aggregate review chỉ preview | Fallback ảnh và server aggregate toàn bộ; hơn 50 review vẫn đúng count/average; public-listings tests |
| Hidden target/favorite chưa thống nhất ban đầu | Contract Phong chốt Listed-only cho request mới, giữ URL/history/removal; W07/W14 đã gỡ blocker và kiểm tra API lock |
| Pet contract thiếu trước tích hợp | Import migration nullable chính thức, field/photo/date-only/ownership tests; không dựng schema tạm |
| Draft/autosave/Summary/Submit races | Partial-date guard, serial saves, field recovery, expectedReview dưới lock và read-before-retry; wizard hydration guard; T09–T13 retest |
| Quote early-lock trước Hired và thiếu snapshot | Dùng source version/payment chính thức, giữ old items, stale same-total 409, request-wide Pending và reconcile snapshot; T14–T16 đã được Châu xác nhận |
| Test kỳ vọng href cũ sau version contract | `b98fdbb` cập nhật chính xác query version, giữ các assertion còn lại; full 101/101 đã Pass ở đợt T14–T16 |
| T17 Chrome launch đóng trước testcase | Châu xác nhận đã vô tình kết thúc tiến trình Chrome trong Task Manager; không phải lỗi ứng dụng. Giữ log 100/101 và lượt cuối 101/101 bằng cùng source/config, không auto retry/skip |
| W2 F01/F02/F03 | Head PR `a4cf878`: độc lập 6/6, bộ bàn giao 48/48, regression 22/22 và 71 unit Pass; ba finding đã gỡ local. Hai lỗi selector/milestone trong harness reviewer được ghi riêng, không sửa source W2. [Báo cáo retest](W2_RETEST_CHAU.md) |

Responsive: layout spec kiểm tra 360/390/768/1440, không tràn ngang, ảnh load và không console/page errors trong các màn hình đã chọn; flow có desktop/tablet/mobile riêng. Evidence capture mới kiểm tra 18 ảnh, URL/body không có secret/password input và có keyboard focus quan sát được. Không coi đây là kiểm thử thiết bị thật, bàn phím mềm, screen reader đầy đủ, load/performance SLA hoặc trình duyệt ngoài Chrome. Không claim deploy/realtime push/email/payment thật đã đạt.

**Xác nhận bổ sung của Châu:** T17 được nghiệm thu 144/144 unit, 101/101 E2E và build/typecheck/lint Pass. Sự cố Chrome trước đó do thao tác Task Manager của Châu, không phải lỗi ứng dụng. Không chạy lại T17 khi runtime/source/config/test không đổi. Playwright tự launch browser bằng channel `chrome`, tạo context độc lập; không attach phiên Chrome cá nhân, không dùng profile cá nhân/CDP. Khi gặp sự cố tiến trình, xác định nguyên nhân, giữ evidence, khôi phục và chỉ chạy lại phần cần thiết; không thay retry/skip/assertion để vượt lỗi.

### Kết quả T19 local đã nhận trước bàn giao chính thức

Xem [bản ghép cập nhật](W1_W4_LOCAL_INTEGRATION.md): `bf83197`, remote refs mới nhất đã xác minh lại, full suite một lượt 165/165, 190 unit và build/typecheck/lint Pass. 50 W2 scopes cleanup toàn bộ 14 nhóm, residual toàn DB bằng 0; seed capacity giữ 4, năm invariant không vi phạm. Ba migration chính thức giữ nguyên, DB demo/test gốc 28 bảng khớp digest/count trước–sau. [W2 retest mới](W2_RETEST_CHAU.md) 3/3 trên `1d294b3`; đề xuất Approve, chưa submit GitHub review. W1 không cần sửa theo contract Decimal/expectedVersion của `5486ed3`.

### Lịch sử T19 tách biệt W1 — trước cập nhật fixture

| Phạm vi/source | Kết quả và kết luận |
|---|---|
| W2 `a4cf878`, worktree/DB riêng | 71 unit; handed 48/48; regression 22/22; reviewer độc lập cuối 6/6; build/typecheck/lint Pass. F01–F03 gỡ local, chưa approve/comment PR. [Retest chi tiết](W2_RETEST_CHAU.md) |
| Bản ghép local W1–W4 `311409d` | Build/typecheck/lint/diff-check và 190 unit Pass; **full E2E 147/153 Pass, 6 Fail**, không nghiệm thu full regression |
| Probe tích hợp độc lập, DB mới | 9/9 Pass: F01–F03/ACL/responsive; paid v1→revision same total→Pending/reconcile→care photo→complete→review/public; reset link local; hai Owner tranh slot cuối |
| Chẩn đoán nguyên source sáu execution lỗi + desktop flow đối chứng | 7/7 Pass trên DB sạch. Không cộng bảy ca để viết full suite 153/153 |
| INT-TEST-01 Medium, Nguyên/Việt | N2/N3 fixtures Confirmed không dọn, peak 9 pet trên capacity 4; sáu ca sau bị Jobs/quote 404/422 ở setup. DB full giữ nguyên và có ID/notes; cần fix isolation, chạy lại full. [Báo cáo/32 UC catalogue](W1_W4_LOCAL_INTEGRATION.md) |

Bản ghép tách biệt tại `C:/Users/Windows/Documents/PetBacker-W1-W4-integration`, branch `integration/chau-stage3-local`; local merge commits `c49cf31`, `6f41779`, `311409d`. Tám file conflict được xử lý giữ W1 và contract bàn giao; không sửa migration hoặc code nghiệp vụ để làm test Pass. Source W1 không nhận các merge thử. Full/integration probe dùng DB riêng, cài mới dependencies; 27 bảng upgrade giữ nguyên và tất cả paid-snapshot/duplicate invariants kiểm tra đều 0 vi phạm. Hai advisory High vẫn cần Việt/Phong đánh giá trước deploy.

## F. Screenshot evidence

Thư mục portable: [evidence/w1-final/screenshots](evidence/w1-final/screenshots/manifest.json). Tất cả là UI thật trên bản sao DB riêng, dữ liệu giả, source `4ccf4c8`, có manifest filename/UC/route/viewport/browser/capture time/SHA-256. Đã xem trực quan 18 ảnh; modal/mobile dùng viewport để tránh artefact của fixed navigation, ảnh Cancelled đã reload bỏ toast. Không sửa ảnh bằng công cụ tạo ảnh, không đổi CSS/theme để chụp đẹp.

Evidence bổ sung T19: [ba ảnh W2 retest/captions](evidence/w2-retest/manifest.json) và [hai ảnh integration/captions](evidence/w1-w4-integration/manifest.json), đã xem trực tiếp. Tổng 23 ảnh trong ba gói, giữ đúng source từng gói; 18 ảnh W1 là bộ ưu tiên cho final report, năm ảnh còn lại dùng chứng minh retest/integration. Raw traces/session logs nằm ngoài repo, không đưa vào gói tracked.

| # | File | UC | Viewport | Suggested English figure caption |
|---|---|---|---|---|
| 1 | [01-home-desktop.png](evidence/w1-final/screenshots/01-home-desktop.png) | UC-01 | 1440×1000 | Explore service categories without signing in. |
| 2 | [02-search-results-desktop.png](evidence/w1-final/screenshots/02-search-results-desktop.png) | UC-02 | 1440×1000 | Search results retain location, pet filters and price sorting. |
| 3 | [03-service-detail-desktop.png](evidence/w1-final/screenshots/03-service-detail-desktop.png) | UC-03 | 1440×1000 | Service details show photos, rates, pet policies and the correct Contact Now destination. |
| 4 | [04-backer-profile-desktop.png](evidence/w1-final/screenshots/04-backer-profile-desktop.png) | UC-04 | 1440×1000 | The public Backer profile displays public demo reviews and service listings. |
| 5 | [05-my-pets-desktop.png](evidence/w1-final/screenshots/05-my-pets-desktop.png) | UC-08 | 1440×1000 | Owner-managed Pet Profiles persist after creation and reload. |
| 6 | [06-favorites-desktop.png](evidence/w1-final/screenshots/06-favorites-desktop.png) | UC-09 | 1440×1000 | Favorites retain the selected service for the authenticated Owner. |
| 7 | [07-request-preparation-desktop.png](evidence/w1-final/screenshots/07-request-preparation-desktop.png) | UC-10 | 1440×1000 | A saved draft keeps service dates before the Owner completes the remaining steps. |
| 8 | [08-request-summary-desktop.png](evidence/w1-final/screenshots/08-request-summary-desktop.png) | UC-10 | 1440×1000 | Request Summary shows the saved dates, pets, location, pickup choice and optional notes. |
| 9 | [09-request-submitted-desktop.png](evidence/w1-final/screenshots/09-request-submitted-desktop.png) | UC-11 | 1440×1000 | Submitting a valid general request produces one confirmed Submitted request. |
| 10 | [10-quotation-comparison-desktop.png](evidence/w1-final/screenshots/10-quotation-comparison-desktop.png) | UC-12 | 1440×1000 | Compare two sent quotations with their current versions, line items and Backers. |
| 11 | [11-stale-quotation-warning.png](evidence/w1-final/screenshots/11-stale-quotation-warning.png) | UC-12 / dependency UC-14 | 1440×1000 | A stale quotation link requires review and fresh consent even when the total is unchanged. |
| 12 | [12-simulated-checkout.png](evidence/w1-final/screenshots/12-simulated-checkout.png) | UC-12 / dependency UC-14 | 1440×1000 | Simulated checkout presents the current quotation before payment consent. |
| 13 | [13-cancel-request-confirmation.png](evidence/w1-final/screenshots/13-cancel-request-confirmation.png) | UC-16 | 1440×1000 | Cancellation asks the Owner to confirm the exact unpaid request. |
| 14 | [14-cancelled-request-history.png](evidence/w1-final/screenshots/14-cancelled-request-history.png) | UC-16 | 1440×1000 | A cancelled request keeps quotation history while stopping new booking actions. |
| 15 | [15-search-results-mobile.png](evidence/w1-final/screenshots/15-search-results-mobile.png) | UC-02 | 390×844 | Mobile search preserves the same filters and service results. |
| 16 | [16-quotation-comparison-mobile.png](evidence/w1-final/screenshots/16-quotation-comparison-mobile.png) | UC-12 | 390×844 | Quotation comparison adapts to mobile without horizontal overflow. |
| 17 | [17-request-summary-tablet.png](evidence/w1-final/screenshots/17-request-summary-tablet.png) | UC-10 | 768×1024 | The same saved request summary remains readable on a tablet. |
| 18 | [18-pet-profile-fields.png](evidence/w1-final/screenshots/18-pet-profile-fields.png) | UC-08 | 1440×1000 | Pet Profile editing supports the agreed basic and optional health-care fields. |

Caption là **đề xuất tiếng Anh**, số thứ tự filename không phải mã TC/FR/BR mới. Ảnh checkout minh họa dependency UC-14, không nhận là UC W1 thứ 11. Không có login password, reset token, cookie/session hoặc dữ liệu người thật trong bộ ảnh.

## G. Report and model synchronization

Đây là danh sách delta có căn cứ để Châu phối hợp cập nhật; chưa tự viết lại report nhóm hoặc sửa tài liệu/MDJ của thành viên khác.

| Tài liệu/mô hình | Nội dung cần đồng bộ theo implementation |
|---|---|
| Chapter 1 | Phạm vi từ khảo sát AS-IS sang phân tích + demo TO-BE; ghi giới hạn mobile/web/help-center và không phải dịch vụ production |
| §3.1 System Boundary / Use Case Model | Giữ 4 actors/40 UC phân tích, overview 24 UC nếu cần; bảng M/M-L/E/D/B và đúng 10 UC W1, không biến 40 UC thành 40 chức năng đã code; UC-10 extend UC-03 có điều kiện, login precondition |
| Functional Requirements | Giữ FR-01/02/03/05/06/07/08/09/19/24/25 cho W1; mô tả UI/API/entity và dependency, không thêm FR ID |
| Business Rules | BR-01 authorization, BR-02 dates/location/pets/explicit pickup/optional notes; BR-03 policy; BR-04 interest/quote/selection/hire; BR-05 pre-Hired revisions; BR-06 paid snapshot; BR-08 UC16 vs UC17. BR-07/10 vẫn theo W2, BR-09 không operational |
| Use Case Specifications | UC-01–04/08–12/16: Summary≠Submit, partial draft/autosave/error recovery, target Listed/không fallback, archive Pet, current quote/version, Pending/cancel guard và exceptions thật |
| Activity Diagrams | Giữ bảy AD khảo sát và verification limits; annotation TO-BE P cho web validation, Summary/Edit/Submit và cancellation; không gọi hoạt động web mới là khảo sát đã Passed |
| Sequence Diagrams | SEQ-01 prepare/edit/validate/submit; SEQ-02 append quote revision; SEQ-03 expectedVersion/amount, create/reuse payment, retry/reconcile/atomic success; SEQ-05 eligible request cancellation và Pending guard; SEQ-04/06 sync sau kết quả W2, không suy cross-actor completion bắt buộc |
| State Diagrams | STD-01 chỉ Draft/Submitted/Hired/Cancelled; Open/Receiving quotes là milestone. STD-02 phân biệt booking DB state/milestone và report-only không cancel; Closed không downgrade, phạm vi TO-BE P ghi riêng AS-IS |
| Class Diagram | Pet optional fields và archived_at; ServiceRequest.target/service_location/RequestPet; quotation revision/current pointer và payment/booking snapshot; kỹ thuật AuthCredential/MediaObject/JobDecline được ghi mapping, không thêm Refund/Dispute engine |
| ERD / Data Dictionary | Cardinality/unique/FK thực tế; QuotationItem.version, Booking.quotation_version, Payment pair nullable chỉ legacy Failed; Decimal/currency/date-only; Favorite và Conversation composite unique, Review unique booking; migration order và backup |
| Chapter 4 Implementation & Testing | Stack đo được, kiến trúc Next/Prisma/PostgreSQL/media/mock gateway, 18 ảnh/caption, đúng invocation kết quả W1/W2/integration; zero-fill các test chưa chạy là sai |
| Requirements Traceability Matrix | Dùng RTM hiện có, thêm delta web scope/status/UI/API/entity/test run/evidence từ mục B/E; giữ survey 9 Passed/15 NE, ghi UC-12 không direct TC, không lập TC giả |
| Change Log | Nêu AS-IS O/I/D vs proposed P: Listed-only target, Pet/photo contract, archive/delete, quote revisions thay early-lock, snapshot/idempotency/cancel/recovery; author/commit và bằng chứng, approval/deploy còn Pending |

Tên bảng data triển khai được đối chiếu từ Prisma, không tự sửa cardinality của model nhóm nếu chưa review. Stage 3 còn cần source/hình UML/ERD và sign-off theo phân công; README có ảnh/sơ đồ không tự chứng minh model đã nghiệm thu.

## H. Demo guide

Chỉ demo trên DB riêng/môi trường được phép, không chạy fixture/reseed trên demo gốc. Dùng hai browser profiles/contexts độc lập. Seeded Owner `owner@petcare.test`, Backer Linh `backer@petcare.test`, Bao `bao@petcare.test`; mật khẩu lấy từ `DEMO_PASSWORD` của người vận hành, **không ghi vào tài liệu tracked**. Có thể tạo Owner mới qua Sign up để lịch sử sạch; không đổi credentials của tài khoản dùng chung.

| Bước | Role/dữ liệu | Thao tác | Kết quả mong đợi |
|---|---|---|---|
| 1 | Guest | Home chọn Pet Boarding, HCMC, Cat/1–5kg, sort; mở detail rồi Back | Bộ lọc/URL/giá đúng, public không cần login |
| 2 | Guest → Owner | Contact Now trên Happy Paws, login/register | Về đúng listing/service/Backer, không tự tạo request chung |
| 3 | Owner | My Pets → tạo Miu với ảnh demo, sex/birthdate, bỏ qua optional groups; sửa/reload | Lưu thật; invalid future birthdate giữ input và lỗi đúng |
| 4 | Owner | Save favorite, reload rồi bỏ lưu ở tab khác | Một Favorite, state đồng bộ; không lẫn tài khoản |
| 5 | Owner | Make request, ngày tương lai, location HCMC, pet, notes tùy chọn, pickup No | Autosave Saved sau xác nhận, reload cùng draft ID |
| 6 | Owner | Summary → Edit dates/pets/location/pickup → quay Summary; Submit một lần | Dữ liệu đã lưu đúng; Submitted, general matched Jobs hoặc target đúng một Backer |
| 7 | Linh + Bao | Mỗi người Jobs → Interest → gửi quote, không dùng chung Owner cookie | Interest chưa hiện quote; Owner thấy 0→1→2 với ID/Backer/items/total/version đúng |
| 8 | Owner + Backer | Owner mở Book It v1; Backer sửa 2×150k→3×100k | Stale form 409 dù tổng 300k, Review latest charges bỏ consent và hiện v2 |
| 9 | Owner | Payment mock Result stays unresolved; Backer sửa giá, Owner thử quote khác/hủy | Pending request-wide, không có payment mới/cancel; Check payment result |
| 10 | Owner | Reconcile success hoặc dùng request khác thử failure | Success giữ snapshot paid/Hired; failure giữ attempt cũ, xem/đồng ý current version trước retry |
| 11 | Owner, request chưa paid riêng | Cancel → Keep; mở lại → Cancel; thử từ tab cũ | Keep không ghi, Cancelled giữ history; server chặn quote/contact/pay mới |
| 12 | Owner/Backer | Mobile 390 và tablet 768, đổi profile/chat/quay lại request | Đúng context và dữ liệu hiện hành, không overflow |

Lifecycle sau paid/care update/complete/closure/refund/dispute là demo tích hợp W2, chỉ trình diễn như đã nghiệm thu khi xem kết quả T19 và reviewer sign-off; không dùng W1 baseline làm bằng chứng PR W2 mới đã Pass.

### Clean clone và known dependency finding

Clean clone local code `4ccf4c8` cài mới thành công, không copy node_modules/.next/.env: install/migrate/seed/build/typecheck/lint/unit đều exit 0, 144 unit; 177 file runtime khớp, ba migration đủ, git status sạch. Smoke public 200/private unauthenticated 401. [Runbook](W1_CLEAN_CLONE_RUNBOOK.md), [validation](evidence/w1-final/clean-clone-validation.json), [PR title/body/checklist](W1_PR_PREPARATION.md).

**High — dependency audit, owner Việt/Phong:** `npm audit --json` trên clean clone ghi bốn package entries High (`prisma 6.19.3`, `@prisma/config 6.19.3`, `deepmerge-ts 7.1.5`, `effect 3.21.0`) từ **hai advisory**, không phải bốn lỗi W1 độc lập. [DeepmergeTS recursive graph stack exhaustion](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) cần recursive object graph; JSON thường không tự tạo điều kiện đó. [Effect TemplateLiteral ReDoS](https://github.com/advisories/GHSA-7589-6fvf-x4pw) liên quan decode untrusted input bằng schema bị ảnh hưởng. Dependency chain ở Prisma config/tooling; chưa chứng minh route web W1 có exploit path, không thử tấn công demo. Evidence/ranges/fix metadata trong [dependency-audit.json](evidence/w1-final/dependency-audit.json). Lịch sử audit từng để gate đánh giá Việt/Phong mở; nay Việt đã xác nhận giữ Prisma 6 và chấp nhận risk. Không gọi đó là advisory đã được sửa hoặc đã chứng minh không ảnh hưởng; npm đề xuất major Prisma nên không tự áp dụng. Không chạy audit fix/force upgrade/allowScripts approval, không đổi package-lock/credentials/config. Npm cũng cảnh báo ESLint version deprecated; build/lint vẫn chạy được, không suy thành bảo đảm hỗ trợ dài hạn.

**Advisory — Accepted risk / known risk:** Việt xác nhận giữ Prisma 6 và chấp nhận rủi ro. Giữ nguyên bốn High package entries từ hai advisory trong audit lịch sử; không nâng cấp package/lockfile hoặc chạy audit mới. Cơ sở bàn giao là duy trì major version đã tích hợp/kiểm thử; đề xuất npm trước đó chuyển major Prisma, cần đánh giá tương thích riêng ngoài phiên chốt tài liệu. Đây là lý do phạm vi/tương thích được ghi trong handoff, không phải phân tích exploit mới do Việt cung cấp. Chưa chứng minh exploit path qua route W1; không suy ra advisory đã sửa, không ảnh hưởng hoặc bảo đảm an toàn. Gate quyết định advisory đã xử lý bằng risk acceptance, known risk tiếp tục do Việt/Phong theo dõi. [Quyết định và review](evidence/w1-live-final/final-review-risk-decision.json).

## I. Final status, commits và việc Châu cần xử lý

**T00–T18 Done; T19 Partial** chỉ cho LIVE-CONFIG-01 (Việt xác minh credential/seed production; Châu chỉ retest phần login/vai trò/session/logout sau khi có thông tin đúng), đồng bộ UML/ERD/RTM/report Stage 3 (owner từng mô hình và nhóm), final group sign-off (Châu/nhóm). Advisory đã có quyết định chấp nhận risk của Việt; giữ known risk. W1 implementation, integration regression và các luồng đã nghiệm thu không mở lại. Không còn task phát triển W1; chỉ retest demo có mục tiêu sau khi Việt xử lý thông tin credential live. [PR #5](https://github.com/Vitchann/PetBacker-academic-clone/pull/5) có APPROVED thật của Vitchann tại f128b3d; không gán review đó cho các commit tài liệu mới hơn. Giữ riêng mọi invocation, không cộng tổng giả.

**INT-TEST-01 Closed và 11 conflict I-01 Resolved trên bản tích hợp `ba90b60` theo Việt**, 190 unit/165 E2E Pass; main `1a633bc` cùng runtime. `bf83197` là lượt local đóng gate trước đó, còn 147/153 tại `311409d` giữ như lịch sử. Không có sửa runtime hoặc migration source. Các kiểm tra live Backer Jobs/gửi quotation và mock payment/post-payment đã Pass ở L03/L05/L06–L08, không chạy lại. Bổ sung duy nhất L11 đọc Booking bằng UI Backer độc lập **1/1 Pass**, giữ riêng với live 9 Pass/1 Blocked cũ; [evidence](evidence/w1-live-final/backer-booking-followup.json). Hai file untracked ban đầu giữ nguyên, không push main/merge/deploy.

**Local migration đã kiểm tra và bổ sung phần thiếu:** DB gốc local demo/test có init/Pet Profile nhưng chưa có quotation_versions. Đã backup xác minh trước khi deploy duy nhất migration quotation chính thức; Pet Profile không chạy lại, không reset/reseed. Cả ba migration Applied/checksum đúng; 27 bảng mỗi DB giữ nguyên mọi dữ liệu cột cũ, chỉ có các cột/version/snapshot được migration bổ sung. Xem [evidence](evidence/w1-live-final/local-migration-update.json). Các nhận xét DB nguyên trạng ở những lượt lịch sử trước vẫn giữ đúng phạm vi thời điểm đó; cập nhật này là thay đổi schema local được thực hiện bổ sung, không là thao tác Render.

Refs tại lượt full local đã nhận: W2 `1d294b3`, W3 `5486ed3`, main `f7fda25`, W4 `c503aae`, integration `2dd67a3`; giữ nguyên evidence gắn với các ref đó. Lượt D-01 fetch thấy integration/main `6195f6e`, merge `a529416` có parents `2dd67a3` và `0bb77e6`, thêm fixture fix `ba90b60` và API docs `6195f6e`. Chỉ đối chiếu đọc, không checkout/resolve/push source integration hoặc main.

Mốc commit trước T17: xem [W1_QUOTATION_INTEGRATION_RESULTS.md](W1_QUOTATION_INTEGRATION_RESULTS.md). [Phụ lục commit đầy đủ](evidence/w1-final/commits.json) lưu toàn bộ W1 từ `6d2b24c` đến mốc đóng gói, không chỉ những commit mới nhất. `89e2420` là commit T17 (evidence/RTM/screenshot). Các commit T18–T19 được cập nhật sau từng phần thực hiện; commit chốt tài liệu cuối xem git log.

Commit mới trên W1: `89e2420` T17, `1d79906` T18 local handoff/clean clone, `6f08496` W2 retest local; commit T19 cuối chứa báo cáo integration/partial gates và gói evidence, xem HEAD/git log. Checkpoints: `checkpoint/chau-t17-accepted`, `checkpoint/chau-t18-local-ready`, `checkpoint/chau-w2-retest-passed`; checkpoint T19 trỏ commit chốt cuối. Các merge `c49cf31/6f41779/311409d` chỉ thuộc branch integration, không nằm trong lịch sử W1.

| Task | Phần việc | Trạng thái hiện hành |
|---|---|---|
| T00 | Chạy baseline local | Done, giữ baseline đã xác nhận |
| T01 | Đọc/audit source | Done |
| T02 | Home/categories | Done |
| T03 | Search/filter/results | Done |
| T04 | Listing/Backer public profile | Done |
| T05 | Contact/auth return | Done; Hidden contract đã gỡ blocker |
| T06 | Pet create/read/edit | Done; schema/photo contract chính thức |
| T07 | Pet ownership/delete/archive | Done |
| T08 | Favorites | Done |
| T09 | Request entry | Done |
| T10 | Wizard/autosave | Done |
| T11 | Summary/Edit | Done |
| T12 | Submit/idempotency | Done |
| T13 | Request list/detail/history | Done |
| T14 | Quotation comparison | Done, đã được Châu xác nhận |
| T15 | Revision/payment consent/snapshot | Done phạm vi W1; dependency đã kiểm chứng |
| T16 | Request cancellation | Done, đã được Châu xác nhận |
| T17 | Final W1 testing | **Done**, 144 unit/101 E2E mới |
| T18 | Commit/handoff/PR | **Done**: W1 push, PR #4 merged, Nguyên functional review Pass; D-01 đã push ở a4b8582 |
| T19 | Cross-review/integration acceptance | **Partial**: LIVE-CONFIG-01, model/report synchronization và final group sign-off; advisory accepted risk, provenance Closed |

Tổng thể **19 task Done (T00–T18), 1 Partial (T19)**. Không mở task phát triển mới hoặc thay baseline khảo sát. Chỉ chốt T19 khi các điều kiện còn lại có bằng chứng hoặc ngoại lệ được Châu/nhóm chấp nhận.

| Việc còn lại cần Châu/nhóm khi online | Người/phạm vi |
|---|---|
| Review/cập nhật PR tài liệu #5 từ handoff, giữ main nguyên trạng | Việt review; không tạo PR khác hoặc push main từ agent |
| PR #1–#4 đã merged; giữ evidence cross-review/retest lịch sử | Châu/nhóm; không submit review hoặc merge lại |
| Deployment provenance đã đóng; LIVE-CONFIG-01 còn mở sau ba login Fail HTTP 400 | Việt xác minh credential/seed live; Châu chỉ retest phần demo khi có thông tin đúng |
| Advisory đã có quyết định giữ Prisma 6/chấp nhận risk; tiếp tục theo dõi known risk | Việt/Phong; không yêu cầu nâng cấp trong W1 |
| Đồng bộ delta report/model/RTM/Change Log và final package | Đúng owner từng model; dùng mục G làm input, không sửa survey status |

Runbook clean clone và PR draft giữ nguyên kết quả đã nhận; các báo cáo có cập nhật kết quả mới. Chỉ docs/evidence được commit/push bổ sung. Raw trace/DB backup/connection ở ngoài gói tracked, không deploy hoặc đưa mật khẩu vào handoff.

Trạng thái môi trường tại gói cũ (lịch sử, không phải cam kết server hiện đang chạy): dev `http://127.0.0.1:3000` và smoke được ghi tại [Final protection/smoke](evidence/w1-final/final-protection.json). Lượt mới dùng Playwright-managed server/browser và DB mới riêng; không dùng dev/Chrome cá nhân làm dependency hoặc URL nghiệm thu live.
