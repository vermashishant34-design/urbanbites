# Urban Bites — Testing & Verification Guide

This document records the testing architecture, executed automated test results, observed HTTP status codes, manual verification checklists, and remaining testing gaps for **Urban Bites** (`vermashishant34-design/urbanbites`).

---

## 1. Testing Environment & Prerequisites

- **Runtime**: Node.js `>= 20.0.0` (Docker target: `node:22-alpine`)
- **Backend Test Stack**: Vitest (`vitest` `5.1.2`), Supertest (`supertest`), `mongodb-memory-server` (`12.1.0`, backed by `/bin/mongod` system binary `9.0.9` in this environment)
- **Frontend Test Stack**: Vitest (`vitest` `5.1.2`), `@testing-library/react`, `jsdom` (`31.3.0`)
- **Linting & Build**: ESLint (`eslint .` in `backend` and `frontend`), Vite (`vite build`)
- **Container Validation**: Docker Compose (`docker compose config --quiet`)

### Prerequisites
1. Install dependencies from the repository root:
   ```bash
   npm ci
   ```
2. Backend integration tests use an isolated in-memory MongoDB instance (`MongoMemoryServer`) and never connect to production databases or use production customer data.

---

## 2. How to Run Tests & Validation

Run all commands from the repository root:

```bash
# Run backend integration tests (10 test files, 52 tests)
npm run test --workspace backend

# Run frontend component/integration tests (17 test files, 59 tests)
npm run test --workspace frontend

# Run all workspace tests (111 tests total)
npm test --workspaces --if-present

# Run ESLint across backend and frontend
npm run lint

# Build frontend production bundle
npm run build

# Validate Docker Compose configuration
docker compose config --quiet
```

---

## 3. Authentication & Authorization Test Matrix (Observed HTTP Codes)

Urban Bites uses strict role-scoped `HttpOnly` cookies (`ub_customer_*`, `ub_admin_*`, `ub_rider_*`) enforced by `requireAuthForRole(role)` and `requireRole(role)`. Cross-role cookie fallback is disabled, so requests missing the target role's cookie or presenting another role's token return `401`, while authenticated users accessing another user's resource within the same role receive `403` or `404` as designed.

| Role / Actor | Scenario | Endpoint(s) | Observed HTTP Code | Verification Type |
| --- | --- | --- | --- | --- |
| **Customer** | Unauthenticated access to protected routes | `GET /api/v1/cart`, `GET /api/v1/addresses`, `POST /api/v1/orders` | `401` | Automated (`auth-cart.test.js`, `checkout.test.js`) |
| **Customer** | Tampered / invalid Bearer token | `GET /api/v1/orders` | `401` | Automated (`security-audit.test.js`) |
| **Customer** | Access own order details | `GET /api/v1/orders/:id` | `200` | Automated (`security-audit.test.js`) |
| **Customer** | Access another customer's order | `GET /api/v1/orders/:id` | `404` | Automated (`checkout.test.js`) |
| **Customer** | Attempt to access Admin routes (cookie or Customer Bearer token) | `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/orders`, `PATCH /api/v1/admin/orders/:id/status` | `401` | Automated (`admin.test.js`, `multiRoleAuth.test.js`, `security-audit.test.js`) |
| **Customer** | Attempt to access Rider routes (cookie or Customer Bearer token) | `GET /api/v1/rider/dashboard`, `GET /api/v1/rider/orders` | `401` | Automated (`rider.test.js`, `security-audit.test.js`) |
| **Admin** | Unauthenticated access to Admin routes | `GET /api/v1/admin/dashboard` | `401` | Automated (`admin.test.js`) |
| **Admin** | Valid Admin dashboard & order management | `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/orders/:id`, `PATCH /api/v1/admin/orders/:id/status` | `200` | Automated (`admin.test.js`) |
| **Admin** | Admin rider management (list & create rider) | `GET /api/v1/admin/riders`, `POST /api/v1/admin/riders` | `200` / `201` | Automated (`rider.test.js`) |
| **Admin** | Attempt to access Customer-only routes | `GET /api/v1/cart`, `GET /api/v1/addresses`, `GET /api/v1/orders` | `401` | Automated (`multiRoleAuth.test.js`) |
| **Rider** | Unauthenticated access to Rider routes | `GET /api/v1/rider/dashboard` | `401` | Automated (`multiRoleAuth.test.js`) |
| **Rider** | Valid Rider login & dashboard | `POST /api/v1/auth/login`, `GET /api/v1/rider/dashboard` | `200` | Automated (`rider.test.js`) |
| **Rider** | Access assigned active orders | `GET /api/v1/rider/orders`, `PATCH /api/v1/rider/orders/:id/accept` | `200` | Automated (`rider.test.js`) |
| **Rider** | Attempt to act on an **unassigned** order | `PATCH /api/v1/rider/orders/:id/accept` | `403` | Automated (`security-audit.test.js`) |
| **Rider** | Attempt to modify **another rider's** order | `PATCH /api/v1/rider/orders/:id/accept` | `403` | Automated (`rider.test.js`) |
| **Rider** | Attempt to access Admin or Customer routes | `GET /api/v1/admin/dashboard`, `GET /api/v1/cart`, `GET /api/v1/orders` | `401` | Automated (`rider.test.js`, `multiRoleAuth.test.js`) |
| **All Roles** | Legacy single-role cookie rejected | `GET /api/v1/auth/me?role=customer` (`ub_access_token`) | `401` | Automated (`multiRoleAuth.test.js`) |

