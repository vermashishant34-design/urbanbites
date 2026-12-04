import http from 'node:http';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { io as ioClient } from 'socket.io-client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../../src/app.js';
import { ROLE_COOKIES, ROLES } from '../../src/constants/index.js';
import { Session } from '../../src/models/session.model.js';
import { User } from '../../src/models/user.model.js';
import { initSocket } from '../../src/socket/index.js';

let mongoServer;
let httpServer;
let socketBaseUrl;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    binary: { systemBinary: '/bin/mongod' },
  });
  await mongoose.connect(mongoServer.getUri());
  httpServer = http.createServer(app);
  initSocket(httpServer);
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address();
  socketBaseUrl = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
  await Session.deleteMany({});
});

async function seedUsers() {
  const password = 'Password123!';
  const hash = await bcrypt.hash(password, 10);
  const [admin, customer, rider] = await Promise.all([
    User.create({
      fullName: 'Admin User',
      email: 'admin@multi.test',
      phone: '9876543210',
      passwordHash: hash,
      role: ROLES.ADMIN,
    }),
    User.create({
      fullName: 'Customer User',
      email: 'customer@multi.test',
      phone: '9876543211',
      passwordHash: hash,
      role: ROLES.CUSTOMER,
    }),
    User.create({
      fullName: 'Rider User',
      email: 'rider@multi.test',
      phone: '9876543212',
      passwordHash: hash,
      role: ROLES.RIDER,
    }),
  ]);
  return { admin, customer, rider, password };
}

function extractSetCookieValue(setCookieHeaders = [], name) {
  for (const header of setCookieHeaders) {
    if (header.startsWith(`${name}=`)) {
      return header.split(';')[0];
    }
  }
  return null;
}

