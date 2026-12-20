import mongoose, { Schema, model, Document, Model } from 'mongoose';

export interface IStockMovement extends Document {
  inventoryItemId: Schema.Types.ObjectId;
  itemName?: string;
  itemSKU?: string;
  type: 'IN' | 'OUT' | 'ADJUST' | 'RESERVE' | 'UNRESERVE';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  referenceType?: 'Order' | 'Shipment' | 'Manual';
  referenceId?: Schema.Types.ObjectId;
  note?: string;
  createdBy: Schema.Types.ObjectId;
  createdAt: Date;
}

const stockMovementSchema = new Schema<IStockMovement>({
  inventoryItemId: { type: Schema.Types.ObjectId, ref: 'InventoryItem', required: true, index: true },
  itemName: { type: String },
  itemSKU: { type: String },
  type: { type: String, enum: ['IN', 'OUT', 'ADJUST', 'RESERVE', 'UNRESERVE'], required: true },
  quantity: { type: Number, required: true },
  previousQuantity: { type: Number, required: true },
  newQuantity: { type: Number, required: true },
  referenceType: { type: String, enum: ['Order', 'Shipment', 'Manual'] },
  referenceId: { type: Schema.Types.ObjectId },
  note: { type: String },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, {
  timestamps: { createdAt: true, updatedAt: false }
});

stockMovementSchema.index({ type: 1, createdAt: -1 });

export const StockMovement: Model<IStockMovement> = (mongoose.models && mongoose.models.StockMovement)
  ? (mongoose.models.StockMovement as Model<IStockMovement>)
  : model<IStockMovement>('StockMovement', stockMovementSchema);
