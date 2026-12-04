import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../../src/app.js';
import { Cart } from '../../src/models/cart.model.js';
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
});

const validUser = {
  fullName: 'Aarav Sharma',
  email: 'aarav@urbanbites.com',
  phone: '+91 98765 43210',
  password: 'Password123',
  confirmPassword: 'Password123',
};

describe('Auth & Cart Integration', () => {
  it('registers a customer, hashes password, never exposes passwordHash, and rejects duplicate email', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('aarav@urbanbites.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie']).toBeDefined();

    const dbUser = await User.findOne({ email: 'aarav@urbanbites.com' }).select('+passwordHash');
    expect(dbUser.passwordHash).not.toBe(validUser.password);

    const dup = await request(app).post('/api/v1/auth/signup').send(validUser);
    expect(dup.status).toBe(409);
  });

  it('rejects invalid login credentials and authenticates valid login', async () => {
    await request(app).post('/api/v1/auth/signup').send(validUser);

    const bad = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword1' });
    expect(bad.status).toBe(401);

    const good = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password, rememberMe: true });
    expect(good.status).toBe(200);
    expect(good.body.data.user.email).toBe(validUser.email);
  });

  it('rejects unauthenticated requests to protected auth and cart routes', async () => {
    const me = await request(app).get('/api/v1/auth/me');
    expect(me.status).toBe(401);

    const cart = await request(app).get('/api/v1/cart');
    expect(cart.status).toBe(401);

    const add = await request(app)
      .post('/api/v1/cart/items')
      .send({ dishId: 'classic-burger', quantity: 2 });
    expect(add.status).toBe(401);
  });

  it('persists cart across logout/login, enforces server pricing, and isolates carts per customer', async () => {
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    await agentA.post('/api/v1/auth/signup').send(validUser);
    await agentB.post('/api/v1/auth/signup').send({
      fullName: 'Priya Verma',
      email: 'priya@urbanbites.com',
      phone: '9876543211',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    // Attempt to tamper with price on client payload -> server must ignore and use 149
    const addRes = await agentA.post('/api/v1/cart/items').send({
      dishId: 'classic-burger',
      quantity: 3,
      price: 1,
    });
    expect(addRes.status).toBe(200);
    expect(addRes.body.data.itemCount).toBe(3);
    expect(addRes.body.data.items[0].unitPrice).toBe(149);
    expect(addRes.body.data.subtotal).toBe(447);

    // Customer B has an isolated empty cart
    const cartB = await agentB.get('/api/v1/cart');
    expect(cartB.status).toBe(200);
    expect(cartB.body.data.itemCount).toBe(0);
    expect(cartB.body.data.items).toHaveLength(0);

    // Customer A logs out and back in -> cart is still persisted
    await agentA.post('/api/v1/auth/logout');
    const afterLogout = await agentA.get('/api/v1/cart');
    expect(afterLogout.status).toBe(401);

    await agentA.post('/api/v1/auth/login').send({
      email: validUser.email,
      password: validUser.password,
    });
    const restored = await agentA.get('/api/v1/cart');
    expect(restored.status).toBe(200);
    expect(restored.body.data.itemCount).toBe(3);
    expect(restored.body.data.subtotal).toBe(447);
  });

  it('updates item quantity, rejects invalid quantities, removes items, and keeps carts isolated', async () => {
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    await agentA.post('/api/v1/auth/signup').send(validUser);
    await agentB.post('/api/v1/auth/signup').send({
      fullName: 'Priya Verma',
      email: 'priya@urbanbites.com',
      phone: '9876543211',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    await agentA.post('/api/v1/cart/items').send({ dishId: 'classic-burger', quantity: 1 });
    await agentA.post('/api/v1/cart/items').send({ dishId: 'margherita-pizza', quantity: 1 });
    await agentB.post('/api/v1/cart/items').send({ dishId: 'french-fries', quantity: 2 });

    // Increase classic-burger to 3
    const incRes = await agentA
      .patch('/api/v1/cart/items/classic-burger')
      .send({ quantity: 3 });
    expect(incRes.status).toBe(200);
    expect(incRes.body.data.itemCount).toBe(4);
    expect(incRes.body.data.subtotal).toBe(149 * 3 + 249);

    // Decrease classic-burger to 2
    const decRes = await agentA
      .patch('/api/v1/cart/items/classic-burger')
      .send({ quantity: 2 });
    expect(decRes.status).toBe(200);
    expect(decRes.body.data.itemCount).toBe(3);
    expect(decRes.body.data.subtotal).toBe(149 * 2 + 249);

    // Reject 0, negative, and non-integer quantities
    expect((await agentA.patch('/api/v1/cart/items/classic-burger').send({ quantity: 0 })).status).toBe(400);
    expect((await agentA.patch('/api/v1/cart/items/classic-burger').send({ quantity: -2 })).status).toBe(400);
    expect((await agentA.patch('/api/v1/cart/items/classic-burger').send({ quantity: 1.5 })).status).toBe(400);

    // Remove one product
    const remOne = await agentA.delete('/api/v1/cart/items/classic-burger');
    expect(remOne.status).toBe(200);
    expect(remOne.body.data.items).toHaveLength(1);
    expect(remOne.body.data.subtotal).toBe(249);

    // Remove final product -> empty cart
    const remLast = await agentA.delete('/api/v1/cart/items/margherita-pizza');
    expect(remLast.status).toBe(200);
    expect(remLast.body.data.items).toHaveLength(0);
    expect(remLast.body.data.itemCount).toBe(0);
    expect(remLast.body.data.subtotal).toBe(0);

    // Customer B's cart is unaffected
    const cartB = await agentB.get('/api/v1/cart');
    expect(cartB.status).toBe(200);
    expect(cartB.body.data.itemCount).toBe(2);
    expect(cartB.body.data.subtotal).toBe(99 * 2);
  });
});
