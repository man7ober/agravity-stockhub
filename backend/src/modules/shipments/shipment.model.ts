import mongoose, { Schema, model, Document, Model } from 'mongoose';

export interface IShipment extends Document {
  shipmentNumber: string;
  orderId: Schema.Types.ObjectId;
  carrier: string;
  trackingNumber?: string;
  status: 'Preparing' | 'In Transit' | 'Delivered' | 'Delayed' | 'Cancelled';
  dispatchDate?: Date;
  estimatedDeliveryDate?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const shipmentSchema = new Schema<IShipment>({
  shipmentNumber: { type: String, required: true, unique: true, index: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  carrier: { type: String, default: 'Default Carrier' },
  trackingNumber: { type: String },
  status: { type: String, enum: ['Preparing', 'In Transit', 'Delivered', 'Delayed', 'Cancelled'], default: 'Preparing' },
  dispatchDate: { type: Date },
  estimatedDeliveryDate: { type: Date },
  deliveredAt: { type: Date }
}, {
  timestamps: true
});

export const Shipment: Model<IShipment> = (mongoose.models && mongoose.models.Shipment)
  ? (mongoose.models.Shipment as Model<IShipment>)
  : model<IShipment>('Shipment', shipmentSchema);

