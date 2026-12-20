import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import mongoose from 'mongoose';
import { User } from '../src/modules/auth/user.model';
import authRoutes from '../src/modules/auth/auth.routes';
import inventoryRoutes from '../src/modules/inventory/inventory.routes';
import orderRoutes from '../src/modules/orders/order.routes';
import { InventoryItem } from '../src/modules/inventory/inventory.model';
import shipmentRoutes from '../src/modules/shipments/shipment.routes';
import { Order } from '../src/modules/orders/order.model';
import { Shipment } from '../src/modules/shipments/shipment.model';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/shipments', shipmentRoutes);
app.use('/api/v1/orders', orderRoutes);

let token = '';
let testUser: any;

beforeAll(async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/stockhub_test';
  await mongoose.connect(mongoUri);

  await User.deleteMany({});
  
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);
  
  testUser = await User.create({
    name: 'Test Admin',
    email: 'test@admin.com',
    passwordHash,
    role: 'admin'
  });
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase();
  await mongoose.connection.close();
});

describe('API Integration Tests', () => {
  it('should authenticate user and return a cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'test@admin.com', password: 'password123' });
    
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('test@admin.com');
    expect(res.headers['set-cookie']).toBeDefined();
    
    // Extract token for subsequent requests
    const cookies = res.headers['set-cookie'] as unknown as string[];
    const cookie = cookies?.[0] || '';
    token = cookie.split(';')[0]?.split('=')[1] || '';
  });

  it('should sign up a new user successfully and return auth token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({
        name: 'New Warehouse User',
        email: 'newuser@stockhub.com',
        password: 'securePassword123'
      });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe('newuser@stockhub.com');
    expect(res.body.name).toBe('New Warehouse User');
    expect(res.body.token).toBeDefined();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('should reject signup with already registered email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({
        name: 'Duplicate User',
        email: 'newuser@stockhub.com',
        password: 'password123'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('already registered');
  });

  it('should reject signup with invalid data (short password / invalid email)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({
        name: 'A',
        email: 'invalid-email',
        password: '123'
      });

    expect(res.status).toBe(400);
  });

  it('should allow login with the newly signed up user', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'newuser@stockhub.com',
        password: 'securePassword123'
      });

    expect(res.status).toBe(200);
    expect(res.body.email).toBe('newuser@stockhub.com');
    expect(res.body.token).toBeDefined();
  });

  it('should update password without requiring current password', async () => {
    const res = await request(app)
      .put('/api/v1/auth/password')
      .set('Cookie', `token=${token}`)
      .send({
        newPassword: 'brandNewPassword123'
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Password updated successfully');

    // Verify login works with new password
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'test@admin.com',
        password: 'brandNewPassword123'
      });
    expect(loginRes.status).toBe(200);
  });



  it('should reject unauthenticated access to inventory', async () => {
    const res = await request(app).get('/api/v1/inventory');
    expect(res.status).toBe(401);
  });

  it('should allow authenticated access to inventory', async () => {
    const res = await request(app)
      .get('/api/v1/inventory')
      .set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect(res.body.items).toBeDefined();
  });

  it('should provide next auto-generated shipment number', async () => {
    const res = await request(app)
      .get('/api/v1/shipments/next-shipment-number')
      .set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect(res.body.shipmentNumber).toMatch(/^SHP-\d{6}-\d{3}$/);
  });

  it('should provide next auto-generated tracking number', async () => {
    const res = await request(app)
      .get('/api/v1/shipments/next-tracking-number')
      .set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect(res.body.trackingNumber).toMatch(/^TRK\d+$/);
  });

  it('should automatically assign tracking number when creating a shipment without one', async () => {
    // Create a dummy order
    const order = await Order.create({ ...({} as any),
      orderNumber: 'ORD-TEST-1001',
      customerName: 'Acme Test Corp',
      items: [],
      status: 'Processing',
      totalAmount: 100,
      createdBy: testUser._id
    });

    const res = await request(app)
      .post('/api/v1/shipments')
      .set('Cookie', `token=${token}`)
      .send({
        orderId: order._id.toString(),
        carrier: 'FedEx'
      });

    expect(res.status).toBe(201);
    expect(res.body.trackingNumber).toBeDefined();
    expect(res.body.trackingNumber).toMatch(/^TRK\d+$/);
    expect(res.body.carrier).toBe('FedEx');
  });

  it('should respect custom tracking number when provided', async () => {
    const order = await Order.create({ ...({} as any),
      orderNumber: 'ORD-TEST-1002',
      customerName: 'Stark Test Corp',
      items: [],
      status: 'Processing',
      totalAmount: 200,
      createdBy: testUser._id
    });

    const res = await request(app)
      .post('/api/v1/shipments')
      .set('Cookie', `token=${token}`)
      .send({
        orderId: order._id.toString(),
        carrier: 'DHL',
        trackingNumber: 'CUSTOM-TRACK-999'
      });

    expect(res.status).toBe(201);
    expect(res.body.trackingNumber).toBe('CUSTOM-TRACK-999');
  });

  it('should respect pre-assigned shipment number when creating a shipment', async () => {
    const order = await Order.create({ ...({} as any),
      orderNumber: 'ORD-TEST-1003',
      customerName: 'Wayne Test Corp',
      items: [],
      status: 'Processing',
      totalAmount: 300,
      createdBy: testUser._id
    });

    const customShp = `SHP-999999-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
    const res = await request(app)
      .post('/api/v1/shipments')
      .set('Cookie', `token=${token}`)
      .send({
        orderId: order._id.toString(),
        shipmentNumber: customShp
      });

    expect(res.status).toBe(201);
    expect(res.body.shipmentNumber).toBe(customShp);
  });

  it('should mark shipment as Cancelled when a delivered order is cancelled and restock inventory', async () => {
    // 1. Create an inventory item with 50 units
    const item: any = await InventoryItem.create({ ...({} as any),
      name: 'Test Widget',
      SKU: `SKU-TEST-${Date.now()}`,
      category: 'Electronics',
      quantity: 50,
      reservedQuantity: 0,
      reorderThreshold: 10,
      unitCost: 25,
      supplierId: new mongoose.Types.ObjectId() as any
    });

    // 2. Create order with 5 units (starts in Processing, reserves 5 units)
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Cancel Test Customer',
        items: [{ inventoryItemId: item._id.toString(), quantity: 5, unitPrice: 25 }]
      });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body._id;

    // 3. Mark Delivered (deducts 5 units from quantity, auto-creates shipment)
    const delivRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Delivered' });
    expect(delivRes.status).toBe(200);

    // Check shipment was created
    const createdShipment = await Shipment.findOne({ orderId: orderId as any });
    expect(createdShipment).toBeDefined();
    expect(createdShipment?.status).toBe('Delivered');

    // Verify stock was deducted (50 - 5 = 45)
    const midItem = await InventoryItem.findById(item._id);
    expect(midItem?.quantity).toBe(45);

    // 4. User cancels the delivered order
    const cancelRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Cancelled' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('Cancelled');

    // 5. Assert shipment is now marked as Cancelled
    const updatedShipment = await Shipment.findOne({ orderId: orderId as any });
    expect(updatedShipment).toBeDefined();
    expect(updatedShipment?.status).toBe('Cancelled');

    // 6. Assert inventory was restocked back to 50
    const finalItem = await InventoryItem.findById(item._id);
    expect(finalItem?.quantity).toBe(50);
    expect(finalItem?.reservedQuantity).toBe(0);
  });

  it('should support creating orders with phone numbers and searching by phone', async () => {
    const item: any = await InventoryItem.create({ ...({} as any),
      name: 'Phone Test Widget',
      SKU: `SKU-PHONE-${Date.now()}`,
      category: 'Gadgets',
      quantity: 20,
      reservedQuantity: 0,
      reorderThreshold: 5,
      unitCost: 15,
      supplierId: new mongoose.Types.ObjectId() as any
    });

    const createRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Phone Support Customer',
        phoneNumber: '+1-555-0199',
        items: [{ inventoryItemId: item._id.toString(), quantity: 2, unitPrice: 15 }]
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.phoneNumber).toBe('+1-555-0199');
    expect(createRes.body.phone).toBe('+1-555-0199');

    // Search by phone number
    const searchRes = await request(app)
      .get('/api/v1/orders?search=555-0199')
      .set('Cookie', `token=${token}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.orders.length).toBeGreaterThanOrEqual(1);
    const found = searchRes.body.orders.find((o: any) => o._id === createRes.body._id);
    expect(found).toBeDefined();
    expect(found.phoneNumber).toBe('+1-555-0199');
  });

  it('should validate and reject invalid customer email or phone numbers on order creation', async () => {
    const item: any = await InventoryItem.create({ ...({} as any),
      name: 'Validation Test Widget',
      SKU: `SKU-VAL-${Date.now()}`,
      category: 'Gadgets',
      quantity: 10,
      reservedQuantity: 0,
      reorderThreshold: 2,
      unitCost: 10,
      supplierId: new mongoose.Types.ObjectId() as any
    });

    // Test invalid email
    const invalidEmailRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Invalid Email Cust',
        customerEmail: 'not-a-valid-email',
        phoneNumber: '+1-555-0199',
        items: [{ inventoryItemId: item._id.toString(), quantity: 1, unitPrice: 10 }]
      });
    expect(invalidEmailRes.status).toBe(400);
    expect(invalidEmailRes.body.message).toBe('Validation error');

    // Test invalid phone (letters / invalid characters)
    const invalidPhoneRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Invalid Phone Cust',
        customerEmail: 'valid@example.com',
        phoneNumber: 'abc-not-a-phone',
        items: [{ inventoryItemId: item._id.toString(), quantity: 1, unitPrice: 10 }]
      });
    expect(invalidPhoneRes.status).toBe(400);
    expect(invalidPhoneRes.body.message).toBe('Validation error');

    // Test phone too short (< 7 digits)
    const shortPhoneRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Short Phone Cust',
        customerEmail: 'valid@example.com',
        phoneNumber: '12345',
        items: [{ inventoryItemId: item._id.toString(), quantity: 1, unitPrice: 10 }]
      });
    expect(shortPhoneRes.status).toBe(400);
    expect(shortPhoneRes.body.message).toBe('Validation error');

    // Test valid email and phone succeeds
    const validRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Valid Cust',
        customerEmail: 'valid@example.com',
        phoneNumber: '+1 (555) 019-2834',
        items: [{ inventoryItemId: item._id.toString(), quantity: 1, unitPrice: 10 }]
      });
    expect(validRes.status).toBe(201);
    expect(validRes.body.customerEmail).toBe('valid@example.com');
  });

  it('should fetch shipment details by ID', async () => {
    const order = await Order.create({ ...({} as any),
      orderNumber: 'ORD-SHIP-ID-TEST',
      customerName: 'Shipment Detail Customer',
      phoneNumber: '+1-555-7788',
      items: [],
      status: 'Processing',
      totalAmount: 150,
      createdBy: testUser._id
    });

    const createShipmentRes = await request(app)
      .post('/api/v1/shipments')
      .set('Cookie', `token=${token}`)
      .send({
        orderId: order._id.toString(),
        carrier: 'UPS'
      });

    expect(createShipmentRes.status).toBe(201);
    const shipmentId = createShipmentRes.body._id;

    const getRes = await request(app)
      .get(`/api/v1/shipments/${shipmentId}`)
      .set('Cookie', `token=${token}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body._id).toBe(shipmentId);
    expect(getRes.body.carrier).toBe('UPS');
    expect(getRes.body.orderId.customerName).toBe('Shipment Detail Customer');
    expect(getRes.body.orderId.phoneNumber).toBe('+1-555-7788');
  });

  it('should auto-generate SKU based on selected category', async () => {
    const nextSkuRes = await request(app)
      .get('/api/v1/inventory/next-sku?category=Electronics')
      .set('Cookie', `token=${token}`);

    expect(nextSkuRes.status).toBe(200);
    expect(nextSkuRes.body.prefix).toBe('ELC');
    expect(nextSkuRes.body.sku).toMatch(/^ELC-\d{4,}$/);

    const createRes = await request(app)
      .post('/api/v1/inventory')
      .set('Cookie', `token=${token}`)
      .send({
        name: 'Auto SKU Headphones',
        category: 'Audio',
        quantity: 12,
        reorderThreshold: 5,
        unitCost: 1999,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.SKU).toMatch(/^AUD-\d{4,}$/);

    const nextAudioRes = await request(app)
      .get('/api/v1/inventory/next-sku?category=Audio')
      .set('Cookie', `token=${token}`);

    expect(nextAudioRes.status).toBe(200);
    expect(nextAudioRes.body.sku).not.toBe(createRes.body.SKU);
  });
});

