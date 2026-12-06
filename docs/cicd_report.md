# CI/CD Report — HW06 API Testing

- **Repository:** https://github.com/tvquang0511/hw06
- **Workflow:** [.github/workflows/api-tests.yml](../.github/workflows/api-tests.yml)
- **Trigger:** `push` (`master`/`main`), `pull_request`, `workflow_dispatch`.
- **Pipeline:** checkout repo test → checkout SUT `ttbhanh/eshop-sut` → Node 20 → `npm install` backend → start `server.js` (health-check `GET /api/products`) → install `newman` + `newman-reporter-htmlextra` → chạy `postman/eshop_hw06_ci.postman_collection.json` → upload `ci_report.html` làm artifact.
- **Collection CI:** sinh bởi `scripts/build_ci_collection.js` từ collection đầy đủ, **loại 14 request đang fail vì bug đã biết của SUT** (xem `docs/bug_report.md`) và chỉ bỏ riêng assertion `LOG-27` trong request đăng nhập (vì request này lưu token cho các bước sau). Đây là regression baseline: run xanh nghĩa là không có hồi quy so với trạng thái đã biết. Collection đầy đủ (14 fail) vẫn nằm ở `postman/eshop_hw06.postman_collection.json`.

## Hai commit mẫu trên GitHub Actions

| Run | Commit | Kết quả GitHub Actions | Link Run | Screenshot |
|---|---|---|---|---|
| **All passing** | `b3ee036` — `ci: add GitHub Actions workflow ... (all-passing run)` | **Success** (exit code `0`) | https://github.com/tvquang0511/hw06/actions/runs/47639177759 | `docs/screenshots/cicd_pass_run.png` |
| **1 test fail** | `4612a6e` — `ci: sample commit with one failing test case (LOG-02 expects superadmin)` | **Failure** (exit code `1`, fail đúng 1 assertion) | https://github.com/tvquang0511/hw06/actions/runs/47639265741 | `docs/screenshots/cicd_fail_run.png` |

Commit `d94a13a` đã revert commit fail để nhánh chính trở lại trạng thái xanh.
