import { Request, Response } from 'express';
import { z } from 'zod';
import { Shipment } from './shipment.model';
import { Order } from '../orders/order.model';
import { AuthRequest } from '../../middleware/auth.middleware';
// We also need to trigger updateOrderStatus from here, or do it manually.
// For simplicity, we'll update the order status directly and run the logic, but the logic for order deduction is inside order controller.
// To avoid duplicating logic, we can just update the order status, but we must make sure we deduct stock. 
// Actually, it's better to update the order status string here, but wait... if we change order status here we MUST trigger the stock deduction.
// Since order.controller.ts has the logic, let's extract or duplicate the small part, or simply call an internal service. For V1, I'll copy the deduction logic here for simplicity if order becomes Shipped.

import { InventoryItem } from '../inventory/inventory.model';
import { StockMovement } from '../inventory/stock-movement.model';
import { generateTrackingNumber, generateUniqueShipmentNumber } from './shipment.utils';

const createShipmentSchema = z.object({
  orderId: z.string(),
  shipmentNumber: z.string().optional(),
  carrier: z.string().optional(),
  trackingNumber: z.string().optional(),
});

const updateShipmentStatusSchema = z.object({
  status: z.enum(['Preparing', 'In Transit', 'Delivered', 'Delayed', 'Cancelled']),
});

const generateShipmentNumber = () => `SHP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`;

