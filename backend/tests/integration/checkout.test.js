import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../../src/app.js';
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
  street: 'MG Road, Indiranagar',
  landmark: 'Near Metro',
  city: 'Bengaluru',
  state: 'Karnataka',
  pinCode: '560038',
};

describe('Checkout, Address & Order Integration', () => {
  it('rejects unauthenticated requests and empty cart orders', async () => {
    expect((await request(app).get('/api/v1/addresses')).status).toBe(401);
    expect((await request(app).post('/api/v1/orders').send({ paymentMethod: 'cod', newAddress: validAddress })).status).toBe(401);

    const agent = request.agent(app);
    await agent.post('/api/v1/auth/signup').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@urbanbites.com',
      phone: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    const emptyOrder = await agent.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      newAddress: validAddress,
    });
    expect(emptyOrder.status).toBe(400);
  });

  it('validates Indian mobile/PIN, places COD order with new & saved address, prevents duplicates, and clears cart', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/signup').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@urbanbites.com',
      phone: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    await agent.post('/api/v1/cart/items').send({ dishId: 'classic-burger', quantity: 2 });

    // Invalid PIN code
    const badAddr = await agent.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      newAddress: { ...validAddress, pinCode: '00012' },
    });
    expect(badAddr.status).toBe(400);

    // Valid COD order with newAddress + idempotencyKey
    const orderRes = await agent.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      newAddress: validAddress,
      idempotencyKey: 'idem-1',
    });
    expect(orderRes.status).toBe(201);
    const order = orderRes.body.data.order;
    expect(order.paymentMethod).toBe('cod');
    expect(order.paymentStatus).toBe('pending');
    expect(order.statusHistory).toHaveLength(2);
    expect(order.statusHistory[0].status).toBe('pending');
    expect(order.statusHistory[1].status).toBe('confirmed');
    expect(order.pricing.subtotal).toBe(298);
    expect(order.pricing.deliveryFee).toBe(40);
    expect(order.pricing.taxAmount).toBe(15);
    expect(order.pricing.total).toBe(353);

    // Cart is cleared
    const cartAfter = await agent.get('/api/v1/cart');
    expect(cartAfter.body.data.itemCount).toBe(0);

    // Duplicate submission with same idempotencyKey returns existing order
    const dupRes = await agent.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      newAddress: validAddress,
      idempotencyKey: 'idem-1',
    });
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.order._id).toBe(order._id);

    // Saved address is available for next order
    const addrList = await agent.get('/api/v1/addresses');
    expect(addrList.body.data.addresses).toHaveLength(1);
    const savedId = addrList.body.data.addresses[0]._id;

    await agent.post('/api/v1/cart/items').send({ dishId: 'margherita-pizza', quantity: 2 });
    const secondOrder = await agent.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      addressId: savedId,
    });
    expect(secondOrder.status).toBe(201);
    // 249 * 2 = 498 (< 499 -> 40 delivery)
    expect(secondOrder.body.data.order.pricing.subtotal).toBe(498);
  });

  it('returns 501 for unconfigured Razorpay and preserves the cart, and isolates orders per customer', async () => {
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    await agentA.post('/api/v1/auth/signup').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@urbanbites.com',
      phone: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    await agentB.post('/api/v1/auth/signup').send({
      fullName: 'Priya Verma',
      email: 'priya@urbanbites.com',
      phone: '9876543211',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    await agentA.post('/api/v1/cart/items').send({ dishId: 'classic-burger', quantity: 1 });

    const rzpRes = await agentA.post('/api/v1/orders').send({
      paymentMethod: 'razorpay',
      newAddress: validAddress,
    });
    expect(rzpRes.status).toBe(501);

    // Cart is preserved when Razorpay fails/is unconfigured
    const cartA = await agentA.get('/api/v1/cart');
    expect(cartA.body.data.itemCount).toBe(1);

    // Place COD order as A and verify B cannot read it
    const codRes = await agentA.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      newAddress: validAddress,
    });
    const orderId = codRes.body.data.order._id;
    const readByB = await agentB.get(`/api/v1/orders/${orderId}`);
    expect(readByB.status).toBe(404);

    // Invalid ObjectId returns 400
    const badId = await agentA.get('/api/v1/orders/not-a-valid-id');
    expect(badId.status).toBe(400);

    // Place a second order as A -> GET /api/v1/orders returns newest first; B sees 0 orders
    await agentA.post('/api/v1/cart/items').send({ dishId: 'margherita-pizza', quantity: 1 });
    const secondRes = await agentA.post('/api/v1/orders').send({
      paymentMethod: 'cod',
      newAddress: validAddress,
    });

    const listA = await agentA.get('/api/v1/orders');
    expect(listA.status).toBe(200);
    expect(listA.body.data.orders).toHaveLength(2);
    expect(listA.body.data.orders[0]._id).toBe(secondRes.body.data.order._id);
    expect(listA.body.data.orders[1]._id).toBe(orderId);

    const listB = await agentB.get('/api/v1/orders');
    expect(listB.status).toBe(200);
    expect(listB.body.data.orders).toHaveLength(0);
  });
});
