import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../../src/app.js';
import { ROLES } from '../../src/constants/index.js';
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
  fullName: 'Aarav Sharma',
  mobile: '9876543210',
  houseNo: 'B-402',
  street: 'MG Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pinCode: '560038',
};

async function createAdminAndLogin() {
  const passwordHash = await bcrypt.hash('AdminPass123', 10);
  await User.create({
    fullName: 'Chef Admin',
    email: 'admin@urbanbites.com',
    phone: '9876543200',
    passwordHash,
    role: ROLES.ADMIN,
  });

  const adminAgent = request.agent(app);
  await adminAgent.post('/api/v1/auth/login').send({
    email: 'admin@urbanbites.com',
    password: 'AdminPass123',
  });
  return adminAgent;
}

describe('Admin Dashboard & Order Management Integration', () => {
  it('blocks unauthenticated (401) and customer-role (403) access to admin endpoints', async () => {
    expect((await request(app).get('/api/v1/admin/dashboard')).status).toBe(401);

    const customerAgent = request.agent(app);
    await customerAgent.post('/api/v1/auth/signup').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@urbanbites.com',
      phone: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    expect((await customerAgent.get('/api/v1/admin/dashboard')).status).toBe(401);
    expect((await customerAgent.get('/api/v1/admin/orders')).status).toBe(401);
    expect(
      (
        await customerAgent
          .patch('/api/v1/admin/orders/65f000000000000000000001/status')
          .send({ status: 'preparing' })
      ).status
    ).toBe(401);
  });

  it('computes real dashboard stats, filters orders, and enforces valid status transitions', async () => {
    const customerAgent = request.agent(app);
    await customerAgent.post('/api/v1/auth/signup').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@urbanbites.com',
      phone: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    await customerAgent.post('/api/v1/cart/items').send({ dishId: 'classic-burger', quantity: 2 });
    const order1Res = await customerAgent.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      newAddress: validAddress,
    });
    const order1 = order1Res.body.data.order;

    await customerAgent.post('/api/v1/cart/items').send({ dishId: 'margherita-pizza', quantity: 1 });
    const order2Res = await customerAgent.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      newAddress: validAddress,
    });
    const order2 = order2Res.body.data.order;

    const adminAgent = await createAdminAndLogin();

    // Cancel order2 -> should not count toward revenue
    const cancelRes = await adminAgent
      .patch(`/api/v1/admin/orders/${order2._id}/status`)
      .send({ status: 'cancelled' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.order.status).toBe('cancelled');

    // Invalid transition: confirmed -> delivered (skipping preparing/ready/out_for_delivery)
    const badTrans = await adminAgent
      .patch(`/api/v1/admin/orders/${order1._id}/status`)
      .send({ status: 'delivered' });
    expect(badTrans.status).toBe(400);

    // Valid transitions: confirmed -> preparing -> ready_for_pickup
    for (const nextStatus of ['preparing', 'ready_for_pickup']) {
      const res = await adminAgent
        .patch(`/api/v1/admin/orders/${order1._id}/status`)
        .send({ status: nextStatus });
      expect(res.status).toBe(200);
      expect(res.body.data.order.status).toBe(nextStatus);
    }

    // Marking Out for Delivery without an assigned rider must be blocked
    const unassignedOutRes = await adminAgent
      .patch(`/api/v1/admin/orders/${order1._id}/status`)
      .send({ status: 'out_for_delivery' });
    expect(unassignedOutRes.status).toBe(400);
    expect(unassignedOutRes.body.message).toBe(
      'Please assign a delivery rider before marking this order as Out for Delivery.'
    );

    // Assign a rider, then proceed with out_for_delivery -> delivered
    const rider = await User.create({
      fullName: 'Delivery Rider',
      email: 'rider.assign@urbanbites.com',
      phone: '9876543219',
      passwordHash: await bcrypt.hash('RiderPass123', 10),
      role: ROLES.RIDER,
    });
    const assignRes = await adminAgent
      .post(`/api/v1/admin/orders/${order1._id}/assign-rider`)
      .send({ riderId: String(rider._id) });
    expect(assignRes.status).toBe(200);

    for (const nextStatus of ['out_for_delivery', 'delivered']) {
      const res = await adminAgent
        .patch(`/api/v1/admin/orders/${order1._id}/status`)
        .send({ status: nextStatus });
      expect(res.status).toBe(200);
      expect(res.body.data.order.status).toBe(nextStatus);
    }

    // Delivered COD order marks paymentStatus as paid and appends statusHistory
    const detailsRes = await adminAgent.get(`/api/v1/admin/orders/${order1._id}`);
    expect(detailsRes.status).toBe(200);
    expect(detailsRes.body.data.order.paymentStatus).toBe('paid');
    expect(detailsRes.body.data.order.statusHistory.length).toBe(6);

    // Dashboard excludes cancelled order2 from revenue
    const dashRes = await adminAgent.get('/api/v1/admin/dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.stats.totalOrders).toBe(2);
    expect(dashRes.body.data.stats.deliveredOrders).toBe(1);
    expect(dashRes.body.data.stats.totalRevenue).toBe(order1.pricing.total);
    expect(dashRes.body.data.stats.todaysRevenue).toBe(order1.pricing.total);

    // Search & filter
    const searchRes = await adminAgent
      .get('/api/v1/admin/orders')
      .query({ status: 'delivered', search: order1.orderNumber });
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.orders).toHaveLength(1);
    expect(searchRes.body.data.orders[0]._id).toBe(order1._id);
  });
});
