# Urban Bites — Single-Restaurant Food Ordering & Delivery Platform

Urban Bites is a production-oriented MERN stack web application for a single restaurant with its own kitchen operations and delivery fleet. It supports **Customer**, **Restaurant Admin**, and **Delivery Rider** workflows with independent multi-role `HttpOnly` cookie sessions, server-authoritative pricing, real-time Socket.IO order tracking, mobile-first responsive UI, and installable Customer PWA support.

Repository: <https://github.com/vermashishant34-design/urbanbites>

---

## Key Features

### Customer Panel
- **Browse & Search**: Cinematic homepage, full menu (`/menu`) with category, Veg/Non-Veg, search, and sort filters, plus dish detail pages (`/food/:id`) with customizations.
- **Persistent Cart & Checkout**: MongoDB-backed cart (`/cart`) with quantity controls, coupon calculation, saved/new Indian delivery address validation, Cash on Delivery (COD), and Razorpay online payment integration (`/checkout`).
- **Order History & Real-Time Tracking**: Profile & My Orders (`/profile`, `/orders`), Order Confirmation (`/orders/:id`), and live Order Tracking (`/orders/:id/track`) with assigned Delivery Partner name/phone and Socket.IO updates.
- **Mobile & PWA**: Fixed mobile bottom navigation (`Home`, `Menu`, `Orders`, `Cart`, `Profile`), Web App Manifest, PNG icons, optional install banner, and offline fallback (`/offline.html`).

### Restaurant Admin Panel (`/admin`)
- **Operations Dashboard**: Real-time order metrics, today's revenue, and total revenue computed from eligible database orders.
- **Order Management**: Filterable/searchable order queue, valid status transition enforcement (`pending` → `confirmed` → `preparing` → `ready_for_pickup` → `out_for_delivery` → `delivered` / `cancelled`), and mandatory rider assignment before dispatch.
- **Menu & Category Management**: Create/edit/soft-delete dishes, toggle live availability (`Available` / `Out of Stock`), upload validated dish images (`JPEG`/`PNG`/`WEBP`), and manage categories with safe dish reassignment.
- **Rider Management**: Create rider accounts (`POST /api/v1/admin/riders`) and monitor automatic Busy/Available status.

### Delivery Rider Panel (`/rider`)
- **Rider Dashboard**: Real-time assigned order counts, active deliveries, completed deliveries, and today's delivery count.
- **Step-by-Step Delivery Workflow**: Accept assignment → Confirm restaurant pickup → Mark Out for Delivery → Confirm delivery (automatically settling COD payment status to `paid` and restoring rider availability).
- **Delivery History**: Paginated completed deliveries isolated to the logged-in rider.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, Tailwind CSS v4, React Router v7, TanStack Query, Axios, Lucide Icons, Motion |
| Backend | Node.js 20+, Express 4, Zod, Helmet, CORS, Compression, Express Rate Limit, Morgan |
| Database | MongoDB, Mongoose 8 |
| Authentication | JWT (`jsonwebtoken`), `bcryptjs`, `HttpOnly` role-scoped cookies, MongoDB `Session` collection |
| Real-Time | Socket.IO 4 (role-scoped cookie auth + per-room authorization) |
| Payments | Cash on Delivery (COD) & Razorpay SDK (`razorpay`) |
| Containerization | Docker, Docker Compose, Nginx (unprivileged non-root) |
| Testing & Quality | Vitest, Supertest, Testing Library (`jsdom`), `mongodb-memory-server`, ESLint, Prettier |

---