export const getShipments = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search, orderId, page = '1', limit = '10' } = req.query;
    const query: any = {};
    if (status) query.status = status === 'Delayed' ? 'In Transit' : status;
    if (orderId) query.orderId = orderId;
    if (search) {
      query.$or = [
        { shipmentNumber: { $regex: search, $options: 'i' } },
        { trackingNumber: { $regex: search, $options: 'i' } },
        { carrier: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const shipments = await Shipment.find(query)
      .populate({
        path: 'orderId',
        select: 'orderNumber customerName phoneNumber phone status totalAmount items',
        populate: {
          path: 'items.inventoryItemId',
          select: 'name SKU category unitCost'
        }
      })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await Shipment.countDocuments(query);

    const normalizedShipments = shipments.map((s: any) => {
      const doc = s.toObject ? s.toObject() : { ...s };
      if (doc.status === 'Delayed') {
        doc.status = 'In Transit';
      }
      return doc;
    });

    res.json({
      shipments: normalizedShipments,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getShipmentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const shipment = await Shipment.findById(req.params.id)
      .populate({
        path: 'orderId',
        select: 'orderNumber customerName phoneNumber phone status totalAmount items',
        populate: {
          path: 'items.inventoryItemId',
          select: 'name SKU category unitCost'
        }
      });
    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found' });
      return;
    }
    const doc = shipment.toObject ? shipment.toObject() : { ...shipment };
    if (doc.status === 'Delayed') {
      doc.status = 'In Transit';
    }
    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getShipmentByOrderId = async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params;
    let shipment: any = await Shipment.findOne({ orderId: orderId as any })
      .populate({
        path: 'orderId',
        select: 'orderNumber customerName phoneNumber phone status totalAmount items',
        populate: {
          path: 'items.inventoryItemId',
          select: 'name SKU category unitCost'
        }
      });

    // Auto-create shipment if order is Delivered but doesn't have shipment record
    if (!shipment) {
      const order = await Order.findById(orderId);
      if (order && order.status === 'Delivered') {
        const trackingNumber = await generateTrackingNumber();
        const createdShipment = await Shipment.create({
          ...({} as any),
          shipmentNumber: generateShipmentNumber(),
          orderId: order._id as any,
          carrier: 'Default Carrier',
          trackingNumber,
          status: 'Delivered',
          dispatchDate: new Date(),
          deliveredAt: new Date()
        });
        shipment = await Shipment.findById(createdShipment._id).populate({
          path: 'orderId',
          select: 'orderNumber customerName phoneNumber phone status totalAmount items',
          populate: {
            path: 'items.inventoryItemId',
            select: 'name SKU category unitCost'
          }
        });
      }
    }

    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found for this order' });
      return;
    }

    const doc = shipment.toObject ? shipment.toObject() : { ...shipment };
    if (doc.status === 'Delayed') {
      doc.status = 'In Transit';
    }

    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching shipment by order' });
  }
};

export const createShipment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = createShipmentSchema.parse(req.body);

    const order = await Order.findById(data.orderId);
    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    const trackingNumber = (data.trackingNumber && data.trackingNumber.trim() !== '')
      ? data.trackingNumber.trim()
      : await generateTrackingNumber();

    let shipmentNumber = data.shipmentNumber?.trim();
    if (!shipmentNumber || await Shipment.exists({ shipmentNumber } as any)) {
      shipmentNumber = await generateUniqueShipmentNumber();
    }

    const shipment = await Shipment.create({ ...({} as any),
      shipmentNumber,
      orderId: data.orderId as any,
      carrier: data.carrier?.trim() || 'Default Carrier',
      trackingNumber,
      status: 'Preparing'
    });

    res.status(201).json(shipment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const getNextShipmentNumber = async (_req: Request, res: Response): Promise<void> => {
  try {
    const shipmentNumber = await generateUniqueShipmentNumber();
    res.json({ shipmentNumber });
  } catch (error) {
    res.status(500).json({ message: 'Server error generating shipment number' });
  }
};

export const getNextTrackingNumber = async (_req: Request, res: Response): Promise<void> => {
  try {
    const trackingNumber = await generateTrackingNumber();
    res.json({ trackingNumber });
  } catch (error) {
    res.status(500).json({ message: 'Server error generating tracking number' });
  }
};

export const updateShipmentStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    let { status } = updateShipmentStatusSchema.parse(req.body);
    // Wherever there is "delayed" change the status to "in-transit" in shipment
    if (status === 'Delayed') {
      status = 'In Transit';
    }

    const shipment = await Shipment.findById(req.params.id);

    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found' });
      return;
    }

    const oldStatus = shipment.status;
    shipment.status = status;

    if (status === 'In Transit' && !shipment.dispatchDate) {
      shipment.dispatchDate = new Date();
    }
    if (status === 'Delivered' && !shipment.deliveredAt) {
      shipment.deliveredAt = new Date();
    }

    await shipment.save();

    // Sync with Order Status
    if (status === 'In Transit') {
      // Order remains Processing until Delivered
    } else if (status === 'Delivered') {
      const order = await Order.findById(shipment.orderId);
      if (order && order.status !== 'Delivered') {
        if (order.status === 'Processing') {
          for (const item of order.items) {
            const inv = await InventoryItem.findById(item.inventoryItemId);
            if (!inv) continue;

            inv.reservedQuantity = Math.max(0, inv.reservedQuantity - item.quantity);
            inv.quantity = Math.max(0, inv.quantity - item.quantity);
            await StockMovement.create({ ...({} as any),
              inventoryItemId: inv._id as any,
              itemName: inv.name,
              itemSKU: inv.SKU,
              type: 'OUT',
              quantity: item.quantity,
              previousQuantity: inv.quantity + item.quantity,
              newQuantity: inv.quantity,
              referenceType: 'Shipment',
              referenceId: shipment._id as any,
              createdBy: req.user!._id as any
            });
            await inv.save();
          }
        }
        order.status = 'Delivered';
        await order.save();
      }
    } else if (status === 'Cancelled') {
      const order = await Order.findById(shipment.orderId);
      if (order && order.status !== 'Cancelled') {
        if (order.status === 'Delivered') {
          for (const item of order.items) {
            const inv = await InventoryItem.findById(item.inventoryItemId);
            if (!inv) continue;

            inv.quantity += item.quantity;
            await StockMovement.create({ ...({} as any),
              inventoryItemId: inv._id as any,
              itemName: inv.name,
              itemSKU: inv.SKU,
              type: 'IN',
              quantity: item.quantity,
              previousQuantity: inv.quantity - item.quantity,
              newQuantity: inv.quantity,
              referenceType: 'Shipment',
              referenceId: shipment._id as any,
              note: `Restocked from cancelled shipment ${shipment.shipmentNumber}`,
              createdBy: req.user!._id as any
            });
            await inv.save();
          }
        } else if (order.status === 'Processing') {
          for (const item of order.items) {
            const inv = await InventoryItem.findById(item.inventoryItemId);
            if (!inv) continue;

            inv.reservedQuantity -= item.quantity;
            await StockMovement.create({ ...({} as any),
              inventoryItemId: inv._id as any,
              type: 'UNRESERVE',
              quantity: item.quantity,
              previousQuantity: inv.quantity,
              newQuantity: inv.quantity,
              referenceType: 'Shipment',
              referenceId: shipment._id as any,
              note: `Unreserved from cancelled shipment ${shipment.shipmentNumber}`,
              createdBy: req.user!._id as any
            });
            await inv.save();
          }
        }
        order.status = 'Cancelled';
        await order.save();
      }
    }

    res.json(shipment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};
