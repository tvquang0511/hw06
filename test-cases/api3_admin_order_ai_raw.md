# API 3 — `PUT /api/admin/orders/:id/status` (Pool C, FR-18 & FR-10): AI-Generated Raw Test Cases

- **Endpoint:** `PUT /api/admin/orders/:id/status`
- **Spec Reference:** `api_specification.md` (§6.2), `README.md` (FR-10, FR-12, FR-18, SEC-02, SEC-03, SEC-05)
- **Generation Strategy:** 4 bước độc lập (Domain Partitions → State Transitions → Security → Schema Validation)
- **Tổng số test case AI sinh:** **40** (`ORD-01` → `ORD-40`)

---

## Phần 1: Domain Partitions (ECP & BVA) — 10 Test Cases

| TC ID | Category | Test Case Title | Path `:id` & Body (with Admin JWT) | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| ORD-01 | Domain | Valid `:id` and valid `status: "confirmed"` (from `pending`) | `:id` = valid pending order, `{"status": "confirmed"}` | `200 OK`, status updated to `confirmed` |
| ORD-02 | Domain | Non-existent order ID (`999999`) | `:id` = `999999`, `{"status": "confirmed"}` | `404 Not Found` |
| ORD-03 | Domain | Order ID is `0` | `:id` = `0`, `{"status": "confirmed"}` | `400 Bad Request` or `404 Not Found` |
| ORD-04 | Domain | Negative order ID (`-1`) | `:id` = `-1`, `{"status": "confirmed"}` | `400 Bad Request` or `404 Not Found` |
| ORD-05 | Domain | Non-numeric order ID (`abc`) | `:id` = `abc`, `{"status": "confirmed"}` | `400 Bad Request` or `404 Not Found` (not `500`) |
| ORD-06 | Domain | Invalid status enum value (`"completed"`) | `:id` = valid, `{"status": "completed"}` | `400 Bad Request`, invalid status |
| ORD-07 | Domain | Empty status string (`""`) | `:id` = valid, `{"status": ""}` | `400 Bad Request` |
| ORD-08 | Domain | Missing `status` field (`{}`) | `:id` = valid, `{}` | `400 Bad Request` |
| ORD-09 | Domain | Wrong case status (`"CONFIRMED"`) | `:id` = valid, `{"status": "CONFIRMED"}` | `400 Bad Request` (enum is lowercase) |
| ORD-10 | Domain | Non-string status (`123` or `null`) | `:id` = valid, `{"status": null}` | `400 Bad Request` |

---

## Phần 2: State Transitions (Full FR-10 Order State Machine) — 15 Test Cases

| TC ID | Category | Test Case Title | Transition Tested | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| ORD-11 | State (Valid) | Valid transition: `pending → confirmed` | `pending` → `confirmed` | `200 OK` |
| ORD-12 | State (Valid) | Valid transition: `confirmed → shipping` | `confirmed` → `shipping` | `200 OK` |
| ORD-13 | State (Valid) | Valid transition: `shipping → delivered` | `shipping` → `delivered` | `200 OK` |
| ORD-14 | State (Valid) | Valid cancel by Admin: `pending → canceled` | `pending` → `canceled` | `200 OK` |
| ORD-15 | State (Valid) | Valid cancel by Admin: `confirmed → canceled` | `confirmed` → `canceled` | `200 OK` |
| ORD-16 | State (Invalid) | Skip state: `pending → shipping` | `pending` → `shipping` | `400 Bad Request`, invalid state transition |
| ORD-17 | State (Invalid) | Skip state: `pending → delivered` | `pending` → `delivered` | `400 Bad Request`, invalid state transition |
| ORD-18 | State (Invalid) | Skip state: `confirmed → delivered` | `confirmed` → `delivered` | `400 Bad Request`, invalid state transition |
| ORD-19 | State (Invalid) | Backward transition: `confirmed → pending` | `confirmed` → `pending` | `400 Bad Request`, cannot revert status |
| ORD-20 | State (Invalid) | Backward transition: `shipping → confirmed` | `shipping` → `confirmed` | `400 Bad Request`, cannot revert status |
| ORD-21 | State (Invalid) | Backward transition: `shipping → pending` | `shipping` → `pending` | `400 Bad Request` |
| ORD-22 | State (Invalid) | Final state violation: `delivered → pending` | `delivered` → `pending` | `400 Bad Request` (`delivered` is final state per FR-10) |
| ORD-23 | State (Invalid) | Final state violation: `delivered → canceled` | `delivered` → `canceled` | `400 Bad Request` (`delivered` is final state per FR-10) |
| ORD-24 | State (Invalid) | Final state violation: `canceled → confirmed` | `canceled` → `confirmed` | `400 Bad Request` (`canceled` is final state per FR-10) |
| ORD-25 | State (Invalid) | Final state violation: `canceled → pending` | `canceled` → `pending` | `400 Bad Request` (`canceled` is final state per FR-10) |

