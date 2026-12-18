# W1 Pet Profile — contract cần Phong xác nhận

Trạng thái: **đề xuất để phối hợp, chưa được Phong duyệt và chưa triển khai các field mới**. Đối chiếu ngày 18/12/2026 tại baseline `b3e195a`.

Nguồn: `taskdecomposition.md` T06–T07; [đặc tả web, UC-08/C2/W5](https://docs.google.com/document/d/10KjgK_QvYNBMEyUKdMRaN_R3z9DB68Z_bdeuy1zsIIc/edit?tab=t.9bktjppxsslc); [Stage 3, S3-04/05/06](https://docs.google.com/document/d/10KjgK_QvYNBMEyUKdMRaN_R3z9DB68Z_bdeuy1zsIIc/edit?tab=t.nf48jukhzkta). Revision Docs khi đọc: `AIABs58VLfKzl5F-hYTvxY98w9r7b27ZmkFTO3n2r8LfMollF18oNhK9DHTKkBgjwLi1C9n-yetlu9UUpVqaVNE3UW3bqqBwgn5qtqkkVeE`.

`docs/report.pdf.pdf` trang 16/Hình 2.1 có Pet Gender/Female, Pet Date of Birth, tên, loài, giống, size và ảnh. Trang 56–57 mô tả UC-08 và giới hạn khảo sát. Các nguồn này chưa xác nhận đầy đủ tập lựa chọn sex, số ảnh tối thiểu hoặc cấu trúc chi tiết clinic/health/behavior. Không suy ra validation bắt buộc chỉ từ một hồ sơ mẫu có dữ liệu.

## 1. Contract hiện có, đã chạy thật

| JSON field | Kiểu API / nullability | Lưu tại DB | Validation và mặc định hiện tại |
|---|---|---|---|
| `id` | UUID string, chỉ ở response/path | `Pet.pet_id uuid NOT NULL` | Server sinh khi POST; ID path sai/không có/sai chủ/archived trả 404. Không gửi trong body. |
| `name` | string, bắt buộc | `Pet.name varchar(80) NOT NULL` | Trim, 1–80 ký tự; rỗng/toàn khoảng trắng trả 400, `fields.name`. |
| `species` | string enum, bắt buộc | `Pet.species varchar(40) NOT NULL` | `Dog`, `Cat`, `Rabbit`, `Bird`, `Other`; ngoài danh sách trả 400, `fields.species`. |
| `breed` | string hoặc null; có thể bỏ qua | `Pet.breed varchar(80) NULL` | Trim, tối đa 80; bỏ qua/rỗng thành null. |
| `weightBand` | string enum hoặc null; có thể bỏ qua | `Pet.weight_band varchar(40) NULL` | `1-5kg`, `5-10kg`, `10-20kg`, `20-40kg`, `40kg+`; bỏ qua thành null; ngoài danh sách trả 400. |
| `photos` | string[], mặc định `[]` | `PetMedia.object_ref varchar(255) NOT NULL`, FK `pet_id` | Tối đa 6, ref không rỗng, dài tối đa 255, không lặp ref. Ref mới phải có dạng `/api/media/<uuid>` thuộc upload của chính user; ref đã trên pet được giữ lại khi sửa. Không chấp nhận URL tùy ý. |

`owner_id uuid NOT NULL` lấy từ phiên; `archived_at timestamptz NULL` do service quản lý. Không cho client ghi hai field này. Pet DTO chỉ trả `id`, `name`, `species`, `breed`, `weightBand`, `photos`.

Endpoint giữ nguyên:

- `GET /api/pets` → `{ data: PetDto[] }`, chỉ pet active của user.
- `GET /api/pets/{id}` → `{ data: PetDto }`, chỉ owner của pet active.
- `POST /api/pets` → `{ data: { id } }`; body gồm các field ghi được ở bảng trên.
- `PUT /api/pets/{id}` → `{ data: { id } }`; thay nội dung profile theo form hiện tại, không phải PATCH. Body phải có name/species; optional bị bỏ qua trở về null/ảnh `[]` theo contract hiện có.
- `DELETE /api/pets/{id}` → `{ data: { archived: boolean } }`; bỏ liên kết với draft; pet có lịch sử request đã gửi được archive, giữ Pet/PetMedia/RequestPet và booking; pet không còn tham chiếu được xóa cùng PetMedia.
- `POST /api/media` nhận multipart `file` → `{ data: { ref } }`; JPG/PNG/WebP tối đa 4 MiB, server kiểm tra dấu hiệu định dạng ở đầu file. Giữ module media hiện có.

Chưa đăng nhập trả 401; sai chủ/archived/không tồn tại trả 404; ảnh upload người khác trả 403; validation trả 400 `{ error: { code: "VALIDATION", message, fields } }`. Field chưa được hỗ trợ hoặc do server quản lý bị từ chối, không silently strip rồi báo đã lưu. Ví dụ gửi `sex`/`birthDate` hiện vẫn **400 vì chưa hỗ trợ**, không phải đã kiểm tra nghiệp vụ giới tính/ngày sinh.

## 2. Field mới đề nghị Phong bổ sung

Bảng dưới là **contract TO-BE đề xuất cụ thể**, không phải cấu trúc đang chạy hay tập lựa chọn khảo sát đã được xác minh đầy đủ. Phong cần xác nhận tên/kiểu/nullability/giới hạn trước khi tạo migration. Không tạo các field này ở frontend, localStorage hay payload hiện hành.

| JSON đề xuất | Cột và kiểu DB đề xuất | Nullable / mặc định | Validation API đề xuất | Lý do và phần cần xác nhận |
|---|---|---|---|---|
| `sex` | `Pet.sex varchar(10)`; Prisma `String?` với enum validation ở API | NULL, default NULL để giữ được pet cũ | Chỉ `Male`, `Female` hoặc null; bỏ qua → null; giá trị khác → 400 `fields.sex` | Bổ sung basic field bị thiếu. Female quan sát được; Male và việc cho phép null cần Phong xác nhận. Không tự thêm giá trị “Other/Unknown”; unknown dùng null trong đề xuất. |
| `birthDate` | `Pet.birth_date date`; Prisma `DateTime? @db.Date` | NULL, default NULL | Chuỗi chính xác `YYYY-MM-DD` hoặc null; phải là ngày Gregorian tồn tại, kiểm tra năm nhuận; không sau ngày hiện tại theo `Asia/Ho_Chi_Minh`; trả 400 `fields.birthDate` | Thiếu ngày sinh. Lưu date-only, không cộng/trừ múi giờ như timestamp; cần chốt có bắt buộc với pet mới không. |
| `clinicNotes` | `Pet.clinic_notes text`; Prisma `String?` | NULL, default NULL; cho skip | String trim, tối đa 2.000 ký tự; bỏ qua/rỗng/null → null; sai kiểu/quá dài → 400 `fields.clinicNotes` | Đề xuất notes tối thiểu cho nhóm clinic tùy chọn. Nguồn chưa đủ để chốt clinic có các field con tên/địa chỉ/điện thoại hay không; nếu nhóm cần form có cấu trúc, Phong phải thay đề xuất này bằng contract field con trước tích hợp. |
| `healthNotes` | `Pet.health_notes text`; Prisma `String?` | NULL, default NULL; cho skip | String trim, tối đa 2.000; bỏ qua/rỗng/null → null; 400 `fields.healthNotes` khi lỗi | Nhóm health tùy chọn; chưa chốt các boolean/vaccine/medical subfield. Không tự suy ra từ chữ “health”. |
| `behaviorNotes` | `Pet.behavior_notes text`; Prisma `String?` | NULL, default NULL; cho skip | String trim, tối đa 2.000; bỏ qua/rỗng/null → null; 400 `fields.behaviorNotes` khi lỗi | Nhóm behavior tùy chọn; chưa có đủ nguồn chốt lựa chọn con. |

Nếu nhóm chọn các field có cấu trúc thay vì ba notes trên, cần bàn giao **từng tên JSON/cột DB, kiểu, enum, nullable và giới hạn**; không lưu cả nhóm vào JSON không rõ contract để giả định hoàn tất. Các mức 10/2.000 ký tự là đề xuất kỹ thuật cần duyệt, không được ghi là luật khảo sát đã xác minh.

`photos`: schema đã có nơi lưu thật; điểm còn chặn là **chính sách**. Hiện `[]` hợp lệ, UI ghi optional, API/docs hiện hành cũng như vậy. Cần Phong/nhóm chốt tối thiểu 0 hay 1 ảnh, áp dụng cho create hay cả update, và cách giữ pet seed/legacy không có ảnh. Chưa nâng min hoặc sửa seed; các test legacy tạo pet không ảnh được giữ nguyên. Tương tự, cần chốt breed/weightBand/sex/birthDate có bắt buộc cho pet mới không; không tự đổi các field đang optional thành required.

## 3. Contract API sau migration cần bàn giao

Giữ các endpoint hiện có; không thêm API thứ hai. Sau khi Phong xác nhận, POST/PUT nhận thêm các field đã chốt, GET list/detail trả cùng tên và đúng kiểu/null. `birthDate` phải trả `YYYY-MM-DD`/null, không trả timestamp; không dùng `new Date(localDate).toISOString()` để tạo ngày hiển thị. Ví dụ payload **chỉ để review, chưa gửi được với API hiện tại**:

```json
{
  "name": "Demo Cat",
  "species": "Cat",
  "breed": null,
  "weightBand": "1-5kg",
  "photos": ["/api/media/<owned-upload-uuid>"],
  "sex": "Female",
  "birthDate": "2025-11-01",
  "clinicNotes": null,
  "healthNotes": null,
  "behaviorNotes": null
}
```

Phong bàn giao migration/backfill null, mô tả rollback và dữ liệu mẫu riêng; không sửa pet cũ thành giá trị đoán. Cập nhật Data Dictionary/ERD cùng API validation và DTO; ghi rõ các trường optional bị bỏ qua khi PUT có nghĩa xóa hay giữ. Đề xuất tiếp tục semantics thay nội dung hiện hành; nếu chuyển PATCH phải chốt riêng để tránh mất dữ liệu.

Cần kiểm tra DTO Pet được tái sử dụng trong request/job/booking. Quyết định rõ nhóm health/clinic/behavior có được đưa cho Backer liên quan không và vào thời điểm nào; không để dữ liệu sức khỏe tự xuất hiện ở trang công khai hoặc hội thoại ngoài cuộc chỉ vì mở rộng DTO chung. Giữ quyền owner khi ghi, archival và privacy media hiện có.

## 4. Điều kiện mở lại nhánh Blocked

1. Phong xác nhận bảng field, photo minimum, required/optional và privacy/DTO consumers.
2. Migration/schema và hướng dẫn chạy local/test do Phong bàn giao. Không reset DB demo.
3. Châu tích hợp form, validation, DTO và kiểm thử đúng contract: bỏ qua optional vẫn lưu; ngày sai/future bị chặn; ngày nhuận hợp lệ; create/edit/reload tại UTC, Asia/Ho_Chi_Minh và múi giờ âm không đổi ngày; nhiều ảnh/đổi ảnh; quyền chéo và lịch sử vẫn đúng.
4. Chỉ sau bằng chứng DB/API/UI thật mới ghi T06 đầy đủ. W07/Hidden Favorites là contract khác và tiếp tục Blocked riêng.
