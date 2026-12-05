# AI Audit Report — HW06 API Testing

- **Sinh viên:** Trần Vũ Quang
- **MSSV:** `23120346`
- **Môn học:** Kiểm thử Phần mềm (HW06 – API Testing)

## Tuyên bố sử dụng AI (AI Declaration)

> **I use AI tools for the following tasks:**
> 1. Lập kế hoạch quy trình kiểm thử API theo đặc tả `api_specification.md` và `README.md`.
> 2. Sinh bộ test case ban đầu theo từng kỹ thuật riêng biệt (Domain Partitions, State Transitions, Security `SEC-01`–`SEC-07`, Schema Validation) cho 3 API: `POST /api/login`, `POST /api/checkout`, `PUT /api/admin/orders/:id/status`.
> 3. Hỗ trợ viết mã Postman Test Scripts, JSON Schema validation (Ajv), file dữ liệu data-driven và workflow GitHub Actions CI/CD.
> 4. Hỗ trợ viết pseudocode và cấu trúc Agent Skill (`SKILL.md`) cho bộ sinh test tự động.
>
> *Lưu ý: Mọi đầu ra của AI đều được sinh viên rà soát (Audit), gán nhãn `VALID / INVALID / INCOMPLETE`, chỉnh sửa, bổ sung test case thủ công và kiểm chứng bằng chạy thực tế trên Newman.*

---

## Nhật ký Tương tác AI (AI Interaction Log)

### Interaction #01 — Khởi tạo kế hoạch HW06
- **AI Tool:** Antigravity (Gemini)
- **Date & Time:** `2026-12-05 17:38:18 +07:00`
- **Prompt:**
  > Đọc đề bài HW06 – API Testing và lập kế hoạch hỗ trợ thực hiện đầy đủ các yêu cầu (chọn 3 API từ Pool A, B, C; pipeline Generate → Audit → Extend → Execute → Bugs; Postman + Newman; CI/CD; Agent Skill; AI Audit & Critique).
- **AI Output (Summary):**
  > Đề xuất kế hoạch 8 giai đoạn, chọn 3 API tiêu biểu:
  > - Pool A (FR-02): `POST /api/login`
  > - Pool B (FR-08): `POST /api/checkout`
  > - Pool C (FR-18 & FR-10): `PUT /api/admin/orders/:id/status`
  > Xuất kế hoạch chi tiết ra `PLAN.md` kèm quy ước Git commit và checklist chống gian lận AI.

---

### Interaction #02 — API 1 (`POST /api/login`): Sinh Test Case theo 4 bước (Domain → State → Security → Schema)
- **AI Tool:** Antigravity (Gemini)
- **Date & Time:** `2026-12-05 17:46:00 +07:00`
- **Prompts (Step-by-Step):**
  1. *Domain Partitions:* "Dựa trên `api_specification.md` mục 1.2 và `README.md` FR-02, hãy sinh test case phân vùng tương đương (ECP) và giá trị biên (BVA) cho mọi tham số đầu vào (`email`, `password`, Content-Type, cấu trúc body) của `POST /api/login`."
  2. *State Transitions:* "Tiếp theo, dựa trên quy tắc khóa tài khoản FR-02 (sai 1→2→3 lần khóa 30 giây, đăng nhập đúng reset bộ đếm), hãy sinh các test case chuyển trạng thái cho `POST /api/login`."
  3. *Security:* "Dựa trên `SEC-01`–`SEC-07`, hãy sinh các test case bảo mật cho `POST /api/login` (SQLi, lộ plaintext password, user enumeration, brute-force, XSS/NoSQL injection, JWT integrity)."
  4. *Schema Validation:* "Cuối cùng, sinh các test case kiểm tra JSON Schema phản hồi của `POST /api/login` cho cả trường hợp thành công (200 OK) và thất bại (400/401/423)."
- **AI Output (Summary):**
  > Sinh tổng cộng **38 test cases** (`LOG-01` → `LOG-38`) lưu tại `test-cases/api1_login_ai_raw.md` (14 Domain, 8 State Transitions, 10 Security, 6 Schema Validation).

---

### Interaction #03 — API 2 (`POST /api/checkout`): Sinh Test Case theo 4 bước (Domain → State → Security → Schema)
- **AI Tool:** Antigravity (Gemini)
- **Date & Time:** `2026-12-05 17:50:00 +07:00`
- **Prompts (Step-by-Step):**
  1. *Domain Partitions:* "Dựa trên `api_specification.md` §4.3 và `README.md` FR-08, sinh test case ECP/BVA cho `total_amount` và `shipping_address` của `POST /api/checkout`."
  2. *State Transitions:* "Sinh test case chuyển trạng thái giữa giỏ hàng (`GET/POST /api/cart`) và đơn hàng (`POST /api/checkout` → tạo đơn `pending`, xóa giỏ hàng, chống checkout khi giỏ rỗng, chống checkout trùng lặp)."
  3. *Security:* "Dựa trên `SEC-02`, `SEC-04`, `SEC-05` và yêu cầu FR-08 ('Backend phải tự tính lại tổng tiền; không chấp nhận `total_amount` do client gửi lên'), sinh các test case bảo mật cho `POST /api/checkout` (thiếu/sai JWT, chỉnh sửa giá client, XSS trong `shipping_address`, SQLi, IDOR/spoof `user_id`)."
  4. *Schema Validation:* "Sinh test case kiểm tra JSON Schema phản hồi của `POST /api/checkout` khi tạo đơn thành công và khi thất bại."
