import { Request, Response } from 'express';
import { z } from 'zod';
import { Shipment } from './shipment.model';
import { Order } from '../orders/order.model';
import { AuthRequest } from '../../middleware/auth.middleware';
import { generateTrackingNumber, generateUniqueShipmentNumber } from './shipment.utils';
import { escapeRegex, parsePagination } from '../../utils/query';
import { applyOrderStockTransition } from '../orders/order-stock.service';

const createShipmentSchema = z.object({
  orderId: z.string(),
  shipmentNumber: z.string().optional(),
  carrier: z.string().optional(),
  trackingNumber: z.string().optional(),
});

const updateShipmentStatusSchema = z.object({
  status: z.enum(['Preparing', 'In Transit', 'Delivered', 'Delayed', 'Cancelled']),
});

const ORDER_POPULATE = {
  path: 'orderId',
  select: 'orderNumber customerName phoneNumber phone status totalAmount items',
  populate: {
    path: 'items.inventoryItemId',
    select: 'name SKU category unitCost',
  },
};

function normalizeShipment<T extends { status?: string }>(doc: T): T {
  if (doc.status === 'Delayed') {
    return { ...doc, status: 'In Transit' };
  }
  return doc;
}

export const getShipments = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search, orderId } = req.query;
    const query: Record<string, unknown> = {};
    if (typeof status === 'string' && status.trim()) {
      query.status = status === 'Delayed' ? 'In Transit' : status.trim();
    }
    if (typeof orderId === 'string' && orderId.trim()) {
      query.orderId = orderId.trim();
    }
    if (typeof search === 'string' && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { shipmentNumber: { $regex: safeSearch, $options: 'i' } },
        { trackingNumber: { $regex: safeSearch, $options: 'i' } },
        { carrier: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [shipments, total] = await Promise.all([
      Shipment.find(query)
        .populate(ORDER_POPULATE)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Shipment.countDocuments(query),
    ]);

    res.json({
      shipments: shipments.map((s) => normalizeShipment(s)),
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getShipmentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const shipment = await Shipment.findById(req.params.id)
      .populate(ORDER_POPULATE)
      .lean();
    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found' });
      return;
    }
    res.json(normalizeShipment(shipment));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getShipmentByOrderId = async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params;
    let shipment = await Shipment.findOne({ orderId: orderId as any })
      .populate(ORDER_POPULATE)
      .lean();

    // Auto-create shipment if order is Delivered but doesn't have a shipment record
    if (!shipment) {
      const order = await Order.findById(orderId).lean();
      if (order && order.status === 'Delivered') {
        const [trackingNumber, shipmentNumber] = await Promise.all([
          generateTrackingNumber(),
          generateUniqueShipmentNumber(),
        ]);
        const createdShipment = await Shipment.create({
          shipmentNumber,
          orderId: order._id as any,
          carrier: 'Default Carrier',
          trackingNumber,
          status: 'Delivered',
          dispatchDate: new Date(),
          deliveredAt: new Date()
        });
        shipment = await Shipment.findById(createdShipment._id)
          .populate(ORDER_POPULATE)
          .lean();
      }
    }

    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found for this order' });
      return;
    }

    res.json(normalizeShipment(shipment));
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching shipment by order' });
  }
};

export const createShipment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = createShipmentSchema.parse(req.body);

    const order = await Order.findById(data.orderId).lean();
    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    const trackingPromise = (data.trackingNumber && data.trackingNumber.trim() !== '')
      ? Promise.resolve(data.trackingNumber.trim())
      : generateTrackingNumber();

    const requestedNum = data.shipmentNumber?.trim();
    const shipmentNumberPromise = (async () => {
      if (requestedNum && !(await Shipment.exists({ shipmentNumber: requestedNum } as any))) {
        return requestedNum;
      }
      return generateUniqueShipmentNumber();
    })();

    const [trackingNumber, shipmentNumber] = await Promise.all([
      trackingPromise,
      shipmentNumberPromise,
    ]);

    const shipment = await Shipment.create({
      shipmentNumber,
      orderId: data.orderId as any,
      carrier: data.carrier?.trim() || 'Default Carrier',
      trackingNumber,
      status: 'Preparing'
    });

    res.status(201).json(shipment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.issues });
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
    if (status === 'Delayed') {
      status = 'In Transit';
    }

    const shipment = await Shipment.findById(req.params.id);
    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found' });
      return;
    }

    shipment.status = status;

    if (status === 'In Transit' && !shipment.dispatchDate) {
      shipment.dispatchDate = new Date();
    }
    if (status === 'Delivered' && !shipment.deliveredAt) {
      shipment.deliveredAt = new Date();
    }

    // Sync with Order Status using shared batched stock transition service
    if (status === 'Delivered' || status === 'Cancelled') {
      const order = await Order.findById(shipment.orderId);
      if (order && order.status !== status) {
        if (status === 'Delivered' && order.status === 'Processing') {
          await applyOrderStockTransition({
            items: order.items,
            transition: 'DELIVER_FROM_PROCESSING',
            referenceType: 'Shipment',
            referenceId: shipment._id as any,
            userId: req.user?._id as any,
          });
        } else if (status === 'Cancelled' && order.status === 'Delivered') {
          await applyOrderStockTransition({
            items: order.items,
            transition: 'RESTOCK_FROM_DELIVERED',
            referenceType: 'Shipment',
            referenceId: shipment._id as any,
            userId: req.user?._id as any,
            note: `Restocked from cancelled shipment ${shipment.shipmentNumber}`,
          });
        } else if (status === 'Cancelled' && order.status === 'Processing') {
          await applyOrderStockTransition({
            items: order.items,
            transition: 'CANCEL_FROM_PROCESSING',
            referenceType: 'Shipment',
            referenceId: shipment._id as any,
            userId: req.user?._id as any,
            note: `Unreserved from cancelled shipment ${shipment.shipmentNumber}`,
          });
        }
        order.status = status;
        await Promise.all([shipment.save(), order.save()]);
      } else {
        await shipment.save();
      }
    } else {
      await shipment.save();
    }

    res.json(shipment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.issues });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};
