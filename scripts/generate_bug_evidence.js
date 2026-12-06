// Generates real-data HTML evidence cards from postman/reports/newman_results.json
// and renders them to docs/screenshots/bugs/bug-01.png .. bug-11.png via headless Chrome.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const res = JSON.parse(fs.readFileSync(path.join(root, 'postman', 'reports', 'newman_results.json'), 'utf8'));
const outDir = path.join(root, 'docs', 'screenshots', 'bugs');
const tmpDir = path.join(root, 'docs', 'screenshots', '_tmp_html');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const byName = Object.fromEntries(res.run.executions.map((e) => [e.item.name, e]));
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmtBody = (raw) => {
  if (!raw) return '(empty)';
  try { return JSON.stringify(JSON.parse(raw), null, 2); } catch { return raw; }
};

function extract(exName) {
  const ex = byName[exName];
  if (!ex) throw new Error('Execution not found: ' + exName);
  const req = ex.request;
  const r = ex.response;
  const url = 'http://localhost:3000/' + (req.url.path || []).join('/');
  const headers = (req.header || []).map((h) => `${h.key}: ${h.key.toLowerCase() === 'authorization' ? h.value.slice(0, 36) + '...' : h.value}`).join('\n');
  const reqBody = req.body ? req.body.raw : '';
  const resBody = r && r.stream ? Buffer.from(r.stream).toString('utf8') : '';
  const fails = (ex.assertions || []).filter((a) => a.error).map((a) => `FAIL: ${a.assertion}\n  -> ${a.error.message}`).join('\n');
  return { method: req.method, url, headers, reqBody, status: `${r.code} ${r.status}`, resBody: fmtBody(resBody).slice(0, 1200), fails };
}

const bugs = [
  {
    id: 'BUG-01', sev: 'CRITICAL', spec: 'SEC-01', tc: 'LOG-27',
    title: 'Plaintext Password Exposure in POST /api/login Response',
    ex: 'LOG-01 & LOG-27 & LOG-33..35: Valid User Login + Schema + JWT Claims + No Password Leak',
    rootCause: 'server.js L46 & L52: res.json({ message: "Login successful", token, user }) returns the raw SQLite row including plaintext user.password.',
  },
  {
    id: 'BUG-02', sev: 'HIGH', spec: 'FR-02', tc: 'LOG-H01c (Human-Extended)',
    title: 'Premature Account Lockout After 2 Failed Attempts (+2 Increment)',
    ex: 'LOG-H01c: Step-Increment Check - Correct Password After 2 Fails (MUST SUCCEED!)',
    rootCause: 'server.js L54: const newAttempts = user.login_attempts + 2; increments by +2 instead of +1, locking on the 2nd failure.',
  },
  {
    id: 'BUG-03', sev: 'MEDIUM', spec: 'Security / Error Handling', tc: 'LOG-32',
    title: 'Express HTML Stack Trace Exposed on Malformed JSON',
    ex: 'LOG-32: Security - Malformed JSON Body',
    rootCause: 'server.js has no JSON syntax error handler middleware; Express default handler leaks HTML stack trace with file paths.',
  },
  {
    id: 'BUG-04', sev: 'CRITICAL', spec: 'FR-08', tc: 'CHK-25b',
    title: 'Client-Side Price Tampering in POST /api/checkout (total_amount = 1)',
    ex: 'CHK-25b: Security (FR-08) - Verify Server Recalculated Price (NOT 1!)',
    rootCause: 'server.js L299-303: directly inserts req.body.total_amount into orders table without recalculating from cart/products.',
  },
  {
    id: 'BUG-05', sev: 'HIGH', spec: 'FR-08', tc: 'CHK-15, CHK-16, CHK-19',
    title: 'Empty Cart Checkout Allowed & Cart Not Cleared After Checkout',
    ex: 'CHK-15: State - Checkout With Empty Cart (User 2)',
    rootCause: 'server.js L297-309: never checks userCarts[userId].length and never clears userCarts[userId] = [] after insert.',
  },
  {
    id: 'BUG-06', sev: 'MEDIUM', spec: 'FR-08', tc: 'CHK-02, CHK-04',
    title: 'Missing Validation on shipping_address in POST /api/checkout',
    ex: 'CHK-02: Domain - Empty shipping_address',
    rootCause: 'server.js L299: accepts empty string "" or undefined/null shipping_address and returns 200 OK.',
  },
  {
    id: 'BUG-07', sev: 'CRITICAL', spec: 'FR-11, SEC-02', tc: 'CHK-H02 (Human-Extended)',
    title: 'Unauthenticated Cross-User Order IDOR on GET /api/orders/:id',
    ex: 'CHK-H02: Security (IDOR FR-11) - User 2 Tries to Read User 1 Order',
    rootCause: 'server.js L344-345: route lacks authenticateToken middleware and queries WHERE id = ? without AND user_id = ?.',
  },
  {
    id: 'BUG-08', sev: 'CRITICAL', spec: 'SEC-03, FR-12', tc: 'ORD-28, ORD-H04',
    title: 'Broken Admin Access Control (Vertical Privilege Escalation)',
    ex: 'ORD-28: Security (SEC-03 Role Escalation) - Normal User Calls Admin Status Update',
    rootCause: 'server.js L510 & L525: admin routes only check authenticateToken (valid JWT), never checking req.user.role === "admin".',
  },
  {
    id: 'BUG-09', sev: 'HIGH', spec: 'FR-10', tc: 'ORD-H03b (Human-Extended)',
    title: 'Final State Violation: canceled -> delivered Allowed',
    ex: 'ORD-H03b: State (Invalid Final State) - Order B: canceled -> delivered',
    rootCause: 'server.js L550-551: explicitly sets isValidTransition = true when currentStatus === "canceled" && status === "delivered".',
  },
  {
    id: 'BUG-10', sev: 'HIGH', spec: 'FR-10', tc: 'ORD-H05 (Human-Extended)',
    title: 'User Can Cancel Order Already in shipping State',
    ex: 'ORD-H05: State (FR-10) - User Tries to Cancel Order While Shipping',
    rootCause: 'server.js L329: only blocks delivered/canceled instead of requiring status === "pending" || status === "confirmed".',
  },
  {
    id: 'BUG-11', sev: 'HIGH', spec: 'FR-02', tc: 'LOG-22 (Code Inspection)',
    title: 'Lockout Duration Is 180 Seconds Instead of 30 Seconds',
    ex: null,
    custom: {
      method: 'CODE + SPEC',
      url: 'eshop-sut/backend/server.js (Lines 54-58) vs README.md (FR-02)',
      headers: 'X-Student-Id: 23120346',
      reqBody: '// eshop-sut/backend/server.js L54-58:\nconst newAttempts = user.login_attempts + 2;\nlet lockedUntil = null;\nif (newAttempts >= 3) {\n  lockedUntil = new Date(Date.now() + 180000).toISOString(); // <-- 180s!\n}',
      status: 'SPEC MISMATCH (180,000 ms vs 30,000 ms)',
      resBody: '// README.md (FR-02 Specification):\n"Nếu đăng nhập sai từ 3 lần trở lên liên tiếp,\n tài khoản bị tạm khóa 30 giây (môi trường demo)."',
      fails: 'FAIL: FR-02 Lockout Duration -> Expected 30,000 ms (30s), Actual 180,000 ms (180s / 3 minutes)',
    },
    rootCause: 'server.js L57 hardcodes Date.now() + 180000 (3 minutes) instead of 30000 (30 seconds).',
  },
];

