import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../../src/app.js';
import { ROLES } from '../../src/constants/index.js';
import { User } from '../../src/models/user.model.js';
import { bootstrapAdmin } from '../../src/scripts/seedAdmin.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    binary: { systemBinary: '/bin/mongod' },
  });
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe('One-time admin bootstrap', () => {
  it('creates the first admin with a hashed password and admin role', async () => {
    const email = 'owner@urbanbites.test';
    const secret = 'UrbanAdmin!2026';

    const created = await bootstrapAdmin({
      fullName: 'Restaurant Owner',
      email,
      phone: '9876543210',
      password: secret,
    });

    expect(created.email).toBe(email);
    expect(created.role).toBe(ROLES.ADMIN);
    expect(created.passwordHash).toBeUndefined();

    const stored = await User.findOne({ email }).select('+passwordHash');
    expect(stored).not.toBeNull();
    expect(stored.role).toBe(ROLES.ADMIN);
    expect(await bcrypt.compare(secret, stored.passwordHash)).toBe(true);
  });

  it('rejects creating a second admin once an admin already exists', async () => {
    await bootstrapAdmin({
      fullName: 'First Admin',
      email: 'first.admin@urbanbites.test',
      phone: '9876543210',
      password: 'FirstAdmin!2026',
    });

    await expect(
      bootstrapAdmin({
        fullName: 'Second Admin',
        email: 'second.admin@urbanbites.test',
        phone: '9876543211',
        password: 'SecondAdmin!2026',
      })
    ).rejects.toThrow(/already exists/i);

    const adminCount = await User.countDocuments({ role: ROLES.ADMIN });
    expect(adminCount).toBe(1);
  });

  it('rejects escalating an existing customer email', async () => {
    const customerEmail = 'customer@urbanbites.test';
    await User.create({
      fullName: 'Normal Customer',
      email: customerEmail,
      phone: '9876543210',
      passwordHash: await bcrypt.hash('CustomerPass!2026', 10),
      role: ROLES.CUSTOMER,
    });

    await expect(
      bootstrapAdmin({
        fullName: 'Escalated Admin',
        email: customerEmail,
        phone: '9876543210',
        password: 'AdminPass!2026',
      })
    ).rejects.toThrow(/already exists/i);

    const existing = await User.findOne({ email: customerEmail });
    expect(existing.role).toBe(ROLES.CUSTOMER);
  });

  it('rejects invalid email or weak password', async () => {
    await expect(
      bootstrapAdmin({
        email: 'not-an-email',
        password: 'StrongPassword!1',
      })
    ).rejects.toThrow(/valid ADMIN_EMAIL/i);

    await expect(
      bootstrapAdmin({
        email: 'valid@urbanbites.test',
        password: 'short',
      })
    ).rejects.toThrow(/at least 8 characters/i);
  });

  it('allows the bootstrapped admin to log in and access /api/v1/admin/dashboard while blocking customers', async () => {
    const adminEmail = 'portal.admin@urbanbites.test';
    const adminPassword = 'PortalAdmin!2026';

    await bootstrapAdmin({
      fullName: 'Portal Admin',
      email: adminEmail,
      phone: '9876543210',
      password: adminPassword,
    });

    const adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: adminEmail,
      password: adminPassword,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe(ROLES.ADMIN);

    const adminDashboardRes = await adminAgent.get('/api/v1/admin/dashboard');
    expect(adminDashboardRes.status).toBe(200);
    expect(adminDashboardRes.body.success).toBe(true);

    const customerAgent = request.agent(app);
    const signupRes = await customerAgent.post('/api/v1/auth/signup').send({
      fullName: 'Regular Customer',
      email: 'regular.customer@urbanbites.test',
      phone: '9876543212',
      password: 'CustomerPass!2026',
      confirmPassword: 'CustomerPass!2026',
      role: ROLES.ADMIN,
    });

    expect(signupRes.status).toBe(201);
    expect(signupRes.body.data.user.role).toBe(ROLES.CUSTOMER);

    const forbiddenRes = await customerAgent.get('/api/v1/admin/dashboard');
    expect(forbiddenRes.status).toBe(401);

    // Admin must not authenticate on customer-only cart, address, and order APIs
    const adminCartGetRes = await adminAgent.get('/api/v1/cart');
    expect(adminCartGetRes.status).toBe(401);

    const adminCartAddRes = await adminAgent
      .post('/api/v1/cart/items')
      .send({ dishId: 'classic-burger', quantity: 1 });
    expect(adminCartAddRes.status).toBe(401);

    const adminAddressGetRes = await adminAgent.get('/api/v1/addresses');
    expect(adminAddressGetRes.status).toBe(401);

    const adminOrdersGetRes = await adminAgent.get('/api/v1/orders');
    expect(adminOrdersGetRes.status).toBe(401);

    const adminOrderCreateRes = await adminAgent
      .post('/api/v1/orders')
      .send({ paymentMethod: 'cod' });
    expect(adminOrderCreateRes.status).toBe(401);

    // Customer continues to access customer-only APIs normally
    const customerCartRes = await customerAgent.get('/api/v1/cart');
    expect(customerCartRes.status).toBe(200);

    const customerAddressRes = await customerAgent.get('/api/v1/addresses');
    expect(customerAddressRes.status).toBe(200);

    const customerOrdersRes = await customerAgent.get('/api/v1/orders');
    expect(customerOrdersRes.status).toBe(200);
  });
});
