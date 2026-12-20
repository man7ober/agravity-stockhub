import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import authRoutes from './modules/auth/auth.routes';
import inventoryRoutes from './modules/inventory/inventory.routes';
import orderRoutes from './modules/orders/order.routes';
import shipmentRoutes from './modules/shipments/shipment.routes';
import supplierRoutes from './modules/suppliers/supplier.routes';
import deliveryPartnerRoutes from './modules/delivery-partners/delivery-partner.routes';
import reportRoutes from './modules/reports/report.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import path from 'path';
import { User } from './modules/auth/user.model';
import { InventoryItem } from './modules/inventory/inventory.model';
import { seedDummyData, ensureMinimumCategoryItems } from './utils/seed-dummy';
import { ensureDefaultDeliveryPartners } from './modules/delivery-partners/delivery-partner.controller';

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Connect to MongoDB with retry & initial admin verification
const connectWithRetry = async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/stockhub';
  const maxRetries = 10;
  let retries = 0;

  while (retries < maxRetries) {
    try {
      await mongoose.connect(mongoUri);
      console.log('MongoDB connected successfully');

      // Ensure default admin user exists
      try {
        const adminExists = await User.findOne({ email: 'admin@stockhub.com' });
        if (!adminExists) {
          const salt = await bcrypt.genSalt(10);
          const passwordHash = await bcrypt.hash('admin123', salt);
          await User.create({
            name: 'Admin User',
            email: 'admin@stockhub.com',
            passwordHash,
            role: 'admin',
          });
          console.log('Default admin user created: admin@stockhub.com / admin123');
        }

        // Auto-seed initial warehouse data if inventory is completely empty
        const itemCount = await InventoryItem.countDocuments();
        if (itemCount === 0) {
          console.log('Database has 0 inventory items. Auto-seeding initial warehouse data...');
          await seedDummyData(false);
          console.log('Initial warehouse data auto-seeded successfully!');
        }

        // Ensure every category has at least 5 items & default delivery partners exist
        await Promise.all([
          ensureMinimumCategoryItems(5),
          ensureDefaultDeliveryPartners(),
        ]);

        // Migrate any shipments with status 'Delayed' to 'In Transit'
        try {
          const migRes = await mongoose.connection.collection('shipments').updateMany(
            { status: { $regex: /^delayed$/i } },
            { $set: { status: 'In Transit' } }
          );
          if (migRes.modifiedCount > 0) {
            console.log(`Migrated ${migRes.modifiedCount} shipments with status "Delayed" to "In Transit"`);
          }
        } catch (migErr) {
          console.error('Error migrating Delayed shipments:', migErr);
        }
      } catch (seedErr) {
        console.error('Error verifying default admin / initial seed:', seedErr);
      }

      break;
    } catch (err) {
      retries += 1;
      console.error(`MongoDB connection failed (attempt ${retries}/${maxRetries}):`, err);
      if (retries >= maxRetries) {
        console.error('Max MongoDB connection retries reached.');
        break;
      }
      await new Promise((res) => setTimeout(res, 3000));
    }
  }
};

connectWithRetry();

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/shipments', shipmentRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
app.use('/api/v1/delivery-partners', deliveryPartnerRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(Number(port), '0.0.0.0', () => {
  console.log(`Backend running on port ${port}`);
});

