import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
import { Order } from '../modules/orders/order.model';
import { Shipment } from '../modules/shipments/shipment.model';
import { generateTrackingNumber } from '../modules/shipments/shipment.utils';

async function backfillMissingShipments() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/stockhub');

  const orders = await Order.find({
    status: 'Delivered'
  }).sort({ createdAt: 1 });

  console.log(`Checking ${orders.length} delivered order(s)...`);

  let createdCount = 0;
  for (const order of orders) {
    const existing = await Shipment.findOne({ orderId: order._id } as any);
    if (!existing) {
      const trackingNumber = await generateTrackingNumber();
      const isDelivered = order.status === 'Delivered';
      const dispatchDate = new Date(order.createdAt || Date.now());
      const deliveredAt = isDelivered ? new Date(dispatchDate.getTime() + 3 * 24 * 60 * 60 * 1000) : undefined;
      
      const shipment = await Shipment.create({
        ...({} as any),
        shipmentNumber: `SHP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
        orderId: order._id as any,
        carrier: 'Default Carrier',
        trackingNumber,
        status: isDelivered ? 'Delivered' : 'In Transit',
        dispatchDate,
        deliveredAt,
        createdAt: dispatchDate
      });

      console.log(`Created shipment ${shipment.shipmentNumber} (${trackingNumber}) for order ${order.orderNumber} (${order.status})`);
      createdCount++;
    }
  }

  console.log(`Successfully created ${createdCount} missing shipment(s).`);

  // Verify ORD-870057-985 specifically
  const target = await Order.findOne({ orderNumber: 'ORD-870057-985' });
  if (target) {
    const s = await Shipment.findOne({ orderId: target._id } as any);
    console.log(`Verified ORD-870057-985 shipment:`, s ? {
      shipmentNumber: s.shipmentNumber,
      carrier: s.carrier,
      trackingNumber: s.trackingNumber,
      status: s.status
    } : 'NOT FOUND');
  }

  await mongoose.disconnect();
}

backfillMissingShipments();
