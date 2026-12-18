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

Ví dụ payload hiện đã được hỗ trợ sau khi tích hợp migration Pet của Phong:

```json
{
  "name": "Miu", "species": "Cat", "breed": null, "weightBand": "1-5kg",
  "photos": ["/api/media/<owned-upload-uuid>"],
  "sex": "Female", "birthdate": "2024-02-29",
  "clinic": null, "health": null, "behavior": null
}
```

## Privacy

`petDto` được dùng chung trong Jobs, Request và Booking. Giữ whitelist hiện có; **không thêm clinic/health/behavior vào DTO này**. `ownerPetDto`/`OwnerPetDto` riêng trả 5 field mới cho list/detail và PetForm trong luồng có quyền Owner; birthdate trả date-only bằng UTC ISO date của cột DATE. Không đưa private notes vào props/DTO chung hoặc trang công khai. Unit và E2E kiểm tra dữ liệu Pet thật trong Jobs/Booking cùng quyền chéo và archive/history.

## Lịch sử bàn giao migration và trạng thái tích hợp

Lần bàn giao đầu, đã fetch và kiểm tra ngày 18/12/2026:

- Giữ `web/chau-owner`, bắt đầu đợt này ở `5ae0dad`; bảo toàn mọi commit đã nghiệm thu.
- `origin/main`: `6d2b24cf143c006b16bf8e8eaba5670e776fe26f`.
- `origin/phong`: **`27b769d71824a4080d62b22c1933a2dd0d7f8f9c`**. Có `20261218000000_quotation_versions`; **không có migration Pet**, model Pet thiếu cả 5 cột.
- Nhánh Châu và DB test chỉ có `20261216000000_init`, 7 cột Pet hiện có. Không merge/cherry-pick hoặc lấy migration quotation; không sửa Prisma/seed.

**Đã triển khai độc lập:** photo policy POST, giữ khả năng sửa legacy không ảnh, lỗi theo field và hướng dẫn PetForm dùng chung /pets và request-wizard; upload thật, regression và privacy whitelist.

Lần cập nhật tiếp theo: `origin/web/phong-pet-profile` ở **`156d5c6d18a6cf76f3e7ed4551fe678835f3ff80`**. Đã kiểm tra toàn bộ commit: chỉ 5 cột nullable trong schema và migration **`20261218010000_pet_profile`**, không có dependencies/seed/quotation hoặc code khác. Contract thực tế khớp tài liệu, không conflict.

Đã cherry-pick đúng commit bằng `-x` thành **`2d5616d`** trên `web/chau-owner`; không chuyển branch hoặc merge toàn bộ nhánh Phong. Prisma schema/migration giữ nguyên nội dung của Phong, không tạo migration thứ hai hoặc lấy migration quotation.

Trước migrate đã dừng dev, backup custom archive cả DB demo và test tại `.local/w1-pet-integration/backups/`, kiểm tra pg_restore TOC và SHA-256. Đã migrate deploy hai DB local và generate Prisma Client; số dòng cũ không đổi, 5 cột đều NULL trên pet cũ. Không reset/seed DB demo. Runner E2E chỉ reset/seed DB riêng `_test`.

**Đã gỡ Blocked và tích hợp thật:** database, owner DTO, PetForm, validation API và persistence cho cả 5 field. Giữ quy tắc ảnh đã Pass. Unit kiểm tra omitted/null/blank và ngày Việt Nam tại thời điểm validation; E2E kiểm tra ngày sai/tương lai/năm nhuận, reload, timezone UTC/Vietnam/Los Angeles, privacy và quyền/lịch sử. Kết quả chạy cụ thể và commit cuối tại `W1_PET_PROFILE_INTEGRATION_RESULTS.md`; không dùng kết quả đợt trước làm bằng chứng đợt này.
