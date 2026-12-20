import { Request, Response } from 'express';
import { z } from 'zod';
import { Order } from './order.model';
import { Shipment } from '../shipments/shipment.model';
import { generateTrackingNumber, generateUniqueShipmentNumber } from '../shipments/shipment.utils';
import { AuthRequest } from '../../middleware/auth.middleware';
import { escapeRegex, parsePagination } from '../../utils/query';
import { applyOrderStockTransition, loadInventoryMap } from './order-stock.service';

const orderItemSchema = z.object({
  inventoryItemId: z.string(),
  quantity: z.number().min(1),
  unitPrice: z.number().min(0).optional(),
});

const isValidPhoneFormat = (val?: string) => {
  if (!val || !val.trim()) return true;
  const trimmed = val.trim();
  if (!/^[+]?[\d\s\-().]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

const createOrderSchema = z.object({
  customerName: z.string().min(1, 'Customer name is required'),
  customerEmail: z.string().trim().email('Invalid email address format').optional().or(z.literal('')),
  phoneNumber: z.string().optional().refine(isValidPhoneFormat, {
    message: 'Phone number must contain between 7 and 15 digits',
  }),
  phone: z.string().optional().refine(isValidPhoneFormat, {
    message: 'Phone number must contain between 7 and 15 digits',
  }),
  customerAddress: z.string().optional(),
  address: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  pincode: z.string().optional(),
  pinCode: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(orderItemSchema).min(1, 'Order must contain at least one item'),
});

const updateStatusSchema = z.object({
  status: z.enum(['Processing', 'Delivered', 'Cancelled']),
});

const generateOrderNumber = () => `ORD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`;

export const getOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search } = req.query;
    const query: Record<string, unknown> = {};
    if (typeof status === 'string' && status.trim()) {
      query.status = status.trim();
    }
    if (typeof search === 'string' && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { orderNumber: { $regex: safeSearch, $options: 'i' } },
        { customerName: { $regex: safeSearch, $options: 'i' } },
        { customerEmail: { $regex: safeSearch, $options: 'i' } },
        { phoneNumber: { $regex: safeSearch, $options: 'i' } },
        { phone: { $regex: safeSearch, $options: 'i' } },
        { customerAddress: { $regex: safeSearch, $options: 'i' } },
        { address: { $regex: safeSearch, $options: 'i' } },
        { city: { $regex: safeSearch, $options: 'i' } },
        { state: { $regex: safeSearch, $options: 'i' } },
        { pincode: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('items.inventoryItemId', 'name SKU category unitCost')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(query),
    ]);

    res.json({
      orders,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.inventoryItemId', 'name SKU category unitCost')
      .lean();
    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = createOrderSchema.parse(req.body);
    const inventoryMap = await loadInventoryMap(data.items);

    let totalAmount = 0;
    const normalizedItems: Array<{ inventoryItemId: string; quantity: number; unitPrice: number }> = [];

    for (const item of data.items) {
      const inv = inventoryMap.get(String(item.inventoryItemId));
      if (!inv) {
        res.status(400).json({ message: `Item ${item.inventoryItemId} not found` });
        return;
      }
      if (inv.quantity - inv.reservedQuantity < item.quantity) {
        res.status(400).json({ message: `Insufficient stock for ${inv.name}` });
        return;
      }
      const authoritativeUnitPrice = inv.unitCost;
      totalAmount += item.quantity * authoritativeUnitPrice;
      normalizedItems.push({
        inventoryItemId: item.inventoryItemId,
        quantity: item.quantity,
        unitPrice: authoritativeUnitPrice,
      });
    }

    const phoneVal = data.phoneNumber || data.phone || '';
    const emailVal = data.customerEmail ? data.customerEmail.trim().toLowerCase() : undefined;
    const addressVal = (data.customerAddress || data.address || '').trim();
    const pincodeVal = (data.pincode || data.pinCode || '').trim();
    const stateVal = (data.state || '').trim();
    const cityVal = (data.city || '').trim();

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      customerName: data.customerName,
      customerEmail: emailVal,
      phoneNumber: phoneVal,
      phone: phoneVal,
      customerAddress: addressVal,
      address: addressVal,
      state: stateVal,
      city: cityVal,
      pincode: pincodeVal,
      pinCode: pincodeVal,
      items: normalizedItems as any,
      totalAmount,
      notes: data.notes,
      createdBy: req.user!._id as any,
      status: 'Processing'
    });

    // Reserve stock for all items since orders start in Processing state
    await applyOrderStockTransition({
      items: data.items,
      transition: 'RESERVE',
      referenceType: 'Order',
      referenceId: order._id as any,
      userId: req.user!._id as any,
      inventoryMap,
    });

    res.status(201).json(order);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.issues });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    if (order.status !== 'Processing') {
      res.status(400).json({ message: 'Can only edit orders that are in Processing status' });
      return;
    }

    const data = createOrderSchema.parse(req.body);
    const inventoryMap = await loadInventoryMap(data.items);

    let totalAmount = 0;
    const normalizedItems: Array<{ inventoryItemId: string; quantity: number; unitPrice: number }> = [];
    for (const item of data.items) {
      const inv = inventoryMap.get(String(item.inventoryItemId));
      if (!inv) {
        res.status(400).json({ message: `Item ${item.inventoryItemId} not found` });
        return;
      }
      if (inv.quantity - inv.reservedQuantity < item.quantity) {
        res.status(400).json({ message: `Insufficient stock for ${inv.name}` });
        return;
      }
      const authoritativeUnitPrice = inv.unitCost;
      totalAmount += item.quantity * authoritativeUnitPrice;
      normalizedItems.push({
        inventoryItemId: item.inventoryItemId,
        quantity: item.quantity,
        unitPrice: authoritativeUnitPrice,
      });
    }

    order.customerName = data.customerName;
    if (data.customerEmail !== undefined) {
      order.customerEmail = data.customerEmail ? data.customerEmail.trim().toLowerCase() : undefined;
    }
    if (data.phoneNumber !== undefined || data.phone !== undefined) {
      const pVal = data.phoneNumber || data.phone || '';
      order.phoneNumber = pVal;
      order.phone = pVal;
    }
    if (data.customerAddress !== undefined || data.address !== undefined) {
      const addr = (data.customerAddress || data.address || '').trim();
      order.customerAddress = addr;
      order.address = addr;
    }
    if (data.state !== undefined) {
      order.state = data.state.trim();
    }
    if (data.city !== undefined) {
      order.city = data.city.trim();
    }
    if (data.pincode !== undefined || data.pinCode !== undefined) {
      const pin = (data.pincode || data.pinCode || '').trim();
      order.pincode = pin;
      order.pinCode = pin;
    }
    if (data.notes !== undefined) {
      order.notes = data.notes;
    }
    order.items = normalizedItems as any;
    order.totalAmount = totalAmount;

    await order.save();
    res.json(order);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.issues });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = updateStatusSchema.parse(req.body);
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    const oldStatus = order.status;
    if (oldStatus === status) {
      res.json(order);
      return;
    }

    if (status === 'Delivered' && oldStatus === 'Processing') {
      await applyOrderStockTransition({
        items: order.items,
        transition: 'DELIVER_FROM_PROCESSING',
        referenceType: 'Order',
        referenceId: order._id as any,
        userId: req.user!._id as any,
      });
    } else if (status === 'Cancelled' && oldStatus === 'Processing') {
      await applyOrderStockTransition({
        items: order.items,
        transition: 'CANCEL_FROM_PROCESSING',
        referenceType: 'Order',
        referenceId: order._id as any,
        userId: req.user!._id as any,
      });
    } else if (status === 'Cancelled' && oldStatus === 'Delivered') {
      await applyOrderStockTransition({
        items: order.items,
        transition: 'RESTOCK_FROM_DELIVERED',
        referenceType: 'Order',
        referenceId: order._id as any,
        userId: req.user!._id as any,
        note: `Restocked after order ${order.orderNumber} was cancelled`,
      });
    }

    order.status = status;

    // Sync shipment status with Order status
    if (status === 'Delivered') {
      const existingShipment = await Shipment.findOne({ orderId: order._id as any });
      if (existingShipment) {
        if (existingShipment.status !== 'Delivered') {
          existingShipment.status = 'Delivered';
          existingShipment.deliveredAt = new Date();
          await Promise.all([order.save(), existingShipment.save()]);
        } else {
          await order.save();
        }
      } else {
        const [trackingNumber, shipmentNumber] = await Promise.all([
          generateTrackingNumber(),
          generateUniqueShipmentNumber(),
        ]);
        await Promise.all([
          order.save(),
          Shipment.create({
            shipmentNumber,
            orderId: order._id as any,
            carrier: 'Default Carrier',
            trackingNumber,
            status: 'Delivered',
            dispatchDate: new Date(),
            deliveredAt: new Date()
          }),
        ]);
      }
    } else if (status === 'Cancelled') {
      await Promise.all([
        order.save(),
        Shipment.updateMany(
          { orderId: order._id as any, status: { $ne: 'Cancelled' } },
          { $set: { status: 'Cancelled' } }
        ),
      ]);
    } else {
      await order.save();
    }

    res.json(order);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.issues });
      return;
    }
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