---

## 4. Order Lifecycle & API Validation Test Matrix

| # | Scenario | Endpoint / Action | Observed HTTP Code | Verification Type |
| --- | --- | --- | --- | --- |
| 1 | Health check when MongoDB is connected | `GET /api/health` | `200` | Automated (`health.test.js`) |
| 2 | Health check when MongoDB is disconnected | `GET /api/health` | `503` | Automated (`health.test.js`) |
| 3 | Unknown route handling | `GET /not-a-real-route` | `404` | Automated (`health.test.js`) |
| 4 | Customer places COD order (server-side pricing + cart cleared) | `POST /api/v1/orders` | `201` | Automated (`checkout.test.js`) |
| 5 | Duplicate checkout with same `idempotencyKey` | `POST /api/v1/orders` | `200` | Automated (`checkout.test.js`) |
| 6 | Empty cart or invalid Indian PIN/mobile on checkout | `POST /api/v1/orders` | `400` | Automated (`checkout.test.js`) |
| 7 | Razorpay checkout when keys are unconfigured (preserves cart) | `POST /api/v1/orders` | `501` | Automated (`checkout.test.js`) |
| 8 | Invalid status transition (`confirmed` -> `delivered` directly) | `PATCH /api/v1/admin/orders/:id/status` | `400` | Automated (`admin.test.js`) |
| 9 | Mandatory rider assignment before `out_for_delivery` | `PATCH /api/v1/admin/orders/:id/status` (`{ status: 'out_for_delivery' }`) | `400` | Automated (`admin.test.js`) |
| 10 | Concurrent double-assignment to busy rider prevented | `POST /api/v1/admin/orders/:id/assign-rider` | `200` + `409` | Automated (`rider.test.js`) |
| 11 | Rider full workflow (`accept` -> `pickup` -> `out-for-delivery` -> `deliver`) + COD `paid` settlement | `PATCH /api/v1/rider/orders/:id/*` | `200` | Automated (`rider.test.js`, `security-audit.test.js`) |
| 12 | Customer observes updated `out_for_delivery` status & assigned rider info | `GET /api/v1/orders/:id` | `200` | Automated (`security-audit.test.js`) |
| 13 | Invalid MongoDB ObjectIds across Customer, Admin, and Rider routes | `GET/PATCH/POST /api/v1/**/not-an-objectid` | `400` | Automated (`security-audit.test.js`) |

---

## 5. Automated Test Suites & Executed Results

