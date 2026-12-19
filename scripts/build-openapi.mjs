// Builds public/openapi.json from the endpoint tables in docs/API.md, so the Swagger page
// and the written guide cannot drift apart. Run: npm run docs:openapi
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const md = readFileSync("docs/API.md", "utf8").split(/\r?\n/);
const cells = (line) => line.split("|").slice(1, -1).map((c) => c.trim());
const strip = (t) => t.replace(/`/g, "");

const paths = {};
let tag = "";
let columns = null;
for (const line of md) {
  if (line.startsWith("## ")) { tag = line.slice(3).trim(); columns = null; continue; }
  if (/^\| Method \|/.test(line)) { columns = cells(line); continue; }
  if (!columns || !line.startsWith("|") || /^\|[-\s|]+\|$/.test(line)) continue;
  const row = Object.fromEntries(cells(line).map((v, i) => [columns[i], v]));
  const method = row["Method"]?.toLowerCase();
  const path = strip(row["Đường dẫn"] ?? "");
  if (!/^(get|post|put|patch|delete)$/.test(method ?? "") || !path.startsWith("/")) continue;

  const access = row["Quyền"] ?? "";
  const body = (row["Body"] ?? row["Body hoặc query"] ?? "").trim();
  const result = (row["Trả về `data`"] ?? row["Trả về"] ?? "").trim();
  const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "string", format: "uuid" } }));
  const who = access.includes("🌐") ? "Ai cũng gọi được" : access.includes("👤") && access.includes("🧰") ? "Pet Owner hoặc Backer của bản ghi" : access.includes("👤") ? "Pet Owner của bản ghi" : access.includes("🧰") ? "Backer của bản ghi" : "Phải đăng nhập";

  const op = {
    tags: [tag],
    description: [`**Quyền:** ${who}.`, body && `**Body hoặc query:** ${strip(body)}`, result && `**Trả về \`data\`:** ${strip(result)}`].filter(Boolean).join("\n\n"),
    parameters: params,
    responses: {
      200: { description: "Thành công. Thân trả về dạng `{ \"data\": ... }`.", content: { "application/json": { schema: { $ref: "#/components/schemas/Success" } } } },
      ...Object.fromEntries([400, 401, 403, 404, 409, 422].map((c) => [c, { $ref: `#/components/responses/E${c}` }])),
    },
  };
  if (!access.includes("🌐")) op.security = [{ cookie: [] }];
  if (access.includes("🌐")) { delete op.responses[401]; }
  if (["post", "put", "patch"].includes(method) && body && !/^$/.test(body)) {
    op.requestBody = { required: true, content: { "application/json": { schema: { type: "object", additionalProperties: true, description: strip(body) } } } };
  }
  (paths[path] ??= {})[method] = op;
}

