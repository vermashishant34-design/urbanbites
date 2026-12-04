# Urban Bites — Multi-Role Authentication & Production Deployment Guide

## 1. Independent Role-Scoped Cookie Architecture

Urban Bites isolates Customer, Admin, and Rider sessions in the same browser using distinct `HttpOnly` cookie pairs and server-side MongoDB `Session` records:

| Role | Access Cookie (`15m`) | Refresh Cookie (`7d` / `24h`) |
| --- | --- | --- |
| `customer` | `ub_customer_access_token` | `ub_customer_refresh_token` |
| `admin` | `ub_admin_access_token` | `ub_admin_refresh_token` |
| `rider` | `ub_rider_access_token` | `ub_rider_refresh_token` |

- All cookies use `Path=/`, `HttpOnly=true`, `SameSite=Lax` (configurable), and `Secure=true` in production.
- Refresh tokens are stored in MongoDB (`sessions` collection) as SHA-256 hashes (`refreshTokenHash`), rotated on every refresh, and automatically revoked on reuse detection or explicit role logout.

---

## 2. Required Production Environment Variables (`backend/.env`)

Generate cryptographically random secrets (at least 32–64 bytes) for every secret variable:

```env
NODE_ENV=production
PORT=5000

# MongoDB (must support TTL indexes on `sessions.expiresAt`)
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/urban_bites?retryWrites=true&w=majority

# JWT Secrets (must be distinct, high-entropy values)
JWT_ACCESS_SECRET=<random-64-char-hex-secret>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=<random-64-char-hex-secret>
JWT_REFRESH_EXPIRES_IN=7d

# Cookie Signing & Attributes
COOKIE_SECRET=<random-64-char-hex-secret>
COOKIE_SAME_SITE=lax
# Optional: set only if frontend and API sit on subdomains of the same parent domain
# COOKIE_DOMAIN=.yourdomain.com

# CORS & Client Origin (comma-separated exact origins, no trailing slash)
CLIENT_URL=https://yourdomain.com
CORS_ORIGIN=https://yourdomain.com
```

### Frontend (`frontend/.env.production`)
If frontend and backend share the same origin behind a reverse proxy (recommended):
```env
VITE_API_BASE_URL=
VITE_SOCKET_URL=https://yourdomain.com
```

---

## 3. Domain, HTTPS & Reverse Proxy Requirements

1. **HTTPS is mandatory in production**: Because `secure: env.isProduction` sets the `Secure` flag on all auth cookies, browsers will not transmit `ub_*` cookies over plain HTTP in production.
2. **Same-Origin Reverse Proxy (Recommended)**:
   - Serve the built React SPA (`frontend/dist`) and proxy `/api/*` and `/socket.io/*` to the Node.js backend (`127.0.0.1:5000`) on the same origin (`https://yourdomain.com`).
   - Forward `X-Forwarded-Proto`, `X-Forwarded-For`, `Host`, `Upgrade`, and `Connection` headers (for WebSocket/Socket.IO upgrades). `app.set('trust proxy', 1)` is already enabled.
   - Because `SameSite=Lax` and `verifySameOrigin` are enforced, same-origin deployment avoids third-party cookie blocking in Safari/Chrome.
3. **Cross-Subdomain Deployment**:
   - If using `app.yourdomain.com` and `api.yourdomain.com`, set `COOKIE_DOMAIN=.yourdomain.com`, `CORS_ORIGIN=https://app.yourdomain.com`, and `COOKIE_SAME_SITE=lax` (or `none` with `Secure=true` if fully cross-site).

---

## 4. MongoDB Session Storage

- Collection: `sessions` (`backend/src/models/session.model.js`).
- Indexes:
  - TTL index on `expiresAt` (`expireAfterSeconds: 0`) automatically purges expired sessions.
  - Compound index `{ user: 1, role: 1, revokedAt: 1 }` accelerates active session verification.

---

## 5. Safe Migration & Rollback Procedure

- **Migration**: Existing `User` documents and `bcryptjs` password hashes remain completely unchanged. Legacy shared cookies (`ub_access_token`, `ub_refresh_token`) are never accepted or converted across roles; users simply sign in once per panel to receive their role-scoped session cookies.
- **Rollback**: Because the `sessions` collection is additive and `User` schemas are untouched, rolling back application code does not require database schema migrations; any stale `sessions` documents expire automatically via the TTL index.
