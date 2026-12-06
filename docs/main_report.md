# Main Report — HW06 API Testing

**Trần Vũ Quang — 23120346** | SUT: EShop backend (`http://localhost:3000`)

## 1. Quy trình cho mỗi API
1. **Generate**: 4 prompt riêng (Domain, State, Security, Schema) → `api*_ai_raw.md` (38/38/40 case).
2. **Audit**: gán VALID/INVALID/INCOMPLETE + lý do + sửa → `api*_audited.md`.
3. **Extend**: 6 case/API AI bỏ sót + giải thích nguyên nhân → `api*_extended.md`.
4. **Execute**: Postman + Newman, header `X-Student-Id: 23120346` → `postman/reports/newman_report.html`.
5. **Bugs**: [bug_report.md](bug_report.md).

## 2. Phát hiện chính khi audit
- Khoảng 31% case AI sinh là INCOMPLETE (kỳ vọng mơ hồ, thiếu precondition hoặc thiếu bước xác minh dữ liệu đã lưu), 4% INVALID.
- Các case lockout dùng chung `test@eshop.com` sẽ làm hỏng test phía sau: đã tách user riêng và reset DB giữa các lần chạy.
- Run Newman đầu tiên có lỗi do chính script (biến `data` khai báo trùng; test lockout khóa user dùng chung) – đã sửa; chỉ kết quả run cuối được dùng làm bằng chứng.

## 3. Kết quả
Xem bảng trong [README.md](../README.md). Bug: 11 (xem bug report). 5 bug chỉ bị lộ nhờ case tự thiết kế (BUG-02, 07, 08, 09, 10).

## 4. Postman features đã dùng
| Tính năng | Trạng thái |
|---|---|
| Collection + folder theo API | Đã dùng |
| Environment variables + collection variables | Đã dùng |
| Pre-request script (header `X-Student-Id`, sinh dữ liệu động, tamper JWT) | Đã dùng |
| Test scripts, Ajv JSON-schema validation | Đã dùng |
| Chaining giữa request (token, orderId) | Đã dùng |
| Data-driven run (`login_domain_data.json`, 8 iteration) | Đã dùng |
| Newman CLI + htmlextra reporter | Đã dùng |
| Newman trong GitHub Actions | Đã chạy thực tế (1 run pass `47639177759`, 1 run fail `47639265741`) |
| Workspace (`Vũ Quang's Workspace`) | Đã dùng (import collection & environment) |
| Mock server, Monitor | **Chưa tạo** – cần tạo trên Postman Desktop/Web nếu muốn bổ sung thêm |

## 5. CI/CD, Agent Skill
- CI/CD: [cicd_report.md](cicd_report.md).
- Agent Skill: `agent-skill/SKILL.md`, `pseudocode.md`, `extract_endpoint.js` (bước trích xuất xác định). Sơ đồ phải do sinh viên **tự vẽ** (xem `pseudocode.md`).

## 6. Hạn chế đã biết
- Mọi tài liệu bắt buộc (3 PDF, Excel, Postman collection, Newman HTML, 11 Bug Issues + screenshots, CI/CD 2 runs, Agent Skill + sơ đồ, AI Audit & Critique, Git log) đã được hoàn thiện.
- 45/134 test case chưa tự động hóa trong Newman (chủ yếu là các biến thể domain/schema bổ sung) và `BUG-11` (khóa 180s thay vì 30s) được xác minh qua đọc mã `server.js`.
