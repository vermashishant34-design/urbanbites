# Urban Bites — Testing & Verification Guide

## 1. Test Frameworks & Tools

- **Backend**: Vitest (`vitest`), Supertest (`supertest`), `mongodb-memory-server` (using local `/bin/mongod` system binary in sandboxed environments).
- **Frontend**: Vitest (`vitest`), `@testing-library/react`, `jsdom`.
- **Linting & Formatting**: ESLint (`eslint .` in both `backend` and `frontend` workspaces) and Prettier.
- **Production Build**: Vite (`vite build`).
- **Container Validation**: Docker Compose (`docker compose config`).

---

## 2. Verification Commands

Run from the repository root:

```bash
# Run backend tests (9 test files, 49 tests)
npm run test --workspace backend

# Run frontend tests (17 test files, 59 tests)
npm run test --workspace frontend

# Run all tests across both workspaces (108 tests total)
npm test

# Run ESLint across backend and frontend
npm run lint

# Build frontend production bundle
npm run build

# Validate Docker Compose configuration
docker compose config --quiet
```

---

## 3. Automated Test Suites

### Backend Integration Suites (`backend/tests/integration/`)
- `health.test.js` (6 tests): `/api/health` ready (`200`) and disconnected (`503`) states, legacy `/health`, `404` unknown route handling.
- `media.test.js` (18 tests): Allow-listed local food & avatar images + SVG fallback for unknown keys/path traversal.
- `auth-cart.test.js` (5 tests): Customer signup/login, `passwordHash` omission, cart persistence, server-side pricing, quantity updates, and per-customer cart isolation.
- `checkout.test.js` (3 tests): Indian mobile/PIN validation, COD order placement, idempotency, Razorpay unconfigured `501` handling, and order isolation.
- `admin.test.js` (2 tests): Role protection, real dashboard stats/revenue, status transitions, and mandatory rider assignment before `out_for_delivery`.
- `seedAdmin.test.js` (5 tests): One-time admin bootstrap, duplicate/escalation rejection, and role isolation.
- `menuManagement.test.js` (4 tests): Admin menu/category CRUD, image magic-byte validation, out-of-stock/inactive checkout blocking, and historical order preservation.
- `rider.test.js` (3 tests): Rider role separation, assignment workflow, concurrent double-assignment prevention (`200` + `409`), and automatic availability restoration.
- `multiRoleAuth.test.js` (3 tests): Simultaneous Admin/Customer/Rider sessions in one cookie jar, refresh rotation + reuse revocation, independent logout, and Socket.IO role/room enforcement.

### Frontend Suites (`frontend/src/**/__tests__/`)
- `HomePage.test.jsx` (5), `MenuPage.test.jsx` (4), `FoodDetailsPage.test.jsx` (5)
- `CartPage.test.jsx` (3), `CheckoutPage.test.jsx` (3)
- `AuthInit.test.jsx` (4), `AuthFlow.test.jsx` (5), `RoleSeparation.test.jsx` (5), `MultiRoleSession.test.jsx` (2)
- `ProfileOrders.test.jsx` (3), `OrderTrackingPage.test.jsx` (2)
- `AdminDashboard.test.jsx` (3), `AdminMenu.test.jsx` (3), `AdminRiders.test.jsx` (3)
- `RiderDashboard.test.jsx` (3)
- `MobileBottomNav.test.jsx` (2), `Pwa.test.jsx` (4)

---

## 4. Manual Verification Checklists

1. **Multi-Role 3-Tab Browser Test**: Log in as Admin (`/admin`), Customer (`/`), and Rider (`/rider`) in three tabs of the same browser; refresh each tab and verify sessions stay independent; log out of one tab and confirm the other two remain active.
2. **Order Lifecycle & COD/Razorpay**: Place a COD order as Customer → Confirm → Prepare → Ready for Pickup → Assign available Rider → Rider accepts → Pickup → Out for Delivery → Deliver (verify COD payment status updates to `paid` and Customer Tracking updates live via Socket.IO).
3. **Docker Startup & Health Check** (on a host with Docker daemon running):
   ```bash
   docker compose up --build -d
   docker compose ps
   curl -i http://localhost:5000/api/health
   curl -I http://localhost:5173
   docker compose logs --tail=50 backend
   ```

---

## 5. Recorded Verification Results

Executed on **2026-12-29**:

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| **Backend Tests** | `npm run test --workspace backend` | **Passed** | `9` test files passed, `49` passed, `0` failed, `0` skipped |
| **Frontend Tests** | `npm run test --workspace frontend` | **Passed** | `17` test files passed, `59` passed, `0` failed, `0` skipped |
| **Total Automated Tests** | `npm test` | **Passed** | **108 / 108 tests passed** (`0` failed, `0` skipped) |
| **Lint** | `npm run lint` | **Passed** | `0` errors (`1` pre-existing `react-refresh/only-export-components` warning in `AuthContext.jsx`) |
| **Production Build** | `npm run build` | **Passed** | `vite build` succeeded (`2827` modules transformed) |
| **Docker Compose Config** | `docker compose config --quiet` | **Passed** | YAML syntax and variable interpolation valid |
| **Docker Build & Startup** | `docker info` / `docker compose up --build` | **Not Executed** | No Docker daemon socket (`/var/run/docker.sock`) is running in this environment |
