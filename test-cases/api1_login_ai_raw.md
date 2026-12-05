# API 1 — `POST /api/login` (Pool A, FR-02): AI-Generated Raw Test Cases

- **Endpoint:** `POST /api/login`
- **Spec Reference:** `api_specification.md` (§1.2), `README.md` (FR-02, SEC-01, SEC-02, SEC-05)
- **Generation Strategy:** 4 bước độc lập (Domain Partitions → State Transitions → Security → Schema Validation)
- **Tổng số test case AI sinh:** **38** (`LOG-01` → `LOG-38`)

---

## Phần 1: Domain Partitions (ECP & BVA) — 14 Test Cases

| TC ID | Category | Test Case Title | Request Body / Input | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| LOG-01 | Domain | Valid user credentials (happy path) | `{"email": "test@eshop.com", "password": "Test1234!"}` | `200 OK`, returns `token` and `user` object |
| LOG-02 | Domain | Valid admin credentials | `{"email": "admin@eshop.com", "password": "Admin123!"}` | `200 OK`, returns `token` and `user.role === "admin"` |
| LOG-03 | Domain | Empty email string | `{"email": "", "password": "Test1234!"}` | `400 Bad Request`, validation error message |
| LOG-04 | Domain | Empty password string | `{"email": "test@eshop.com", "password": ""}` | `400 Bad Request`, validation error message |
| LOG-05 | Domain | Both email and password empty | `{"email": "", "password": ""}` | `400 Bad Request`, validation error message |
| LOG-06 | Domain | Missing `email` field | `{"password": "Test1234!"}` | `400 Bad Request`, missing required field error |
| LOG-07 | Domain | Missing `password` field | `{"email": "test@eshop.com"}` | `400 Bad Request`, missing required field error |
| LOG-08 | Domain | Empty JSON body `{}` | `{}` | `400 Bad Request` |
| LOG-09 | Domain | Invalid email format (missing `@`) | `{"email": "testeshop.com", "password": "Test1234!"}` | `400 Bad Request`, invalid email format |
| LOG-10 | Domain | Invalid email format (missing domain) | `{"email": "test@", "password": "Test1234!"}` | `400 Bad Request`, invalid email format |
| LOG-11 | Domain | Email with leading/trailing whitespace | `{"email": "  test@eshop.com  ", "password": "Test1234!"}` | `401 Unauthorized` or trimmed `200 OK` |
| LOG-12 | Domain | Case sensitivity in email (`TEST@ESHOP.COM`) | `{"email": "TEST@ESHOP.COM", "password": "Test1234!"}` | `200 OK` (emails should be case-insensitive) |
| LOG-13 | Domain | Very long email (> 255 characters) | `{"email": "a"*250 + "@eshop.com", "password": "Test1234!"}` | `400 Bad Request` or `401 Unauthorized` |
| LOG-14 | Domain | Non-string data types (`email: 12345`, `password: true`) | `{"email": 12345, "password": true}` | `400 Bad Request` (not `500`) |

---

## Phần 2: State Transitions (Account Lockout — FR-02) — 8 Test Cases

| TC ID | Category | Test Case Title | Precondition & Steps | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| LOG-15 | State | Active → Failed 1 (`failed_attempts = 1`) | Fresh user, send wrong password once | `401 Unauthorized`, account still unlocked |
| LOG-16 | State | Failed 1 → Failed 2 (`failed_attempts = 2`) | After 1 failed attempt, send wrong password 2nd time | `401 Unauthorized`, account still unlocked |
| LOG-17 | State | Failed 2 → Locked (`failed_attempts = 3`) | After 2 failed attempts, send wrong password 3rd time | `423 Locked` (or `403`), account locked for 30s |
| LOG-18 | State | Login with CORRECT password while account is Locked | Immediately after LOG-17 (within 30s), send valid password | `423 Locked` (or `403`), login denied despite correct password |
| LOG-19 | State | Login with WRONG password while account is Locked | Immediately after LOG-17 (within 30s), send wrong password | `423 Locked` (or `403`), remains locked |
| LOG-20 | State | Reset counter on valid login after 2 failed attempts | Fail twice, then login with correct password | `200 OK`, `failed_attempts` reset to 0 |
| LOG-21 | State | Post-reset lockout still requires 3 consecutive failures | After LOG-20, fail once with wrong password | `401 Unauthorized`, NOT locked on 1st failure |
| LOG-22 | State | Locked → Active after 30-second cooldown | Wait 31s after LOG-17, then login with correct password | `200 OK`, account automatically unlocked |

