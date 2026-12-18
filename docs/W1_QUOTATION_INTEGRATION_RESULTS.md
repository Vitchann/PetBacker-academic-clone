# W1 — tích hợp quotation version, T14–T16

Ngày 19/12/2026. Branch `web/chau-owner`; checkpoint trước tích hợp `checkpoint/chau-before-qv-t14-t16` tại `af244a9`. Bảo toàn baseline T00–T13 `f91f36a` và bốn commit T14–T16 đã làm. Đây là kiểm thử bản ghép cho phạm vi W1, chưa phải nghiệm thu đầy đủ W1–W4.

## Source và cách tích hợp

Đã `git fetch origin`, đọc commit, toàn bộ diff hai bản bàn giao và đối chiếu ancestry. Cả `27b769d71824a4080d62b22c1933a2dd0d7f8f9c` (Phong) và `b1d82b3f13a17fbdaeffcf9e3b49e229473b1e7d` (Việt) có merge-base với W1 là `6d2b24c`. Không merge cả branch hoặc cherry-pick cả commit.

| Nguồn | Phần được đưa vào W1 | Phần để ngoài phạm vi |
|---|---|---|
| Phong `27b769d` | Migration quotation nguyên bản; cộng thêm các trường version/snapshot vào schema đang có Pet Profile; validation expectedVersion và decimal; seed payment snapshot; revision append/history và DTO current version trong Jobs; checkout/page/payment snapshot nguyên bản; helper listingProblem cần cho payment | Calendar/search Jobs, preview/share listing, đổi matching của directed request và các phần UI/test không phục vụ T14–T16 |
| Phong, file dùng chung | Ghép riêng hunk quotation trong requests.ts, giữ lineTotal server và mọi guard Draft/Pet/submit/target/cancel W1. jobs.ts chỉ ghép version, giữ matching/concerns hiện có. UI Jobs chỉ thêm version và bỏ thông báo khóa quote lỗi thời | Không restore nguyên file requests.ts hoặc schema/schemas.ts từ branch Phong |
| Việt `b1d82b3` | Đọc và đối chiếu đủ bốn file thay đổi | Commit này chỉ sửa reset-password/log token/README/env example, không có diff payment. Không nhập thay đổi auth ngoài phạm vi T14–T16. Payment/checkout đang tích hợp thực tế là source trong `27b769d`, theo xác nhận tương thích Việt do Châu cung cấp |

`bookings.ts`, `checkout.tsx` và trang book lấy đúng source Phong, không tự sửa payment engine. Không nhập PR #1 Nguyên, không đổi nghiệp vụ W2, global CSS, layout hoặc shared UI. Không thêm package/schema/migration tạm. Hợp đồng và ownership theo `taskdecomposition.md`, Stage 3 BR-04/05/06/08; không đồng nhất test Pass với nghiệm thu toàn bộ nhóm.

Không có conflict Git: patch ba chiều của schema/schemas/unit áp dụng sạch. Xung đột hành vi cũ được xử lý có chủ đích: baseline rules.spec kỳ vọng khóa quote ngay sau payment Failed; đổi sang cho edit 200 theo BR-05 đã thống nhất, bổ sung assertion stale version trả 409. Giữ các assertion quyền, state, concurrency, một booking/một successful payment. Helper test gửi version thật từ server; hai assertion URL W1 cập nhật query version. Không bỏ test baseline.

## Migration và bảo vệ dữ liệu

Đã dừng dev trước generate/build; sao lưu cả DB local `petbacker` và `petbacker_test` bằng pg_dump custom, kiểm tra `pg_restore --list`, sau đó phục hồi backup demo vào DB test riêng. `.env` giữ nguyên; không chạy reset/seed/migrate lên DB demo hoặc test cũ trong đợt này.

| DB riêng localhost:55432 | Kiểm tra | Kết quả |
|---|---|---|
| `petbacker_w1_qv_upgrade_test` | Bản sao demo đã áp dụng Pet Profile, migrate deploy thêm quotation có timestamp sớm hơn | Pass; Prisma áp dụng migration còn thiếu, không replay Pet Profile |
| `petbacker_w1_qv_clean_test` | DB trống, migrate deploy rồi E2E chuẩn bị dữ liệu | Pass; init → quotation `20261218000000` → Pet Profile `20261218010000` |

So sánh 27 bảng dữ liệu trước/sau nâng cấp: đủ số dòng và nội dung cột cũ, bao gồm Pet và tiền/lịch/trạng thái. 13 Payment Succeeded cũ được backfill quotation/version=1; một Failed cũ giữ quotation/version null theo migration vì không thể suy ra Backer cũ. Không gán lịch sử giả. SHA-256 migration quotation `06719444c247f6ba05f1e38bbc57d3e4e3560950def2a98c1880359f6c3f7cc7`; Pet Profile `46102b691956d0eaad9cf45bd30bdcda5ae84c4b48d62b3747ed7e87febc867d`, đều khớp nguyên bản, không đổi tên/tạo trùng.

Bằng chứng local (không commit DB/password/session/trace): `.local/w1-qv-integration/`, gồm hai backup `.dump`, danh sách restore, protected-before.json, migration-verification.json, upgrade/clean logs. Báo cáo kiểm thử chốt và từng AC bổ sung ở commit nghiệm thu sau.

## Checkpoint tích hợp dependency

Migration/restore verification Pass; 144/144 unit (136 cũ + 8 validation Phong), build/typecheck/lint Pass. Hai ca BR-05 bàn giao đã tái chạy Pass trên bản ghép: cùng tổng vẫn đổi version, pending→success giữ dòng cũ; failed reconcile→revision→retry giữ hai snapshot. Các ca W1 độc lập và regression toàn bộ tiếp tục được ghi nhận riêng bên dưới khi chốt.
