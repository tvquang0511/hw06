# API 2 — `POST /api/checkout` (Pool B, FR-08): AI-Generated Raw Test Cases

- **Endpoint:** `POST /api/checkout`
- **Spec Reference:** `api_specification.md` (§4.1–§4.3), `README.md` (FR-07, FR-08, SEC-02, SEC-04, SEC-05)
- **Generation Strategy:** 4 bước độc lập (Domain Partitions → State Transitions → Security → Schema Validation)
- **Tổng số test case AI sinh:** **38** (`CHK-01` → `CHK-38`)

---

## Phần 1: Domain Partitions (ECP & BVA) — 14 Test Cases

| TC ID | Category | Test Case Title | Request Body / Input (with valid JWT & non-empty cart) | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| CHK-01 | Domain | Valid checkout with matching cart total & address | `{"total_amount": 200000, "shipping_address": "123 Le Loi, Q1, TP.HCM"}` | `200 OK` (or `201 Created`), order created |
| CHK-02 | Domain | `shipping_address` is empty string `""` | `{"total_amount": 200000, "shipping_address": ""}` | `400 Bad Request`, address required |
| CHK-03 | Domain | `shipping_address` is whitespace only `"   "` | `{"total_amount": 200000, "shipping_address": "   "}` | `400 Bad Request` |
| CHK-04 | Domain | Missing `shipping_address` field | `{"total_amount": 200000}` | `400 Bad Request` |
| CHK-05 | Domain | Missing `total_amount` field | `{"shipping_address": "123 Le Loi, Q1"}` | `200 OK` (backend computes total from cart per FR-08) or `400` |
| CHK-06 | Domain | Empty JSON body `{}` | `{}` | `400 Bad Request` |
| CHK-07 | Domain | `total_amount` is `0` | `{"total_amount": 0, "shipping_address": "123 Le Loi"}` | Rejected `400` OR backend ignores client `total_amount` and uses cart total |
| CHK-08 | Domain | `total_amount` is negative (`-50000`) | `{"total_amount": -50000, "shipping_address": "123 Le Loi"}` | `400 Bad Request` (or backend recalculates positive cart total) |
| CHK-09 | Domain | `total_amount` is non-numeric string (`"abc"`) | `{"total_amount": "abc", "shipping_address": "123 Le Loi"}` | `400 Bad Request` (not `500`) |
| CHK-10 | Domain | `total_amount` is floating point (`199999.99`) | `{"total_amount": 199999.99, "shipping_address": "123 Le Loi"}` | Backend uses server-calculated cart total |
| CHK-11 | Domain | Very long `shipping_address` (500 characters) | `{"total_amount": 200000, "shipping_address": "A"*500}` | `400 Bad Request` or accepted cleanly without `500` |
| CHK-12 | Domain | Vietnamese Unicode characters in `shipping_address` | `{"total_amount": 200000, "shipping_address": "227 Nguyễn Văn Cừ, Q.5, TP.HCM"}` | `200 OK`, address preserved accurately in UTF-8 |
| CHK-13 | Domain | `shipping_address` is non-string (`12345` or `null`) | `{"total_amount": 200000, "shipping_address": null}` | `400 Bad Request` |
| CHK-14 | Domain | Very large `total_amount` (`999999999999`) | `{"total_amount": 999999999999, "shipping_address": "123 Le Loi"}` | Backend uses actual cart total, NOT `999999999999` |

---

## Phần 2: State Transitions (Cart → Order Lifecycle — FR-07, FR-08, FR-10) — 7 Test Cases

| TC ID | Category | Test Case Title | Precondition & Steps | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| CHK-15 | State | Checkout with EMPTY cart | Ensure cart is empty, call `POST /api/checkout` | `400 Bad Request`, cannot checkout empty cart |
| CHK-16 | State | Cart cleared after successful checkout | Add item to cart → `POST /api/checkout` → `GET /api/cart` | Checkout `200 OK`; subsequent `GET /api/cart` returns empty array `[]` (FR-08) |
| CHK-17 | State | Newly created order starts in `pending` state | `POST /api/checkout` → `GET /api/orders/:id` | Order `status === "pending"` (FR-10) |
| CHK-18 | State | Newly created order appears in user's order history | `POST /api/checkout` → `GET /api/orders/my-orders` | Returned order list contains the new order ID |
| CHK-19 | State | Double checkout (replay immediately after cart cleared) | Complete checkout once, immediately resend identical `POST /api/checkout` | 2nd call fails with `400 Bad Request` (cart is now empty) |
| CHK-20 | State | Checkout with multiple distinct items in cart | Add 2 different products to cart → `POST /api/checkout` | `200 OK`, order total equals sum of (`price * quantity`) of both items |
| CHK-21 | State | Add new item after checkout and checkout again | Complete 1st checkout → add new product → 2nd `POST /api/checkout` | 2nd order created with new ID and only the new item's total |

