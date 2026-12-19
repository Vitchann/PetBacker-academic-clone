# W1 Châu — Kết quả T02–T05

Ngày thực hiện: 18/12/2026. Tiếp tục trên `web/chau-owner`, từ baseline `6d2b24cf143c006b16bf8e8eaba5670e776fe26f` đã nghiệm thu T00–T01. Phạm vi theo `taskdecomposition.md`, gồm Mandatory UI/UX Requirements ở đầu file. Dừng sau T05; chưa triển khai T06–T19.

## Kết quả theo task

| Task / ca thử | Kết quả | Thay đổi và bằng chứng |
|---|---|---|
| T02 / W01 | Pass | Giữ form và sáu danh mục gốc; thẻ danh mục mang theo location/pet type vừa nhập. URL xử lý tên có khoảng trắng. Home phân biệt directory rỗng với lỗi tải featured services, có Try again. Guest không cần đăng nhập. `home-discovery.spec.ts`, `home-discovery.test.ts`, `discovery-recovery.spec.ts`. |
| T03 / W02–04 | Pass | Giữ bộ lọc/sort/page qua chi tiết → Back to results, browser Back/Forward, reload và tab mới. Chuẩn hóa lựa chọn/page lỗi, giữ URL và form nhất quán; return link chỉ nhận đường dẫn directory và trường được phép. Có trạng thái loading và error/retry riêng cho services. `service-search.spec.ts`, `service-search.test.ts`, `discovery-recovery.spec.ts`. |
| T04 / W05, W08 | Pass phần độc lập | Bổ sung fallback ảnh thiếu/hỏng, kể cả lỗi ảnh trước hydration. Rating Backer tính trên toàn bộ review trong phạm vi hiện có, không bị giới hạn bởi 50 review hiển thị; chú thích khi danh sách bị giới hạn. Giá, phụ phí, chính sách, Share và profile đang đúng được giữ lại, bổ sung regression test. `public-listings.spec.ts`. Chính sách Hidden liên quan W07 vẫn Blocked. |
| T05 / W06 | Pass | Đã đăng nhập, guest → login và guest → register đều giữ đúng listing ID, service và Backer. Paused/Closed trong lúc đang đăng nhập hoặc ID lỗi không đưa sang request chung. Hành vi đang đúng nên chỉ thêm `contact.spec.ts`, không sửa auth/request wizard. |
| T05 / W07, AUD-02 | **Blocked** | Chưa có bằng chứng contract Hidden được Phong xác nhận. Ca kiểm thử mang nhãn `test.skip` và lý do cụ thể; không tính Pass. Giữ nguyên quy tắc cũ cho đến khi thống nhất UI/API/W3. |

## Phần giữ lại và phần sửa

- Không đổi thiết kế form, category card, listing card, gallery khi ảnh hợp lệ, bảng giá, policy, profile, Share, Contact Now và các luồng auth đang chạy đúng.
- Tìm kiếm tiếp tục dùng `searchListings` và endpoint hiện có. Species và weight phải khớp **cùng một dòng policy**; weight null tiếp tục có nghĩa any size. Chỉ Listed xuất hiện trong kết quả. Không thay matching/state/money chung.
- Kiểm thử thứ tự giá với 90.000 VND, 100.000 VND và USD 5, có phụ phí pickup rẻ hơn giá chính. Giữ định dạng tiền, đơn vị và quy ước quy đổi USD có sẵn của repo; không thêm nguồn tỷ giá hay sửa chính sách tiền.
- Kiểm thử pagination với hơn chín kết quả, trang không hợp lệ và hai truy vấn liên tiếp trong đó phản hồi cũ bị làm chậm. Kết quả cuối và form luôn theo truy vấn mới.
- Review fixture có 51 đánh giá: 50 lượt 5 sao và một lượt 1 sao cũ nhất. Listing/profile hiển thị đúng tổng 51, trung bình 4.9, preview 50; không còn tổng 50/trung bình 5.0 do cắt preview trước khi tính. Listing khác không nhận nhầm review.
- Dùng API W2 hiện có để thanh toán, hoàn tất và đóng một booking test với review hợp lệ; thử gửi review lặp bị từ chối, DB chỉ có một review cho booking, reload listing/profile đều hiện đúng một lần. Không sửa module W2.
- Kiểm tra HTML công khai không chứa email tài khoản, credential/auth_ref, payment ID, địa chỉ và ghi chú riêng của booking fixture. Closed/ID không tồn tại hiện trang không tìm thấy; Paused không có Contact Now.

## UI/UX và tài liệu đối chiếu

