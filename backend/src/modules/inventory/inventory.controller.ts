import { Request, Response } from 'express';
import { z } from 'zod';
import { InventoryItem } from './inventory.model';
import { StockMovement } from './stock-movement.model';
import { AuthRequest } from '../../middleware/auth.middleware';
import { escapeRegex, parsePagination } from '../../utils/query';

const CATEGORY_SKU_PREFIXES: Record<string, string> = {
  'Beauty': 'BEA',
  'Electronics': 'ELC',
  'Accessories': 'ACC',
  'Components': 'CMP',
  'Audio': 'AUD',
  'Furniture': 'FRN',
  'Office Supplies': 'OFF',
  'Hardware': 'HRD',
  'Gaming': 'GAM',
  'Apparel': 'APP',
  'Home & Kitchen': 'HMK',
  'Health & Wellness': 'HLW',
  'Sports & Outdoors': 'SPT',
  'Food & Beverages': 'FDB',
  'Toys & Games': 'TOY',
  'Books & Stationery': 'BKS',
  'Automotive': 'AUT',
};

const getCategorySkuPrefix = (category: string): string => {
  const trimmed = category.trim();
  if (!trimmed) return 'GEN';
  if (CATEGORY_SKU_PREFIXES[trimmed]) {
    return CATEGORY_SKU_PREFIXES[trimmed];
  }
  const alphanumeric = trimmed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return (alphanumeric.slice(0, 3) || 'GEN').padEnd(3, 'X');
};

const generateNextSkuForCategory = async (category: string): Promise<string> => {
  const prefix = getCategorySkuPrefix(category);
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  const existingItems = await InventoryItem.find({ SKU: { $regex: `^${prefix}-\\d+$` } })
    .select('SKU')
    .lean();

  let maxNum = 1000;
  for (const item of existingItems) {
    const match = item.SKU?.match(pattern);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) {
        maxNum = num;
      }
    }
  }

  let nextNum = maxNum + 1;
  let candidate = `${prefix}-${nextNum}`;
  while (await InventoryItem.exists({ SKU: candidate })) {
    nextNum += 1;
    candidate = `${prefix}-${nextNum}`;
  }

  return candidate;
};

const inventorySchema = z.object({
  name: z.string().min(1),
  SKU: z.string().optional().default(''),
  category: z.string().min(1),
  description: z.string().optional(),
  quantity: z.number().min(0),
  reorderThreshold: z.number().min(0),
  unitCost: z.number().min(0),
  supplierId: z.string().optional().nullable(),
});

export const getItems = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search, category } = req.query;
    const query: Record<string, unknown> = {};

    if (typeof search === 'string' && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { SKU: { $regex: safeSearch, $options: 'i' } }
      ];
    }
    if (typeof category === 'string' && category.trim()) {
      query.category = category.trim();
    }

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [items, total] = await Promise.all([
      InventoryItem.find(query)
        .populate('supplierId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      InventoryItem.countDocuments(query),
    ]);

    res.json({
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching inventory items' });
  }
};

export const getItemById = async (req: Request, res: Response): Promise<void> => {
  try {
    const item = await InventoryItem.findById(req.params.id).populate('supplierId', 'name').lean();
    if (!item) {
      res.status(404).json({ message: 'Item not found' });
      return;
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getNextSku = async (req: Request, res: Response): Promise<void> => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    if (!category) {
      res.status(400).json({ message: 'Category is required' });
      return;
    }

    const prefix = getCategorySkuPrefix(category);
    const sku = await generateNextSkuForCategory(category);
    res.json({ sku, prefix });
  } catch (error) {
    res.status(500).json({ message: 'Server error generating SKU' });
  }
};

export const createItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = inventorySchema.parse(req.body);
    let resolvedSKU = (data.SKU || '').trim();

    if (resolvedSKU) {
      const existingSKU = await InventoryItem.findOne({ SKU: resolvedSKU });
      if (existingSKU) {
        res.status(400).json({ message: 'SKU already exists' });
        return;
      }
    } else {
      resolvedSKU = await generateNextSkuForCategory(data.category);
    }

    const itemData: any = {
      name: data.name,
      SKU: resolvedSKU,
      category: data.category,
      description: data.description,
      quantity: data.quantity,
      reorderThreshold: data.reorderThreshold,
      unitCost: data.unitCost,
    };

    if (data.supplierId && data.supplierId.trim() !== '') {
      itemData.supplierId = data.supplierId;
    }

    const item = await InventoryItem.create(itemData);

    if (item.quantity > 0 && req.user) {
      await StockMovement.create({ ...({} as any),
        inventoryItemId: item._id as any,
        itemName: item.name,
        itemSKU: item.SKU,
        type: 'IN',
        quantity: item.quantity,
        previousQuantity: 0,
        newQuantity: item.quantity,
        referenceType: 'Manual',
        note: 'Initial stock',
        createdBy: req.user._id as any
      });
    }

    res.status(201).json(item);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = inventorySchema.parse(req.body);
    const item = await InventoryItem.findById(req.params.id) as any;

    if (!item) {
      res.status(404).json({ message: 'Item not found' });
      return;
    }

    const nextSKU = (data.SKU || '').trim() || item.SKU;

    if (nextSKU !== item.SKU) {
      const existingSKU = await InventoryItem.findOne({ SKU: nextSKU });
      if (existingSKU) {
        res.status(400).json({ message: 'SKU already exists' });
        return;
      }
    }

    const previousQuantity = item.quantity;
    
    // Update fields
    item.name = data.name;
    item.SKU = nextSKU;
    item.category = data.category;
    if (data.description !== undefined) item.description = data.description;
    item.quantity = data.quantity;
    item.reorderThreshold = data.reorderThreshold;
    item.unitCost = data.unitCost;
    if (data.supplierId !== undefined) {
      item.supplierId = (data.supplierId && data.supplierId.trim() !== '') ? data.supplierId : undefined;
    }
    await item.save();

    // Record stock movement if quantity changed
    if (previousQuantity !== data.quantity && req.user) {
      const diff = data.quantity - previousQuantity;
      await StockMovement.create({ ...({} as any),
        inventoryItemId: item._id as any,
        itemName: item.name,
        itemSKU: item.SKU,
        type: diff > 0 ? 'IN' : 'ADJUST',
        quantity: Math.abs(diff),
        previousQuantity,
        newQuantity: data.quantity,
        referenceType: 'Manual',
        note: 'Manual adjustment',
        createdBy: req.user._id as any
      });
    }

    res.json(item);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const item = await InventoryItem.findById(req.params.id) as any;
    if (!item) {
      res.status(404).json({ message: 'Item not found' });
      return;
    }

    // Clean up associated stock movements when item is deleted
    await Promise.all([
      StockMovement.deleteMany({ inventoryItemId: item._id }),
      item.deleteOne(),
    ]);
    res.json({ message: 'Item removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
