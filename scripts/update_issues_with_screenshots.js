// Uploads docs/screenshots/bugs/bug-01.png..bug-11.png to GitHub main branch
// and updates Issues #1..#11 with detailed descriptions + embedded screenshots.
const fs = require('fs');
const path = require('path');

const [owner, repo] = process.argv.slice(2);
const token = process.env.GH_TOKEN;
if (!token || !owner || !repo) {
  console.error('usage: GH_TOKEN=... node update_issues_with_screenshots.js <owner> <repo>');
  process.exit(1);
}

const root = path.join(__dirname, '..');
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'Content-Type': 'application/json',
  'User-Agent': 'hw06-updater',
};

async function uploadFile(repoPath, localPath, message) {
  const content = fs.readFileSync(localPath).toString('base64');
  let sha;
  const check = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${repoPath}?ref=main`, { headers });
  if (check.ok) {
    const j = await check.json();
    sha = j.sha;
  }
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${repoPath}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ message, content, branch: 'main', ...(sha ? { sha } : {}) }),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(`Upload failed ${repoPath}: ${res.status} ${j.message}`);
  return `https://raw.githubusercontent.com/${owner}/${repo}/main/${repoPath}`;
}

const md = fs.readFileSync(path.join(root, 'docs', 'bug_report.md'), 'utf8');
const sections = md.split(/^### (?=BUG-\d+)/m).slice(1);

const extraDetails = {
  'BUG-01': {
    source: 'AI-generated (Audited — `LOG-27`)',
    impact: 'Mọi client gọi `POST /api/login` đều nhận được mật khẩu dạng plaintext trong JSON response. Kết hợp với việc lưu plaintext trong SQLite (`server.js` L46), nếu lộ response hoặc DB thì toàn bộ tài khoản bị chiếm quyền.',
    recommendation: 'Loại bỏ trường `password` khỏi JSON response (chỉ select `id, name, email, role`) và hash mật khẩu bằng `bcrypt` khi đăng ký/đăng nhập (`SEC-01`).',
  },
  'BUG-02': {
    source: 'Human-Extended (`LOG-H01c` — **AI Missed**)',
    impact: 'Người dùng nhập sai mới 2 lần đã bị khóa tài khoản, vi phạm quy tắc FR-02 ("tăng đúng 1 đơn vị, khóa từ lần sai thứ 3 trở lên").',
    recommendation: 'Sửa `server.js` L54 từ `user.login_attempts + 2` thành `user.login_attempts + 1`.',
  },
  'BUG-03': {
    source: 'AI-generated (Audited — `LOG-32`)',
    impact: 'Làm lộ đường dẫn tuyệt đối trên server (`D:\\university\\...`) và stack trace `at JSON.parse` cho attacker.',
    recommendation: 'Thêm Express error-handling middleware bắt `SyntaxError` của `body-parser` và trả về JSON `400 Bad Request` gọn gàng.',
  },
  'BUG-04': {
    source: 'AI-generated (Audited — `CHK-25a`, `CHK-25b`)',
    impact: 'Attacker có thể mua mọi sản phẩm giá 30,000,000₫ với giá `1₫` bằng cách sửa `total_amount: 1` trong request body.',
    recommendation: 'Backend phải tự tính lại `total_amount` từ giỏ hàng và giá sản phẩm thật trong bảng `products` (`FR-08`).',
  },
  'BUG-05': {
    source: 'AI-generated (Audited — `CHK-15`, `CHK-16`, `CHK-19`)',
    impact: 'Người dùng tạo được đơn hàng rỗng không có sản phẩm, và sau khi đặt hàng xong giỏ hàng vẫn giữ nguyên dẫn đến đặt trùng nhiều lần.',
    recommendation: 'Kiểm tra `userCarts[userId].length > 0` trước khi tạo đơn, và xóa `userCarts[userId] = []` ngay sau khi insert thành công (`FR-08`).',
  },
  'BUG-06': {
    source: 'AI-generated (Audited — `CHK-02`, `CHK-04`)',
    impact: 'Đơn hàng được lưu với `shipping_address` rỗng hoặc `null`, gây lỗi nghiệp vụ giao hàng.',
    recommendation: 'Validate `!shipping_address || !String(shipping_address).trim()` và trả về `400 Bad Request`.',
  },
  'BUG-07': {
    source: 'Human-Extended (`CHK-H02` — **AI Missed**)',
    impact: 'Bất kỳ ai (thậm chí không cần JWT token) đều có thể duyệt `GET /api/orders/1`, `/2`, ... để đọc toàn bộ đơn hàng và địa chỉ nhà riêng của người dùng khác.',
    recommendation: 'Gắn middleware `authenticateToken` cho `GET /api/orders/:id` và lọc `WHERE id = ? AND user_id = ?` (trừ khi `req.user.role === "admin"`).',
  },
  'BUG-08': {
    source: 'AI-generated (`ORD-28`) + Human-Extended (`ORD-H04`)',
    impact: 'Mọi tài khoản `role = "user"` đều xem được toàn bộ đơn hàng hệ thống và tự ý chuyển đơn hàng sang trạng thái `delivered` hoặc `canceled`.',
    recommendation: 'Thêm middleware `requireAdmin` kiểm tra `req.user.role === "admin"` cho tất cả route `/api/admin/*` (`SEC-03`, `FR-12`).',
  },
  'BUG-09': {
    source: 'Human-Extended (`ORD-H03b` — **AI Missed**)',
    impact: 'Đơn hàng đã hủy (`canceled`) vẫn chuyển được sang `delivered`, vi phạm Final State của `FR-10` và làm tăng sai doanh thu trên Dashboard (`FR-13`).',
    recommendation: 'Xóa nhánh `if (currentStatus === "canceled" && status === "delivered") isValidTransition = true;` tại `server.js` L550-551.',
  },
  'BUG-10': {
    source: 'Human-Extended (`ORD-H05` — **AI Missed**)',
    impact: 'Người dùng tự hủy đơn hàng khi hàng đã xuất kho đang giao (`shipping`), gây thiệt hại vận chuyển và vi phạm `FR-10`.',
    recommendation: 'Sửa điều kiện hủy của User tại `server.js` L329 thành `if (order.status !== "pending" && order.status !== "confirmed")` thì trả `400 Bad Request`.',
  },
  'BUG-11': {
    source: 'AI-generated (`LOG-22`) — Verified via Code Inspection',
    impact: 'Tài khoản bị khóa tới **180 giây (3 phút)** thay vì **30 giây** như đặc tả `FR-02`, gây gián đoạn trải nghiệm và fail test tự động chờ 31s.',
    recommendation: 'Sửa `server.js` L57 từ `Date.now() + 180000` thành `Date.now() + 30000`.',
  },
};

(async () => {
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const num = i + 1;
    const bugId = `BUG-${String(num).padStart(2, '0')}`;
    const fname = `bug-${String(num).padStart(2, '0')}.png`;
    const localPng = path.join(root, 'docs', 'screenshots', 'bugs', fname);
    const repoPng = `docs/screenshots/bugs/${fname}`;

    const rawUrl = await uploadFile(repoPng, localPng, `docs(bugs): add screenshot evidence for ${bugId}`);
    const extra = extraDetails[bugId];
    const lines = sec.split(/\r?\n/);
    const title = lines[0].trim();
    const core = lines.slice(1).join('\n').trim();
    const sevMatch = sec.match(/\*\*Severity:\*\*\s*(\w+)/);
    const sev = sevMatch ? sevMatch[1] : 'Medium';

    const detailedBody = [
      `## ${title}`,
      '',
      `- **Test Case Source:** ${extra.source}`,
      `- **Environment:** EShop Backend (\`http://localhost:3000\`, Node.js + Express + SQLite)`,
      `- **Reporter:** Trần Vũ Quang (\`23120346\`)`,
      '',
      '### Details & Reproduction',
      core,
      '',
      '### Impact',
      extra.impact,
      '',
      '### Recommended Fix',
      extra.recommendation,
      '',
      '### Evidence Screenshot (Newman / SUT Execution)',
      `![${bugId} Evidence](${rawUrl})`,
    ].join('\n');

    const patchRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${num}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ title: `[${sev}] ${title}`, body: detailedBody }),
    });
    const pj = await patchRes.json();
    if (!patchRes.ok) throw new Error(`Patch issue #${num} failed: ${patchRes.status} ${pj.message}`);
    console.log(`Updated Issue #${num}: ${pj.html_url}`);
  }
})();
