# Bug Report — HW06 API Testing (EShop SUT)

- **Sinh viên:** Trần Vũ Quang (`23120346`)
- **Môi trường kiểm thử:** EShop Backend (`http://localhost:3000`, Node.js + Express + SQLite)
- **Tổng số Bug thật phát hiện:** **11 Bugs** (4 Critical, 5 High, 2 Medium)
  - **10 bug** được phát hiện bằng Newman (14 assertion fail trong run cuối, xem `postman/reports/newman_report.html`); **1 bug** (`BUG-11`) được phát hiện qua đối chiếu mã nguồn `server.js` với đặc tả và **chưa có test Newman** (cần test thủ công/bổ sung).
  - **5 bug được phát hiện bởi test case tự thiết kế (Human-Extended) mà AI bỏ sót**: `BUG-02`, `BUG-07`, `BUG-08` (qua `ORD-H04`), `BUG-09`, `BUG-10`.
  - Nguyên nhân gốc của từng bug đã được xác minh bằng cách đọc [server.js](file:///d:/university/n4hk1/test/hw06/eshop-sut/backend/server.js).

> **Lưu ý nộp bài:** Hãy tạo 10 GitHub Issues tương ứng trên Public GitHub Repository của bạn, đính kèm ảnh chụp màn hình Postman/Newman cho mỗi issue, sau đó dán link vào cột **GitHub Issue Link** bên dưới.

---

## Bảng Tổng Hợp Bug

| Bug ID | API / Endpoint | TC ID Phát Hiện | Nguồn TC | Mức độ | Vi phạm Spec | Tóm tắt lỗi | GitHub Issue Link |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | `POST /api/login` | `LOG-27` | AI (Audited) | **Critical** | `SEC-01` | Phản hồi đăng nhập trả về trực tiếp trường `password` (plaintext) trong object `user`. | `https://github.com/tvquang0511/hw06/issues/1` |
| **BUG-02** | `POST /api/login` | `LOG-H01c` | **Human-Extended** | **High** | `FR-02` | Bộ đếm sai tăng **+2** mỗi lần (`login_attempts + 2`, server.js L54) nên khóa sau 2 lần sai; lần 3 gửi đúng mật khẩu vẫn bị `403`. | `https://github.com/tvquang0511/hw06/issues/2` |
| **BUG-03** | `POST /api/login` | `LOG-32` | AI (Audited) | **Medium** | Security / Best Practice | Gửi JSON sai cú pháp trả về trang HTML stack trace của Express (`at JSON.parse`) thay vì JSON `400 Bad Request`. | `https://github.com/tvquang0511/hw06/issues/3` |
| **BUG-04** | `POST /api/checkout` | `CHK-25b` | AI (Audited) | **Critical** | `FR-08` | **Client-Side Price Tampering:** Backend tin tưởng và lưu thẳng `total_amount: 1` từ client thay vì tự tính lại từ giỏ hàng. | `https://github.com/tvquang0511/hw06/issues/4` |
| **BUG-05** | `POST /api/checkout` | `CHK-15`, `CHK-16`, `CHK-19` | AI (Audited) | **High** | `FR-08` | Cho phép thanh toán khi giỏ hàng rỗng (`200 OK`) và **không xóa giỏ hàng** sau khi checkout thành công. | `https://github.com/tvquang0511/hw06/issues/5` |
| **BUG-06** | `POST /api/checkout` | `CHK-02`, `CHK-04` | AI (Audited) | **Medium** | `FR-08` | Chấp nhận `shipping_address` rỗng `""` hoặc thiếu hoàn toàn trường `shipping_address` (`200 OK`). | `https://github.com/tvquang0511/hw06/issues/6` |
| **BUG-07** | `GET /api/orders/:id` | `CHK-H02` | **Human-Extended** | **Critical** | `FR-11`, `SEC-02` | **Thiếu xác thực + IDOR:** route không có `authenticateToken` và không lọc theo `user_id` (server.js L344), nên User 2 (thậm chí không cần token) đọc được đơn hàng và địa chỉ của User 1. | `https://github.com/tvquang0511/hw06/issues/7` |
| **BUG-08** | `PUT /api/admin/orders/:id/status` & `GET /api/admin/orders` | `ORD-28`, `ORD-H04` | AI + **Human-Extended** | **Critical** | `SEC-03`, `FR-12` | **Vertical Privilege Escalation:** Tài khoản `role: "user"` gọi được cả `PUT /api/admin/orders/:id/status` lẫn `GET /api/admin/orders` và nhận `200 OK`! | `https://github.com/tvquang0511/hw06/issues/8` |
| **BUG-09** | `PUT /api/admin/orders/:id/status` | `ORD-H03b` | **Human-Extended** | **High** | `FR-10` | **Final State Violation:** Cho phép chuyển đơn hàng đã hủy (`canceled`) sang `delivered` (`200 OK`), vi phạm trạng thái kết thúc FR-10 và làm sai lệch doanh thu Dashboard FR-13. | `https://github.com/tvquang0511/hw06/issues/9` |
| **BUG-10** | `PUT /api/orders/:id/cancel` | `ORD-H05` | **Human-Extended** | **High** | `FR-10` | User vẫn tự hủy được đơn hàng đang ở trạng thái `shipping` (`200 OK`): code chỉ chặn `delivered`/`canceled` (server.js L329). | `https://github.com/tvquang0511/hw06/issues/10` |
| **BUG-11** | `POST /api/login` | `LOG-22` (chưa tự động hóa) | AI (Audited) | **High** | `FR-02` | Thời gian khóa là **180 giây** (`Date.now() + 180000`, server.js L57) thay vì **30 giây** theo đặc tả. Phát hiện qua đọc mã; cần test thủ công chờ 31s để có bằng chứng. | `https://github.com/tvquang0511/hw06/issues/11` |

---

## Chi Tiết Từng Bug (Steps to Reproduce, Expected vs Actual)

### BUG-01: Plaintext Password Exposure in `POST /api/login` Response (`SEC-01`)
- **Severity:** Critical | **Endpoint:** `POST /api/login` | **TC:** `LOG-27`
- **Steps to Reproduce:**
  1. Gửi `POST http://localhost:3000/api/login` với `{"email": "test@eshop.com", "password": "Test1234!"}`.
  2. Quan sát JSON response `user`.
- **Expected:** Object `user` chỉ chứa `id, name, email, role`, tuyệt đối không trả về trường `password`.
- **Actual:** Response trả về toàn bộ dòng user gồm cả `"password": "Test1234!"` (plaintext).
- **Evidence:** Newman assertion `LOG-27` failed: `expected { id: 2, name: 'Test User', …(8) } to not have property 'password'`.
- **Root cause:** `res.json({ message, token, user })` trả nguyên dòng `SELECT *`; đồng thời `user.password === password` (L46) cho thấy mật khẩu cũng **lưu plaintext trong DB** (vi phạm `SEC-01`).

### BUG-02: Premature Account Lockout After 2 Failed Attempts (`FR-02` — AI Missed)
- **Severity:** High | **Endpoint:** `POST /api/login` | **TC:** `LOG-H01c`
- **Steps to Reproduce:**
  1. Đăng ký tài khoản mới `step_<ts>@eshop.com` / `Password123!`.
  2. Đăng nhập sai mật khẩu lần 1 → `401 Unauthorized`.
  3. Đăng nhập sai mật khẩu lần 2 → `401 Unauthorized`.
  4. Đăng nhập **đúng** mật khẩu ở lần thứ 3.
- **Expected:** Lần 3 đăng nhập thành công `200 OK` (theo FR-02: tăng đúng 1 đơn vị mỗi lần sai, chỉ khóa từ lần sai thứ 3 trở lên).
- **Actual:** Trả về `403 Forbidden` (tài khoản đã bị khóa ngay sau 2 lần sai).
- **Root cause:** `const newAttempts = user.login_attempts + 2;` (server.js L54) thay vì `+ 1`.

### BUG-03: Express HTML Stack Trace Exposed on Malformed JSON (`POST /api/login`)
- **Severity:** Medium | **Endpoint:** `POST /api/login` | **TC:** `LOG-32`
- **Steps to Reproduce:**
  1. Gửi `POST http://localhost:3000/api/login` với header `Content-Type: application/json` và body lỗi `{"email": "test@eshop.com",`.
- **Expected:** JSON `400 Bad Request` gọn gàng, không lộ stack trace.
- **Actual:** Trả về trang HTML `<!DOCTYPE html>... SyntaxError: ... at JSON.parse`.

### BUG-04: Client-Side Price Tampering in `POST /api/checkout` (`FR-08`)
- **Severity:** Critical | **Endpoint:** `POST /api/checkout` | **TC:** `CHK-25a`, `CHK-25b`
- **Steps to Reproduce:**
  1. Thêm sản phẩm ID 1 (giá gốc thật trong DB) vào giỏ hàng qua `POST /api/cart`.
  2. Gửi `POST /api/checkout` với `{"total_amount": 1, "shipping_address": "Tamper Test Address"}`.
  3. Gọi `GET /api/orders/my-orders` kiểm tra đơn hàng vừa tạo.
- **Expected:** Backend tự tính lại tổng tiền từ giỏ hàng/CSDL (`FR-08`), không chấp nhận `total_amount: 1`.
- **Actual:** Đơn hàng được tạo thành công với `total_amount = 1`!

### BUG-05: Empty Cart Checkout Allowed & Cart Not Cleared After Checkout (`FR-08`)
- **Severity:** High | **Endpoint:** `POST /api/checkout` | **TC:** `CHK-15`, `CHK-16`, `CHK-19`
- **Steps to Reproduce:**
  1. Với tài khoản mới có giỏ hàng trống, gọi `POST /api/checkout` → nhận `200 OK` thay vì `400`.
  2. Với tài khoản có 1 sản phẩm trong giỏ, gọi `POST /api/checkout` → gọi `GET /api/cart` → giỏ vẫn còn 1 sản phẩm thay vì rỗng `[]`.
- **Expected:** Chặn checkout khi giỏ trống (`400 Bad Request`) và xóa sạch giỏ hàng sau khi checkout thành công (`FR-08`).
- **Actual:** Cả hai điều kiện đều vi phạm.

### BUG-06: Missing Validation on `shipping_address` in `POST /api/checkout` (`FR-08`)
- **Severity:** Medium | **Endpoint:** `POST /api/checkout` | **TC:** `CHK-02`, `CHK-04`
- **Steps to Reproduce:**
  1. Gửi `POST /api/checkout` với `{"total_amount": 100000, "shipping_address": ""}` hoặc thiếu hẳn `shipping_address`.
- **Expected:** `400 Bad Request`.
- **Actual:** Trả về `200 OK` và tạo đơn hàng với địa chỉ rỗng/null.

### BUG-07: Cross-User Order IDOR on `GET /api/orders/:id` (`FR-11` — AI Missed)
- **Severity:** Critical | **Endpoint:** `GET /api/orders/:id` | **TC:** `CHK-H02`
- **Steps to Reproduce:**
  1. User 1 (`test@eshop.com`) tạo đơn hàng (nhận `id = 2`).
  2. User 2 (`user2_<ts>@eshop.com`) dùng JWT của mình gọi `GET http://localhost:3000/api/orders/2`.
- **Expected:** `403 Forbidden` hoặc `404 Not Found` (`FR-11`: Người dùng chỉ xem được đơn hàng của chính mình).
- **Actual:** Trả về `200 OK` kèm đầy đủ thông tin đơn hàng và địa chỉ nhà của User 1.
- **Root cause:** `app.get("/api/orders/:id", (req, res) => ...)` không gắn `authenticateToken` và truy vấn `WHERE id = ?` không có `user_id`. Mức độ còn nặng hơn: gọi không cần token cũng đọc được.

### BUG-08: Broken Admin Access Control / Vertical Privilege Escalation (`SEC-03`, `FR-12`)
- **Severity:** Critical | **Endpoints:** `PUT /api/admin/orders/:id/status`, `GET /api/admin/orders` | **TC:** `ORD-28`, `ORD-H04`
- **Steps to Reproduce:**
  1. Đăng nhập tài khoản thường `test@eshop.com` (`role: "user"`).
  2. Dùng JWT này gọi `GET /api/admin/orders` và `PUT /api/admin/orders/5/status` với `{"status": "confirmed"}`.
- **Expected:** `403 Forbidden` (`SEC-03`: API Admin phải kiểm tra `role = 'admin'` trong Token).
- **Actual:** Cả hai endpoint đều trả về `200 OK`! User thường xem được mọi đơn hàng toàn hệ thống và tự đổi trạng thái đơn hàng.
- **Root cause:** mọi route `/api/admin/*` chỉ dùng `authenticateToken` (chỉ verify JWT), không có middleware kiểm tra `req.user.role === 'admin'`. Lỗi này lan sang cả `/api/admin/users` (xóa user) và `/api/admin/import-products`, cần test bổ sung.

### BUG-09: Final State Violation `canceled → delivered` (`FR-10` — AI Missed)
- **Severity:** High | **Endpoint:** `PUT /api/admin/orders/:id/status` | **TC:** `ORD-H03b`
- **Steps to Reproduce:**
  1. Admin chuyển đơn hàng Order B từ `pending` → `canceled` (`200 OK`).
  2. Admin tiếp tục gửi `PUT /api/admin/orders/:id/status` với `{"status": "delivered"}`.
- **Expected:** `400 Bad Request` (`FR-10`: `canceled` là trạng thái kết thúc, không được chuyển sang bất kỳ trạng thái nào khác).
- **Actual:** Trả về `200 OK` và cập nhật đơn đã hủy thành `delivered`.
- **Root cause:** server.js L550-551 cố ý cho phép `canceled → delivered`.

### BUG-10: User Can Cancel Order Already in `shipping` State (`FR-10` — AI Missed)
- **Severity:** High | **Endpoint:** `PUT /api/orders/:id/cancel` | **TC:** `ORD-H05`
- **Steps to Reproduce:**
  1. Admin chuyển Order E qua `pending → confirmed → shipping`.
  2. User (chủ đơn hàng) gọi `PUT /api/orders/:id/cancel`.
- **Expected:** `400 Bad Request` hoặc `403 Forbidden` (`FR-10`: Khi đơn hàng đã ở trạng thái `shipping`, User không được phép tự hủy).
- **Actual:** Trả về `200 OK` và hủy đơn hàng đang giao.

### BUG-11: Lockout Duration Is 180s Instead of 30s (`FR-02`)
- **Severity:** High | **Endpoint:** `POST /api/login` | **TC:** `LOG-22`
- **Steps to Reproduce:** Làm khóa một user (2 lần sai), chờ 31 giây, đăng nhập đúng mật khẩu.
- **Expected:** `200 OK` (khóa chỉ kéo dài 30s).
- **Actual (theo mã nguồn):** vẫn `403` vì `locked_until = now + 180000ms`.
- **Trạng thái bằng chứng:** chưa được Newman bao phủ; cần chạy thủ công để chụp screenshot cho GitHub Issue.