## Application Architecture

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         Browser / Mobile PWA                         │
│   Customer Tab (/ , /menu, /cart)  │  Admin Tab (/admin)  │ Rider    │
│   Cookie: ub_customer_*            │  Cookie: ub_admin_*  │ ub_rider_│
└──────────────────┬─────────────────┴──────────┬───────────┴────┬─────┘
                   │   HTTPS / Reverse Proxy    │                │
                   ▼   (/api/* , /socket.io/*)  ▼                ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   Node.js + Express + Socket.IO (:5000)              │
│  • verifySameOrigin (CSRF origin check) & rate limiting              │
│  • requireAuthForRole(role) — strict cookie-to-role isolation        │
│  • Zod validators, server-side catalog pricing, Razorpay HMAC verify │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ Mongoose (:27017)
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     MongoDB (urban_bites)                            │
│  users │ sessions (TTL) │ fooditems │ categories │ carts │ orders    │
└──────────────────────────────────────────────────────────────────────┘
```

### Independent Multi-Role Sessions
Customer, Admin, and Rider sessions use separate `HttpOnly` cookie pairs (`ub_customer_*`, `ub_admin_*`, `ub_rider_*`) backed by hashed refresh tokens in MongoDB (`sessions`). All three roles can remain logged in simultaneously across tabs in the same browser without overwriting each other. See [docs/AUTH_DEPLOYMENT.md](docs/AUTH_DEPLOYMENT.md) for production proxy and HTTPS details.

---

## Role Workflows

1. **Customer**: Browse menu → Add to Cart (or sign up/log in if guest, preserving pending item) → Checkout with saved/new address + COD/Razorpay → Track order live via Socket.IO.
2. **Admin**: Bootstrap first admin (`npm run seed:admin --workspace backend`) → Log in at `/login` → Confirm & prepare order → Mark Ready for Pickup → Assign an available Rider → Manage menu & riders.
3. **Rider**: Admin creates Rider account in `/admin/riders` → Rider logs in at `/login` → Redirects to `/rider` → Accept → Confirm Pickup → Out for Delivery → Confirm Delivery.

---

## Directory Structure

```text
urbanbites/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js (centralized env), db.js (Mongoose connection)
│   │   ├── constants/       # Roles, order/delivery/payment statuses, cookie names
│   │   ├── controllers/     # auth, cart, address, order, admin, menu, rider
│   │   ├── data/            # Authoritative seed catalog & customization pricing
│   │   ├── middlewares/     # auth.middleware.js, validate.js, errorHandler.js
│   │   ├── models/          # User, Session, FoodItem, Category, Cart, Address, Order
│   │   ├── routes/          # Express routers (/api/v1/*)
│   │   ├── scripts/         # seedAdmin.js (one-time CLI admin bootstrap)
│   │   ├── services/        # menu.service.js
│   │   ├── socket/          # Socket.IO auth & room emitters
│   │   ├── utils/           # ApiError, ApiResponse, pricing, orderTransitions
│   │   ├── validators/      # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/integration/   # Vitest + Supertest + MongoMemoryServer suites
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── public/              # manifest.webmanifest, sw.js, offline.html, icons/, images/
│   ├── src/
│   │   ├── app/             # App.jsx, AppProviders.jsx, AppRouter.jsx
│   │   ├── components/      # SiteHeader, SiteFooter, MobileBottomNav, UI primitives
│   │   ├── features/        # admin, auth, cart, checkout, food, home, menu, orders, pwa, rider
│   │   ├── lib/             # axios.js (401 refresh interceptor), socket.js, queryClient.js
│   │   ├── routes/          # customer/, admin/, rider/ route pages
│   │   └── styles/          # index.css (Tailwind v4 theme tokens)
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vite.config.js
│   └── .env.example
├── docs/
│   ├── AUTH_DEPLOYMENT.md
│   ├── TESTING.md
│   └── THREAT_MODEL.md
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## Screenshots

> *[Screenshot Placeholder — Customer Homepage & Menu (Desktop & Mobile)]*
> *[Screenshot Placeholder — Cart, Checkout & Live Order Tracking]*
> *[Screenshot Placeholder — Admin Dashboard, Order Assignment & Menu Management]*
> *[Screenshot Placeholder — Rider Dashboard & Active Delivery Queue]*

---

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm**
- **MongoDB** `7+` running locally (for non-Docker development)
- **Docker** and **Docker Compose v2+** (optional, for containerized execution)

---

## Local Installation & Setup

### 1. Clone and install dependencies
```bash
git clone https://github.com/vermashishant34-design/urbanbites.git
cd urbanbites
npm install
```

### 2. Configure environment variables
Copy the example templates and replace placeholder secrets before running:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key variables in `backend/.env`:
- `PORT=5000`
- `MONGODB_URI=mongodb://127.0.0.1:27017/urban_bites`
- `CLIENT_URL=http://localhost:5173`
- `CORS_ORIGIN=http://localhost:5173`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` (required in production; use unique high-entropy strings)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (optional; COD works without Razorpay keys)

Key variables in `frontend/.env`:
- `VITE_API_BASE_URL=http://localhost:5000` (in Vite dev mode, `/api` is proxied to `http://localhost:5000` via `vite.config.js`)
- `VITE_SOCKET_URL=http://localhost:5000`

### 3. Bootstrap the first Restaurant Admin
With MongoDB running:
```bash
npm run seed:admin --workspace backend
```
Follow the interactive prompts (password input is hidden), or pass `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `ADMIN_PHONE`.

### 4. Start local development servers
```bash
# Start both backend (:5000) and frontend (:5173)
npm run dev

# Or run separately in two terminals:
npm run dev:backend
npm run dev:frontend
```

---

## Running with Docker Compose

1. Copy the root environment template (recommended):
   ```bash
   cp .env.example .env
   ```
2. Build and start MongoDB, Backend, and Frontend (Nginx):
   ```bash
   docker compose up --build
   ```
3. Stop containers (preserves database volume):
   ```bash
   docker compose down
   ```
4. Stop containers **and delete all stored MongoDB data & uploaded menu images**:
   ```bash
   docker compose down -v
   ```
   > **Warning**: `docker compose down -v` permanently removes the `urban_bites_mongo_data` and `urban_bites_uploads` named Docker volumes.

### Application URLs
- **Frontend (Local Dev & Docker)**: `http://localhost:5173`
- **Backend API Base URL**: `http://localhost:5000/api/v1` (proxied via `/api` on `http://localhost:5173`)
- **Health Check**: `GET http://localhost:5000/api/health`

---

## API Overview

| Domain | Key Endpoints | Access |
| --- | --- | --- |
| **Health** | `GET /api/health` | Public (`200` ready / `503` degraded) |
| **Auth** | `POST /api/v1/auth/signup`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` | Public / Role-scoped cookie |
| **Menu** | `GET /api/v1/menu`, `GET /api/v1/menu/:id` | Public |
| **Cart & Addresses** | `GET/POST/PATCH/DELETE /api/v1/cart*`, `GET/POST /api/v1/addresses` | `customer` |
| **Customer Orders** | `GET /api/v1/orders`, `POST /api/v1/orders`, `GET /api/v1/orders/:id`, `POST /api/v1/orders/:id/verify-razorpay` | `customer` |
| **Admin Operations** | `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/orders`, `PATCH /api/v1/admin/orders/:id/status`, `POST /api/v1/admin/orders/:id/assign-rider`, `GET/POST /api/v1/admin/riders`, `/api/v1/admin/menu*`, `/api/v1/admin/categories*` | `admin` |
| **Rider Delivery** | `GET /api/v1/rider/dashboard`, `GET /api/v1/rider/orders`, `GET /api/v1/rider/history`, `PATCH /api/v1/rider/orders/:id/{accept,pickup,out-for-delivery,deliver}` | `rider` |

---

## Testing, Lint & Build

```bash
# Run backend + frontend ESLint checks
npm run lint

# Build frontend production bundle
npm run build

# Run all backend and frontend Vitest suites
npm test
```

See [docs/TESTING.md](docs/TESTING.md) for detailed test coverage, manual test checklists, and recorded results.

---

## Security Considerations

- **Role-Scoped Sessions**: `requireAuthForRole(role)` enforces that Customer, Admin, and Rider endpoints only accept their corresponding `HttpOnly` cookie, with MongoDB `Session` validation, refresh-token rotation, and reuse revocation.
- **Server-Authoritative Pricing & Transitions**: Prices, discounts, taxes, delivery fees, dish availability, and order state transitions (`orderTransitions.js`) are validated exclusively on the server.
- **CSRF & Origin Controls**: `verifySameOrigin` blocks cross-origin state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`), paired with `SameSite=Lax` cookies and strict `CORS_ORIGIN` checks.
- **Security Headers & Rate Limiting**: `helmet`, `express-rate-limit`, and dedicated auth endpoint rate limiters are enabled.
- **Full Threat Model**: See [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).

---

## Known Limitations & Future Improvements

- **Razorpay Live Keys**: Online payments return HTTP `501` until valid `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` credentials are configured; Cash on Delivery works out of the box.
- **Forgot Password Email Delivery**: `POST /api/v1/auth/forgot-password` currently returns HTTP `501` (`emailConfigured: false`) until an SMTP/transactional email provider is integrated.
- **Future Improvements**: Transactional email/SMS notifications, coupon management UI in Admin, and automated Playwright end-to-end tests in CI.
