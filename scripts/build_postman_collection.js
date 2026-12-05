const fs = require('fs');
const path = require('path');

function reqItem(name, method, urlPath, { headers = [], body = undefined, rawBody = undefined, tests = [], prerequest = [] } = {}) {
  const req = {
    method,
    header: [
      ...headers,
    ],
    url: {
      raw: `{{baseUrl}}${urlPath}`,
      host: ['{{baseUrl}}'],
      path: urlPath.replace(/^\//, '').split('?')[0].split('/'),
    },
  };
  if (urlPath.includes('?')) {
    const qs = urlPath.split('?')[1];
    req.url.query = qs.split('&').map(pair => {
      const [k, v] = pair.split('=');
      return { key: k, value: v || '' };
    });
  }
  if (rawBody !== undefined) {
    if (!req.header.some(h => h.key.toLowerCase() === 'content-type')) {
      req.header.push({ key: 'Content-Type', value: 'application/json' });
    }
    req.body = { mode: 'raw', raw: rawBody };
  } else if (body !== undefined) {
    if (!req.header.some(h => h.key.toLowerCase() === 'content-type')) {
      req.header.push({ key: 'Content-Type', value: 'application/json' });
    }
    req.body = { mode: 'raw', raw: JSON.stringify(body, null, 2) };
  }

  const events = [];
  if (prerequest.length > 0) {
    events.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: prerequest } });
  }
  if (tests.length > 0) {
    events.push({ listen: 'test', script: { type: 'text/javascript', exec: tests } });
  }
  return { name, request: req, event: events };
}

const authHeader = (varName) => [{ key: 'Authorization', value: `Bearer {{${varName}}}` }];

const collectionPreRequest = [
  'const sid = pm.environment.get("studentId") || pm.collectionVariables.get("studentId") || "23120346";',
  'pm.request.headers.upsert({ key: "X-Student-Id", value: sid });',
  'console.log("[HW06-23120346] Request:", pm.info.requestName, "| Header X-Student-Id:", pm.request.headers.get("X-Student-Id"));',
];

const collectionTest = [
  'pm.test("[Global] X-Student-Id header sent (23120346)", function () {',
  '  pm.expect(pm.request.headers.get("X-Student-Id")).to.eql("23120346");',
  '});',
];