Executed on **2026-12-31**:

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| **Backend Tests** | `npm run test --workspace backend` | **Passed** | `10` test files passed, **`52 / 52` passed**, `0` failed, `0` skipped |
| **Frontend Tests** | `npm run test --workspace frontend` | **Passed** | `17` test files passed, **`59 / 59` passed**, `0` failed, `0` skipped |
| **Combined Workspace Tests** | `npm test --workspaces --if-present` | **Passed** | **`111 / 111` tests passed** (`0` failed, `0` skipped) |
| **ESLint** | `npm run lint` | **Passed** | `0` errors (`1` pre-existing `react-refresh/only-export-components` warning in `AuthContext.jsx`) |
| **Production Build** | `npm run build` | **Passed** | `vite build` succeeded (`2827` modules transformed, `dist/assets/index-BxGN42Yt.js` `566.69 kB`) |
| **Docker Compose Config** | `docker compose config --quiet` | **Passed** | Validated YAML syntax and service definitions |

### Suite Breakdown
- **Backend (`backend/tests/integration/` — 10 files, 52 tests):**
  - `health.test.js` (6), `media.test.js` (18), `auth-cart.test.js` (5), `checkout.test.js` (3), `admin.test.js` (2), `seedAdmin.test.js` (5), `menuManagement.test.js` (4), `rider.test.js` (3), `multiRoleAuth.test.js` (3), `security-audit.test.js` (3).
- **Frontend (`frontend/src/**/__tests__/` — 17 files, 59 tests):**
  - `HomePage.test.jsx` (5), `MenuPage.test.jsx` (4), `FoodDetailsPage.test.jsx` (5), `CartPage.test.jsx` (3), `CheckoutPage.test.jsx` (3), `AuthInit.test.jsx` (4), `AuthFlow.test.jsx` (5), `RoleSeparation.test.jsx` (5), `MultiRoleSession.test.jsx` (2), `ProfileOrders.test.jsx` (3), `OrderTrackingPage.test.jsx` (2), `AdminDashboard.test.jsx` (3), `AdminMenu.test.jsx` (3), `AdminRiders.test.jsx` (3), `RiderDashboard.test.jsx` (3), `MobileBottomNav.test.jsx` (2), `Pwa.test.jsx` (4).

---

## 6. Manual Testing Checklists (Separate from Automated Runs)

The following manual end-to-end checks are intended for browser/Docker verification and were **not** re-executed during this automated audit:

1. **Same-Browser 3-Tab Multi-Role Session Test**: Log in as Admin (`/admin`), Customer (`/`), and Rider (`/rider`) in three tabs of the same browser; refresh all tabs; log out of one tab and verify the remaining two stay authenticated.
2. **Real-Time Socket.IO UI Sync**: Place a COD order as Customer, update status in Admin/Rider panels, and confirm Customer `OrderTrackingPage` updates without page reload.
3. **Docker Container Build & Health Probe** (requires a running Docker daemon):
   ```bash
   docker build -f backend/Dockerfile -t urbanbites-backend .
   docker compose up --build -d
   curl -i http://localhost:5000/api/health
   ```

---

## 7. Known Limitations & Remaining Testing Gaps

1. **Docker Daemon Unavailable in Local Sandbox**: `docker build -f backend/Dockerfile -t urbanbites-backend .` could not run here because `/var/run/docker.sock` is not running. Container image build and runtime smoke tests remain unexecuted locally.
2. **Live Razorpay Verification**: Automated tests verify the `501` unconfigured-Razorpay fallback and cart preservation. Live Razorpay order creation, HMAC signature verification (`POST /api/v1/orders/:id/verify-razorpay`), and webhook flows require Razorpay sandbox keys.
3. **Frontend Tests Use Mocked API Clients**: Frontend Vitest suites mock Axios/API modules in `jsdom` rather than hitting a live Express/MongoDB server end-to-end (no Playwright/Cypress browser E2E suite is configured).
4. **Mongoose 8 / MongoDB Driver Advisories**: `mongoose@8.24.15` pins `mongodb@~6.20.0`, which carries upstream `npm audit` advisories (`GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm`, `GHSA-c5cf-gf4q-92vj`) with no non-breaking `6.x` patch available without upgrading to Mongoose 9.
