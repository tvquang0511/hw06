# API 1 — `POST /api/login`: Human-Extended Test Cases (≥ 5 TCs)

- **Endpoint:** `POST /api/login`
- **Author:** Trần Vũ Quang (`23120346`)
- **Số test case bổ sung:** **6** (`LOG-H01` → `LOG-H06`)

---

## Danh Sách Test Case Bổ Sung (AI Bỏ Sót)

| TC ID | Category | Test Case Title | Precondition & Steps | Expected Result | Why AI Missed This (Phân tích nguyên nhân) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **LOG-H01** | State (FR-02) | **Exact Lockout Step-Increment Check (+1 per failure, NOT +2)** | Tạo user mới `step_user@eshop.com`. Đăng nhập sai lần 1 → kiểm tra `401`. Đăng nhập sai lần 2 → kiểm tra vẫn `401` (chưa khóa). Đăng nhập **đúng** ngay ở lần 3 → phải thành công `200 OK`! | Lần 1: `401`, Lần 2: `401` (không khóa), Lần 3 (đúng pass): `200 OK`. | **Model limitation / Spec subtlety:** AI thường sinh kịch bản sai 1→2→3 liên tiếp rồi kiểm tra bị khóa ở lần 3, mà không thử đăng nhập *đúng* ngay sau lần sai thứ 2 để phát hiện lỗi tăng bộ đếm sai (ví dụ: cộng +2 mỗi lần sai khiến lần 2 đã khóa). |
| **LOG-H02** | Security (`SEC-02`) | **End-to-End JWT Usability Verification** | Lấy `token` từ `POST /api/login` của `test@eshop.com`, gọi ngay `GET /api/users/me` với `Authorization: Bearer <token>`. | `200 OK`, `me.email === "test@eshop.com"`, `me.role === "user"`. | **Prompt/Scope boundary:** Khi sinh test cho 1 endpoint đơn lẻ, AI chỉ kiểm tra cú pháp chuỗi JWT (3 phần ngăn cách bởi dấu chấm) mà quên kiểm tra chéo với endpoint được bảo vệ để chắc chắn chữ ký/secret khớp nhau. |
| **LOG-H03** | Security (DoS Isolation) | **Cross-Account Lockout Isolation** | Làm khóa tài khoản `lockout_user@eshop.com` (3 lần sai), sau đó ngay lập tức đăng nhập bằng `test@eshop.com` với mật khẩu đúng. | `test@eshop.com` vẫn đăng nhập thành công `200 OK` (không bị khóa lây theo IP/global counter). | **API characteristic / Security thinking:** AI chỉ mô hình hóa state machine trên 1 actor đơn lẻ, bỏ qua rủi ro thiết kế biến đếm toàn cục (global/IP-based lockout) gây tấn công DoS chéo tài khoản. |
| **LOG-H04** | Security (HTTP Method) | **Unsupported HTTP Method (`GET /api/login`) with Credentials in Query** | Gửi `GET /api/login?email=test@eshop.com&password=Test1234!`. | `404 Not Found` hoặc `405 Method Not Allowed`, tuyệt đối không cho phép đăng nhập qua GET (tránh lộ mật khẩu trong URL/logs). | **Prompt quality:** Prompt tập trung vào body của `POST /api/login`, nên AI không chủ động kiểm tra nhầm lẫn phương thức HTTP (HTTP verb tampering). |
| **LOG-H05** | Domain / Security | **Password Case-Sensitivity Verification** | Gửi `{"email": "test@eshop.com", "password": "test1234!"}` (viết thường chữ `T`). | `401 Unauthorized`, mật khẩu bắt buộc phân biệt chữ hoa/thường. | **Model bias:** AI nhớ kiểm tra case-sensitivity cho `email` (`LOG-12`) nhưng bỏ sót chiều ngược lại là đảm bảo `password` luôn case-sensitive. |
| **LOG-H06** | State (Cooldown Reset) | **Post-Lockout Counter Reset Verification** | Sau khi tài khoản bị khóa ở lần sai thứ 3 và chờ hết 30s mở khóa, gửi 1 lần sai mật khẩu, sau đó gửi ngay mật khẩu đúng. | Lần sai đầu sau mở khóa trả `401` (không bị khóa lại ngay lập tức), lần đúng kế tiếp trả `200 OK`. | **Multi-step state reasoning:** AI dừng vòng đời state machine ở bước "mở khóa thành công" (`LOG-22`), bỏ sót trường hợp phổ biến là backend quên reset `failed_attempts = 0` khi hết thời gian khóa, dẫn đến vừa sai 1 lần đã bị khóa lại ngay. |