---

## Phần 3: Security (`SEC-02`, `SEC-03`, `SEC-05`, FR-12) — 9 Test Cases

| TC ID | Category | Test Case Title | Attack Vector / Input | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| ORD-26 | Security | Missing `Authorization` header (`SEC-02`) | No token | `401 Unauthorized` |
| ORD-27 | Security | Invalid / expired JWT token (`SEC-02`) | `Authorization: Bearer fake.token.here` | `401`/`403 Unauthorized` |
| ORD-28 | Security | **Role Escalation (`SEC-03`, FR-12):** Normal `user` token calls Admin endpoint | Use JWT of `test@eshop.com` (`role: "user"`), body `{"status": "confirmed"}` | `403 Forbidden` (MUST check `role === "admin"`, not just token validity!) |
| ORD-29 | Security | Normal `user` tries to mark own order as `delivered` | Use JWT of `test@eshop.com` on own order ID | `403 Forbidden` (`SEC-03`) |
| ORD-30 | Security | SQL Injection in path `:id` (`1 OR 1=1`) | `PUT /api/admin/orders/1%20OR%201=1/status` | `400`/`404`, must NOT update all orders (`SEC-05`) |
| ORD-31 | Security | SQL Injection in `status` body | `{"status": "confirmed'; DROP TABLE orders; --"}` | `400 Bad Request`, parameterized query protects DB (`SEC-05`) |
| ORD-32 | Security | XSS payload in `status` body | `{"status": "<script>alert(1)</script>"}` | `400 Bad Request`, invalid enum |
| ORD-33 | Security | Extra fields injection (`total_amount: 0`, `user_id: 1`) | `{"status": "confirmed", "total_amount": 0}` | `200 OK`, only `status` changes; `total_amount` unchanged |
| ORD-34 | Security | Malformed JSON body with Admin JWT | Raw body `{"status": "confirmed",` | `400 Bad Request`, no stack trace |

---

## Phần 4: Schema Validation — 6 Test Cases

| TC ID | Category | Test Case Title | Input | Expected Schema (AI) |
| :--- | :--- | :--- | :--- | :--- |
| ORD-35 | Schema | Success 200 response JSON schema | Valid `pending → confirmed` | Object with `message` (string) and updated order/status info |
| ORD-36 | Schema | Persisted status verified via `GET /api/admin/orders` | Fetch order after update | `order.status === "confirmed"` (string matching enum) |
| ORD-37 | Schema | Error 401/403 response schema | Unauthenticated or User token | Object with `error`/`message` (string) |
| ORD-38 | Schema | Error 400 response schema (invalid transition) | `delivered → pending` | Object with `error`/`message` (string) |
| ORD-39 | Schema | Error 404 response schema (non-existent ID) | `:id = 999999` | Object with `error`/`message` (string) |
| ORD-40 | Schema | Response `Content-Type` header | Valid & invalid requests | `Content-Type` includes `application/json` |
