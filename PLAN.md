# Kế Hoạch Thực Hiện HW06 – API Testing (EShop SUT)

- **Họ và tên:** Trần Vũ Quang
- **MSSV:** `23120346`
- **Môn học:** Kiểm thử Phần mềm — HW06 (API Testing)
- **SUT:** EShop (`https://github.com/ttbhanh/eshop-sut`) — chạy local tại `http://localhost:3000`
- **Tên file nộp bài dự kiến:** `23120346_HW06_AI_API_100.zip` (hoặc điều chỉnh theo điểm tự đánh giá cuối cùng)

---

## 1. Lựa Chọn 3 API Mục Tiêu (Pool A, Pool B, Pool C)

Dựa trên `eshop-sut/api_specification.md` và `eshop-sut/README.md`, 3 API được chọn để phủ tối đa cả 4 kỹ thuật (Domain Partitions, State Transitions, Security `SEC-01`–`SEC-07`, Schema Validation):

| STT | Pool | Tính năng (FR) | Endpoint chính | Lý do lựa chọn |
| :--- | :--- | :--- | :--- | :--- |
| **API 1** | **Pool A** | **FR-02**: Đăng nhập & Khóa tài khoản | `POST /api/login` | Có phân vùng dữ liệu (email, password), chuyển trạng thái khóa tài khoản (sai ≥ 3 lần khóa 30s), bảo mật (`SEC-01`, `SEC-05` SQLi, brute-force, leak thông tin) và JWT schema. |
| **API 2** | **Pool B** | **FR-08**: Thanh toán (Checkout) | `POST /api/checkout` | Có phân vùng dữ liệu (`total_amount`, `shipping_address`), chuyển trạng thái giỏ hàng → đơn hàng (`pending` + xóa giỏ), bảo mật (`SEC-02` JWT, `SEC-04` XSS, `SEC-05` SQLi, lỗ hổng chỉnh sửa giá phía client `total_amount`) và schema đơn hàng. |
| **API 3** | **Pool C** | **FR-18 & FR-10**: Quản lý & Chuyển trạng thái đơn hàng (Admin) | `PUT /api/admin/orders/:id/status` | Phủ trọn vẹn State Machine 5 trạng thái (`pending → confirmed → shipping → delivered`, `canceled`, final states), bảo mật phân quyền (`SEC-02`, `SEC-03` leo thang đặc quyền User → Admin, `SEC-05` SQLi) và schema phản hồi. |

---

## 2. Ràng Buộc Chống Gian Lận (Anti-AI-Cheat — Sinh Viên Trực Tiếp Thực Hiện/Xác Minh)

1. **Header `X-Student-Id: 23120346`**: Được tự động gắn vào mọi request qua Pre-request Script của Postman Collection và có **screenshot Postman Console** chứng minh.
2. **Newman HTML Report**: Chạy trực tiếp trên máy local (`http://localhost:3000`), hostname khớp môi trường thực tế.
3. **Sơ đồ AI Test Generator (G9.5)**: Sinh viên **tự vẽ** bằng công cụ sơ đồ (draw.io / Excalidraw / Lucidchart) và xuất file ảnh `.png` (không dùng AI tạo ảnh trực tiếp).
4. **Human Audit & AI Critique**: Sinh viên rà soát toàn bộ test case, ghi lý do `VALID`/`INVALID`/`INCOMPLETE`, bổ sung ≥ 5 test case/API và viết bài nhận xét 200–300 từ.

---

## 3. Lộ Trình 8 Giai Đoạn & Quy Ước Git Commit

Mỗi bước quan trọng sẽ có **1 Git commit riêng** để xuất `git_commit_log.txt`:

### Giai đoạn 1: Khởi tạo Repo, Cấu trúc Thư mục & Khởi chạy SUT
- [ ] Khởi tạo Git repository cho HW06 (không lẫn lịch sử git của `eshop-sut` hoặc dùng submodule/thư mục độc lập) và cài đặt dependencies cho `eshop-sut/backend`.
- [ ] Khởi chạy backend tại `http://localhost:3000` và kiểm tra hoạt động cơ bản.
- [ ] Tạo cấu trúc thư mục chuẩn (`docs/`, `test-cases/`, `postman/`, `agent-skill/`, `.github/workflows/`).
- **Commit:** `chore: initialize hw06 workspace structure and plan`