---

## Phần 3: Security (`SEC-01`, `SEC-02`, `SEC-05`) — 10 Test Cases

| TC ID | Category | Test Case Title | Payload / Attack Vector | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| LOG-23 | Security | SQL Injection in `email` (`' OR '1'='1' --`) | `{"email": "' OR '1'='1' --", "password": "any"}` | `401 Unauthorized` (or `400`), must NOT log in (SEC-05) |
| LOG-24 | Security | SQL Injection targeting admin (`admin@eshop.com' --`) | `{"email": "admin@eshop.com' --", "password": "wrong"}` | `401 Unauthorized`, must NOT bypass password check (SEC-05) |
| LOG-25 | Security | SQL Injection in `password` (`' OR '1'='1`) | `{"email": "test@eshop.com", "password": "' OR '1'='1"}` | `401 Unauthorized` (SEC-05) |
| LOG-26 | Security | SQL Injection UNION payload | `{"email": "' UNION SELECT 1,2,3 --", "password": "x"}` | `401 Unauthorized`, no DB error leaked (SEC-05) |
| LOG-27 | Security | No plaintext password / hash in login response | Valid login `test@eshop.com` | `200 OK`, `response.user` does NOT contain `password` field (SEC-01) |
| LOG-28 | Security | Generic error message prevents user enumeration | Compare error message of non-existent email vs wrong password | Both return `401` with identical generic message (FR-02) |
| LOG-29 | Security | Wrong password for non-existent user | `{"email": "nobody@eshop.com", "password": "Test1234!"}` | `401 Unauthorized`, no hint that email does not exist |
| LOG-30 | Security | XSS payload in `email` field | `{"email": "<script>alert(1)</script>@a.com", "password": "x"}` | `400`/`401`, no unescaped script reflected |
| LOG-31 | Security | Extra privileged field (`role: "admin"`) in login body | `{"email": "test@eshop.com", "password": "Test1234!", "role": "admin"}` | `200 OK`, `user.role` remains `"user"` (no privilege escalation) |
| LOG-32 | Security | Malformed JSON body | Raw body: `{"email": "test@eshop.com",` | `400 Bad Request`, no stack trace exposed |

---

## Phần 4: Schema Validation — 6 Test Cases

| TC ID | Category | Test Case Title | Input | Expected Schema (AI) |
| :--- | :--- | :--- | :--- | :--- |
| LOG-33 | Schema | Success 200 response top-level schema | Valid user login | Object with required keys: `token` (string), `user` (object) |
| LOG-34 | Schema | Success 200 `user` object schema | Valid user login | `user.id` (integer), `user.name` (string), `user.email` (string), `user.role` (enum `["user","admin"]`) |
| LOG-35 | Schema | JWT `token` format validation (3 dot-separated Base64URL parts) | Valid user login | Matches regex `/^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/` |
| LOG-36 | Schema | Error 401 response schema | Wrong password | Object with `error` or `message` (non-empty string), no `token` key |
| LOG-37 | Schema | Response `Content-Type` header | Valid & invalid login | `Content-Type` includes `application/json` |
| LOG-38 | Schema | Locked response schema (423/403) | 3rd failed login | Object with `error` or `message` (string), no `token` key |
