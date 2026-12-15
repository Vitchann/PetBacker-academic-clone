# Tài liệu đã review

Danh sách các tài liệu được đọc và dùng làm căn cứ khi xây dựng PetBacker Academic Prototype.

**Developer: Dinh Hoang Viet** · Cập nhật: 16/12/2026 · [Quay lại README](../README.md)

> Thư mục project không có file Word (`.docx`). Báo cáo được review từ bản PDF xuất ra. Nếu nhóm có bản `.docx` mới hơn, cần đối chiếu lại trước khi nộp.

## Tổng quan

| # | Tài liệu | Loại | Vai trò | Có trên GitHub |
|---|---|---|---|---|
| 1 | [`docs/report.pdf.pdf`](report.pdf.pdf) | Báo cáo Object-Oriented Analysis and Design (Phân tích thiết kế hệ thống thông tin) của nhóm, PDF | **Nguồn chính**: chức năng, quyền, dữ liệu, trạng thái | Có |
| 2 | `docs/ui-references/UI_GUIDELINES.md` | Hướng dẫn giao diện | Màu, khoảng cách, responsive, bản đồ màn hình | Không |
| 3 | `docs/ui-references/mobile/INDEX.md` và 7 ảnh | Ảnh cắt từ báo cáo | Bố cục form, tên nút trên ứng dụng thật | Không, vì là ảnh khảo sát có thể chứa thông tin cá nhân |
| 4 | `docs/ui-references/desktop/wireframe.html` | Wireframe tự đề xuất | Bố cục desktop | Không |
| 5 | `docs/ui-references/official/SOURCES.md` | Danh sách link công khai | Tham khảo cấu trúc trang | Không |

Các file gốc được giữ nguyên, không chỉnh sửa. Những file không có trên GitHub thì lấy từ kho tài liệu chung của nhóm.

## 1. Báo cáo Object-Oriented Analysis and Design (Phân tích thiết kế hệ thống thông tin)

### Nội dung đã review và nơi áp dụng

| Phần | Nội dung | Dùng cho |
|---|---|---|
| Chương 2 | Khảo sát, Hình 2.1 đến 2.4, yêu cầu chức năng (Bảng 2.5), luật nghiệp vụ (Bảng 2.6), yêu cầu phi chức năng (Bảng 2.7) | Phạm vi, luật BR-01 đến BR-07, giao diện |
| 3.1 | Hình 3.1-1, danh sách 40 use case | Phạm vi UC-01 đến UC-33 |
| 3.2 | Đặc tả từng use case, 7 activity diagram | Luồng màn hình, điều kiện trước và sau |
| 3.3 | SEQ-01 đến SEQ-06, domain class | API và service |
| 3.4 | 4 hình ERD | Quan hệ giữa các bảng |
| 3.5 | STD-01, STD-02 | State machine |
| 3.6 | Data Dictionary, Bảng 3.6-1 đến 3.6-7 | Prisma schema, kiểu dữ liệu, ràng buộc |
| 3.7 | Sơ đồ triển khai | Tách web, database, cổng thanh toán |
| Chương 4 | Hình 4.1, 4.2, Bảng 4.1 gồm 13 test case | Giao diện tóm tắt, phạm vi kiểm thử |
| Chương 5 | Chỉ có tiêu đề 5.1 đến 5.3 | Không có nội dung để dùng |

### Góp ý sau khi review

| Vị trí | Nhận xét | Đề xuất sửa báo cáo |
|---|---|---|
| Danh mục hình | Phần activity diagram ghi 3.2-1 đến 3.2-3, trong nội dung có 3.2-1 đến 3.2-7 | Cập nhật lại danh mục hình |
| Hình 3.4-3 và Data Dictionary | `service_location` có trong từ điển dữ liệu, không có trong hình | Thêm vào ERD |
| UC-33 và Bảng 3.6-6 | Use case có đánh giá chủ nuôi, bảng dữ liệu nói nằm ngoài mô hình | Thêm bảng lưu, hoặc bỏ khỏi phạm vi |
| STD-02 và BR-07 | Hình cho "Report issue" chuyển thẳng sang Cancelled, luật yêu cầu báo tranh chấp trước rồi mới hủy | Tách thành hai chuyển tiếp |
| UC-24 và R-08 | Một bên nói xóa vĩnh viễn, một bên yêu cầu giữ lịch sử | Ghi rõ là ẩn khỏi trang công khai và giữ lịch sử |
| BR-05 và mục 3.6 | Thời điểm khóa báo giá khác nhau | Ghi rõ khóa khi booking đã tham chiếu báo giá |
| Đoạn kết Bảng 4.1 | Ghi 11 tác vụ đã xác minh và 4 tác vụ chưa chạy, trong khi bảng có 9 Passed và 4 Not executed | Sửa lại số liệu |
| UC-17, UC-18 | Không có tỷ lệ hoàn tiền | Ghi rõ là ngoài phạm vi, hoặc bổ sung chính sách |
| UC-34 đến UC-40 | Chỉ ở mức nghiệp vụ | Nêu rõ trong phần giới hạn |
| Chương 5 | Trống | Viết kết quả, hạn chế, hướng phát triển |

