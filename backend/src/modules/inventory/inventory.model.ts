import mongoose, { Schema, model, Document, Model } from 'mongoose';

export interface IInventoryItem extends Document {
  name: string;
  SKU: string;
  category: string;
  description?: string;
  quantity: number;
  reservedQuantity: number;
  reorderThreshold: number;
  unitCost: number;
  supplierId?: Schema.Types.ObjectId;
  archivedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const inventoryItemSchema = new Schema<IInventoryItem>({
  name: { type: String, required: true },
  SKU: { type: String, required: true, unique: true, index: true },
  category: { type: String, required: true },
  description: { type: String },
  quantity: { type: Number, required: true, default: 0, min: 0 },
  reservedQuantity: { type: Number, required: true, default: 0, min: 0 },
  reorderThreshold: { type: Number, required: true, default: 10 },
  unitCost: { type: Number, required: true, default: 0 },
  supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier' },
  archivedAt: { type: Date }
}, {
  timestamps: true
});

inventoryItemSchema.index({ category: 1, createdAt: -1 });
inventoryItemSchema.index({ supplierId: 1 });
inventoryItemSchema.index({ createdAt: -1 });

export const InventoryItem: Model<IInventoryItem> = (mongoose.models && mongoose.models.InventoryItem)
  ? (mongoose.models.InventoryItem as Model<IInventoryItem>)
  : model<IInventoryItem>('InventoryItem', inventoryItemSchema);
