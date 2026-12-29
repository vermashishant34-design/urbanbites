# Urban Bites — Application Threat Model (STRIDE)

## 1. System Overview & Assets

Urban Bites is a single-restaurant MERN food ordering and delivery application with three distinct user roles (**Customer**, **Admin**, **Rider**).

### Critical Assets
1. **User Credentials & Accounts** (`users` collection: email, phone, `bcryptjs` password hashes, role).
2. **Active Sessions & JWT Signing Keys** (`sessions` collection: `refreshTokenHash`, JWT access/refresh secrets, cookie secret).
3. **Order & Financial Integrity** (`orders` collection: server-calculated pricing, COD/Razorpay payment status, Razorpay payment IDs/signatures).
4. **Menu Catalog & Uploaded Media** (`fooditems`, `categories`, `backend/uploads/menu/`).
5. **Real-Time Event Streams** (Socket.IO rooms: `admin:orders`, `rider:<id>`, `order:<id>`, `user:<id>`).

---

## 2. Trust Boundaries

1. **Browser / Mobile PWA ↔ Reverse Proxy / Express API**: Untrusted client input; crosses origin, cookie, and JSON/multipart boundaries.
2. **Role Panel Boundaries (Customer ↔ Admin ↔ Rider)**: Strict role isolation enforced on every HTTP route and Socket.IO handshake.
3. **Express Backend ↔ MongoDB**: Internal network boundary; MongoDB must never be exposed on public interfaces.
4. **Express Backend ↔ Razorpay Payment Gateway**: External third-party payment boundary verified via HMAC-SHA256 signatures.

---

## 3. Role Privilege Matrix

| Role | Allowed Capabilities | Explicitly Denied |
| --- | --- | --- |
| **Customer** (`customer`) | Browse menu, manage own cart/addresses, place/view/track own orders, verify own Razorpay payment | Admin dashboard/menu/rider APIs, Rider delivery APIs, other customers' orders/addresses |
| **Admin** (`admin`) | View dashboard stats, manage all orders, assign available riders, manage menu/categories, create rider accounts | Customer cart/checkout/address APIs, Rider delivery endpoints, public signup escalation |
| **Rider** (`rider`) | View own assigned orders & history, step own assigned orders through `accept` → `pickup` → `out-for-delivery` → `deliver` | Admin APIs, Customer cart/order APIs, viewing or mutating another rider's orders |

---

## 4. STRIDE Threat Analysis