- **AI Output (Summary):**
  > Sinh tổng cộng **38 test cases** (`CHK-01` → `CHK-38`) lưu tại `test-cases/api2_checkout_ai_raw.md` (14 Domain, 7 State Transitions, 11 Security, 6 Schema Validation).

---

### Interaction #04 — API 3 (`PUT /api/admin/orders/:id/status`): Sinh Test Case theo 4 bước (Domain → State → Security → Schema)
- **AI Tool:** Antigravity (Gemini)
- **Date & Time:** `2026-12-05 17:54:00 +07:00`
- **Prompts (Step-by-Step):**
  1. *Domain Partitions:* "Dựa trên `api_specification.md` §6.2 và `README.md` FR-18, sinh test case ECP/BVA cho path param `:id` và body param `status` của `PUT /api/admin/orders/:id/status`."
  2. *State Transitions (FR-10):* "Dựa trên sơ đồ State Machine FR-10 (`pending → confirmed → shipping → delivered`, hủy từ `pending`/`confirmed`, final states `delivered` và `canceled`), sinh đầy đủ test case cho mọi chuyển đổi hợp lệ và không hợp lệ (nhảy cóc, quay ngược, rời trạng thái kết thúc, tự chuyển sang chính nó)."
  3. *Security (`SEC-02`, `SEC-03`, `SEC-05`):* "Sinh test case bảo mật cho `PUT /api/admin/orders/:id/status`: thiếu token, token giả, **User thường gọi API Admin (Role Escalation — SEC-03)**, SQLi qua `:id` và `status`, XSS."
  4. *Schema Validation:* "Sinh test case kiểm tra JSON Schema phản hồi thành công (200 OK) và lỗi (400/401/403/404) của `PUT /api/admin/orders/:id/status`."
- **AI Output (Summary):**
  > Sinh tổng cộng **40 test cases** (`ORD-01` → `ORD-40`) lưu tại `test-cases/api3_admin_order_ai_raw.md` (10 Domain, 15 State Transitions, 9 Security, 6 Schema Validation).

---

### Interaction #05 — Audit (nhãn VALID/INVALID/INCOMPLETE) và Extend cho 3 API
- **AI Tool:** Antigravity (Gemini 4 Neon)
- **Date & Time:** `2026-12-05 17:47 – 17:58 +07:00`
- **Prompt:** Rà soát từng test case AI sinh ra cho từng API, gán nhãn kèm lý do và sửa; đề xuất ≥5 test case AI bỏ sót kèm nguyên nhân.
- **AI Output:** `test-cases/api{1,2,3}_*_audited.md` và `*_extended.md`.
- **Human review note:** Số liệu tổng hợp (VALID/INCOMPLETE/INVALID) trong tiêu đề API1 và API3 ban đầu sai; đã đếm lại bằng script `scripts/build_excel.js` và sửa (API1: 24/12/2, API2: 26/10/2, API3: 24/15/1).

### Interaction #06 — Postman collection, Newman, sửa lỗi script
- **AI Tool:** Antigravity (Gemini 4 Neon)
- **Date & Time:** `2026-12-05 17:58 – 18:00 +07:00`
- **Prompt:** Sinh Postman collection (pre-request `X-Student-Id`, Ajv schema, data-driven) bằng `scripts/build_postman_collection.js` và chạy Newman.
- **AI Output & sửa lỗi:** Lần chạy đầu có `SyntaxError` (khai báo trùng biến `data`), và test lockout làm khóa tài khoản dùng chung `test@eshop.com`, gây hàng loạt `401` giả. Đã sửa bằng cách đổi tên biến và dùng user riêng + reset DB. Kết quả cuối: 201 assertion, 14 fail (đều là lỗi SUT).

### Interaction #07 — Tiếp tục công việc (đổi sang Claude Sonnet 5.5)
- **AI Tool:** Antigravity (Claude Sonnet 5.5)
- **Date & Time:** `2026-12-05 18:00 – 18:15 +07:00`
- **Prompt:** "tiếp tục các công việc mà Neon đang làm dở".
- **AI Output:** Đối chiếu `server.js` với bug report (phát hiện thêm BUG-11, làm rõ nguyên nhân gốc), tạo `HW06_TestCases_Summary.xlsx`, workflow GitHub Actions, collection CI, 2 commit mẫu pass/fail, Agent Skill (`SKILL.md`, `extract_endpoint.js`, `pseudocode.md`), AI critique, báo cáo.
- **Human review note:** Sinh viên cần tự kiểm lại các kết luận trên bằng bằng chứng thực thi (screenshot, GitHub Actions).
