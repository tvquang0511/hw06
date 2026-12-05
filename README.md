# HW06 – API Testing (EShop SUT)

- **Sinh viên:** Trần Vũ Quang — **MSSV:** `23120346`
- **GitHub repo (public):** `<DÁN LINK REPO>`  ← sinh viên điền sau khi push
- **SUT:** https://github.com/ttbhanh/eshop-sut (chạy local `http://localhost:3000`)
- **Header bắt buộc:** `X-Student-Id: 23120346` (pre-request script cấp collection)

## 3 API được chọn
| Pool | Feature | Endpoint |
|---|---|---|
| A | FR-02 Login & lockout | `POST /api/login` |
| B | FR-08 Checkout (+ FR-07/FR-10/FR-11 liên quan) | `POST /api/checkout` |
| C | FR-18 + FR-10 Order state machine (admin) | `PUT /api/admin/orders/:id/status` |

## Test summary (số liệu thật từ `test-cases/HW06_TestCases_Summary.xlsx` và Newman)
| Chỉ số | API 1 Login | API 2 Checkout | API 3 Admin status | Tổng |
|---|---|---|---|---|
| AI generated | 38 | 38 | 40 | **116** |
| Human added | 6 | 6 | 6 | **18** |
| Tổng test case | 44 | 44 | 46 | **134** |
| Audit VALID / INCOMPLETE / INVALID | 24 / 12 / 2 | 26 / 10 / 2 | 24 / 15 / 1 | 74 / 37 / 5 |
| Tự động hóa & Pass | 35 | 13 | 27 | 75 |
| Tự động hóa & Fail (bug SUT) | 3 | 7 | 4 | 14 |
| Chưa tự động hóa | 6 | 24 | 15 | 45 |

- Newman (collection chính): 94 request, **201 assertions, 14 failed**. Số liệu "executed" ở trên tính theo test case có assertion tương ứng; **45 test case chưa có request Newman** (ghi rõ trong Excel, cột *Newman Result* = `Not automated`).
- Data-driven run: 8 iteration, 16 assertion, 0 fail.
- **Bugs: 11** (10 phát hiện bằng Newman, 1 — BUG-11 lockout 180s thay vì 30s — phát hiện qua đọc mã, chưa có test tự động). Chi tiết: [docs/bug_report.md](docs/bug_report.md).

## Self-assessment (điền điểm cuối sau khi hoàn thành các mục còn thiếu)
| No. | Criteria | Max | Self-assessed |
|---|---|---|---|
| 1 | API 1 full pipeline | 30 | `__` |
| 2 | API 2 full pipeline | 30 | `__` |
| 3 | API 3 full pipeline | 30 | `__` |
| 4 | Agent Skill | 10 | `__` |
| | **Total** | 100 | `__` |

## Cấu trúc & tài liệu
| Yêu cầu | File |
|---|---|
| Kế hoạch | [PLAN.md](PLAN.md) |
| Báo cáo chính | [docs/main_report.md](docs/main_report.md) |
| AI Audit / Critique | [docs/ai_audit_report.md](docs/ai_audit_report.md), [docs/ai_critique.md](docs/ai_critique.md) |
| Test cases (Markdown) | `test-cases/api*_*.md` |
| Excel + summary | `test-cases/HW06_TestCases_Summary.xlsx` |
| Postman collection / env / data | `postman/` |
| Newman HTML report | `postman/reports/newman_report.html` |
| CI/CD | [docs/cicd_report.md](docs/cicd_report.md), `.github/workflows/api-tests.yml` |
| Agent Skill | `agent-skill/` |
| Bug report | [docs/bug_report.md](docs/bug_report.md) |
| Git log | `git_commit_log.txt` |

## Chạy lại
```powershell
powershell -ExecutionPolicy Bypass -File scripts\run_newman_local.ps1   # full collection
powershell -ExecutionPolicy Bypass -File scripts\run_ci_local.ps1       # CI regression collection
```
