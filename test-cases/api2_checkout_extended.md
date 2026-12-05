# API 2 — `POST /api/checkout`: Human-Extended Test Cases (≥ 5 TCs)

- **Endpoint:** `POST /api/checkout`
- **Author:** Trần Vũ Quang (`23120346`)
- **Số test case bổ sung:** **6** (`CHK-H01` → `CHK-H06`)

---

## Danh Sách Test Case Bổ Sung (AI Bỏ Sót)

| TC ID | Category | Test Case Title | Precondition & Steps | Expected Result | Why AI Missed This (Phân tích nguyên nhân) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CHK-H01** | Security (Business Logic) | **Upstream Cart Price Tampering (`POST /api/cart` → `POST /api/checkout`)** | Lấy giá thật sản phẩm ID 1 (ví dụ 200,000₫). Gửi `POST /api/cart` với `{"id": 1, "name": "SP", "price": 1, "quantity": 1}` → gọi `POST /api/checkout` → gọi `GET /api/orders/my-orders`. | Đơn hàng phải tính theo **giá thật trong bảng `products`**, KHÔNG chấp nhận giá `1` bị sửa từ bước thêm giỏ hàng. | **Cross-endpoint blind spot:** AI chỉ kiểm tra sửa `total_amount` ngay tại `POST /api/checkout` (`CHK-25`), bỏ qua việc `POST /api/cart` (§4.2) cũng nhận trường `price` từ client — nếu backend tin trường `price` trong giỏ hàng thì vẫn bị mua hàng với giá 1₫. |
| **CHK-H02** | Security (IDOR — FR-11) | **Cross-User Order IDOR After Checkout** | User A tạo đơn hàng qua `POST /api/checkout` (nhận `orderId`). User B (tài khoản khác có JWT hợp lệ) gọi `GET /api/orders/:orderId`. | Trả về `403 Forbidden` hoặc `404 Not Found`; User B tuyệt đối không xem được địa chỉ và đơn hàng của User A. | **Single-actor mindset:** AI chỉ kiểm tra spoofing `user_id` trong body (`CHK-31`), không tạo ngữ cảnh 2 người dùng song song (User A & User B) để kiểm thử IDOR trên tài nguyên vừa sinh ra. |
| **CHK-H03** | State / Domain | **Checkout After Adding Zero/Negative Quantity Item** | Gửi `POST /api/cart` với `quantity: -2` (hoặc `0`), sau đó gọi `POST /api/checkout`. | Bị từ chối `400 Bad Request` ở bước thêm giỏ hoặc bước checkout; tuyệt đối không tạo đơn hàng với số lượng âm / tiền âm. | **Prompt scope:** Prompt tập trung vào tham số của `/api/checkout`, nên AI không chủ động kết hợp dữ liệu bẩn từ `/api/cart` làm đầu vào cho `/api/checkout`. |
| **CHK-H04** | Security (`SEC-02`) | **Tampered JWT Payload / Signature Forgery** | Lấy JWT hợp lệ của User A, thay đổi phần payload (`id`/`role`) giữ nguyên chữ ký cũ (hoặc đổi header `alg: "none"`), gửi tới `POST /api/checkout`. | `401 Unauthorized` hoặc `403 Forbidden`, từ chối token bị sửa chữ ký. | **Model limitation:** AI chỉ kiểm tra chuỗi rác `"invalid.jwt.token"` (`CHK-23`), chưa kiểm tra token có cấu trúc JWT chuẩn nhưng sai chữ ký / `alg: none`. |
| **CHK-H05** | State / Security | **Cross-User Cart Isolation on Checkout** | User A thêm sản phẩm vào giỏ hàng; User B (giỏ hàng đang trống) gọi `POST /api/checkout`. | User B bị từ chối `400 Bad Request` (giỏ trống); giỏ hàng của User A vẫn còn nguyên. | **API characteristic:** Trong các hệ thống demo dễ gặp lỗi lưu giỏ hàng chung trong bộ nhớ/DB thiếu `WHERE user_id = ?`. AI không nghĩ đến lỗi chia sẻ trạng thái giữa 2 session khác nhau. |
| **CHK-H06** | State (FR-10) | **Checkout → Immediate User Cancellation Flow** | User tạo đơn hàng mới qua `POST /api/checkout` (nhận `orderId`, trạng thái `pending`), sau đó gọi ngay `PUT /api/orders/:orderId/cancel`. | `200 OK`, đơn hàng chuyển sang `canceled` hợp lệ theo FR-10. | **Workflow continuity:** AI chỉ kiểm tra trạng thái tĩnh `status === "pending"` (`CHK-17`) mà không kiểm chứng tính liên kết với chuyển trạng thái tiếp theo của State Machine FR-10. |
