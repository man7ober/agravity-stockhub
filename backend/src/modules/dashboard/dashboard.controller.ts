import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import { InventoryItem } from '../inventory/inventory.model';
import { StockMovement } from '../inventory/stock-movement.model';
import { Order } from '../orders/order.model';
import { Shipment } from '../shipments/shipment.model';

export const getDashboardData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Run all independent dashboard queries in parallel
    const [
      totalStockResult,
      totalOrders,
      processingOrders,
      activeShipments,
      lowStockItems,
      recentActivityRaw,
      orderTrendsRaw,
      mostPurchasedItems,
    ] = await Promise.all([
      InventoryItem.aggregate([
        { $group: { _id: null, totalQuantity: { $sum: '$quantity' } } }
      ]),
      Order.countDocuments({
        createdAt: { $gte: startOfMonth, $lte: endOfMonth }
      }),
      Order.countDocuments({ status: 'Processing' }),
      Shipment.countDocuments({
        status: { $nin: ['Delivered', 'Cancelled'] }
      }),
      InventoryItem.find({
        $expr: { $lte: ['$quantity', '$reorderThreshold'] }
      })
        .select('name SKU quantity reorderThreshold')
        .sort({ quantity: 1 })
        .lean(),
      StockMovement.find({ type: { $in: ['IN', 'OUT'] } })
        .populate('inventoryItemId', 'name SKU')
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      Order.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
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
      ]),
    ]);

    const totalStock = totalStockResult.length > 0 ? totalStockResult[0].totalQuantity : 0;

    const kpiData = {
      totalStock,
      totalOrders,
      pendingOrders: processingOrders,
      processingOrders,
      activeShipments,
      lowStockItems: lowStockItems.length
    };

    const recentActivity = recentActivityRaw
      .filter((act: any) => act.inventoryItemId?.name || act.itemName)
      .slice(0, 5);

    const orderTrends = orderTrendsRaw.map((o) => ({
      date: o._id,
      count: o.count
    }));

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