Đã đọc layout, `globals.css`, `ui.tsx`, `overlays.tsx`, discovery và trang tương tự từ source `main` tại baseline; dùng lại Inter, brand/lavender, button/input/Notice/EmptyState/Dialog, card, spacing và responsive hiện có. Đã mở bản [Vercel gốc](https://petbacker-academic-clone.vercel.app) chỉ để đọc và chụp đối chiếu.

Tại 390 và 1440 px, metric DOM của header, h1, hero form, danh mục và thẻ danh mục đầu tiên khớp bản Vercel về vị trí, kích thước, font, màu, nền, radius và padding được lấy mẫu. Đã xem ảnh trang chủ, search mobile và listing desktop. Kiểm thử layout hiện có tiếp tục kiểm tra 360/390/768/1440 px, ảnh tải thành công và browser errors; hành trình booking hiện có chạy desktop/tablet/mobile.

Không thay `globals.css`, shared layout, `ui.tsx`, `overlays.tsx`, schema/migration, seed chung, auth, module jobs/bookings/requests hoặc dependencies. `discovery.tsx` chỉ thay các component W1; Share/Favorite logic giữ nguyên. Đã đọc tài liệu `node_modules/next/dist/docs/app/api-reference/file-conventions/error.md` của Next 16.5.1; scoped services error dùng `retry()` đúng phiên bản cài đặt.

## Kiểm thử và bằng chứng

| Lệnh | Kết quả cuối |
|---|---|
| `npm.cmd run lint` | Pass |
| `npm.cmd run typecheck` | Pass |
| `npm.cmd test` | **43/43 Pass**, ba file unit |
| `npm.cmd run build` | Pass, production build Next 16.5.1 |
| `npm.cmd run test:e2e` | **32 Pass, 1 skipped/Blocked W07**, không có Fail |
| `git diff --check` / kiểm tra phần stage | Pass |

So với baseline có thêm 18 ca unit và 11 ca E2E, trong đó một ca E2E cố ý Blocked. Không sửa các bộ test cũ để che lỗi.

E2E dùng Chrome headless và `TEST_DATABASE_URL` đã xác minh là loopback port 55432, database riêng `petbacker_test`. Runner migrate/reset/seed **chỉ DB test** theo hạ tầng sẵn có; không reset hay thay DB demo `petbacker`. Fixture mới chỉ ghi vào DB local có hậu tố `_test`, rồi đóng listing fixture sau mỗi ca để không làm nhiễu directory của test khác. Test phục hồi lỗi chạy thêm server Next tạm với DB không kết nối được, sau đó khởi động lại với DB test hợp lệ; Try again phục hồi trên cùng URL, không sửa schema hay ngắt PostgreSQL hiện tại.

Đã khởi động lại dev tại `http://localhost:3000` sau build/E2E. Smoke cuối: home HTTP 200, tìm Pet Boarding/HCMC vẫn có bốn kết quả; DB demo giữ 9 users, 11 listings, 13 bookings như baseline. PostgreSQL local vẫn dùng cluster và port 55432 hiện tại. Bằng chứng: `.local/w1-t02-t05/final-smoke.json`.

Lần E2E đầu: 28 Pass, 4 Fail, 1 Blocked. Hai lỗi do fixture ảnh hỏng/giá thấp làm nhiễu bộ test layout và page đầu của rules; đã cô lập fixture. Một lỗi phát hiện ảnh hỏng trước hydration; đã sửa fallback. Một assertion dùng `$5.00` khác định dạng `USD 5` sẵn có; đã sửa assertion, giữ UI gốc. Lần chạy cuối đã qua tất cả ca có thể thực hiện.

Bằng chứng không commit:

- `.local/w1-t02-t05/initial-test-results/`: trace/screenshot lỗi lần đầu.
- `.local/w1-t02-t05/e2e.log`, `build.log`, `lint.log`: log kiểm tra.
- `.local/w1-t02-t05/design-comparison.json`, `vercel-reference.json`, `local-home-*.png`, `vercel-home-*.png`: đối chiếu thiết kế chỉ đọc.
- `playwright-report/index.html`, `docs/screenshots/{390,768,1440}/`: report và ảnh của suite hiện có, được Git ignore.

## Commit local

1. `c3b6f08` — `fix(owner): preserve home discovery filters and recovery states` — T02, home và test.
2. `1d5c424` — `fix(owner): retain service search context and recover failed navigation` — T03, URL, back link, loading/retry và test.
3. `7d562af` — `fix(owner): handle unavailable listing photos and aggregate public reviews` — T04, ảnh/review và test.
4. `test(owner): verify contact handoff and document T02-T05 results` — T05 regression, Blocked marker và báo cáo này; tra hash bằng `git log` để tránh tự tham chiếu hash trong nội dung commit.

Chưa push, merge hay deploy. `taskdecomposition.md` giữ ở local, bổ sung tiêu đề Mandatory UI/UX Requirements và trạng thái đợt này, không đưa vào commit. Báo cáo T00–T01 đã có từ trước vẫn được giữ ở local.

## Việc Châu cần xử lý thủ công

**AUD-02/W07 — phối hợp với Phong:** repo hiện cho Hidden mở bằng link và nhận targeted request, trái yêu cầu dừng luồng W07. Cần xác nhận contract chung: Hidden có được xem trực tiếp không; trạng thái/lỗi trả về khi mở Contact, lưu draft và Submit sau khi Hidden; cách áp dụng đồng nhất với W3/jobs. Sau khi Phong xác nhận và phần backend liên quan thống nhất, W1 mới sửa UI/luồng quay về và bật lại W07. Không chỉ giấu nút Contact trong khi API vẫn chấp nhận.

Không còn bước cài môi trường bắt buộc phải làm tay cho T02–T05. Các vấn đề schema Pet, quote/payment contract và dependency advisory đã ghi ở báo cáo T00–T01 vẫn thuộc đợt khác; không xử lý lấn sang T06 trở đi. Chưa gửi tin nhắn cho thành viên nào.
