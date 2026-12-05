# API 2 — `POST /api/checkout`: Human Audit & Refinement Report

- **Endpoint:** `POST /api/checkout`
- **Auditor:** Trần Vũ Quang (`23120346`)
- **Total AI-Generated TCs Reviewed:** 38 (`CHK-01` → `CHK-38`)
- **Audit Summary:**
  - `VALID`: **26** (68.4%)
  - `INCOMPLETE`: **10** (26.3%)
  - `INVALID`: **2** (5.3%)

---

## Bảng Audit Chi Tiết (38 Test Cases)

| TC ID | Audit Label | Reasoning (Lý do đánh giá) | Refinement / Corrected Specification |
| :--- | :--- | :--- | :--- |
| CHK-01 | `VALID` | Happy path chuẩn theo §4.3 và FR-08. | Bổ sung precondition rõ ràng: `POST /api/cart` sản phẩm ID 1 (qty=1) trước khi gọi checkout. |
| CHK-02 | `VALID` | Kiểm tra địa chỉ giao hàng rỗng. | Giữ nguyên; kỳ vọng `400 Bad Request`. |
| CHK-03 | `VALID` | Kiểm tra địa chỉ chỉ gồm khoảng trắng. | Giữ nguyên; kỳ vọng `400 Bad Request`. |
| CHK-04 | `VALID` | Thiếu field `shipping_address`. | Giữ nguyên. |
| CHK-05 | `INCOMPLETE` | AI đưa ra kết quả mơ hồ ("200 or 400") thay vì đối chiếu trực tiếp FR-08. | Theo FR-08, backend tự tính tổng từ giỏ hàng nên không phụ thuộc `total_amount` từ client → kỳ vọng `200 OK` với tổng tiền tính đúng từ giỏ hàng (nếu trả `400` hoặc lỗi `NULL` là bug). |
| CHK-06 | `VALID` | Body rỗng `{}` phải bị từ chối. | Giữ nguyên. |
| CHK-07 | `INCOMPLETE` | AI viết "Rejected 400 OR uses cart total" mà không kiểm chứng giá trị lưu trong DB. | Phải gọi tiếp `GET /api/orders/my-orders` xác nhận: hoặc bị từ chối `400`, hoặc nếu `200` thì `order.total_amount === cartTotal` (tuyệt đối không lưu `0`). |
| CHK-08 | `INCOMPLETE` | Tương tự CHK-07, thiếu bước truy vấn lại đơn hàng để kiểm tra số tiền lưu thực tế. | Bổ sung bước kiểm tra `GET /api/orders/my-orders` đảm bảo không bao giờ tạo đơn có `total_amount < 0`. |
| CHK-09 | `VALID` | Kiểm tra kiểu dữ liệu sai (`"abc"`) không gây crash `500`. | Giữ nguyên. |
| CHK-10 | `INCOMPLETE` | Thiếu bước kiểm tra giá trị lưu trong DB khớp giá gốc từ giỏ hàng. | Bổ sung assert `persistedOrder.total_amount === expectedCartTotal`. |
| CHK-11 | `INCOMPLETE` | AI chấp nhận cả 400 lẫn 200 mà không định nghĩa giới hạn hợp lý. | Kỳ vọng hệ thống xử lý an toàn (không `500`), phản hồi `< 1000ms`. |
| CHK-12 | `VALID` | Kiểm tra tiếng Việt UTF-8 rất thiết thực cho SUT Việt Nam (EShop). | Giữ nguyên; verify đọc lại từ `GET /api/orders/my-orders` không bị lỗi font. |
| CHK-13 | `VALID` | Kiểm tra `shipping_address: null`. | Giữ nguyên. |
| CHK-14 | `VALID` | Kiểm tra giá trị cực lớn không bị lưu mù quáng từ client. | Bổ sung verify qua `GET /api/orders/my-orders`. |
| CHK-15 | `VALID` | Checkout với giỏ hàng rỗng là test state transition quan trọng. | Bổ sung precondition đảm bảo giỏ hàng rỗng trước khi chạy. |
| CHK-16 | `VALID` | Kiểm tra hậu điều kiện xóa giỏ hàng đúng theo FR-08. | Giữ nguyên. |
| CHK-17 | `VALID` | Kiểm tra trạng thái khởi tạo `pending` theo FR-10. | Giữ nguyên. |
| CHK-18 | `VALID` | Kiểm tra đơn mới xuất hiện trong `GET /api/orders/my-orders`. | Giữ nguyên. |
| CHK-19 | `VALID` | Kiểm tra double-checkout / replay ngay sau khi giỏ đã xóa. | Giữ nguyên. |
| CHK-20 | `VALID` | Kiểm tra tổng tiền nhiều sản phẩm khác nhau trong giỏ. | Giữ nguyên; kiểm tra `total_amount === sum(price_i * qty_i)`. |
| CHK-21 | `VALID` | Kiểm tra luồng mua lại vòng thứ 2 không bị dính item cũ. | Giữ nguyên. |
| CHK-22 | `VALID` | Kiểm tra `SEC-02` khi không có header `Authorization`. | Giữ nguyên. |
| CHK-23 | `VALID` | Kiểm tra `SEC-02` với JWT giả mạo. | Giữ nguyên. |
| CHK-24 | `VALID` | Kiểm tra thiếu tiền tố `Bearer `. | Giữ nguyên. |
| CHK-25 | `INCOMPLETE` | Cực kỳ quan trọng (FR-08 Price Tampering), nhưng AI chỉ mô tả 1 request mà quên bước gọi `GET /api/orders/my-orders` để đối chiếu số tiền lưu thật! | Sửa thành 3 bước: (1) Add sản phẩm giá thật vào cart → (2) `POST /api/checkout` với `total_amount: 1` → (3) `GET /api/orders/my-orders` assert `total_amount !== 1` và `total_amount === realCartTotal`. |
| CHK-26 | `INCOMPLETE` | Thiếu bước verify `GET /api/orders/my-orders` như CHK-25. | Bổ sung bước verify đơn vừa tạo không có `total_amount === 0`. |
| CHK-27 | `INCOMPLETE` | Thiếu bước verify `GET /api/orders/my-orders`. | Bổ sung bước verify không lưu `total_amount === -100000`. |
| CHK-28 | `INVALID` | AI giả định API phải trả `400` khi nhận `<script>`, nhưng theo `SEC-04` yêu cầu là escape khi hiển thị (hoặc sanitize). | Sửa kỳ vọng: kiểm tra nếu API chấp nhận lưu chuỗi `<script>` nguyên bản không sanitize thì ghi nhận cảnh báo `SEC-04` (phụ thuộc frontend escape) và xác nhận không crash DB. |
| CHK-29 | `VALID` | SQLi trong `shipping_address` kiểm tra `SEC-05`. | Bổ sung bước gọi `GET /api/orders/my-orders` sau đó để xác nhận bảng `orders` không bị xóa. |
| CHK-30 | `VALID` | Kiểm tra Mass Assignment trường `status: "delivered"`. | Bổ sung verify qua `GET /api/orders/my-orders` xác nhận `status === "pending"`. |
| CHK-31 | `VALID` | Kiểm tra spoofing `user_id` trong body. | Bổ sung verify đơn thuộc về `user_id` của token hiện tại. |
| CHK-32 | `INCOMPLETE` | Thiếu header `Content-Type: application/json` rõ ràng. | Bổ sung header `Content-Type: application/json`. |
| CHK-33 | `INCOMPLETE` | AI đoán tên field `"orderId (or id)"` chưa dứt khoát. | Chuẩn hóa schema theo phản hồi thực tế của spec/API và kiểm tra bằng Ajv. |
| CHK-34 | `VALID` | Schema chi tiết đơn hàng đầy đủ các trường cốt lõi. | Giữ nguyên. |
| CHK-35 | `VALID` | Schema lỗi 401 không rò rỉ `orderId`. | Giữ nguyên. |
| CHK-36 | `INVALID` | AI giả định mọi lỗi đầu vào đều trả `400`, nhưng với SUT chưa validate chặt có thể trả `200` (bug thật!). | Giữ kỳ vọng chuẩn theo đặc tả (`400 Bad Request` + schema lỗi) để bắt bug thật khi chạy Newman. |
| CHK-37 | `VALID` | Kiểm tra `Content-Type: application/json`. | Giữ nguyên. |
| CHK-38 | `VALID` | Kiểm tra kiểu dữ liệu số của `total_amount`. | Giữ nguyên. |