describe('Independent Multi-Role Authentication & Socket.IO Security', () => {
  it('supports simultaneous Admin, Customer, and Rider sessions in a single browser jar with independent refresh, reuse detection, and logout', async () => {
    const { password } = await seedUsers();

    // Single agent simulates ONE browser sharing cookies across tabs
    const browserAgent = request.agent(app);

    const adminLogin = await browserAgent
      .post('/api/v1/auth/login')
      .send({ email: 'admin@multi.test', password });
    expect(adminLogin.status).toBe(200);
    const oldAdminRefreshCookie = extractSetCookieValue(
      adminLogin.headers['set-cookie'],
      ROLE_COOKIES[ROLES.ADMIN].refresh
    );
    expect(oldAdminRefreshCookie).toBeTruthy();

    const custLogin = await browserAgent
      .post('/api/v1/auth/login')
      .send({ email: 'customer@multi.test', password });
    expect(custLogin.status).toBe(200);

    const riderLogin = await browserAgent
      .post('/api/v1/auth/login')
      .send({ email: 'rider@multi.test', password });
    expect(riderLogin.status).toBe(200);

    // All three panels remain authenticated simultaneously
    const [meAdmin, meCust, meRider] = await Promise.all([
      browserAgent.get('/api/v1/auth/me?role=admin'),
      browserAgent.get('/api/v1/auth/me?role=customer'),
      browserAgent.get('/api/v1/auth/me?role=rider'),
    ]);
    expect(meAdmin.status).toBe(200);
    expect(meAdmin.body.data.user.role).toBe(ROLES.ADMIN);
    expect(meCust.status).toBe(200);
    expect(meCust.body.data.user.role).toBe(ROLES.CUSTOMER);
    expect(meRider.status).toBe(200);
    expect(meRider.body.data.user.role).toBe(ROLES.RIDER);

    // Refresh Admin session -> rotates Admin token without affecting Customer or Rider
    const adminRefresh = await browserAgent.post('/api/v1/auth/refresh?role=admin');
    expect(adminRefresh.status).toBe(200);
    expect(adminRefresh.body.data.user.role).toBe(ROLES.ADMIN);

    expect((await browserAgent.get('/api/v1/cart')).status).toBe(200);
    expect((await browserAgent.get('/api/v1/rider/dashboard')).status).toBe(200);

    // Refresh-token reuse detection revokes ONLY Admin session
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh?role=admin')
      .set('Cookie', [oldAdminRefreshCookie]);
    expect(reuseRes.status).toBe(401);

    // Customer and Rider stay active even after Admin session was revoked!
    expect((await browserAgent.get('/api/v1/admin/dashboard')).status).toBe(401);
    expect((await browserAgent.get('/api/v1/cart')).status).toBe(200);
    expect((await browserAgent.get('/api/v1/rider/dashboard')).status).toBe(200);

    // Re-login Admin, then test independent logout for each role
    await browserAgent.post('/api/v1/auth/login').send({ email: 'admin@multi.test', password });
    expect((await browserAgent.get('/api/v1/admin/dashboard')).status).toBe(200);

    // Logout Admin -> Customer & Rider remain active
    await browserAgent.post('/api/v1/auth/logout?role=admin');
    expect((await browserAgent.get('/api/v1/admin/dashboard')).status).toBe(401);
    expect((await browserAgent.get('/api/v1/cart')).status).toBe(200);
    expect((await browserAgent.get('/api/v1/rider/dashboard')).status).toBe(200);

    // Logout Customer -> Rider remains active
    await browserAgent.post('/api/v1/auth/logout?role=customer');
    expect((await browserAgent.get('/api/v1/cart')).status).toBe(401);
    expect((await browserAgent.get('/api/v1/rider/dashboard')).status).toBe(200);

    // Logout Rider -> all three are logged out
    await browserAgent.post('/api/v1/auth/logout?role=rider');
    expect((await browserAgent.get('/api/v1/rider/dashboard')).status).toBe(401);
  });

  it('enforces strict cookie-to-role isolation across all single-role agents and rejects legacy cookies', async () => {
    const { password } = await seedUsers();

    const adminOnly = request.agent(app);
    await adminOnly.post('/api/v1/auth/login').send({ email: 'admin@multi.test', password });
    expect((await adminOnly.get('/api/v1/admin/dashboard')).status).toBe(200);
    expect((await adminOnly.get('/api/v1/cart')).status).toBe(401);
    expect((await adminOnly.get('/api/v1/rider/dashboard')).status).toBe(401);

    const custOnly = request.agent(app);
    await custOnly.post('/api/v1/auth/login').send({ email: 'customer@multi.test', password });
    expect((await custOnly.get('/api/v1/cart')).status).toBe(200);
    expect((await custOnly.get('/api/v1/admin/dashboard')).status).toBe(401);
    expect((await custOnly.get('/api/v1/rider/dashboard')).status).toBe(401);

    const riderOnly = request.agent(app);
    await riderOnly.post('/api/v1/auth/login').send({ email: 'rider@multi.test', password });
    expect((await riderOnly.get('/api/v1/rider/dashboard')).status).toBe(200);
    expect((await riderOnly.get('/api/v1/admin/dashboard')).status).toBe(401);
    expect((await riderOnly.get('/api/v1/cart')).status).toBe(401);

    // Legacy cookie is ignored
    const legacyRes = await request(app)
      .get('/api/v1/auth/me?role=customer')
      .set('Cookie', ['ub_access_token=some.legacy.jwt']);
    expect(legacyRes.status).toBe(401);
  });

  it('authenticates Socket.IO strictly per role cookie and rejects cross-role or unauthorized room subscriptions', async () => {
    const { password } = await seedUsers();

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@multi.test', password });
    const custLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'customer@multi.test', password });

    const adminCookie = extractSetCookieValue(
      adminLogin.headers['set-cookie'],
      ROLE_COOKIES[ROLES.ADMIN].access
    );
    const custCookie = extractSetCookieValue(
      custLogin.headers['set-cookie'],
      ROLE_COOKIES[ROLES.CUSTOMER].access
    );

    // Customer cookie cannot open an Admin socket
    await expect(
      new Promise((resolve, reject) => {
        const badSocket = ioClient(socketBaseUrl, {
          auth: { role: ROLES.ADMIN },
          extraHeaders: { cookie: custCookie },
          transports: ['websocket'],
        });
        badSocket.on('connect', () => {
          badSocket.disconnect();
          reject(new Error('Should not have connected as admin'));
        });
        badSocket.on('connect_error', (err) => {
          badSocket.disconnect();
          resolve(err.message);
        });
      })
    ).resolves.toMatch(/Authentication required|Token/i);

    // Admin socket connects with Admin cookie, and is blocked from customer order:subscribe
    const orderErr = await new Promise((resolve, reject) => {
      const adminSocket = ioClient(socketBaseUrl, {
        auth: { role: ROLES.ADMIN },
        extraHeaders: { cookie: adminCookie },
        transports: ['websocket'],
      });
      adminSocket.on('connect', () => {
        adminSocket.emit('order:subscribe', '65f000000000000000000001');
      });
      adminSocket.on('order:error', (payload) => {
        adminSocket.disconnect();
        resolve(payload.message);
      });
      adminSocket.on('connect_error', (err) => {
        adminSocket.disconnect();
        reject(err);
      });
    });

    expect(orderErr).toMatch(/Only customers/i);
  });
});
