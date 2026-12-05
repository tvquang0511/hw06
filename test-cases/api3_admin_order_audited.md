# API 3 — `PUT /api/admin/orders/:id/status`: Human Audit & Refinement Report

- **Endpoint:** `PUT /api/admin/orders/:id/status`
- **Auditor:** Trần Vũ Quang (`23120346`)
- **Total AI-Generated TCs Reviewed:** 40 (`ORD-01` → `ORD-40`)
- **Audit Summary:**
  - `VALID`: **24** (60.0%)
  - `INCOMPLETE`: **15** (37.5%)
  - `INVALID`: **1** (2.5%)

---

## Bảng Audit Chi Tiết (40 Test Cases)

| TC ID | Audit Label | Reasoning (Lý do đánh giá) | Refinement / Corrected Specification |
| :--- | :--- | :--- | :--- |
| ORD-01 | `INVALID` | Trùng lặp hoàn toàn với `ORD-11` (`pending → confirmed`). | Gộp/tách mục đích: `ORD-01` kiểm tra Domain hợp lệ của `:id` và `status` trên Order #D (kèm xác minh `200 OK`), còn `ORD-11` là bước đầu chuỗi State Machine trên Order #A. |
| ORD-02 | `VALID` | Kiểm tra ID không tồn tại (`999999`) trả `404 Not Found`. | Giữ nguyên. |
| ORD-03 | `VALID` | Giá trị biên `id = 0`. | Giữ nguyên; chấp nhận `400` hoặc `404` (không `200`/`500`). |
| ORD-04 | `VALID` | Giá trị biên `id = -1`. | Giữ nguyên. |
| ORD-05 | `VALID` | Kiểu dữ liệu sai `id = abc`. | Giữ nguyên; không được trả `500`. |
| ORD-06 | `VALID` | Giá trị enum không hợp lệ (`"completed"`). | Giữ nguyên; kỳ vọng `400 Bad Request`. |
| ORD-07 | `VALID` | Chuỗi rỗng `""`. | Giữ nguyên. |
| ORD-08 | `VALID` | Thiếu trường `status`. | Giữ nguyên. |
| ORD-09 | `VALID` | Sai hoa/thường (`"CONFIRMED"`). | Giữ nguyên. |
| ORD-10 | `VALID` | Kiểu dữ liệu `null`/`number`. | Giữ nguyên. |
| ORD-11 | `INCOMPLETE` | AI không tách dữ liệu đơn hàng riêng cho từng nhánh chuyển trạng thái — nếu dùng chung 1 order thì các test sau sẽ sai precondition. | Gán riêng **Order A** (tạo mới qua checkout) cho chuỗi `ORD-11 → ORD-12 → ORD-13 → ORD-22 → ORD-23`. |
| ORD-12 | `VALID` | Chuyển `confirmed → shipping` hợp lệ trên Order A. | Giữ nguyên; verify bằng `GET /api/admin/orders`. |
| ORD-13 | `VALID` | Chuyển `shipping → delivered` hợp lệ trên Order A. | Giữ nguyên; verify bằng `GET /api/admin/orders`. |
| ORD-14 | `INCOMPLETE` | Cần đơn hàng riêng ở trạng thái `pending` (**Order B**). | Tạo **Order B** riêng cho `ORD-14 → ORD-24 → ORD-25`. |
| ORD-15 | `INCOMPLETE` | Cần đơn hàng riêng đã ở trạng thái `confirmed` (**Order C**). | Tạo **Order C** riêng: `pending → confirmed` rồi test `confirmed → canceled`. |
| ORD-16 | `INCOMPLETE` | Thiếu bước kiểm tra hậu điều kiện (trạng thái trong DB phải giữ nguyên `pending`, không bị đổi lén dù trả lỗi). | Dùng **Order D** (đang `pending`): kỳ vọng `400` VÀ xác nhận trạng thái vẫn là `pending`. |
| ORD-17 | `INCOMPLETE` | Tương tự ORD-16, thiếu kiểm tra trạng thái DB không đổi. | Dùng **Order D** (`pending`): kỳ vọng `400` VÀ `status` vẫn là `pending`. |
| ORD-18 | `INCOMPLETE` | Cần đơn đang ở `confirmed` (**Order E**) + verify trạng thái DB giữ nguyên `confirmed`. | Tạo **Order E** (`pending → confirmed`), test `confirmed → delivered`: kỳ vọng `400` VÀ `status` vẫn `confirmed`. |
| ORD-19 | `INCOMPLETE` | Cần verify DB giữ nguyên `confirmed` trên **Order E**. | Chạy trên **Order E** (`confirmed`): kỳ vọng `400` VÀ `status === "confirmed"`. |
| ORD-20 | `INCOMPLETE` | Cần đơn đang ở `shipping` (**Order E** sau khi chuyển lên `shipping`) + verify DB. | Chuyển **Order E** sang `shipping`, test `shipping → confirmed`: kỳ vọng `400` VÀ `status === "shipping"`. |
| ORD-21 | `INCOMPLETE` | Thiếu bước verify DB giữ nguyên `shipping`. | Chạy trên **Order E** (`shipping`): kỳ vọng `400` VÀ `status === "shipping"`. |
| ORD-22 | `INCOMPLETE` | Thiếu verify DB giữ nguyên `delivered` (Final State FR-10). | Chạy trên **Order A** (`delivered`): kỳ vọng `400` VÀ `status === "delivered"`. |
| ORD-23 | `INCOMPLETE` | Thiếu verify DB giữ nguyên `delivered`. | Chạy trên **Order A** (`delivered`): kỳ vọng `400` VÀ `status === "delivered"`. |
| ORD-24 | `INCOMPLETE` | Thiếu verify DB giữ nguyên `canceled` (Final State FR-10). | Chạy trên **Order B** (`canceled`): kỳ vọng `400` VÀ `status === "canceled"`. |
| ORD-25 | `INCOMPLETE` | Thiếu verify DB giữ nguyên `canceled`. | Chạy trên **Order B** (`canceled`): kỳ vọng `400` VÀ `status === "canceled"`. |
| ORD-26 | `VALID` | Kiểm tra `SEC-02` khi thiếu header `Authorization`. | Giữ nguyên. |
| ORD-27 | `VALID` | Kiểm tra `SEC-02` khi JWT sai. | Giữ nguyên. |
| ORD-28 | `VALID` | Kiểm tra `SEC-03` Role Escalation (User thường gọi API Admin) — cực kỳ quan trọng! | Giữ nguyên; khẳng định kỳ vọng `403 Forbidden` (nếu trả `200` là bug nghiêm trọng `SEC-03`). |
| ORD-29 | `VALID` | User thường tự chuyển đơn của mình thành `delivered`. | Giữ nguyên; kỳ vọng `403 Forbidden`. |
| ORD-30 | `VALID` | SQLi qua path `:id` (`1 OR 1=1`) kiểm tra `SEC-05`. | Giữ nguyên; verify các đơn hàng khác không bị ảnh hưởng. |
| ORD-31 | `VALID` | SQLi qua body `status` kiểm tra `SEC-05`. | Giữ nguyên. |
| ORD-32 | `VALID` | XSS payload qua `status`. | Giữ nguyên. |
| ORD-33 | `INCOMPLETE` | Thiếu bước verify `total_amount` không bị ghi đè sau request. | Bổ sung kiểm tra `GET /api/admin/orders` xác nhận `total_amount` giữ nguyên. |
| ORD-34 | `VALID` | Malformed JSON trả `400`, không lộ stack trace. | Bổ sung header `Content-Type: application/json`. |
| ORD-35 | `INCOMPLETE` | Schema 200 OK mô tả chung chung ("updated order/status info"). | Chuẩn hóa schema Ajv kiểm tra `message` kiểu string không rỗng và xác nhận trạng thái cập nhật. |
| ORD-36 | `VALID` | Kiểm tra đồng bộ dữ liệu lưu qua `GET /api/admin/orders`. | Giữ nguyên. |
| ORD-37 | `VALID` | Schema lỗi 401/403. | Giữ nguyên. |
| ORD-38 | `VALID` | Schema lỗi 400 (invalid transition). | Giữ nguyên. |
| ORD-39 | `VALID` | Schema lỗi 404 (not found). | Giữ nguyên. |
| ORD-40 | `VALID` | Kiểm tra header `Content-Type: application/json`. | Giữ nguyên. |
