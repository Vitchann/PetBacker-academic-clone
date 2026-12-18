# W1 Pet Profile — contract chính thức của Phong, 18/12/2026

Nguồn: [Phong_Ban_giao_Chau_Stage3.docx](Phong_Ban_giao_Chau_Stage3.docx), mục 1 và 4. **Thay thế toàn bộ bản đề xuất trước**, gồm field, giới hạn, photo policy và PUT. Các báo cáo đã nghiệm thu giữ nguyên như lịch sử tại thời điểm chạy.

## Field đã chốt

| JSON | Prisma / DB | Validation |
|---|---|---|
| `name` | Giữ `name String @db.VarChar(80)` | Bắt buộc, trim, 1–80 ký tự. |
| `species` | Giữ cột hiện có | Bắt buộc, thuộc SPECIES: Dog, Cat, Rabbit, Bird, Other. |
| `photos` | Giữ PetMedia.object_ref | POST cần **1–6 ảnh hợp lệ**, không trùng, kiểm tra quyền dùng ref. Hồ sơ cũ thiếu ảnh vẫn sửa được: PUT 0–6, gửi đủ mảng ảnh. Không tự áp min POST cho PUT. |
| `breed` | Giữ `breed String? @db.VarChar(80)` | Nullable, trim, tối đa 80 ký tự; trắng thành null. |
| `weightBand` | Giữ `weight_band String? @db.VarChar(40)` | Nullable, thuộc WEIGHT_BANDS: 1-5kg, 5-10kg, 10-20kg, 20-40kg, 40kg+. |
| `sex` | Phong: `sex String? @db.VarChar(6)` | Male, Female hoặc null; thiếu hiển thị “Not specified”. |
| `birthdate` | Phong: `birthdate DateTime? @db.Date` | Nullable; ngày thật đúng YYYY-MM-DD, không sau hôm nay theo giờ Việt Nam; response cùng ngày, không giờ. |
| `clinic` | Phong: `clinic String? @db.VarChar(160)` | Tên phòng khám, tối đa 160 ký tự; không thêm bảng Vet/liên kết. |
| `health` | Phong: `health String? @db.Text` | Ghi chú riêng, tối đa **1.000** ký tự. |
| `behavior` | Phong: `behavior String? @db.Text` | Ghi chú riêng, tối đa **1.000** ký tự. |

Năm cột mới nullable, giữ null cho dữ liệu cũ; không tự điền giới tính/ngày sinh/“No”. Trim text, chuỗi trắng thành null. Clinic/health/behavior đều được bỏ qua. Không dùng tên cũ `birthDate`, `birth_date`, `clinicNotes`, `healthNotes`, `behaviorNotes` hoặc giới hạn 2.000 của đề xuất cũ.

Ảnh mới phải thuộc upload của user; ref đã gắn pet được giữ khi sửa. Tiếp tục POST /api/media multipart file, JPG/PNG/WebP tối đa 4 MiB, trả `{ data: { ref } }`; không sửa media/seed chung.

## API và PUT

- Giữ GET/POST /api/pets và GET/PUT/DELETE /api/pets/{id}. POST/PUT trả `{ data: { id } }`.
- List/detail chỉ pet active của Owner; ID sai, sai chủ hoặc archived trả 404; chưa đăng nhập 401; ref ảnh người khác 403.
- PUT gửi đủ ảnh và dữ liệu đang có. Riêng **5 field mới: bỏ khóa = giữ giá trị cũ, gửi null = xóa**. Chuỗi trắng sau trim thành null. POST bỏ khóa mới tạo null. Không transform khóa thiếu thành null khi PUT.
- Validation trả **400 VALIDATION** cùng `error.fields` dùng đúng tên JSON. Không silently bỏ field rồi báo lưu thành công.
- Owner lấy từ phiên; client không ghi owner/archive. Giữ delete/archive và lịch sử đã Pass T07.

Ví dụ chỉ gửi được sau khi có schema thật:

```json
{
  "name": "Miu", "species": "Cat", "breed": null, "weightBand": "1-5kg",
  "photos": ["/api/media/<owned-upload-uuid>"],
  "sex": "Female", "birthdate": "2024-02-29",
  "clinic": null, "health": null, "behavior": null
}
```

## Privacy

`petDto` được dùng chung trong Jobs, Request và Booking. Giữ whitelist hiện có; **không thêm clinic/health/behavior vào DTO này**. Sau migration, tách DTO/type Owner cho list/detail và form có quyền Owner; không đưa private notes vào props chung, trang công khai hoặc payload Jobs/Booking. Unit regression kiểm tra whitelist ngay cả khi row có private keys; chưa phải bằng chứng chạy DB với cột mới.

## Migration và phạm vi Blocked

Đã `git fetch origin`, kiểm tra remote refs, schema và cây migration ngày 18/12/2026:

- Giữ `web/chau-owner`, bắt đầu đợt này ở `5ae0dad`; bảo toàn mọi commit đã nghiệm thu.
- `origin/main`: `6d2b24cf143c006b16bf8e8eaba5670e776fe26f`.
- `origin/phong`: **`27b769d71824a4080d62b22c1933a2dd0d7f8f9c`**. Có `20261218000000_quotation_versions`; **không có migration Pet**, model Pet thiếu cả 5 cột.
- Nhánh Châu và DB test chỉ có `20261216000000_init`, 7 cột Pet hiện có. Không merge/cherry-pick hoặc lấy migration quotation; không sửa Prisma/seed.

**Đã triển khai độc lập:** photo policy POST, giữ khả năng sửa legacy không ảnh, lỗi theo field và hướng dẫn PetForm dùng chung /pets và request-wizard; upload thật, regression và privacy whitelist.

**Blocked:** persistence, Owner DTO, form/control, validation nghiệp vụ và round trip API của sex/birthdate/clinic/health/behavior vì thiếu migration/schema Pet do Phong bàn giao. API hiện trả 400 cho 5 field này để tránh báo thành công giả; không coi đây là validation nghiệp vụ đã tích hợp. Không tạo field giả hoặc lưu frontend/localStorage.

Phong cần bàn giao commit/schema/migration 5 cột, hướng dẫn áp dụng sau sao lưu và giữ dữ liệu cũ; thử migrate/generate và seed trên DB test trống. Sau đó Châu chạy ngày sai/tương lai/năm nhuận, ranh giới ngày Việt Nam, date-only qua timezone, PUT omitted/null/blank, optional skip, quyền chéo và không lộ private notes trong Jobs/Booking. **Không còn Blocked vì thiếu quyết định contract hoặc photo policy.**
