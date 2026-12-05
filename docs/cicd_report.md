# CI/CD Report

- **Workflow:** [.github/workflows/api-tests.yml](../.github/workflows/api-tests.yml)
- **Trigger:** `push` (master/main), `pull_request`, `workflow_dispatch`.
- **Pipeline:** checkout repo test → checkout SUT `ttbhanh/eshop-sut` → Node 20 → `npm install` backend → start `server.js` (health-check `GET /api/products`) → install `newman` + `newman-reporter-htmlextra` → chạy `postman/eshop_hw06_ci.postman_collection.json` → upload `ci_report.html` làm artifact.
- **Collection CI:** sinh bởi `scripts/build_ci_collection.js` từ collection đầy đủ, **loại 14 request đang fail vì bug đã biết của SUT** (xem `docs/bug_report.md`) và chỉ bỏ riêng assertion `LOG-27` trong request đăng nhập (vì request này lưu token cho các bước sau). Đây là regression baseline: run xanh nghĩa là không có hồi quy so với trạng thái đã biết. Collection đầy đủ (14 fail) vẫn nằm ở `postman/eshop_hw06.postman_collection.json`.

## Hai commit mẫu

| Run | Commit | Kết quả mong đợi | Xác minh cục bộ |
|---|---|---|---|
| All passing | `b3ee036` — `ci: add GitHub Actions workflow ... (all-passing run)` | Pass | Newman exit code `0` |
| 1 test fail | `4612a6e` — `ci: sample commit with one failing test case (LOG-02 expects superadmin)` | Fail đúng 1 assertion | Newman exit code `1` |

Commit `d94a13a` revert commit fail để nhánh chính xanh trở lại.

## Việc sinh viên cần làm (không thể thay bằng AI)
- [ ] Tạo repo public trên GitHub, `git remote add origin ...`, `git push`.
- [ ] Mở tab Actions, chụp screenshot run của `b3ee036` (xanh) và `4612a6e` (đỏ), dán link run vào bảng trên.
- [ ] Nếu push cả 4 commit cùng lúc, GitHub chỉ chạy run cho commit mới nhất: hãy push lần lượt `b3ee036`, rồi `4612a6e`, rồi `d94a13a`.

> **Lưu ý:** Kết quả trên GitHub chưa được chạy trong môi trường này; chỉ có xác minh cục bộ ở cột cuối. Workflow chưa được kiểm chứng trên runner thật nên có thể cần chỉnh nhỏ (ví dụ `npm ci` khi SUT không có lockfile đã được fallback sang `npm install`).
