import mongoose from 'mongoose';
import { InventoryItem, IInventoryItem } from '../inventory/inventory.model';
import { StockMovement } from '../inventory/stock-movement.model';

export interface OrderLineInput {
  inventoryItemId: mongoose.Types.ObjectId | string;
  quantity: number;
}

type StockTransition = 'RESERVE' | 'DELIVER_FROM_PROCESSING' | 'CANCEL_FROM_PROCESSING' | 'RESTOCK_FROM_DELIVERED';

/**
 * Loads all referenced InventoryItem documents in a single database query
 * and returns a lookup map keyed by stringified ObjectId.
 */
export async function loadInventoryMap(
  items: OrderLineInput[]
): Promise<Map<string, IInventoryItem>> {
  const uniqueIds = Array.from(new Set(items.map((item) => String(item.inventoryItemId))));
  if (uniqueIds.length === 0) {
    return new Map();
  }

  const docs = await InventoryItem.find({ _id: { $in: uniqueIds } });
  const map = new Map<string, IInventoryItem>();
  for (const doc of docs) {
    map.set(String(doc._id), doc);
  }
  return map;
}

/**
 * Applies a stock transition across all items in an order/shipment using batched
 * reads, parallel saves, and a single insertMany for StockMovement audit logs.
 */
export async function applyOrderStockTransition(params: {
  items: OrderLineInput[];
  transition: StockTransition;
  referenceType: 'Order' | 'Shipment';
  referenceId: mongoose.Types.ObjectId | string;
  userId?: mongoose.Types.ObjectId | string;
  note?: string;
  inventoryMap?: Map<string, IInventoryItem>;
}): Promise<void> {
  const { items, transition, referenceType, referenceId, userId, note } = params;
  if (items.length === 0) return;

  const inventoryMap = params.inventoryMap ?? (await loadInventoryMap(items));
  const modifiedItems = new Set<IInventoryItem>();
  const movements: Array<Record<string, unknown>> = [];

  for (const item of items) {
    const inv = inventoryMap.get(String(item.inventoryItemId));
    if (!inv) continue;

    const prevQty = inv.quantity;
    let movementType: 'IN' | 'OUT' | 'RESERVE' | 'UNRESERVE';

    switch (transition) {
      case 'RESERVE':
        inv.reservedQuantity += item.quantity;
        movementType = 'RESERVE';
        break;
      case 'DELIVER_FROM_PROCESSING':
        inv.reservedQuantity = Math.max(0, inv.reservedQuantity - item.quantity);
        inv.quantity = Math.max(0, inv.quantity - item.quantity);
        movementType = 'OUT';
        break;
      case 'CANCEL_FROM_PROCESSING':
        inv.reservedQuantity = Math.max(0, inv.reservedQuantity - item.quantity);
        movementType = 'UNRESERVE';
        break;
      case 'RESTOCK_FROM_DELIVERED':
        inv.quantity += item.quantity;
        movementType = 'IN';
        break;
    }

    modifiedItems.add(inv);

    if (userId) {
      movements.push({
        inventoryItemId: inv._id,
        itemName: inv.name,
        itemSKU: inv.SKU,
        type: movementType,
        quantity: item.quantity,
        previousQuantity: prevQty,
        newQuantity: inv.quantity,
        referenceType,
        referenceId,
        ...(note ? { note } : {}),
        createdBy: userId,
      });
    }
  }

  await Promise.all([
    ...Array.from(modifiedItems).map((inv) => inv.save()),
    movements.length > 0 ? StockMovement.insertMany(movements) : Promise.resolve(),
  ]);
}
