# API 1 — `POST /api/login`: Human Audit & Refinement Report

- **Endpoint:** `POST /api/login`
- **Auditor:** Trần Vũ Quang (`23120346`)
- **Total AI-Generated TCs Reviewed:** 38 (`LOG-01` → `LOG-38`)
- **Audit Summary:**
  - `VALID`: **25** (65.8%)
  - `INCOMPLETE`: **11** (28.9%)
  - `INVALID`: **2** (5.3%)

---

## Bảng Audit Chi Tiết (38 Test Cases)

| TC ID | Audit Label | Reasoning (Lý do đánh giá) | Refinement / Corrected Specification |
| :--- | :--- | :--- | :--- |
| LOG-01 | `VALID` | Đúng happy path theo spec §1.2 và tài khoản mẫu `test@eshop.com`. | Giữ nguyên; kiểm tra `200 OK`, `token` và `user`. |
| LOG-02 | `VALID` | Đúng tài khoản Admin mẫu `admin@eshop.com`. | Giữ nguyên; kiểm tra `user.role === "admin"`. |
| LOG-03 | `VALID` | Phân vùng biên hợp lệ (email rỗng). | Giữ nguyên; kỳ vọng `400` hoặc `401` (không `200`/`500`). |
| LOG-04 | `VALID` | Phân vùng biên hợp lệ (password rỗng). | Giữ nguyên. |
| LOG-05 | `VALID` | Phân vùng biên cả 2 trường rỗng. | Giữ nguyên. |
| LOG-06 | `VALID` | Thiếu field bắt buộc `email`. | Giữ nguyên. |
| LOG-07 | `VALID` | Thiếu field bắt buộc `password`. | Giữ nguyên. |
| LOG-08 | `VALID` | Body JSON rỗng `{}`. | Giữ nguyên. |
| LOG-09 | `VALID` | Email sai định dạng (thiếu `@`) theo FR-02. | Giữ nguyên. |
| LOG-10 | `VALID` | Email sai định dạng (thiếu domain). | Giữ nguyên. |
| LOG-11 | `INCOMPLETE` | AI đưa ra kết quả mơ hồ ("401 or trimmed 200") — không thể viết assertion xác định. | Chuẩn hóa: kỳ vọng hệ thống từ chối `401`/`400` (không tự ý chấp nhận email có khoảng trắng dư) hoặc ghi nhận rõ nếu spec không trim. |
| LOG-12 | `INVALID` | AI giả định email luôn case-insensitive (`200 OK`), nhưng `api_specification.md` không đảm bảo normalize lowercase và SQLite `=` phân biệt hoa thường. | Sửa kỳ vọng thành kiểm tra tính nhất quán chuẩn email (RFC 5321 khuyến nghị case-insensitive -> nếu trả `401` thì ghi nhận observation/minor bug). |
| LOG-13 | `INCOMPLETE` | AI không chỉ rõ độ dài biên chính xác (254/255/256 ký tự) và để status code mơ hồ. | Dùng chính xác 256 ký tự (`"a".repeat(246) + "@eshop.com"`), kỳ vọng `400`/`401` và thời gian phản hồi `< 1000ms` (chống ReDoS). |
| LOG-14 | `VALID` | Kiểm tra type confusion (`number`/`boolean`) hợp lệ. | Giữ nguyên; bắt buộc không trả `500 Internal Server Error`. |
| LOG-15 | `INCOMPLETE` | AI dùng chung tài khoản `test@eshop.com` cho lockout, sẽ làm hỏng toàn bộ test chạy phía sau! | **Sửa Precondition:** Tạo tài khoản riêng (`lockout_user_<ts>@eshop.com`) qua `POST /api/register` trước chuỗi test LOG-15..LOG-22. |
| LOG-16 | `INCOMPLETE` | Thiếu assertion khẳng định rõ tài khoản **CHƯA bị khóa** ở lần sai thứ 2 (để bắt lỗi tăng bộ đếm sai bước nhảy > 1 theo FR-02). | Kỳ vọng `401 Unauthorized` (KHÔNG phải `403`/`423`/`429`), thông báo lỗi sai mật khẩu (không chứa từ khóa "khóa"/"locked"). |
| LOG-17 | `INCOMPLETE` | Dùng chung user + không rõ status code khóa (`403`/`423`/`429`). | Dùng user riêng; sau đúng 3 lần sai liên tiếp kỳ vọng `403` hoặc `423` hoặc `429` kèm thông báo tài khoản bị khóa. |
| LOG-18 | `INCOMPLETE` | Phụ thuộc LOG-17 không tách user; cần xác minh ngay lập tức (< 30s) gửi **đúng mật khẩu** vẫn bị từ chối. | Chạy ngay sau LOG-17 trên cùng user riêng; kỳ vọng vẫn bị khóa (`403`/`423`/`429`), không trả `token`. |
| LOG-19 | `VALID` | Kiểm tra gửi sai mật khẩu khi đang bị khóa. | Giữ nguyên trên user riêng. |
| LOG-20 | `INCOMPLETE` | Cần 1 user riêng khác (`reset_user_<ts>@eshop.com`) để không bị ảnh hưởng bởi trạng thái khóa của LOG-17. | Tạo user riêng: sai 2 lần (`401`, `401`) → đăng nhập đúng (`200 OK`). |
| LOG-21 | `VALID` | Xác nhận reset bộ đếm sau đăng nhập thành công. | Chạy ngay sau LOG-20 trên `reset_user`: sai 1 lần phải trả `401` (không bị khóa ngay). |
| LOG-22 | `INCOMPLETE` | Chờ 31 giây trong test tự động dễ gây chậm CI nếu không ghi rõ timeout; cần gắn với user riêng của LOG-17. | Dùng `setTimeout` 31s (hoặc chạy riêng) trên `lockout_user`; kỳ vọng `200 OK` và trả về `token`. |
| LOG-23 | `VALID` | SQLi kinh điển `' OR '1'='1' --` kiểm tra `SEC-05`. | Giữ nguyên; kiểm tra `401`/`400` và không trả `token`. |
| LOG-24 | `VALID` | SQLi nhắm trực tiếp tài khoản Admin `admin@eshop.com' --`. | Giữ nguyên; cực kỳ quan trọng để kiểm tra `SEC-05`. |
| LOG-25 | `VALID` | SQLi trong trường `password`. | Giữ nguyên. |
| LOG-26 | `VALID` | SQLi UNION kiểm tra rò rỉ dữ liệu & lỗi SQLite. | Giữ nguyên; kiểm tra response không chứa chuỗi `"SQLITE_ERROR"`. |
| LOG-27 | `VALID` | Kiểm tra không lộ trường `password` trong response (`SEC-01`). | Giữ nguyên; kiểm tra `user.password === undefined`. |
| LOG-28 | `INCOMPLETE` | AI không định nghĩa cách so sánh tự động 2 response để chống user enumeration. | Lưu `msg1` (email không tồn tại) và `msg2` (email đúng, sai pass), assert `msg1 === msg2` và cùng status `401`. |
| LOG-29 | `VALID` | Kiểm tra email không tồn tại. | Giữ nguyên. |
| LOG-30 | `VALID` | Kiểm tra payload XSS trong `email`. | Giữ nguyên. |
| LOG-31 | `VALID` | Kiểm tra Mass Assignment / Role Escalation khi truyền thêm `"role": "admin"`. | Giữ nguyên. |
| LOG-32 | `INCOMPLETE` | Thiếu header `Content-Type: application/json` rõ ràng để kích hoạt JSON body parser. | Bổ sung header `Content-Type: application/json` với raw body lỗi cú pháp; kỳ vọng `400 Bad Request` và không lộ stack trace. |
| LOG-33 | `VALID` | Schema top-level của response 200 OK. | Giữ nguyên; validate bằng Ajv trong Postman. |
| LOG-34 | `VALID` | Schema của object `user`. | Giữ nguyên; bổ sung `additionalProperties` check không chứa `password`. |
| LOG-35 | `INCOMPLETE` | AI chỉ kiểm tra regex 3 phần của JWT, chưa decode payload để kiểm tra claims (`id`, `role`, `exp`). | Mở rộng: decode Base64URL phần payload, kiểm tra có `id`, `role`, `exp` và không chứa `password`. |
| LOG-36 | `INVALID` | AI viết "error or message" quá lỏng lẻo, không phát hiện được sự không nhất quán giữa các endpoint. | Chuẩn hóa schema lỗi: phải là JSON object có key `error` hoặc `message` kiểu string không rỗng và **tuyệt đối không có key `token`**. |
| LOG-37 | `VALID` | Kiểm tra header `Content-Type: application/json`. | Giữ nguyên. |
| LOG-38 | `INCOMPLETE` | Chưa kiểm tra schema phản hồi khi bị khóa (không lộ `token` và không lộ stack trace). | Bổ sung kiểm tra `token === undefined` và JSON hợp lệ. |
