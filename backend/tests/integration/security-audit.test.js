import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { ORDER_STATUS, ROLES } from '../../src/constants/index.js';
import { Address } from '../../src/models/address.model.js';
import { Cart } from '../../src/models/cart.model.js';
import { Order } from '../../src/models/order.model.js';
import { User } from '../../src/models/user.model.js';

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
  await Cart.deleteMany({});
  await Address.deleteMany({});
  await Order.deleteMany({});
});

const validAddress = {
  fullName: 'Audit Customer',
  mobile: '9876543210',
  houseNo: '12A',
  street: 'Park Street',
  city: 'Bengaluru',
  state: 'Karnataka',
  pinCode: '560001',
};

async function createAndLogin(role, email, fullName) {
  const password = 'Password123!';
  const user = await User.create({
    fullName,
    email,
    phone: '9876543210',
    passwordHash: await bcrypt.hash(password, 10),
    role,
  });
  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return { agent, user };
}

describe('Security, Authorization & Validation Audit', () => {
  it('rejects missing, malformed, and cross-role bearer tokens with 401 and consistent API envelope', async () => {
    const { user: customer } = await createAndLogin(
      ROLES.CUSTOMER,
      'cust@audit.test',
      'Audit Customer'
    );

    // Tampered / malformed bearer token
    const badBearer = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', 'Bearer not.a.valid.jwt');
    expect(badBearer.status).toBe(401);
    expect(badBearer.body.success).toBe(false);

    // Customer-signed bearer token sent to Admin & Rider endpoints
    const customerToken = jwt.sign(
      { sub: String(customer._id), role: ROLES.CUSTOMER, typ: 'access' },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '5m' }
    );

    const adminWithCustomerBearer = await request(app)
      .get('/api/v1/admin/orders')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(adminWithCustomerBearer.status).toBe(401);

    const riderWithCustomerBearer = await request(app)
      .get('/api/v1/rider/orders')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(riderWithCustomerBearer.status).toBe(401);
  });

  it('validates MongoDB ObjectIds and malformed payloads across Customer, Admin, and Rider routes', async () => {
    const { agent: adminAgent } = await createAndLogin(
      ROLES.ADMIN,
      'admin@audit.test',
      'Audit Admin'
    );
    const { agent: customerAgent } = await createAndLogin(
      ROLES.CUSTOMER,
      'cust2@audit.test',
      'Audit Customer'
    );
    const { agent: riderAgent } = await createAndLogin(
      ROLES.RIDER,
      'rider@audit.test',
      'Audit Rider'
    );

    // Invalid ObjectIds -> 400
    expect((await customerAgent.get('/api/v1/orders/not-an-objectid')).status).toBe(400);
    expect((await adminAgent.get('/api/v1/admin/orders/not-an-objectid')).status).toBe(400);
    expect(
      (
        await adminAgent
          .patch('/api/v1/admin/orders/not-an-objectid/status')
          .send({ status: 'preparing' })
      ).status
    ).toBe(400);
    expect(
      (
        await adminAgent
          .post('/api/v1/admin/orders/not-an-objectid/assign-rider')
          .send({ riderId: 'not-an-objectid' })
      ).status
    ).toBe(400);
    expect(
      (await riderAgent.patch('/api/v1/rider/orders/not-an-objectid/accept')).status
    ).toBe(400);

    // Missing required fields / invalid request body -> 400
    const badLogin = await request(app).post('/api/v1/auth/login').send({ email: 'bad' });
    expect(badLogin.status).toBe(400);
    expect(badLogin.body.success).toBe(false);

    const badOrder = await customerAgent.post('/api/v1/orders').send({ paymentMethod: 'invalid' });
    expect(badOrder.status).toBe(400);
  });

  it('blocks rider access to unassigned orders (403) and reflects rider/admin updates in customer order view', async () => {
    const { agent: adminAgent } = await createAndLogin(
      ROLES.ADMIN,
      'admin2@audit.test',
      'Audit Admin'
    );
    const { agent: customerAgent } = await createAndLogin(
      ROLES.CUSTOMER,
      'cust3@audit.test',
      'Audit Customer'
    );
    const { agent: riderAgent, user: rider } = await createAndLogin(
      ROLES.RIDER,
      'rider2@audit.test',
      'Audit Rider'
    );

    // Customer places order
    await customerAgent
      .post('/api/v1/cart/items')
      .send({ dishId: 'classic-burger', quantity: 1 });
    const createRes = await customerAgent.post('/api/v1/orders').send({
      newAddress: validAddress,
      paymentMethod: 'cod',
    });
    expect(createRes.status).toBe(201);
    const orderId = createRes.body.data.order._id;

    // Rider attempting to act on an unassigned order -> 403
    const unassignedAccept = await riderAgent.patch(`/api/v1/rider/orders/${orderId}/accept`);
    expect(unassignedAccept.status).toBe(403);

    // Admin prepares, marks ready, and assigns rider
    expect(
      (
        await adminAgent
          .patch(`/api/v1/admin/orders/${orderId}/status`)
          .send({ status: ORDER_STATUS.PREPARING })
      ).status
    ).toBe(200);
    expect(
      (
        await adminAgent
          .patch(`/api/v1/admin/orders/${orderId}/status`)
          .send({ status: ORDER_STATUS.READY_FOR_PICKUP })
      ).status
    ).toBe(200);
    expect(
      (
        await adminAgent
          .post(`/api/v1/admin/orders/${orderId}/assign-rider`)
          .send({ riderId: String(rider._id) })
      ).status
    ).toBe(200);

    // Rider accepts, picks up, and marks out for delivery
    expect((await riderAgent.patch(`/api/v1/rider/orders/${orderId}/accept`)).status).toBe(200);
    expect((await riderAgent.patch(`/api/v1/rider/orders/${orderId}/pickup`)).status).toBe(200);
    expect(
      (await riderAgent.patch(`/api/v1/rider/orders/${orderId}/out-for-delivery`)).status
    ).toBe(200);

    // Customer sees updated status and assigned rider details
    const custOrderRes = await customerAgent.get(`/api/v1/orders/${orderId}`);
    expect(custOrderRes.status).toBe(200);
    expect(custOrderRes.body.data.order.status).toBe(ORDER_STATUS.OUT_FOR_DELIVERY);
    expect(custOrderRes.body.data.order.assignedRider.fullName).toBe('Audit Rider');
  });
});
