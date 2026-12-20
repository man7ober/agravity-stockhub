import mongoose, { Schema, model, Document, Model } from 'mongoose';

export interface IOrderItem {
  inventoryItemId: Schema.Types.ObjectId;
  quantity: number;
  unitPrice: number;
}

export interface IOrder extends Document {
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  phoneNumber?: string;
  phone?: string;
  customerAddress?: string;
  address?: string;
  state?: string;
  city?: string;
  pincode?: string;
  pinCode?: string;
  items: IOrderItem[];
  status: 'Processing' | 'Delivered' | 'Cancelled';
  totalAmount: number;
  notes?: string;
  createdBy: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>({
  inventoryItemId: { type: Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 }
});

const orderSchema = new Schema<IOrder>({
  orderNumber: { type: String, required: true, unique: true, index: true },
  customerName: { type: String, required: true },
  customerEmail: { type: String, trim: true, lowercase: true },
  phoneNumber: { type: String },
  phone: { type: String },
  customerAddress: { type: String, trim: true },
  address: { type: String, trim: true },
  state: { type: String, trim: true },
  city: { type: String, trim: true },
  pincode: { type: String, trim: true },
  pinCode: { type: String, trim: true },
  items: [orderItemSchema],
  status: { type: String, enum: ['Processing', 'Delivered', 'Cancelled'], default: 'Processing' },
  totalAmount: { type: Number, required: true, default: 0 },
  notes: { type: String },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, {
  timestamps: true
});

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'items.inventoryItemId': 1 });

export const Order: Model<IOrder> = (mongoose.models && mongoose.models.Order)
  ? (mongoose.models.Order as Model<IOrder>)
  : model<IOrder>('Order', orderSchema);