---

## Phần 3: Security (`SEC-02`, `SEC-04`, `SEC-05`, FR-08 Price Tampering) — 11 Test Cases

| TC ID | Category | Test Case Title | Attack Vector / Input | Expected Result (AI) |
| :--- | :--- | :--- | :--- | :--- |
| CHK-22 | Security | Checkout without `Authorization` header (`SEC-02`) | Omit `Authorization` header | `401 Unauthorized` |
| CHK-23 | Security | Checkout with invalid/malformed JWT token (`SEC-02`) | `Authorization: Bearer invalid.jwt.token` | `401`/`403 Unauthorized` |
| CHK-24 | Security | Checkout with missing `Bearer ` prefix | `Authorization: <valid_token>` | `401`/`403 Unauthorized` |
| CHK-25 | Security | **Client-side Price Tampering (FR-08):** send `total_amount: 1` for 200,000₫ cart | Cart has 200,000₫; send `{"total_amount": 1, "shipping_address": "123 Le Loi"}` | Order's saved `total_amount` MUST be `200000` (server-recalculated), NOT `1`! |
| CHK-26 | Security | **Client-side Price Tampering:** send `total_amount: 0` | Cart has 200,000₫; send `{"total_amount": 0, ...}` | Order's saved `total_amount` MUST be `200000` or rejected `400`, NEVER saved as `0`! |
| CHK-27 | Security | **Client-side Price Tampering:** send negative `total_amount: -100000` | Cart has 200,000₫; send `{"total_amount": -100000, ...}` | Rejected `400` or server recalculates `200000`, NEVER negative! |
| CHK-28 | Security | Stored XSS payload in `shipping_address` (`SEC-04`) | `{"total_amount": 200000, "shipping_address": "<script>alert('xss')</script>"}` | Sanitized/escaped or rejected `400` (never rendered raw in admin UI) |
| CHK-29 | Security | SQL Injection in `shipping_address` (`SEC-05`) | `{"total_amount": 200000, "shipping_address": "123'; DROP TABLE orders; --"}` | Handled via parameterized query; `orders` table remains intact |
| CHK-30 | Security | Mass assignment: inject `status: "delivered"` in checkout body | `{"total_amount": 200000, "shipping_address": "123 Le Loi", "status": "delivered"}` | Created order `status` MUST still be `"pending"`, not `"delivered"` |
| CHK-31 | Security | IDOR / Spoofing `user_id` of another user in body | Logged in as `test@eshop.com`, send `{"user_id": 1, "total_amount": 200000, "shipping_address": "123 Le Loi"}` | Order belongs to authenticated user (`test@eshop.com`), NOT `user_id: 1` |
| CHK-32 | Security | Malformed JSON body with valid JWT | Raw body `{"total_amount": 200000,` | `400 Bad Request`, no stack trace |

---

## Phần 4: Schema Validation — 6 Test Cases

| TC ID | Category | Test Case Title | Input | Expected Schema (AI) |
| :--- | :--- | :--- | :--- | :--- |
| CHK-33 | Schema | Success response top-level JSON schema | Valid checkout | Object containing `message` (string) and `orderId` (or `id`, integer) |
| CHK-34 | Schema | Created order detail schema (`GET /api/orders/:id`) | Fetch created order | `id` (int), `user_id` (int), `total_amount` (number > 0), `shipping_address` (string), `status` (`"pending"`), `created_at` (string) |
| CHK-35 | Schema | Error 401 response schema (unauthenticated) | No token | Object with `error`/`message` (string), no `orderId` |
| CHK-36 | Schema | Error 400 response schema (invalid input) | Empty address / empty cart | Object with `error`/`message` (string), no `orderId` |
| CHK-37 | Schema | Response `Content-Type` header | Valid & invalid checkout | `Content-Type` includes `application/json` |
| CHK-38 | Schema | Order `total_amount` data type in persisted order | Fetch created order | `typeof order.total_amount === "number"` (not string) |