Project đang xử lý từng điểm này ra sao: xem [README, mục 3](../README.md#3-những-phần-chưa-rõ-khi-dựng-lại).

## 2. Hướng dẫn giao diện

Đã dùng: màu chính `#7959AD`, phông Inter, thẻ bo góc 12 px, menu dưới trên điện thoại, hai cột trên desktop, vùng chạm tối thiểu 44 px, nhãn "Academic prototype" ở mọi trang.

| Điểm cần lưu ý | Cách xử lý |
|---|---|
| Nhắc đến `PROJECT_RULES.md` nhưng file này không có trong project | Giả định được ghi trong README |
| Đề xuất trang thanh toán ở `/bookings/[id]/pay` | Làm ở `/quotations/[id]/book`, vì trước khi thanh toán thì chưa có booking |

## 3. Ảnh giao diện trong báo cáo

| File | Trang ghi trong INDEX | Màn hình | Use case | Trang tương ứng trên web |
|---|---|---|---|---|
| `01-pet-profile.png` | 16 | Hồ sơ thú cưng | UC-08 | `/pets/[id]` |
| `02-request-summary.png` | 18 | Request Summary | UC-10, 11 | `/requests/new` |
| `03-profile-listings.png` | 19 | Hồ sơ và bài đăng | UC-20, 22 | `/profile`, `/listings` |
| `04-listing-management.png` | 19 | Sửa bài đăng | UC-23, 27 | `/listings/[id]/edit` |
| `05-job-summary.png` | 21 | Job Summary | UC-29, 30, 31 | `/jobs/[id]` |
| `06-request-summary-detail.png` | 133 | Request Summary, bản cắt khác | UC-10, 11 | `/requests/new` |
| `07-job-summary-detail.png` | 135 | Job Summary, bản cắt khác | UC-29, 30, 31 | `/jobs/[id]` |

INDEX ghi theo một bản PDF khác tên và có 139 trang, nên số trang của hai ảnh cuối lệch một trang so với bản hiện tại (Hình 4.1 ở trang 134, Hình 4.2 ở trang 136).

Ảnh chỉ dùng để tham khảo bố cục. Tên người, địa chỉ, ảnh thú cưng trong đó **không** được đưa vào dữ liệu demo.

## 4. Wireframe desktop

Là bản đề xuất, không phải ảnh chụp PetBacker. Dùng cho bố cục trang chủ, kết quả tìm kiếm có bộ lọc bên trái và cột tóm tắt bên phải.

## 5. Trang PetBacker công khai

- Trang chủ: <https://www.petbacker.com/> và [bản tiếng Việt](https://www.petbacker.com/vi-vn/)
- [Dịch vụ trông giữ](https://www.petbacker.com/pet-boarding)
- [Hướng dẫn Backer gửi báo giá](https://www.petbacker.com/help-center/pet-service-providers/how-do-i-make-an-offer-and-request-payment-from-a-pet-parent)
- [Hướng dẫn đặt và thanh toán](https://www.petbacker.com/vi-vn/help-center/payments/how-to-book-or-make-payment)
- [Tổng quan cho chủ nuôi](https://www.petbacker.com/vi-vn/help-center/pet-parents/how-does-petbacker-work)

**Giới hạn:** trang trả về lỗi 403 khi truy cập tự động, và project không tìm cách vượt qua. Vì vậy các trang trên **chưa được đọc trực tiếp** trong lúc code; nội dung của chúng chỉ được dùng qua phần trích dẫn trong báo cáo và ghi chú trong `SOURCES.md`. Project không sao chép logo, ảnh hay nội dung của PetBacker.