### Giai đoạn 2: Thiết lập Hệ thống Ghi Log AI Audit
- [ ] Tạo `docs/ai_audit_report.md` với khai báo bắt buộc (`"I use AI tools for the following tasks..."`).
- [ ] Ghi đầy đủ từng phiên tương tác AI (Tên công cụ, Ngày giờ, Prompt, Output) xuyên suốt quá trình làm bài.

### Giai đoạn 3: Thực hiện Pipeline Cho API 1 — `POST /api/login` (Pool A, FR-02)
1. **Generate with AI (từng bước, ≥ 35 TCs):**
   - Prompt 1: Domain Partitions (ECP/BVA trên `email`, `password`, body structure).
   - Prompt 2: State Transitions (đăng nhập sai 1→2→3 lần khóa 30s, reset bộ đếm khi đúng, mở khóa sau 30s).
   - Prompt 3: Security (`SEC-01`, `SEC-05` SQLi, brute-force, user enumeration, JWT tampering).
   - Prompt 4: Schema Validation (định dạng JSON 200 OK và 4xx, không lộ password).
   - **Commit:** `feat(api1): generate AI test cases for POST /api/login`
2. **Audit (Human Review):**
   - Gán nhãn `VALID` / `INVALID` / `INCOMPLETE` + lý do + chỉnh sửa.
   - **Commit:** `review(api1): audit and refine POST /api/login test cases`
3. **Extend (≥ 5 human-designed TCs):**
   - Thêm ≥ 5 TCs mà AI bỏ sót (tập trung Security & State Transitions) + phân tích nguyên nhân AI bỏ sót.
   - **Commit:** `feat(api1): extend POST /api/login with human-designed edge/security cases`

### Giai đoạn 4: Thực hiện Pipeline Cho API 2 — `POST /api/checkout` (Pool B, FR-08)
1. **Generate with AI (từng bước, ≥ 35 TCs):** Domain Partitions, State Transitions (cart empty/populated/double-checkout), Security (`SEC-02`, `SEC-04`, `SEC-05`, price tampering), Schema Validation.
   - **Commit:** `feat(api2): generate AI test cases for POST /api/checkout`
2. **Audit (Human Review):** Gán nhãn `VALID` / `INVALID` / `INCOMPLETE` + chỉnh sửa.
   - **Commit:** `review(api2): audit and refine POST /api/checkout test cases`
3. **Extend (≥ 5 human-designed TCs):** Bổ sung ≥ 5 TCs + lý do AI bỏ sót.
   - **Commit:** `feat(api2): extend POST /api/checkout with human-designed edge/security cases`

### Giai đoạn 5: Thực hiện Pipeline Cho API 3 — `PUT /api/admin/orders/:id/status` (Pool C, FR-18 & FR-10)
1. **Generate with AI (từng bước, ≥ 35 TCs):** Domain Partitions, State Transitions (toàn bộ State Machine FR-10 & final states), Security (`SEC-02`, `SEC-03` role escalation, `SEC-05` SQLi), Schema Validation.
   - **Commit:** `feat(api3): generate AI test cases for PUT /api/admin/orders/:id/status`
2. **Audit (Human Review):** Gán nhãn `VALID` / `INVALID` / `INCOMPLETE` + chỉnh sửa.
   - **Commit:** `review(api3): audit and refine PUT /api/admin/orders/:id/status test cases`
3. **Extend (≥ 5 human-designed TCs):** Bổ sung ≥ 5 TCs + lý do AI bỏ sót.
   - **Commit:** `feat(api3): extend PUT /api/admin/orders/:id/status with human-designed cases`

### Giai đoạn 6: Thực thi Postman + Newman, Excel & Báo cáo Bug
- [ ] Xây dựng Postman Collection (`postman/eshop_hw06.postman_collection.json`) và Environment (`postman/eshop_local.postman_environment.json`) tận dụng nhiều tính năng:
  - Pre-request Script tự động thêm header `X-Student-Id: 23120346` + log console.
  - Collection/Environment Variables, Test Scripts, JSON Schema Validation (Ajv).
  - Data-driven test file (`postman/data/*.json` / `.csv`).
  - Hướng dẫn cấu hình Workspace, Mock Server & Monitor trên Postman UI để chụp ảnh minh chứng.
