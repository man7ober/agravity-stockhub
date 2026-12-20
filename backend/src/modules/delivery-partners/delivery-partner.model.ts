import mongoose, { Schema, model, Document, Model } from 'mongoose';

export interface IDeliveryPartner extends Document {
  name: string;
  code: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  vehicleType: 'Bike' | 'Van' | 'Truck' | 'Flight' | 'Hybrid';
  status: 'Active' | 'Inactive';
  rating: number;
  estimatedSpeed?: string;
  coverageArea?: string;
  trackingUrlFormat?: string;
  notes?: string;
  archivedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const deliveryPartnerSchema = new Schema<IDeliveryPartner>({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, trim: true, uppercase: true, index: true },
  contactPerson: { type: String, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  vehicleType: { 
    type: String, 
    enum: ['Bike', 'Van', 'Truck', 'Flight', 'Hybrid'], 
    default: 'Van' 
  },
  status: { 
    type: String, 
    enum: ['Active', 'Inactive'], 
    default: 'Active' 
  },
  rating: { type: Number, default: 4.8, min: 1, max: 5 },
  estimatedSpeed: { type: String, default: '1-2 Days' },
  coverageArea: { type: String, default: 'National' },
  trackingUrlFormat: { type: String },
  notes: { type: String },
  archivedAt: { type: Date, default: null }
}, {
  timestamps: true
});

deliveryPartnerSchema.index({ name: 'text', contactPerson: 'text', code: 'text' });
deliveryPartnerSchema.index({ archivedAt: 1, status: 1, createdAt: -1 });

export const DeliveryPartner: Model<IDeliveryPartner> = (mongoose.models && mongoose.models.DeliveryPartner)
  ? (mongoose.models.DeliveryPartner as Model<IDeliveryPartner>)
  : model<IDeliveryPartner>('DeliveryPartner', deliveryPartnerSchema);