| # | Category | Threat Description | Affected Component | Potential Impact | Severity | Existing Mitigation (Verified in Code) | Recommended Mitigation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Spoofing** | Cross-role session hijacking or cookie reuse across Customer, Admin, and Rider tabs | `auth.middleware.js`, `auth.controller.js` | Privilege escalation between panels | **Critical** | Separate `HttpOnly` cookies (`ub_customer_*`, `ub_admin_*`, `ub_rider_*`), `requireAuthForRole(role)` checks JWT `role`, `typ`, `sid` against active MongoDB `Session` and `user.role`; legacy shared cookies are rejected | Keep `NODE_ENV=production` with HTTPS so `Secure` cookie flag is active |
| 2 | **Spoofing** | Refresh token theft & replay | `auth.controller.js`, `session.model.js` | Persistent unauthorized session access | **High** | Refresh tokens are SHA-256 hashed in MongoDB (`refreshTokenHash`), rotated on every `/refresh` call, and reuse of a stale token immediately revokes the session (`revokedAt`) | Add optional IP/User-Agent anomaly alerting for Admin sessions |
| 3 | **Elevation of Privilege** | Public signup role tampering (`role: "admin"` or `"rider"`) | `auth.controller.js`, `auth.validators.js`, `seedAdmin.js` | Unauthorized admin or rider account creation | **Critical** | `signup` controller hardcodes `role: ROLES.CUSTOMER`; `seedAdmin.js` enforces one-time admin creation (`User.exists({ role: ROLES.ADMIN })`) and blocks escalating existing emails | Audit `seedAdmin.js` execution logs in deployment runbooks |
| 4 | **Tampering** | Order price, discount, or item availability manipulation from client | `cart.controller.js`, `order.controller.js`, `pricing.js` | Financial loss / ordering out-of-stock items for ₹1 | **Critical** | Cart and Order controllers look up `getAuthoritativeDishById()` from MongoDB, reject `isActive === false` or `isAvailable === false`, and compute subtotal/tax/delivery fee on the server | Move coupon code validation from Cart UI state to a server-side `Coupon` model before enabling live promotional discounts |
| 5 | **Tampering** | Razorpay payment spoofing (marking an order `paid` without real payment) | `order.controller.js`, `admin.controller.js` | Free orders marked as paid | **Critical** | `verifyRazorpayPayment` verifies HMAC-SHA256 signature using `crypto.timingSafeEqual` and `RAZORPAY_KEY_SECRET`; `admin.controller.js` & `rider.controller.js` block advancing unpaid Razorpay orders | Implement a signed Razorpay webhook handler (`/api/v1/orders/webhook`) for asynchronous payment reconciliation |
| 6 | **Broken Access Control / IDOR** | Customer or Rider accessing/modifying another user's order | `order.controller.js`, `rider.controller.js` | Leakage of customer PII/addresses or unauthorized order delivery updates | **High** | `getOrderById` filters `{ _id, user: req.user._id }`; `rider.controller.js` verifies `order.assignedRider === req.user._id` (`403` otherwise); `mongoose.isValidObjectId` validated | Continue enforcing ownership filters on all future endpoints |
| 7 | **Tampering / Race Condition** | Concurrent assignment of two active orders to one Rider; invalid status skips | `admin.controller.js`, `order.model.js`, `orderTransitions.js` | Double-booked rider or skipped workflow states (`pending` → `delivered`) | **High** | Partial unique index on `Order.assignedRider` for active delivery statuses + atomic `findOneAndUpdate`; `isValidOrderTransition()` enforces valid state transitions; unassigned orders blocked from `out_for_delivery` | Monitor MongoDB `11000` conflict logs for operational contention |
| 8 | **CSRF** | Cross-Site Request Forgery on cookie-authenticated endpoints | `app.js`, `auth.middleware.js`, `auth.controller.js` | State-changing actions triggered from malicious third-party sites | **High** | `SameSite=Lax` cookies, strict `CORS_ORIGIN` callback, and `verifySameOrigin` middleware checking `Origin` header on `POST`/`PUT`/`PATCH`/`DELETE` | Add explicit CSRF double-submit or custom header check if `SameSite=None` is ever required cross-site |
| 9 | **XSS / Injection** | Stored/reflected XSS or NoSQL query injection | `app.js`, `validate.js`, controllers | Session/UI compromise or MongoDB operator injection | **High** | React auto-escapes JSX, `helmet` sets security headers, Zod schemas strip/validate input types, regex inputs are escaped (`escapeRegex`) | Add `express-mongo-sanitize` or strict Zod object schemas on all query params; configure a strict Content-Security-Policy (CSP) in Helmet/Nginx |
| 10 | **Information Disclosure** | Unauthorized Socket.IO room subscription or private API caching in PWA | `socket/index.js`, `frontend/public/sw.js` | Real-time order PII leakage or stale private data in browser cache | **High** | Socket.IO authenticates per role cookie, restricts `admin:orders` / `rider:<id>` / owned `order:<id>`; `sw.js` never intercepts `/api/*`, `/socket.io`, `/admin`, `/rider`, or non-`GET` requests | Ensure HTTPS/WSS in production so Socket.IO cookies are encrypted in transit |
| 11 | **Tampering / Malware Upload** | Malicious file upload disguised as dish image | `menu.controller.js`, `menu.validators.js` | Stored XSS / arbitrary file execution | **Medium** | Validates MIME type (`jpeg`/`png`/`webp`), verifies binary magic bytes, caps payload at `2 MB`, writes UUID filenames to `uploads/menu/` | Serve `uploads/menu/` with `X-Content-Type-Options: nosniff` and consider S3/object storage with CDN for multi-instance scaling |
| 12 | **Denial of Service** | Brute-force login / signup or API flooding | `app.js`, `auth.routes.js` | Account lockout, credential stuffing, resource exhaustion | **Medium** | Global `/api` rate limiter (`RATE_LIMIT_MAX=300` / 15 min) + strict `authLimiter` (`40` req / 15 min) on `/signup`, `/login`, `/refresh`, `/forgot-password` | Add Redis-backed rate-limit store if scaling horizontally across multiple backend instances |
| 13 | **Information Disclosure** | Exposure of `.env`, JWT secrets, or MongoDB port | `.gitignore`, `.dockerignore`, `docker-compose.yml`, `env.js` | Full database or token compromise | **Critical** | `.env` and `.env.*` excluded in `.gitignore` and `.dockerignore`; `env.js` fails fast in production if secrets are missing; `docker-compose.yml` keeps MongoDB internal (no `27017` host port) | Use a secrets manager (AWS Secrets Manager / Vault / GitHub Secrets) in production and rotate secrets periodically |