const sevColor = { CRITICAL: '#cf222e', HIGH: '#bc4c00', MEDIUM: '#9a6700' };

for (const b of bugs) {
  const d = b.ex ? extract(b.ex) : b.custom;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font-family:Segoe UI,Consolas,sans-serif;margin:0;padding:20px;background:#0d1117;color:#e6edf3;}
    .card{border:1px solid #30363d;border-radius:8px;background:#161b22;padding:18px 22px;}
    .hdr{display:flex;align-items:center;gap:12px;border-bottom:1px solid #30363d;padding-bottom:12px;margin-bottom:14px;}
    .badge{background:${sevColor[b.sev]};color:#fff;font-weight:700;font-size:12px;padding:3px 9px;border-radius:12px;}
    .id{font-weight:700;font-size:18px;color:#58a6ff;}
    .title{font-weight:600;font-size:16px;}
    .meta{font-size:12px;color:#8b949e;margin-bottom:12px;}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
    .box{background:#0d1117;border:1px solid #30363d;border-radius:6px;padding:10px 12px;}
    .lbl{font-size:11px;font-weight:700;text-transform:uppercase;color:#8b949e;margin-bottom:6px;}
    pre{margin:0;font-family:Consolas,monospace;font-size:11.5px;white-space:pre-wrap;word-break:break-all;line-height:1.4;}
    .fail{margin-top:12px;background:#2d1215;border:1px solid #f85149;border-radius:6px;padding:10px 12px;color:#ffb4b0;}
    .root{margin-top:10px;background:#121d2f;border:1px solid #388bfd;border-radius:6px;padding:9px 12px;font-size:12px;color:#a5d6ff;}
  </style></head><body><div class="card">
    <div class="hdr"><span class="id">${b.id}</span><span class="badge">${b.sev}</span><span class="title">${esc(b.title)}</span></div>
    <div class="meta"><b>Spec:</b> ${esc(b.spec)} &nbsp;|&nbsp; <b>Test Case:</b> ${esc(b.tc)} &nbsp;|&nbsp; <b>Student:</b> Trần Vũ Quang (23120346)</div>
    <div class="grid">
      <div class="box"><div class="lbl">HTTP Request — ${esc(d.method)} ${esc(d.url)}</div><pre>${esc(d.headers)}\n\n${esc(fmtBody(d.reqBody))}</pre></div>
      <div class="box"><div class="lbl">HTTP Response — ${esc(d.status)}</div><pre>${esc(d.resBody)}</pre></div>
    </div>
    <div class="fail"><div class="lbl" style="color:#ff7b72">Newman Assertion Failure</div><pre>${esc(d.fails)}</pre></div>
    <div class="root"><b>Root Cause:</b> ${esc(b.rootCause)}</div>
  </div></body></html>`;

  const htmlFile = path.join(tmpDir, `${b.id.toLowerCase()}.html`);
  const pngFile = path.join(outDir, `${b.id.toLowerCase()}.png`);
  fs.writeFileSync(htmlFile, html, 'utf8');
  execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', '--window-size=1120,760', `--screenshot=${pngFile}`, htmlFile]);
  console.log('Rendered', pngFile);
}
fs.rmSync(tmpDir, { recursive: true, force: true });
