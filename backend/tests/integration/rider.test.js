import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../../src/app.js';
import {
  DELIVERY_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  ROLES,
} from '../../src/constants/index.js';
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
  await Order.syncIndexes();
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

async function createAndLogin(role, email, fullName = 'Test User') {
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

const validAddress = {
  fullName: 'Aarav Sharma',
  mobile: '9876543210',
  houseNo: 'B-402',
  street: 'MG Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pinCode: '560001',
};

describe('Rider Dashboard & Delivery Workflow Integration', () => {
  it('enforces strict role separation across Rider, Admin, and Customer APIs', async () => {
    const { agent: adminAgent } = await createAndLogin(ROLES.ADMIN, 'admin@rider.test');
    const { agent: customerAgent } = await createAndLogin(ROLES.CUSTOMER, 'cust@rider.test');
    const { agent: riderAgent } = await createAndLogin(ROLES.RIDER, 'rider@rider.test');

    // Customer & Admin cannot access Rider APIs (no rider cookie -> 401)
    expect((await customerAgent.get('/api/v1/rider/dashboard')).status).toBe(401);
    expect((await adminAgent.get('/api/v1/rider/dashboard')).status).toBe(401);
    expect((await customerAgent.get('/api/v1/rider/orders')).status).toBe(401);

    // Rider cannot access Admin or Customer-only APIs (no admin/customer cookie -> 401)
    expect((await riderAgent.get('/api/v1/admin/dashboard')).status).toBe(401);
    expect((await riderAgent.get('/api/v1/cart')).status).toBe(401);
    expect((await riderAgent.get('/api/v1/addresses')).status).toBe(401);
    expect((await riderAgent.get('/api/v1/orders')).status).toBe(401);

    // Rider can access Rider dashboard
    const riderDash = await riderAgent.get('/api/v1/rider/dashboard');
    expect(riderDash.status).toBe(200);
    expect(riderDash.body.data.stats.totalAssigned).toBe(0);
  });

  it('supports Admin rider assignment, rider isolation, valid workflow transitions, and COD payment settlement', async () => {
    const { agent: adminAgent } = await createAndLogin(ROLES.ADMIN, 'admin2@rider.test', 'Admin');
    const { agent: customerAgent } = await createAndLogin(
      ROLES.CUSTOMER,
      'cust2@rider.test',
      'Aarav'
    );
    const { agent: riderAAgent, user: riderA } = await createAndLogin(
      ROLES.RIDER,
      'ridera@rider.test',
      'Rider A'
    );
    const { agent: riderBAgent } = await createAndLogin(
      ROLES.RIDER,
      'riderb@rider.test',
      'Rider B'
    );

    // Customer places COD order
    await customerAgent
      .post('/api/v1/cart/items')
      .send({ dishId: 'classic-burger', quantity: 2 });
    const placeRes = await customerAgent.post('/api/v1/orders').send({
      newAddress: validAddress,
      paymentMethod: 'cod',
    });
    expect(placeRes.status).toBe(201);
    const orderId = placeRes.body.data.order._id;

    // Admin lists riders & assigns order to Rider A
    const ridersList = await adminAgent.get('/api/v1/admin/riders');
    expect(ridersList.status).toBe(200);
    expect(ridersList.body.data.riders.length).toBe(2);

    const assignRes = await adminAgent
      .post(`/api/v1/admin/orders/${orderId}/assign-rider`)
      .send({ riderId: String(riderA._id) });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.order.deliveryStatus).toBe(DELIVERY_STATUS.ASSIGNED);

    // Rider B cannot view or mutate Rider A's order
    const riderBOrders = await riderBAgent.get('/api/v1/rider/orders');
    expect(riderBOrders.status).toBe(200);
    expect(riderBOrders.body.data.orders).toHaveLength(0);

    const riderBAccept = await riderBAgent.patch(`/api/v1/rider/orders/${orderId}/accept`);
    expect(riderBAccept.status).toBe(403);

    // Invalid transition: Rider A cannot confirm pickup or deliver before accepting
    expect(
      (await riderAAgent.patch(`/api/v1/rider/orders/${orderId}/pickup`)).status
    ).toBe(400);
    expect(
      (await riderAAgent.patch(`/api/v1/rider/orders/${orderId}/deliver`)).status
    ).toBe(400);

    // Step 3: Rider A accepts assignment
    const acceptRes = await riderAAgent.patch(`/api/v1/rider/orders/${orderId}/accept`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.order.deliveryStatus).toBe(DELIVERY_STATUS.ACCEPTED);

    // Cannot pickup before order is Ready for Pickup
    expect(
      (await riderAAgent.patch(`/api/v1/rider/orders/${orderId}/pickup`)).status
    ).toBe(400);

    // Admin advances kitchen workflow to Ready for Pickup
    await adminAgent
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .send({ status: ORDER_STATUS.CONFIRMED });
    await adminAgent
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .send({ status: ORDER_STATUS.PREPARING });
    await adminAgent
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .send({ status: ORDER_STATUS.READY_FOR_PICKUP });

    // Step 4: Rider A confirms pickup
    const pickupRes = await riderAAgent.patch(`/api/v1/rider/orders/${orderId}/pickup`);
    expect(pickupRes.status).toBe(200);
    expect(pickupRes.body.data.order.deliveryStatus).toBe(DELIVERY_STATUS.PICKED_UP);

    // Step 5: Rider A marks Out for Delivery
    const outRes = await riderAAgent.patch(
      `/api/v1/rider/orders/${orderId}/out-for-delivery`
    );
    expect(outRes.status).toBe(200);
    expect(outRes.body.data.order.deliveryStatus).toBe(DELIVERY_STATUS.OUT_FOR_DELIVERY);
    expect(outRes.body.data.order.status).toBe(ORDER_STATUS.OUT_FOR_DELIVERY);

    // Step 6: Rider A completes delivery (COD becomes paid)
    const deliverRes = await riderAAgent.patch(`/api/v1/rider/orders/${orderId}/deliver`);
    expect(deliverRes.status).toBe(200);
    expect(deliverRes.body.data.order.deliveryStatus).toBe(DELIVERY_STATUS.DELIVERED);
    expect(deliverRes.body.data.order.status).toBe(ORDER_STATUS.DELIVERED);
    expect(deliverRes.body.data.order.paymentStatus).toBe(PAYMENT_STATUS.PAID);

    // Duplicate delivery completion is rejected
    const dupDeliverRes = await riderAAgent.patch(
      `/api/v1/rider/orders/${orderId}/deliver`
    );
    expect(dupDeliverRes.status).toBe(400);

    // Cannot assign a delivered order
    const reassignDelivered = await adminAgent
      .post(`/api/v1/admin/orders/${orderId}/assign-rider`)
      .send({ riderId: String(riderA._id) });
    expect(reassignDelivered.status).toBe(400);

    // Rider dashboard stats & history reflect completion
    const dashRes = await riderAAgent.get('/api/v1/rider/dashboard');
    expect(dashRes.body.data.stats).toEqual({
      totalAssigned: 1,
      activeDeliveries: 0,
      completedDeliveries: 1,
      todaysDeliveries: 1,
    });

    const histRes = await riderAAgent.get('/api/v1/rider/history');
    expect(histRes.status).toBe(200);
    expect(histRes.body.data.orders).toHaveLength(1);
    expect(histRes.body.data.orders[0]._id).toBe(orderId);
  });

  it('manages rider accounts securely, filters busy riders, prevents concurrent double-assignment, and restores availability after delivery or cancellation', async () => {
    const { agent: adminAgent } = await createAndLogin(ROLES.ADMIN, 'admin3@rider.test', 'Admin');
    const { agent: customerAgent } = await createAndLogin(
      ROLES.CUSTOMER,
      'cust3@rider.test',
      'Customer'
    );

    // Admin creates a rider account
    const createRiderRes = await adminAgent.post('/api/v1/admin/riders').send({
      fullName: 'Karan Rider',
      email: 'karan@rider.test',
      phone: '9876543211',
      password: 'RiderPassword123',
      confirmPassword: 'RiderPassword123',
    });
    expect(createRiderRes.status).toBe(201);
    expect(createRiderRes.body.data.rider.email).toBe('karan@rider.test');
    expect(createRiderRes.body.data.rider.passwordHash).toBeUndefined();
    const riderId = createRiderRes.body.data.rider._id;

    // Duplicate email rejected
    const dupRes = await adminAgent.post('/api/v1/admin/riders').send({
      fullName: 'Karan Dup',
      email: 'karan@rider.test',
      phone: '9876543212',
      password: 'RiderPassword123',
      confirmPassword: 'RiderPassword123',
    });
    expect(dupRes.status).toBe(409);

    // Customer and Rider cannot create Rider accounts
    expect(
      (
        await customerAgent.post('/api/v1/admin/riders').send({
          fullName: 'Bad',
          email: 'bad@rider.test',
          phone: '9876543213',
          password: 'RiderPassword123',
        })
      ).status
    ).toBe(401);

    const riderAgent = request.agent(app);
    await riderAgent.post('/api/v1/auth/login').send({
      email: 'karan@rider.test',
      password: 'RiderPassword123',
    });
    expect(
      (
        await riderAgent.post('/api/v1/admin/riders').send({
          fullName: 'Bad2',
          email: 'bad2@rider.test',
          phone: '9876543214',
          password: 'RiderPassword123',
        })
      ).status
    ).toBe(401);

    // Create two customer orders
    await customerAgent
      .post('/api/v1/cart/items')
      .send({ dishId: 'classic-burger', quantity: 1 });
    const ord1 = (
      await customerAgent.post('/api/v1/orders').send({
        newAddress: validAddress,
        paymentMethod: 'cod',
      })
    ).body.data.order;

    await customerAgent
      .post('/api/v1/cart/items')
      .send({ dishId: 'margherita-pizza', quantity: 1 });
    const ord2 = (
      await customerAgent.post('/api/v1/orders').send({
        newAddress: validAddress,
        paymentMethod: 'cod',
      })
    ).body.data.order;

    // Rider initially appears in availableOnly=true
    const availBefore = await adminAgent.get('/api/v1/admin/riders?availableOnly=true');
    expect(availBefore.body.data.riders).toHaveLength(1);
    expect(availBefore.body.data.riders[0].isAvailable).toBe(true);

    // Concurrent assignment of the same rider to two orders: only 1 succeeds
    const [res1, res2] = await Promise.all([
      adminAgent.post(`/api/v1/admin/orders/${ord1._id}/assign-rider`).send({ riderId }),
      adminAgent.post(`/api/v1/admin/orders/${ord2._id}/assign-rider`).send({ riderId }),
    ]);
    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const assignedOrderId = res1.status === 200 ? ord1._id : ord2._id;
    const otherOrderId = res1.status === 200 ? ord2._id : ord1._id;

    // Busy rider does not appear in availableOnly=true while assigned
    const availAssigned = await adminAgent.get('/api/v1/admin/riders?availableOnly=true');
    expect(availAssigned.body.data.riders).toHaveLength(0);

    // Explicit busy rejection when trying to assign to another order
    const busyReject = await adminAgent
      .post(`/api/v1/admin/orders/${otherOrderId}/assign-rider`)
      .send({ riderId });
    expect(busyReject.status).toBe(409);

    // Rider accepts -> still excluded from availableOnly=true
    await riderAgent.patch(`/api/v1/rider/orders/${assignedOrderId}/accept`);
    const availAccepted = await adminAgent.get('/api/v1/admin/riders?availableOnly=true');
    expect(availAccepted.body.data.riders).toHaveLength(0);

    // Cancel assigned order -> rider is released and becomes available again
    const cancelRes = await adminAgent
      .patch(`/api/v1/admin/orders/${assignedOrderId}/status`)
      .send({ status: ORDER_STATUS.CANCELLED });
    expect(cancelRes.status).toBe(200);

    const availAfterCancel = await adminAgent.get('/api/v1/admin/riders?availableOnly=true');
    expect(availAfterCancel.body.data.riders).toHaveLength(1);
    expect(availAfterCancel.body.data.riders[0]._id).toBe(riderId);

    // Assign to otherOrderId -> kitchen ready -> pickup -> out for delivery -> delivered
    await adminAgent.post(`/api/v1/admin/orders/${otherOrderId}/assign-rider`).send({ riderId });
    await riderAgent.patch(`/api/v1/rider/orders/${otherOrderId}/accept`);
    await adminAgent
      .patch(`/api/v1/admin/orders/${otherOrderId}/status`)
      .send({ status: ORDER_STATUS.CONFIRMED });
    await adminAgent
      .patch(`/api/v1/admin/orders/${otherOrderId}/status`)
      .send({ status: ORDER_STATUS.PREPARING });
    await adminAgent
      .patch(`/api/v1/admin/orders/${otherOrderId}/status`)
      .send({ status: ORDER_STATUS.READY_FOR_PICKUP });
    await riderAgent.patch(`/api/v1/rider/orders/${otherOrderId}/pickup`);
    await riderAgent.patch(`/api/v1/rider/orders/${otherOrderId}/out-for-delivery`);

    // Out for delivery -> excluded from availableOnly=true
    const availOut = await adminAgent.get('/api/v1/admin/riders?availableOnly=true');
    expect(availOut.body.data.riders).toHaveLength(0);

    // Complete delivery -> rider automatically becomes available again
    await riderAgent.patch(`/api/v1/rider/orders/${otherOrderId}/deliver`);
    const availDone = await adminAgent.get('/api/v1/admin/riders?availableOnly=true');
    expect(availDone.body.data.riders).toHaveLength(1);
    expect(availDone.body.data.riders[0].isAvailable).toBe(true);
  });
});
