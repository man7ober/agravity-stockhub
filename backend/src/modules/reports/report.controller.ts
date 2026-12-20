import { Request, Response } from 'express';
import { InventoryItem } from '../inventory/inventory.model';
import { Order } from '../orders/order.model';
import { Shipment } from '../shipments/shipment.model';

export const getReportSummary = async (req: Request, res: Response): Promise<void> => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [stockByCategory, lowStockItems, shipmentSummary, orderTrends] = await Promise.all([
      InventoryItem.aggregate([
        {
          $group: {
            _id: '$category',
            totalQuantity: { $sum: '$quantity' },
            totalValue: { $sum: { $multiply: ['$quantity', '$unitCost'] } }
          }
        },
        { $sort: { totalValue: -1 } }
      ]),
      InventoryItem.find({
        $expr: { $lte: ['$quantity', '$reorderThreshold'] }
      })
        .select('name SKU quantity reorderThreshold unitCost category')
        .sort({ quantity: 1 })
        .limit(20)
        .lean(),
      Shipment.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
            revenue: { $sum: '$totalAmount' }
          }
        },
        { $sort: { _id: 1 } }
      ]),
    ]);

    res.json({
      stockByCategory: stockByCategory.map((s) => ({
        category: s._id,
        quantity: s.totalQuantity,
        value: s.totalValue
      })),
      lowStockItems,
      shipmentSummary: shipmentSummary.map((s) => ({
        status: s._id,
        count: s.count
      })),
      orderTrends: orderTrends.map((o) => ({
        date: o._id,
        count: o.count,
        revenue: o.revenue
      }))
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error generating reports' });
  }
};