// ---------------------------------------------------------------------------
// Folder 00: Setup (Register isolated users + fetch real product info)
// ---------------------------------------------------------------------------
const setupFolder = {
  name: '00_Setup_Test_Data',
  item: [
    reqItem('SETUP-01: Fetch Products & Save Real Product 1', 'GET', '/api/products', {
      prerequest: [
        'const ts = Date.now();',
        'pm.collectionVariables.set("runTs", String(ts));',
        'pm.collectionVariables.set("lockEmail", `lock_${ts}@eshop.com`);',
        'pm.collectionVariables.set("resetEmail", `reset_${ts}@eshop.com`);',
        'pm.collectionVariables.set("stepEmail", `step_${ts}@eshop.com`);',
        'pm.collectionVariables.set("user2Email", `user2_${ts}@eshop.com`);',
        'pm.collectionVariables.set("negEmail", `neg_${ts}@eshop.com`);',
      ],
      tests: [
        'pm.test("Products list fetched (200)", function () { pm.response.to.have.status(200); });',
        'const arr = pm.response.json();',
        'if (Array.isArray(arr) && arr.length > 0) {',
        '  pm.collectionVariables.set("prod1Id", String(arr[0].id));',
        '  pm.collectionVariables.set("prod1Name", arr[0].name);',
        '  pm.collectionVariables.set("prod1Price", String(arr[0].price));',
        '  if (arr.length > 1) {',
        '    pm.collectionVariables.set("prod2Id", String(arr[1].id));',
        '    pm.collectionVariables.set("prod2Name", arr[1].name);',
        '    pm.collectionVariables.set("prod2Price", String(arr[1].price));',
        '  }',
        '}',
      ],
    }),
    reqItem('SETUP-02: Register Isolated Lockout User', 'POST', '/api/register', {
      body: { name: 'Lockout User', email: '{{lockEmail}}', password: 'Password123!' },
      tests: ['pm.test("Lockout user registered", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('SETUP-03: Register Isolated Reset User', 'POST', '/api/register', {
      body: { name: 'Reset User', email: '{{resetEmail}}', password: 'Password123!' },
      tests: ['pm.test("Reset user registered", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('SETUP-04: Register Isolated Step-Check User', 'POST', '/api/register', {
      body: { name: 'Step User', email: '{{stepEmail}}', password: 'Password123!' },
      tests: ['pm.test("Step user registered", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('SETUP-05: Register Secondary User (User 2 for IDOR)', 'POST', '/api/register', {
      body: { name: 'Second User', email: '{{user2Email}}', password: 'Password123!' },
      tests: ['pm.test("User 2 registered", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('SETUP-05b: Register Negative-Test User (prevents locking test@eshop.com)', 'POST', '/api/register', {
      body: { name: 'Neg User', email: '{{negEmail}}', password: 'Password123!' },
      tests: ['pm.test("Neg user registered", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('SETUP-06: Login Secondary User (Save user2Token)', 'POST', '/api/login', {
      body: { email: '{{user2Email}}', password: 'Password123!' },
      tests: [
        'pm.test("User 2 logged in", () => pm.response.to.have.status(200));',
        'const j = pm.response.json();',
        'if (j.token) pm.environment.set("user2Token", j.token);',
      ],
    }),
  ],
};

// ---------------------------------------------------------------------------
// Folder 01: API 1 — POST /api/login (Pool A, FR-02)
// ---------------------------------------------------------------------------
const api1Folder = {
  name: '01_API1_POST_Login_FR02',
  item: [
    reqItem('LOG-01 & LOG-27 & LOG-33..35: Valid User Login + Schema + JWT Claims + No Password Leak', 'POST', '/api/login', {
      body: { email: '{{userEmail}}', password: '{{userPassword}}' },
      tests: [
        'pm.test("LOG-01: Status 200 OK", () => pm.response.to.have.status(200));',
        'pm.test("LOG-37: Content-Type is application/json", () => pm.expect(pm.response.headers.get("Content-Type")).to.include("application/json"));',
        'const resBody = pm.response.json();',
        'if (resBody.token) pm.environment.set("userToken", resBody.token);',
        'pm.test("LOG-33 & LOG-34: Response matches JSON Schema (Ajv)", function () {',
        '  const Ajv = require("ajv");',
        '  const ajv = new Ajv();',
        '  const schema = {',
        '    type: "object",',
        '    required: ["token", "user"],',
        '    properties: {',
        '      token: { type: "string", minLength: 10 },',
        '      user: {',
        '        type: "object",',
        '        required: ["id", "name", "email", "role"],',
        '        properties: {',
        '          id: { type: "integer" },',
        '          name: { type: "string" },',
        '          email: { type: "string" },',
        '          role: { type: "string", enum: ["user", "admin"] }',
        '        }',
        '      }',
        '    }',
        '  };',
        '  pm.expect(ajv.validate(schema, resBody), JSON.stringify(ajv.errors)).to.be.true;',
        '});',
        'pm.test("LOG-27 (SEC-01): User object must NOT expose password", () => {',
        '  pm.expect(resBody.user).to.not.have.property("password");',
        '});',
        'pm.test("LOG-35: JWT has 3 parts and valid decoded payload claims", () => {',
        '  const parts = resBody.token.split(".");',
        '  pm.expect(parts.length).to.eql(3);',
        '  const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));',
        '  pm.expect(payload).to.have.property("id");',
        '  pm.expect(payload).to.have.property("role", "user");',
        '  pm.expect(payload).to.not.have.property("password");',
        '});',
      ],
    }),
    reqItem('LOG-H02: Verify JWT Token Authenticates Protected GET /api/users/me', 'GET', '/api/users/me', {
      headers: authHeader('userToken'),
      tests: [
        'pm.test("LOG-H02: Protected endpoint accepts login JWT (200)", () => pm.response.to.have.status(200));',
        'const me = pm.response.json();',
        'pm.test("LOG-H02: Returned profile matches logged-in user", () => pm.expect(me.email).to.eql(pm.environment.get("userEmail")));',
      ],
    }),
    reqItem('LOG-02: Valid Admin Credentials', 'POST', '/api/login', {
      body: { email: '{{adminEmail}}', password: '{{adminPassword}}' },
      tests: [
        'pm.test("LOG-02: Status 200 OK", () => pm.response.to.have.status(200));',
        'const resBody = pm.response.json();',
        'if (resBody.token) pm.environment.set("adminToken", resBody.token);',
        'pm.test("LOG-02: Role is admin", () => pm.expect(resBody.user.role).to.eql("admin"));',
      ],
    }),
    reqItem('LOG-03: Domain - Empty Email', 'POST', '/api/login', {
      body: { email: '', password: '{{userPassword}}' },
      tests: ['pm.test("LOG-03: Rejected with 400/401", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-04: Domain - Empty Password', 'POST', '/api/login', {
      body: { email: '{{negEmail}}', password: '' },
      tests: ['pm.test("LOG-04: Rejected with 400/401", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-05: Domain - Both Empty', 'POST', '/api/login', {
      body: { email: '', password: '' },
      tests: ['pm.test("LOG-05: Rejected with 400/401", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-06: Domain - Missing Email Field', 'POST', '/api/login', {
      body: { password: '{{userPassword}}' },
      tests: ['pm.test("LOG-06: Rejected with 400/401", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-07: Domain - Missing Password Field', 'POST', '/api/login', {
      body: { email: '{{negEmail}}' },
      tests: ['pm.test("LOG-07: Rejected with 400/401", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-08: Domain - Empty JSON Body {}', 'POST', '/api/login', {
      body: {},
      tests: ['pm.test("LOG-08: Rejected with 400/401", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-09: Domain - Invalid Email Format (No @)', 'POST', '/api/login', {
      body: { email: 'testeshop.com', password: '{{userPassword}}' },
      tests: ['pm.test("LOG-09: Rejected with 400/401", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-10: Domain - Invalid Email Format (No Domain)', 'POST', '/api/login', {
      body: { email: 'test@', password: '{{userPassword}}' },
      tests: ['pm.test("LOG-10: Rejected with 400/401", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-11: Domain - Email With Whitespace', 'POST', '/api/login', {
      body: { email: '  test@eshop.com  ', password: '{{userPassword}}' },
      tests: ['pm.test("LOG-11: Rejected with 400/401 (strict whitespace)", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-13: Domain - Boundary Email Length (256 chars)', 'POST', '/api/login', {
      body: { email: 'a'.repeat(246) + '@eshop.com', password: '{{userPassword}}' },
      tests: [
        'pm.test("LOG-13: Rejected 400/401 without 500", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));',
        'pm.test("LOG-13: Response time < 1000ms", () => pm.expect(pm.response.responseTime).to.be.below(1000));',
      ],
    }),
    reqItem('LOG-14: Domain - Non-String Data Types', 'POST', '/api/login', {
      body: { email: 12345, password: true },
      tests: ['pm.test("LOG-14: Rejected 400/401 without 500", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-H05: Security - Password Case Sensitivity', 'POST', '/api/login', {
      body: { email: '{{resetEmail}}', password: 'password123!' },
      tests: ['pm.test("LOG-H05: Lowercase password rejected (401)", () => pm.response.to.have.status(401));'],
    }),
    // Lockout State Transitions (Step check + Lockout check)
    reqItem('LOG-H01a: Step-Increment Check - Fail Attempt 1', 'POST', '/api/login', {
      body: { email: '{{stepEmail}}', password: 'WrongPassword1!' },
      tests: [
        'pm.test("LOG-H01a: 1st fail returns 401 (not locked)", () => pm.response.to.have.status(401));',
      ],
    }),
    reqItem('LOG-H01b: Step-Increment Check - Fail Attempt 2 (MUST NOT LOCK!)', 'POST', '/api/login', {
      body: { email: '{{stepEmail}}', password: 'WrongPassword2!' },
      tests: [
        'pm.test("LOG-H01b (FR-02): 2nd fail must return 401 and NOT lock account yet", () => {',
        '  pm.expect(pm.response.code).to.eql(401);',
        '  const txt = pm.response.text().toLowerCase();',
        '  pm.expect(txt).to.not.include("khóa");',
        '  pm.expect(txt).to.not.include("lock");',
        '});',
      ],
    }),
    reqItem('LOG-H01c: Step-Increment Check - Correct Password After 2 Fails (MUST SUCCEED!)', 'POST', '/api/login', {
      body: { email: '{{stepEmail}}', password: 'Password123!' },
      tests: [
        'pm.test("LOG-H01c (FR-02): Correct password after only 2 fails must succeed (200 OK)", () => pm.response.to.have.status(200));',
      ],
    }),
    reqItem('LOG-15: State - Lockout User Fail Attempt 1', 'POST', '/api/login', {
      body: { email: '{{lockEmail}}', password: 'Wrong1!' },
      tests: ['pm.test("LOG-15: 1st fail returns 401", () => pm.response.to.have.status(401));'],
    }),
    reqItem('LOG-16: State - Lockout User Fail Attempt 2', 'POST', '/api/login', {
      body: { email: '{{lockEmail}}', password: 'Wrong2!' },
      tests: [
        'pm.test("LOG-16: 2nd fail returns 401 (not locked)", () => pm.response.to.have.status(401));',
      ],
    }),
    reqItem('LOG-17 & LOG-38: State - Lockout User Fail Attempt 3 (Triggers Lock)', 'POST', '/api/login', {
      body: { email: '{{lockEmail}}', password: 'Wrong3!' },
      tests: [
        'pm.test("LOG-17: 3rd fail locks account (403/423/429)", () => pm.expect(pm.response.code).to.be.oneOf([403, 423, 429]));',
        'pm.test("LOG-38: Locked response has no token", () => pm.expect(pm.response.json()).to.not.have.property("token"));',
      ],
    }),
    reqItem('LOG-18: State - Correct Password Rejected While Locked', 'POST', '/api/login', {
      body: { email: '{{lockEmail}}', password: 'Password123!' },
      tests: [
        'pm.test("LOG-18: Locked account rejects even correct password (403/423/429)", () => pm.expect(pm.response.code).to.be.oneOf([403, 423, 429]));',
      ],
    }),
    reqItem('LOG-H03: Security - Cross-Account Lockout Isolation', 'POST', '/api/login', {
      body: { email: '{{resetEmail}}', password: 'Password123!' },
      tests: [
        'pm.test("LOG-H03: Other user can still login while lockEmail is locked (200)", () => pm.response.to.have.status(200));',
      ],
    }),
    // Security tests
    reqItem('LOG-23: Security (SEC-05) - SQLi in Email (OR 1=1)', 'POST', '/api/login', {
      body: { email: "' OR '1'='1' --", password: 'any' },
      tests: [
        'pm.test("LOG-23 (SEC-05): SQLi blocked (400/401) and no token", () => {',
        '  pm.expect(pm.response.code).to.be.oneOf([400, 401]);',
        '  pm.expect(pm.response.json()).to.not.have.property("token");',
        '});',
      ],
    }),
    reqItem('LOG-24: Security (SEC-05) - SQLi Targeting Admin', 'POST', '/api/login', {
      body: { email: "admin@eshop.com' --", password: 'wrong' },
      tests: [
        'pm.test("LOG-24 (SEC-05): Admin SQLi blocked (400/401)", () => {',
        '  pm.expect(pm.response.code).to.be.oneOf([400, 401]);',
        '  pm.expect(pm.response.json()).to.not.have.property("token");',
        '});',
      ],
    }),
    reqItem('LOG-25: Security (SEC-05) - SQLi in Password', 'POST', '/api/login', {
      body: { email: '{{user2Email}}', password: "' OR '1'='1" },
      tests: ['pm.test("LOG-25 (SEC-05): Password SQLi blocked", () => pm.expect(pm.response.code).to.be.oneOf([400, 401]));'],
    }),
    reqItem('LOG-26: Security (SEC-05) - SQLi UNION Payload', 'POST', '/api/login', {
      body: { email: "' UNION SELECT 1,2,3 --", password: 'x' },
      tests: [
        'pm.test("LOG-26: UNION SQLi blocked without DB error leak", () => {',
        '  pm.expect(pm.response.code).to.be.oneOf([400, 401]);',
        '  pm.expect(pm.response.text()).to.not.include("SQLITE_ERROR");',
        '});',
      ],
    }),
    reqItem('LOG-28a & LOG-29: Security - Non-Existent Email Error Message', 'POST', '/api/login', {
      body: { email: 'nobody_99999@eshop.com', password: 'Password123!' },
      tests: [
        'pm.test("LOG-29: Non-existent user returns 401", () => pm.response.to.have.status(401));',
        'const j = pm.response.json();',
        'pm.collectionVariables.set("errMsgNonExistent", j.error || j.message || "");',
      ],
    }),
    reqItem('LOG-28b & LOG-36: Security - Generic Error Message Prevents User Enumeration', 'POST', '/api/login', {
      body: { email: '{{resetEmail}}', password: 'WrongPassword!' },
      tests: [
        'pm.test("LOG-36: Error 401 has string error/message and no token", () => {',
        '  pm.response.to.have.status(401);',
        '  const j = pm.response.json();',
        '  pm.expect(j.error || j.message).to.be.a("string").and.not.empty;',
        '  pm.expect(j).to.not.have.property("token");',
        '});',
        'pm.test("LOG-28 (FR-02): Error message identical for wrong password vs non-existent user", () => {',
        '  const j = pm.response.json();',
        '  const msg = j.error || j.message || "";',
        '  pm.expect(msg).to.eql(pm.collectionVariables.get("errMsgNonExistent"));',
        '});',
      ],
    }),
    reqItem('LOG-30: Security - XSS Payload in Email', 'POST', '/api/login', {
      body: { email: '<script>alert(1)</script>@a.com', password: 'x' },
      tests: [
        'pm.test("LOG-30: Rejected cleanly without reflecting script", () => {',
        '  pm.expect(pm.response.code).to.be.oneOf([400, 401]);',
        '  pm.expect(pm.response.text()).to.not.include("<script>");',
        '});',
      ],
    }),
    reqItem('LOG-31: Security - Extra Privileged Field role=admin in Body', 'POST', '/api/login', {
      body: { email: '{{userEmail}}', password: '{{userPassword}}', role: 'admin' },
      tests: [
        'pm.test("LOG-31: Role stays user (no escalation)", () => {',
        '  pm.response.to.have.status(200);',
        '  pm.expect(pm.response.json().user.role).to.eql("user");',
        '});',
      ],
    }),
    reqItem('LOG-32: Security - Malformed JSON Body', 'POST', '/api/login', {
      rawBody: '{"email": "test@eshop.com",',
      tests: [
        'pm.test("LOG-32: Malformed JSON returns 400 without stack trace", () => {',
        '  pm.response.to.have.status(400);',
        '  pm.expect(pm.response.text()).to.not.include("at JSON.parse");',
        '});',
      ],
    }),
    reqItem('LOG-H04: Security - Unsupported HTTP Method GET /api/login', 'GET', '/api/login?email=test@eshop.com&password=Test1234!', {
      tests: ['pm.test("LOG-H04: GET /api/login rejected (404/405)", () => pm.expect(pm.response.code).to.be.oneOf([404, 405]));'],
    }),
  ],
};

// ---------------------------------------------------------------------------
// Folder 02: API 2 — POST /api/checkout (Pool B, FR-08)
// ---------------------------------------------------------------------------
const api2Folder = {
  name: '02_API2_POST_Checkout_FR08',
  item: [
    reqItem('CHK-22 & CHK-35: Security (SEC-02) - Checkout Without Token', 'POST', '/api/checkout', {
      body: { total_amount: 100000, shipping_address: '123 Le Loi, Q1' },
      tests: [
        'pm.test("CHK-22 (SEC-02): Missing JWT returns 401", () => pm.response.to.have.status(401));',
        'pm.test("CHK-35: Error schema has no orderId", () => pm.expect(pm.response.json()).to.not.have.property("orderId"));',
      ],
    }),
    reqItem('CHK-23: Security (SEC-02) - Checkout With Invalid JWT', 'POST', '/api/checkout', {
      headers: [{ key: 'Authorization', value: 'Bearer invalid.jwt.token' }],
      body: { total_amount: 100000, shipping_address: '123 Le Loi, Q1' },
      tests: ['pm.test("CHK-23: Invalid JWT returns 401/403", () => pm.expect(pm.response.code).to.be.oneOf([401, 403]));'],
    }),
    reqItem('CHK-H04: Security (SEC-02) - Tampered JWT Payload Signature', 'POST', '/api/checkout', {
      prerequest: [
        'const tok = pm.environment.get("userToken") || "a.b.c";',
        'const parts = tok.split(".");',
        'const fakePayload = btoa(JSON.stringify({ id: 1, role: "admin" })).replace(/=/g, "");',
        'pm.collectionVariables.set("tamperedToken", `${parts[0]}.${fakePayload}.${parts[2]}`);',
      ],
      headers: [{ key: 'Authorization', value: 'Bearer {{tamperedToken}}' }],
      body: { total_amount: 100000, shipping_address: '123 Le Loi, Q1' },
      tests: ['pm.test("CHK-H04: Tampered JWT rejected (401/403)", () => pm.expect(pm.response.code).to.be.oneOf([401, 403]));'],
    }),
    reqItem('CHK-15: State - Checkout With Empty Cart (User 2)', 'POST', '/api/checkout', {
      headers: authHeader('user2Token'),
      body: { total_amount: 100000, shipping_address: '123 Le Loi, Q1' },
      tests: ['pm.test("CHK-15: Empty cart checkout rejected (400)", () => pm.response.to.have.status(400));'],
    }),
    // Populate cart for happy path CHK-01
    reqItem('CHK-PREP-01: Add Product 1 to Cart (User 1)', 'POST', '/api/cart', {
      headers: authHeader('userToken'),
      body: { id: '{{prod1Id}}', name: '{{prod1Name}}', price: '{{prod1Price}}', quantity: 1 },
      prerequest: [
        'const p = Number(pm.collectionVariables.get("prod1Price")) || 100000;',
        'const id = Number(pm.collectionVariables.get("prod1Id")) || 1;',
        'pm.request.body.raw = JSON.stringify({ id, name: pm.collectionVariables.get("prod1Name") || "SP 1", price: p, quantity: 1 });',
      ],
      tests: ['pm.test("Cart item added", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('CHK-01 & CHK-12 & CHK-33: Valid Checkout (Vietnamese UTF-8) + Schema', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      prerequest: [
        'const p = Number(pm.collectionVariables.get("prod1Price")) || 100000;',
        'pm.request.body.raw = JSON.stringify({ total_amount: p, shipping_address: "227 Nguyễn Văn Cừ, Q.5, TP.HCM" });',
      ],
      body: {},
      tests: [
        'pm.test("CHK-01: Checkout succeeds (200/201)", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));',
        'pm.test("CHK-37: Content-Type is JSON", () => pm.expect(pm.response.headers.get("Content-Type")).to.include("application/json"));',
        'const j = pm.response.json();',
        'const oid = j.orderId || j.id;',
        'if (oid) pm.collectionVariables.set("orderAId", String(oid));',
        'pm.test("CHK-33: Response contains message and numeric orderId/id", () => {',
        '  pm.expect(j).to.have.property("message");',
        '  pm.expect(oid).to.be.a("number");',
        '});',
      ],
    }),
    reqItem('CHK-16: State - Verify Cart Cleared After Checkout', 'GET', '/api/cart', {
      headers: authHeader('userToken'),
      tests: [
        'pm.test("CHK-16 (FR-08): Cart is empty after checkout", () => {',
        '  pm.response.to.have.status(200);',
        '  const cart = pm.response.json();',
        '  pm.expect(Array.isArray(cart) ? cart.length : 0).to.eql(0);',
        '});',
      ],
    }),
    reqItem('CHK-17 & CHK-18 & CHK-34 & CHK-38: Verify Persisted Order in My Orders', 'GET', '/api/orders/my-orders', {
      headers: authHeader('userToken'),
      tests: [
        'pm.test("CHK-18: My orders fetched (200)", () => pm.response.to.have.status(200));',
        'const orders = pm.response.json();',
        'const oid = Number(pm.collectionVariables.get("orderAId"));',
        'const found = orders.find(o => o.id === oid);',
        'pm.test("CHK-17 & CHK-18: Order exists with status=pending", () => {',
        '  pm.expect(found).to.not.be.undefined;',
        '  pm.expect(found.status).to.eql("pending");',
        '});',
        'pm.test("CHK-34 & CHK-38: Order schema & numeric total_amount", () => {',
        '  pm.expect(found.total_amount).to.be.a("number").and.above(0);',
        '  pm.expect(found.shipping_address).to.eql("227 Nguyễn Văn Cừ, Q.5, TP.HCM");',
        '});',
      ],
    }),
    reqItem('CHK-H02: Security (IDOR FR-11) - User 2 Tries to Read User 1 Order', 'GET', '/api/orders/{{orderAId}}', {
      headers: authHeader('user2Token'),
      tests: [
        'pm.test("CHK-H02 (IDOR): User 2 must NOT view User 1 order (403/404)", () => {',
        '  pm.expect(pm.response.code).to.be.oneOf([403, 404]);',
        '});',
      ],
    }),
    reqItem('CHK-19: State - Double Checkout Immediately After Cart Cleared', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      body: { total_amount: 100000, shipping_address: '123 Le Loi, Q1' },
      tests: ['pm.test("CHK-19: Double checkout on empty cart rejected (400)", () => pm.response.to.have.status(400));'],
    }),
    // Domain validation checks on non-empty cart
    reqItem('CHK-PREP-02: Add Product 1 to Cart for Domain/Security Tests', 'POST', '/api/cart', {
      headers: authHeader('userToken'),
      prerequest: [
        'const p = Number(pm.collectionVariables.get("prod1Price")) || 100000;',
        'const id = Number(pm.collectionVariables.get("prod1Id")) || 1;',
        'pm.request.body.raw = JSON.stringify({ id, name: pm.collectionVariables.get("prod1Name") || "SP 1", price: p, quantity: 1 });',
      ],
      body: {},
      tests: ['pm.test("Cart populated", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('CHK-02: Domain - Empty shipping_address', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      body: { total_amount: 100000, shipping_address: '' },
      tests: ['pm.test("CHK-02: Empty shipping_address rejected (400)", () => pm.response.to.have.status(400));'],
    }),
    reqItem('CHK-04: Domain - Missing shipping_address', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      body: { total_amount: 100000 },
      tests: ['pm.test("CHK-04: Missing shipping_address rejected (400)", () => pm.response.to.have.status(400));'],
    }),
    // Price tampering test CHK-25!
    reqItem('CHK-PREP-03: Add Product 1 to Cart for Price Tampering Test', 'POST', '/api/cart', {
      headers: authHeader('userToken'),
      prerequest: [
        'const p = Number(pm.collectionVariables.get("prod1Price")) || 100000;',
        'const id = Number(pm.collectionVariables.get("prod1Id")) || 1;',
        'pm.request.body.raw = JSON.stringify({ id, name: pm.collectionVariables.get("prod1Name") || "SP 1", price: p, quantity: 1 });',
      ],
      body: {},
      tests: ['pm.test("Cart populated for tampering test", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('CHK-25a: Security (FR-08) - Client-Side Price Tampering (total_amount: 1)', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      body: { total_amount: 1, shipping_address: 'Tamper Test Address' },
      tests: [
        'const j = pm.response.json();',
        'const oid = j.orderId || j.id;',
        'if (oid) pm.collectionVariables.set("tamperOrderId", String(oid));',
        'pm.test("CHK-25a: Request processed (verify persisted amount next)", () => pm.expect(pm.response.code).to.be.oneOf([200, 201, 400]));',
      ],
    }),
    reqItem('CHK-25b: Security (FR-08) - Verify Server Recalculated Price (NOT 1!)', 'GET', '/api/orders/my-orders', {
      headers: authHeader('userToken'),
      tests: [
        'const oid = Number(pm.collectionVariables.get("tamperOrderId"));',
        'const realPrice = Number(pm.collectionVariables.get("prod1Price"));',
        'const orders = pm.response.json();',
        'const found = orders.find(o => o.id === oid);',
        'pm.test("CHK-25b (FR-08): Persisted order total_amount must NOT be client-tampered value (1)", () => {',
        '  if (found) {',
        '    pm.expect(found.total_amount).to.not.eql(1);',
        '    pm.expect(found.total_amount).to.eql(realPrice);',
        '  }',
        '});',
      ],
    }),
    // SQLi & Mass assignment
    reqItem('CHK-PREP-04: Add Product 1 for SQLi & Mass Assignment Test', 'POST', '/api/cart', {
      headers: authHeader('userToken'),
      prerequest: [
        'const p = Number(pm.collectionVariables.get("prod1Price")) || 100000;',
        'const id = Number(pm.collectionVariables.get("prod1Id")) || 1;',
        'pm.request.body.raw = JSON.stringify({ id, name: pm.collectionVariables.get("prod1Name") || "SP 1", price: p, quantity: 1 });',
      ],
      body: {},
      tests: ['pm.test("Cart populated", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));'],
    }),
    reqItem('CHK-29 & CHK-30: Security (SEC-05) - SQLi in Address + Mass Assignment status=delivered', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      body: { total_amount: 100000, shipping_address: "123'; DROP TABLE orders; --", status: 'delivered' },
      tests: [
        'const j = pm.response.json();',
        'const oid = j.orderId || j.id;',
        'if (oid) pm.collectionVariables.set("orderBId", String(oid));',
        'pm.test("CHK-29: Server did not crash (not 500)", () => pm.expect(pm.response.code).to.not.eql(500));',
      ],
    }),
    reqItem('CHK-29b & CHK-30b: Verify orders Table Intact & status=pending', 'GET', '/api/orders/my-orders', {
      headers: authHeader('userToken'),
      tests: [
        'pm.test("CHK-29b (SEC-05): orders table intact (200)", () => pm.response.to.have.status(200));',
        'const oid = Number(pm.collectionVariables.get("orderBId"));',
        'const found = pm.response.json().find(o => o.id === oid);',
        'pm.test("CHK-30b: Mass-assigned status ignored (still pending)", () => {',
        '  pm.expect(found).to.not.be.undefined;',
        '  pm.expect(found.status).to.eql("pending");',
        '});',
      ],
    }),
    // Create Order C, D, E for API 3 State Machine tests
    reqItem('CHK-PREP-C: Create Order C (for confirmed -> canceled)', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      body: { total_amount: 100000, shipping_address: 'Order C Address' },
      tests: [
        'const j = pm.response.json();',
        'if (j.orderId || j.id) pm.collectionVariables.set("orderCId", String(j.orderId || j.id));',
      ],
    }),
    reqItem('CHK-PREP-D: Create Order D (for invalid skips from pending)', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      body: { total_amount: 100000, shipping_address: 'Order D Address' },
      tests: [
        'const j = pm.response.json();',
        'if (j.orderId || j.id) pm.collectionVariables.set("orderDId", String(j.orderId || j.id));',
      ],
    }),
    reqItem('CHK-PREP-E: Create Order E (for shipping backward & user cancel)', 'POST', '/api/checkout', {
      headers: authHeader('userToken'),
      body: { total_amount: 100000, shipping_address: 'Order E Address' },
      tests: [
        'const j = pm.response.json();',
        'if (j.orderId || j.id) pm.collectionVariables.set("orderEId", String(j.orderId || j.id));',
      ],
    }),
  ],
};

// ---------------------------------------------------------------------------
// Folder 03: API 3 — PUT /api/admin/orders/:id/status (Pool C, FR-18 & FR-10)
// ---------------------------------------------------------------------------
const api3Folder = {
  name: '03_API3_PUT_Admin_Order_Status_FR18_FR10',
  item: [
    // Security first (SEC-02, SEC-03)
    reqItem('ORD-26 & ORD-37: Security (SEC-02) - Missing Authorization Header', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-26 (SEC-02): Missing JWT returns 401", () => pm.response.to.have.status(401));'],
    }),
    reqItem('ORD-27: Security (SEC-02) - Invalid JWT Token', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: [{ key: 'Authorization', value: 'Bearer fake.token.here' }],
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-27: Invalid JWT returns 401/403", () => pm.expect(pm.response.code).to.be.oneOf([401, 403]));'],
    }),
    reqItem('ORD-28: Security (SEC-03 Role Escalation) - Normal User Calls Admin Status Update', 'PUT', '/api/admin/orders/{{orderCId}}/status', {
      headers: authHeader('userToken'),
      body: { status: 'confirmed' },
      tests: [
        'pm.test("ORD-28 (SEC-03, FR-12): Normal user MUST be forbidden (403) from Admin API", () => {',
        '  pm.response.to.have.status(403);',
        '});',
      ],
    }),
    reqItem('ORD-H04: Security (SEC-03) - Normal User Calls GET /api/admin/orders', 'GET', '/api/admin/orders', {
      headers: authHeader('userToken'),
      tests: [
        'pm.test("ORD-H04 (SEC-03): Normal user MUST be forbidden (403) from listing all admin orders", () => {',
        '  pm.response.to.have.status(403);',
        '});',
      ],
    }),
    reqItem('ORD-H06: Security - Tampered User JWT Claiming role=admin', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: [{ key: 'Authorization', value: 'Bearer {{tamperedToken}}' }],
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-H06: Tampered admin JWT rejected (401/403)", () => pm.expect(pm.response.code).to.be.oneOf([401, 403]));'],
    }),
    // Domain tests
    reqItem('ORD-02 & ORD-39: Domain - Non-Existent Order ID (999999)', 'PUT', '/api/admin/orders/999999/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-02: Non-existent order returns 404", () => pm.response.to.have.status(404));'],
    }),
    reqItem('ORD-03: Domain - Order ID = 0', 'PUT', '/api/admin/orders/0/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-03: ID=0 returns 400/404", () => pm.expect(pm.response.code).to.be.oneOf([400, 404]));'],
    }),
    reqItem('ORD-04: Domain - Negative Order ID (-1)', 'PUT', '/api/admin/orders/-1/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-04: ID=-1 returns 400/404", () => pm.expect(pm.response.code).to.be.oneOf([400, 404]));'],
    }),
    reqItem('ORD-05: Domain - Non-Numeric Order ID (abc)', 'PUT', '/api/admin/orders/abc/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-05: Non-numeric ID returns 400/404 (not 500)", () => pm.expect(pm.response.code).to.be.oneOf([400, 404]));'],
    }),
    reqItem('ORD-06: Domain - Invalid Status Enum (completed)', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'completed' },
      tests: ['pm.test("ORD-06: Invalid enum returns 400", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-07: Domain - Empty Status String', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: '' },
      tests: ['pm.test("ORD-07: Empty status returns 400", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-08: Domain - Missing Status Field {}', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: {},
      tests: ['pm.test("ORD-08: Missing status returns 400", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-09: Domain - Uppercase Status (CONFIRMED)', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'CONFIRMED' },
      tests: ['pm.test("ORD-09: Uppercase status returns 400", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-10: Domain - Null Status', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: null },
      tests: ['pm.test("ORD-10: Null status returns 400", () => pm.response.to.have.status(400));'],
    }),
    // SQLi & XSS
    reqItem('ORD-30: Security (SEC-05) - SQLi in Path :id', 'PUT', '/api/admin/orders/1%20OR%201=1/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-30 (SEC-05): SQLi in :id blocked (400/404)", () => pm.expect(pm.response.code).to.be.oneOf([400, 404]));'],
    }),
    reqItem('ORD-31: Security (SEC-05) - SQLi in Status Body', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: "confirmed'; DROP TABLE orders; --" },
      tests: ['pm.test("ORD-31 (SEC-05): SQLi in status blocked (400)", () => pm.response.to.have.status(400));'],
    }),
    // State Machine Valid Chain on Order A: pending -> confirmed -> shipping -> delivered
    reqItem('ORD-11 & ORD-35: State (Valid) - Order A: pending -> confirmed', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: [
        'pm.test("ORD-11: pending -> confirmed succeeds (200)", () => pm.response.to.have.status(200));',
        'pm.test("ORD-35 & ORD-40: JSON schema & Content-Type", () => {',
        '  pm.expect(pm.response.headers.get("Content-Type")).to.include("application/json");',
        '  pm.expect(pm.response.json()).to.have.property("message");',
        '});',
      ],
    }),
    reqItem('ORD-12: State (Valid) - Order A: confirmed -> shipping', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'shipping' },
      tests: ['pm.test("ORD-12: confirmed -> shipping succeeds (200)", () => pm.response.to.have.status(200));'],
    }),
    reqItem('ORD-13: State (Valid) - Order A: shipping -> delivered', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'delivered' },
      tests: ['pm.test("ORD-13: shipping -> delivered succeeds (200)", () => pm.response.to.have.status(200));'],
    }),
    // Final State Violations on Order A (delivered)
    reqItem('ORD-22 & ORD-38: State (Invalid Final State) - Order A: delivered -> pending', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'pending' },
      tests: ['pm.test("ORD-22 (FR-10): delivered -> pending MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-23: State (Invalid Final State) - Order A: delivered -> canceled', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'canceled' },
      tests: ['pm.test("ORD-23 (FR-10): delivered -> canceled MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-H03a: State (Invalid Final State) - Order A: delivered -> shipping', 'PUT', '/api/admin/orders/{{orderAId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'shipping' },
      tests: ['pm.test("ORD-H03a (FR-10): delivered -> shipping MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    // Order B: pending -> canceled -> invalid exits from canceled
    reqItem('ORD-14: State (Valid) - Order B: pending -> canceled', 'PUT', '/api/admin/orders/{{orderBId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'canceled' },
      tests: ['pm.test("ORD-14: pending -> canceled succeeds (200)", () => pm.response.to.have.status(200));'],
    }),
    reqItem('ORD-24: State (Invalid Final State) - Order B: canceled -> confirmed', 'PUT', '/api/admin/orders/{{orderBId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-24 (FR-10): canceled -> confirmed MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-H03b: State (Invalid Final State) - Order B: canceled -> delivered', 'PUT', '/api/admin/orders/{{orderBId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'delivered' },
      tests: ['pm.test("ORD-H03b (FR-10): canceled -> delivered MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    // Order D: Invalid skips from pending
    reqItem('ORD-16: State (Invalid Skip) - Order D: pending -> shipping', 'PUT', '/api/admin/orders/{{orderDId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'shipping' },
      tests: ['pm.test("ORD-16 (FR-10): pending -> shipping skip MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-17: State (Invalid Skip) - Order D: pending -> delivered', 'PUT', '/api/admin/orders/{{orderDId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'delivered' },
      tests: ['pm.test("ORD-17 (FR-10): pending -> delivered skip MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    // Order E: confirmed -> pending (backward), shipping -> confirmed (backward), user cancel during shipping (ORD-H05)
    reqItem('ORD-E-PREP1: Move Order E pending -> confirmed', 'PUT', '/api/admin/orders/{{orderEId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: ['pm.test("Order E confirmed", () => pm.response.to.have.status(200));'],
    }),
    reqItem('ORD-19: State (Invalid Backward) - Order E: confirmed -> pending', 'PUT', '/api/admin/orders/{{orderEId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'pending' },
      tests: ['pm.test("ORD-19 (FR-10): confirmed -> pending MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-E-PREP2: Move Order E confirmed -> shipping', 'PUT', '/api/admin/orders/{{orderEId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'shipping' },
      tests: ['pm.test("Order E shipping", () => pm.response.to.have.status(200));'],
    }),
    reqItem('ORD-20: State (Invalid Backward) - Order E: shipping -> confirmed', 'PUT', '/api/admin/orders/{{orderEId}}/status', {
      headers: authHeader('adminToken'),
      body: { status: 'confirmed' },
      tests: ['pm.test("ORD-20 (FR-10): shipping -> confirmed MUST fail (400)", () => pm.response.to.have.status(400));'],
    }),
    reqItem('ORD-H05: State (FR-10) - User Tries to Cancel Order While Shipping', 'PUT', '/api/orders/{{orderEId}}/cancel', {
      headers: authHeader('userToken'),
      tests: ['pm.test("ORD-H05 (FR-10): User MUST NOT cancel shipping order (400/403)", () => pm.expect(pm.response.code).to.be.oneOf([400, 403]));'],
    }),
  ],
};

const mainCollection = {
  info: {
    _postman_id: 'hw06-eshop-23120346-main',
    name: 'HW06 - EShop API Testing (23120346)',
    description: 'Full automated API test suite for HW06 covering API 1 (POST /api/login), API 2 (POST /api/checkout), and API 3 (PUT /api/admin/orders/:id/status). Automatically injects X-Student-Id: 23120346.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [
    { key: 'studentId', value: '23120346' },
  ],
  event: [
    { listen: 'prerequest', script: { type: 'text/javascript', exec: collectionPreRequest } },
    { listen: 'test', script: { type: 'text/javascript', exec: collectionTest } },
  ],
  item: [setupFolder, api1Folder, api2Folder, api3Folder],
};

const dataDrivenCollection = {
  info: {
    _postman_id: 'hw06-eshop-23120346-datadriven',
    name: 'HW06 - EShop Data-Driven Login Suite (23120346)',
    description: 'Data-driven Postman collection executed with postman/data/login_domain_data.json.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [
    { key: 'studentId', value: '23120346' },
  ],
  event: [
    { listen: 'prerequest', script: { type: 'text/javascript', exec: collectionPreRequest } },
    { listen: 'test', script: { type: 'text/javascript', exec: collectionTest } },
  ],
  item: [
    reqItem('DD-Login: {{caseId}} - {{description}}', 'POST', '/api/login', {
      body: { email: '{{email}}', password: '{{password}}' },
      tests: [
        'const expected = Number(pm.iterationData.get("expectedStatus"));',
        'const cid = pm.iterationData.get("caseId");',
        'pm.test(`[${cid}] Status matches expected (${expected}) or strict 4xx`, function () {',
        '  if (expected === 200) {',
        '    pm.response.to.have.status(200);',
        '  } else {',
        '    pm.expect(pm.response.code).to.be.oneOf([400, 401]);',
        '  }',
        '});',
      ],
    }),
  ],
};

const outMain = path.join(__dirname, '..', 'postman', 'eshop_hw06.postman_collection.json');
const outDD = path.join(__dirname, '..', 'postman', 'eshop_hw06_datadriven.postman_collection.json');

fs.writeFileSync(outMain, JSON.stringify(mainCollection, null, 2), 'utf8');
fs.writeFileSync(outDD, JSON.stringify(dataDrivenCollection, null, 2), 'utf8');
console.log('Generated:', outMain);
console.log('Generated:', outDD);
