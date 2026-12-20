import { Request, Response } from 'express';
import { z } from 'zod';
import { Supplier } from './supplier.model';
import { InventoryItem } from '../inventory/inventory.model';
import { AuthRequest } from '../../middleware/auth.middleware';
import { escapeRegex, parsePagination } from '../../utils/query';

const supplierSchema = z.object({
  name: z.string().min(1),
  contactPerson: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});

export const getSuppliers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search } = req.query;
    const query: Record<string, unknown> = {};

    if (typeof search === 'string' && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { contactPerson: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const { page, limit, skip } = parsePagination(req.query, 10);

    const [suppliers, total] = await Promise.all([
      Supplier.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Supplier.countDocuments(query),
    ]);

    res.json({
      suppliers,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getSupplierById = async (req: Request, res: Response): Promise<void> => {
  try {
    const supplier = await Supplier.findById(req.params.id).lean();
    if (!supplier) {
      res.status(404).json({ message: 'Supplier not found' });
      return;
    }
    res.json(supplier);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createSupplier = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = supplierSchema.parse(req.body);
    const supplier = await Supplier.create(data as any);
    res.status(201).json(supplier);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateSupplier = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = supplierSchema.parse(req.body);
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      res.status(404).json({ message: 'Supplier not found' });
      return;
    }

    Object.assign(supplier, data);
    await supplier.save();

    res.json(supplier);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteSupplier = async (req: Request, res: Response): Promise<void> => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      res.status(404).json({ message: 'Supplier not found' });
      return;
    }

    await supplier.deleteOne();
    res.json({ message: 'Supplier removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getSupplierProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const items = await InventoryItem.find({ supplierId: req.params.id } as any).lean();
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