- [ ] Chạy Newman thật trên `http://localhost:3000`, xuất HTML report (`postman/reports/newman_report.html`).
- [ ] Xuất bảng tổng hợp Excel (`test-cases/HW06_TestCases_Summary.xlsx`) với đầy đủ 3 API + sheet Summary.
- [ ] Tổng hợp tất cả các **Bug thật** phát hiện được trên SUT vào `docs/bug_report.md` và tạo **GitHub Issues** kèm screenshot.
- **Commits:**
  - `test(postman): build collection, data-driven files, and execute Newman`
  - `docs(bugs): document genuine bugs found during API execution`

### Giai đoạn 7: Tích hợp CI/CD (GitHub Actions) & Agent Skill (G9.5)
- [ ] Tạo `.github/workflows/api-tests.yml` tự động khởi chạy `eshop-sut/backend` và chạy Newman.
- [ ] Tạo **2 commit mẫu** trên GitHub để lấy minh chứng:
  1. Pipeline run **PASS toàn bộ**.
  2. Pipeline run **FAIL 1 test case**.
- [ ] Viết `docs/cicd_report.md` kèm link & screenshot 2 runs.
- [ ] Xây dựng **Agent Skill** (`agent-skill/SKILL.md` + `agent-skill/pseudocode.py` / `.md`) và hướng dẫn sinh viên tự vẽ sơ đồ `agent-skill/architecture_diagram.png` (có thể quay thêm video YouTube demo).
- [ ] *(Tùy chọn)* Chuyển đổi `api_specification.md` sang OpenAPI 3.0 (`openapi/eshop_openapi.yaml`) kèm bảng audit.
- **Commits:**
  - `ci: add GitHub Actions workflow for Newman API testing`
  - `feat(skill): add AI-driven API test generator agent skill and pseudocode`

### Giai đoạn 8: Hoàn thiện Báo cáo, Xuất PDF, Git Log & Đóng gói ZIP
- [ ] Hoàn thiện `docs/main_report.md` (+ xuất PDF).
- [ ] Hoàn thiện `docs/ai_audit_report.md` (+ xuất PDF).
- [ ] Hoàn thiện `docs/ai_critique.md` (đúng **200–300 từ**, + xuất PDF).
- [ ] Hoàn thiện `README.md` (bảng tự chấm điểm + bảng tổng kết số liệu kiểm thử + link GitHub repo).
- [ ] Xuất `git_commit_log.txt`.
- [ ] Kiểm tra đủ 100% checklist và đóng gói `23120346_HW06_AI_API_<Grade>.zip`.

---

## 4. Checklist Tài Liệu Nộp Bài (Bắt Buộc Đủ 100%)

- [ ] `docs/main_report.md` & `docs/main_report.pdf`
- [ ] Link Public GitHub Repository (trong `README.md` và `main_report`)
- [ ] `postman/eshop_hw06.postman_collection.json` + `postman/reports/newman_report.html` + danh sách tính năng Postman đã dùng
- [ ] `docs/cicd_report.md` (kèm link & screenshot 2 runs: 1 all-pass, 1 fail 1 TC)
- [ ] `test-cases/HW06_TestCases_Summary.xlsx`
- [ ] `agent-skill/architecture_diagram.png` *(sinh viên tự vẽ)* + `agent-skill/pseudocode.py` (`.md`) + `agent-skill/SKILL.md`
- [ ] `docs/bug_report.md` + screenshots trên GitHub Issues
- [ ] `docs/ai_critique.md` & `docs/ai_critique.pdf` (200–300 từ)
- [ ] `docs/ai_audit_report.md` & `docs/ai_audit_report.pdf`
- [ ] Screenshot Postman Console chứng minh header `X-Student-Id: 23120346`
- [ ] `git_commit_log.txt`
- [ ] `README.md` (Self-Assessment Table + Test Summary Table)
- [ ] *(Tùy chọn)* `openapi/eshop_openapi.yaml` + audit
