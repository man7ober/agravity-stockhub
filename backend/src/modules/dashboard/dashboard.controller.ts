import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import { InventoryItem } from '../inventory/inventory.model';
import { StockMovement } from '../inventory/stock-movement.model';
import { Order } from '../orders/order.model';
import { Shipment } from '../shipments/shipment.model';

export const getDashboardData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // 1. KPI Data
    const totalStockResult = await InventoryItem.aggregate([
      { $group: { _id: null, totalQuantity: { $sum: '$quantity' } } }
    ]);
    const totalStock = totalStockResult.length > 0 ? totalStockResult[0].totalQuantity : 0;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const totalOrders = await Order.countDocuments({
      createdAt: { $gte: startOfMonth, $lte: endOfMonth }
    });
    const processingOrders = await Order.countDocuments({ status: 'Processing' });

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const activeShipments = await Shipment.countDocuments({ 
      status: { $nin: ['Delivered', 'Cancelled'] } 
    });

    const lowStockCount = await InventoryItem.countDocuments({
      $expr: { $lte: ['$quantity', '$reorderThreshold'] }
    });

    const kpiData = {
      totalStock,
      totalOrders,
      pendingOrders: processingOrders,
      processingOrders,
      activeShipments,
      lowStockItems: lowStockCount
    };

    // 2. Recent Activity (last 5 valid IN/OUT stock movements)
    const recentActivityRaw = await StockMovement.find({ type: { $in: ['IN', 'OUT'] } })
      .populate('inventoryItemId', 'name SKU')
      .sort({ createdAt: -1 })
      .limit(15);

    const recentActivity = recentActivityRaw
      .filter((act: any) => act.inventoryItemId?.name || act.itemName)
      .slice(0, 5);

    // 3. Order Trends (Count by Date for the last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const orderTrendsRaw = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const orderTrends = orderTrendsRaw.map(o => ({
      date: o._id,
      count: o.count
    }));

    // 4. Most Purchased Items (Top 5 by quantity ordered, excluding Cancelled orders)
    const mostPurchasedItems = await Order.aggregate([
      {
        $match: {
          status: { $ne: 'Cancelled' }
        }
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.inventoryItemId',
          totalQuantity: { $sum: '$items.quantity' }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: InventoryItem.collection.name,
          localField: '_id',
          foreignField: '_id',
          as: 'item'
        }
      },
      { $unwind: '$item' },
      {
        $project: {
          _id: 0,
          name: '$item.name',
          sku: '$item.SKU',
          totalQuantity: 1
        }
      }
    ]);

    // 5. Low Stock Items (quantity <= reorderThreshold)
    const lowStockItems = await InventoryItem.find({
      $expr: { $lte: ['$quantity', '$reorderThreshold'] }
    })
      .select('name SKU quantity reorderThreshold')
      .sort({ quantity: 1 });

    res.json({
      user: {
        name: req.user?.name || 'User',
        firstName: req.user?.name?.split(' ')[0] || 'User',
      },
      kpiData,
      recentActivity,
      orderTrends,
      mostPurchasedItems,
      lowStockItems
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error generating dashboard data' });
  }
};