// Details the tables cannot carry.
const set = (p, m, patch) => Object.assign(paths[p][m], patch);
const json = (schema, example) => ({ required: true, content: { "application/json": { schema, example } } });
set("/auth/login", "post", { requestBody: json({ type: "object", required: ["email", "password"], properties: { email: { type: "string", format: "email" }, password: { type: "string" } } }, { email: "owner@petcare.test", password: "<DEMO_PASSWORD>" }) });
set("/auth/register", "post", { requestBody: json({ type: "object", required: ["email", "displayName", "password", "confirmPassword"], properties: { email: { type: "string", format: "email" }, displayName: { type: "string" }, password: { type: "string", minLength: 8, maxLength: 72 }, confirmPassword: { type: "string" } } }) });
set("/auth/reset", "post", { requestBody: json({ type: "object", required: ["token", "password", "confirmPassword"], properties: { token: { type: "string" }, password: { type: "string", minLength: 8, maxLength: 72 }, confirmPassword: { type: "string" } } }) });
set("/quotations/{quotationId}/pay", "post", {
  requestBody: json(
    { type: "object", required: ["attemptKey", "method", "outcome", "expectedAmount", "expectedVersion", "agreeTerms"], properties: {
      attemptKey: { type: "string", minLength: 16, maxLength: 128, description: "Mã client tạo cho mỗi lần thử. Gửi lại cùng mã thì chỉ xử lý một lần." },
      method: { type: "string", enum: ["Demo card", "Demo e-wallet", "Demo bank transfer"] },
      outcome: { type: "string", enum: ["success", "failure", "unresolved"], description: "Kết quả muốn mô phỏng. Không có tiền thật." },
      expectedAmount: { oneOf: [{ type: "string" }, { type: "number" }], example: "680000.00", description: "Tổng tiền người dùng đang thấy, chuỗi hoặc số thập phân tối đa hai chữ số (150000 và \"150000.00\" như nhau). Khác tổng hiện tại thì trả 409; quá hai chữ số thì trả 400." },
      expectedVersion: { type: "integer", minimum: 1, example: 1, description: "Phiên bản báo giá người dùng đã xem, lấy từ GET /quotations/{quotationId}. Bắt buộc. Lệch phiên bản thì trả 409, kể cả khi tổng tiền không đổi. Còn lượt Pending trên request thì trả 422." },
      agreeTerms: { type: "boolean" } } },
    { attemptKey: "b2b0c1de-5a35-4f0b-9c53-0c1f6a7d2e11", method: "Demo card", outcome: "success", expectedAmount: "680000.00", expectedVersion: 1, agreeTerms: true },
  ),
});
set("/payments/{paymentId}/reconcile", "post", { requestBody: json({ type: "object", required: ["outcome"], properties: { outcome: { type: "string", enum: ["success", "failure"] } } }) });
set("/listings", "get", { parameters: [
  { name: "category", in: "query", schema: { type: "string" }, example: "Pet Boarding" },
  { name: "location", in: "query", schema: { type: "string" }, example: "District 1, Ho Chi Minh City" },
  { name: "species", in: "query", schema: { type: "string" }, example: "Cat" },
  { name: "weight", in: "query", schema: { type: "string" }, example: "1-5kg" },
  { name: "sort", in: "query", schema: { type: "string", enum: ["price-asc", "price-desc"] }, description: "Bỏ trống thì xếp theo đánh giá." },
  { name: "page", in: "query", schema: { type: "integer", minimum: 1 } },
] });
if (paths["/media"]?.post) set("/media", "post", { requestBody: { required: true, content: { "multipart/form-data": { schema: { type: "object", required: ["file"], properties: { file: { type: "string", format: "binary" } } } } } } });

const errorResponse = (description) => ({ description, content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } });
const spec = {
  openapi: "3.0.3",
  info: {
    title: "PetBacker Academic Prototype API",
    version: "1.0.0",
    description: "Prototype học thuật cho môn Phân tích thiết kế hệ thống thông tin. **Không có tiền thật, không nhận thông tin thẻ.** Mô tả chi tiết bằng tiếng Việt nằm trong `docs/API.md`; file này được sinh từ đó bằng `npm run docs:openapi`.\n\nĐể gọi thử các endpoint cần đăng nhập: gọi `POST /auth/login` trước, trình duyệt sẽ giữ cookie `pc_session`.",
  },
  servers: [{ url: "/api" }],
  tags: [...new Set(Object.values(paths).flatMap((p) => Object.values(p).map((o) => o.tags[0])))].map((name) => ({ name })),
  paths,
  components: {
    securitySchemes: { cookie: { type: "apiKey", in: "cookie", name: "pc_session", description: "Cookie httpOnly, hết hạn sau 7 ngày." } },
    schemas: {
      Success: { type: "object", properties: { data: { description: "Dữ liệu trả về" } } },
      Error: { type: "object", properties: { error: { type: "object", properties: { code: { type: "string", enum: ["VALIDATION", "UNAUTHENTICATED", "FORBIDDEN", "NOT_FOUND", "INVALID_STATE", "CONFLICT", "RULE", "INTERNAL"] }, message: { type: "string" }, fields: { type: "object", additionalProperties: { type: "string" } } } } } },
    },
    responses: {
      E400: errorResponse("VALIDATION: dữ liệu sai hoặc thiếu. Sai email hoặc mật khẩu khi đăng nhập cũng trả mã này."),
      E401: errorResponse("UNAUTHENTICATED: chưa đăng nhập hoặc phiên hết hạn."),
      E403: errorResponse("FORBIDDEN: không được phép, hoặc request ghi đến từ trang khác."),
      E404: errorResponse("NOT_FOUND: không tồn tại, hoặc không thuộc về bạn."),
      E409: errorResponse("INVALID_STATE hoặc CONFLICT: trạng thái không cho phép, hoặc dữ liệu vừa bị người khác đổi."),
      E422: errorResponse("RULE: vi phạm luật nghiệp vụ."),
    },
  },
};

mkdirSync("public", { recursive: true });
writeFileSync("public/openapi.json", JSON.stringify(spec, null, 2) + "\n");
const count = Object.values(paths).reduce((n, p) => n + Object.keys(p).length, 0);
console.log(`openapi.json: ${Object.keys(paths).length} paths, ${count} operations`);
