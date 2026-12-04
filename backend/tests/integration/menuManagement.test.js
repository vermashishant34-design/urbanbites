import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../../src/app.js';
import { ROLES } from '../../src/constants/index.js';
import { Address } from '../../src/models/address.model.js';
import { Cart } from '../../src/models/cart.model.js';
import { Category } from '../../src/models/category.model.js';
import { FoodItem } from '../../src/models/food.model.js';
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
  await FoodItem.deleteMany({});
  await Category.deleteMany({});
});

async function createAndLogin(role, email) {
  const password = 'Password123!';
  await User.create({
    fullName: role === ROLES.ADMIN ? 'Menu Admin' : 'Menu Customer',
    email,
    phone: '9876543210',
    passwordHash: await bcrypt.hash(password, 10),
    role,
  });

  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return agent;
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

describe('Admin Menu & Category Management Integration', () => {
  it('allows Admin to create, update, toggle availability, and soft-delete food items while blocking Customers (403)', async () => {
    const adminAgent = await createAndLogin(ROLES.ADMIN, 'admin@menu.test');
    const customerAgent = await createAndLogin(ROLES.CUSTOMER, 'cust@menu.test');

    // Customer cannot create food item (no admin cookie -> 401)
    const custCreateRes = await customerAgent.post('/api/v1/admin/menu/items').send({
      name: 'Hacker Burger',
      price: 99,
      category: 'burgers',
      image: '/api/ide/v1/text_to_image?key=classic-burger',
    });
    expect(custCreateRes.status).toBe(401);

    // Admin creates a new food item
    const createRes = await adminAgent.post('/api/v1/admin/menu/items').send({
      name: 'Truffle Mushroom Burger',
      description: 'Wild mushrooms with aged cheddar',
      price: 299,
      category: 'burgers',
      image: '/api/ide/v1/text_to_image?key=classic-burger',
      isVeg: true,
      prepTime: '18 mins',
      isAvailable: true,
    });
    expect(createRes.status).toBe(201);
    const createdDish = createRes.body.data.dish;
    expect(createdDish.name).toBe('Truffle Mushroom Burger');
    expect(createdDish.price).toBe(299);

    // Appears in public menu
    const publicMenuRes = await request(app).get('/api/v1/menu');
    expect(publicMenuRes.status).toBe(200);
    expect(
      publicMenuRes.body.data.dishes.some((d) => d.id === createdDish.id)
    ).toBe(true);

    // Customer cannot update food item or availability
    const custUpdateRes = await customerAgent
      .patch(`/api/v1/admin/menu/items/${createdDish._id}`)
      .send({ price: 1 });
    expect(custUpdateRes.status).toBe(401);

    const custAvailRes = await customerAgent
      .patch(`/api/v1/admin/menu/items/${createdDish._id}/availability`)
      .send({ isAvailable: false });
    expect(custAvailRes.status).toBe(401);

    // Admin updates price and availability
    const updateRes = await adminAgent
      .patch(`/api/v1/admin/menu/items/${createdDish._id}`)
      .send({ price: 319, name: 'Wild Truffle Burger' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.dish.price).toBe(319);

    const availRes = await adminAgent
      .patch(`/api/v1/admin/menu/items/${createdDish._id}/availability`)
      .send({ isAvailable: false });
    expect(availRes.status).toBe(200);
    expect(availRes.body.data.dish.isAvailable).toBe(false);

    // Out-of-stock item cannot be added to cart
    const addOutStockRes = await customerAgent
      .post('/api/v1/cart/items')
      .send({ dishId: createdDish.id, quantity: 1 });
    expect(addOutStockRes.status).toBe(400);
  });

  it('prevents out-of-stock or soft-deleted items from being ordered while preserving historical orders', async () => {
    const adminAgent = await createAndLogin(ROLES.ADMIN, 'admin2@menu.test');
    const customerAgent = await createAndLogin(ROLES.CUSTOMER, 'cust2@menu.test');

    // Customer adds Classic Burger and places an order
    await customerAgent
      .post('/api/v1/cart/items')
      .send({ dishId: 'classic-burger', quantity: 2 });

    const orderRes = await customerAgent.post('/api/v1/orders').send({
      newAddress: validAddress,
      paymentMethod: 'cod',
    });
    expect(orderRes.status).toBe(201);
    const placedOrderId = orderRes.body.data.order._id;
    expect(orderRes.body.data.order.items[0].unitPrice).toBe(149);

    // Admin soft-deletes Classic Burger
    const delRes = await adminAgent.delete('/api/v1/admin/menu/items/classic-burger');
    expect(delRes.status).toBe(200);

    // Historical order remains completely intact
    const histRes = await customerAgent.get(`/api/v1/orders/${placedOrderId}`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.data.order.items[0].name).toBe('Classic Burger');
    expect(histRes.body.data.order.items[0].unitPrice).toBe(149);

    // Inactive dish cannot be added to cart
    const addDeletedRes = await customerAgent
      .post('/api/v1/cart/items')
      .send({ dishId: 'classic-burger', quantity: 1 });
    expect(addDeletedRes.status).toBe(404);

    // If an item was in cart and then became out of stock, checkout must reject it
    await customerAgent
      .post('/api/v1/cart/items')
      .send({ dishId: 'margherita-pizza', quantity: 1 });

    await adminAgent
      .patch('/api/v1/admin/menu/items/margherita-pizza/availability')
      .send({ isAvailable: false });

    const blockedOrderRes = await customerAgent.post('/api/v1/orders').send({
      newAddress: validAddress,
      paymentMethod: 'cod',
    });
    expect(blockedOrderRes.status).toBe(400);
  });

  it('manages categories safely and blocks unsafe category deletion', async () => {
    const adminAgent = await createAndLogin(ROLES.ADMIN, 'admin3@menu.test');

    // Create category
    const createCat = await adminAgent
      .post('/api/v1/admin/categories')
      .send({ name: 'Combos' });
    expect(createCat.status).toBe(201);
    const comboId = createCat.body.data.category._id;

    // Duplicate category rejected
    const dupCat = await adminAgent
      .post('/api/v1/admin/categories')
      .send({ name: 'combos' });
    expect(dupCat.status).toBe(409);

    // Rename category
    const renameCat = await adminAgent
      .patch(`/api/v1/admin/categories/${comboId}`)
      .send({ name: 'Value Combos' });
    expect(renameCat.status).toBe(200);
    expect(renameCat.body.data.category.name).toBe('Value Combos');

    // Add dish to Combos
    await adminAgent.post('/api/v1/admin/menu/items').send({
      name: 'Burger Meal Combo',
      price: 299,
      category: 'combos',
      image: '/api/ide/v1/text_to_image?key=classic-burger',
    });

    // Unsafe delete without reassignment must fail (409)
    const unsafeDel = await adminAgent.delete(`/api/v1/admin/categories/${comboId}`);
    expect(unsafeDel.status).toBe(409);

    // Safe delete with reassignment succeeds
    const safeDel = await adminAgent.delete(
      `/api/v1/admin/categories/${comboId}?reassignTo=burgers`
    );
    expect(safeDel.status).toBe(200);

    const reassignedDish = await FoodItem.findOne({ name: 'Burger Meal Combo' });
    expect(reassignedDish.category).toBe('burgers');
  });

  it('validates uploaded menu images via magic bytes and rejects invalid payloads', async () => {
    const adminAgent = await createAndLogin(ROLES.ADMIN, 'admin4@menu.test');

    // Minimal valid 1x1 PNG bytes
    const pngBase64 = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]).toString('base64');

    const okUpload = await adminAgent.post('/api/v1/admin/menu/upload-image').send({
      filename: 'test.png',
      mimeType: 'image/png',
      data: `data:image/png;base64,${pngBase64}`,
    });
    expect(okUpload.status).toBe(201);
    expect(okUpload.body.data.imageUrl).toMatch(/^\/api\/uploads\/menu\/.*\.png$/);

    // Spoofed PNG (plain text bytes) must fail
    const badUpload = await adminAgent.post('/api/v1/admin/menu/upload-image').send({
      filename: 'fake.png',
      mimeType: 'image/png',
      data: Buffer.from('not-actually-a-png-file').toString('base64'),
    });
    expect(badUpload.status).toBe(400);
  });
});
