"use client";

import { useState, useEffect } from 'react';
import { X, Check, AlertCircle, Bike, ChevronDown } from 'lucide-react';
import { validateEmail, validatePhoneNumber } from '@/lib/validation';

export interface DeliveryPartnerData {
  _id?: string;
  name: string;
  code: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  vehicleType: 'Bike' | 'Van' | 'Truck' | 'Flight' | 'Hybrid';
  status: 'Active' | 'Inactive';
  rating?: number;
  estimatedSpeed?: string;
  coverageArea?: string;
  notes?: string;
}

interface DeliveryPartnerFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: DeliveryPartnerData) => Promise<void>;
  initialData?: DeliveryPartnerData | null;
}

export function DeliveryPartnerFormDialog({
  isOpen,
  onClose,
  onSave,
  initialData,
}: DeliveryPartnerFormDialogProps) {
  const [formData, setFormData] = useState<DeliveryPartnerData>({
    name: '',
    code: '',
    contactPerson: '',
    email: '',
    phone: '',
    vehicleType: 'Van',
    status: 'Active',
    estimatedSpeed: '1-2 Days',
    coverageArea: 'National',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        code: initialData.code || '',
        contactPerson: initialData.contactPerson || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        vehicleType: initialData.vehicleType || 'Van',
        status: initialData.status === 'Inactive' ? 'Inactive' : 'Active',
        estimatedSpeed: initialData.estimatedSpeed || '1-2 Days',
        coverageArea: initialData.coverageArea || 'National',
      });
    } else {
      setFormData({
        name: '',
        code: '',
        contactPerson: '',
        email: '',
        phone: '',
        vehicleType: 'Van',
        status: 'Active',
        estimatedSpeed: '1-2 Days',
        coverageArea: 'National',
      });
    }
    setError('');
    setEmailError(null);
    setPhoneError(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError('Partner name is required');
      return;
    }
    if (!formData.code.trim()) {
      setError('Partner code is required (e.g. FDX, DHL, SFX)');
      return;
    }

    if (formData.email?.trim()) {
      const emailRes = validateEmail(formData.email);
      if (!emailRes.isValid) {
        setEmailError(emailRes.error || 'Invalid email');
        setError(emailRes.error || 'Please provide a valid email');
        return;
      }
    }

    if (formData.phone?.trim()) {
      const phoneRes = validatePhoneNumber(formData.phone);
      if (!phoneRes.isValid) {
        setPhoneError(phoneRes.error || 'Invalid phone');
        setError(phoneRes.error || 'Please provide a valid phone number');
        return;
      }
    }

    setLoading(true);
    setError('');
    try {
      await onSave({
        ...formData,
        code: formData.code.toUpperCase().trim(),
        name: formData.name.trim(),
        email: formData.email?.trim() || undefined,
        phone: formData.phone?.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save delivery partner');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-card border border-border rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Bike className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">
                {initialData ? 'Edit Delivery Partner' : 'Add Delivery Partner'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Configure carrier logistics, fleet type, and dispatch options
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-2 rounded-lg hover:bg-surface-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Partner / Carrier Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. FedEx Express, Blue Dart"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-foreground placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Code *
              </label>
              <input
                type="text"
                required
                maxLength={10}
                placeholder="e.g. FDX"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-foreground placeholder-stone-400 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Fleet / Vehicle Type
              </label>
              <div className="relative">
                <select
                  value={formData.vehicleType}
                  onChange={(e) =>
                    setFormData({ ...formData, vehicleType: e.target.value as any })
                  }
                  className="w-full appearance-none bg-background border border-border rounded-lg pl-3.5 pr-9 py-2.5 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary cursor-pointer"
                >
                  <option value="Bike">Bike / Hyperlocal Courier</option>
                  <option value="Van">Van / Urban Delivery</option>
                  <option value="Truck">Truck / Heavy Freight</option>
                  <option value="Flight">Flight / Air Cargo</option>
                  <option value="Hybrid">Hybrid Multi-modal</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Status
              </label>
              <div className="relative">
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as 'Active' | 'Inactive' })
                  }
                  className="w-full appearance-none bg-background border border-border rounded-lg pl-3.5 pr-9 py-2.5 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary cursor-pointer"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Contact Person
              </label>
              <input
                type="text"
                placeholder="Operations Manager / Dispatcher"
                value={formData.contactPerson || ''}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-foreground placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Estimated Speed
              </label>
              <input
                type="text"
                placeholder="e.g. Same Day, 1-2 Days"
                value={formData.estimatedSpeed || ''}
                onChange={(e) => setFormData({ ...formData, estimatedSpeed: e.target.value })}
                className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-foreground placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Contact Email
              </label>
              <input
                type="email"
                placeholder="dispatch@carrier.com"
                value={formData.email || ''}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  setEmailError(null);
                }}
                className={`w-full bg-background border rounded-lg px-3.5 py-2.5 text-foreground placeholder-stone-400 text-sm focus:outline-none focus:ring-2 ${
                  emailError ? 'border-red-500 focus:ring-red-500/20' : 'border-border focus:ring-primary/30 focus:border-primary'
                }`}
              />
              {emailError && <p className="text-xs text-red-600 mt-1">{emailError}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Contact Phone
              </label>
              <input
                type="tel"
                placeholder="+1 800-463-3339"
                value={formData.phone || ''}
                onChange={(e) => {
                  setFormData({ ...formData, phone: e.target.value });
                  setPhoneError(null);
                }}
                className={`w-full bg-background border rounded-lg px-3.5 py-2.5 text-foreground placeholder-stone-400 text-sm focus:outline-none focus:ring-2 ${
                  phoneError ? 'border-red-500 focus:ring-red-500/20' : 'border-border focus:ring-primary/30 focus:border-primary'
                }`}
              />
              {phoneError && <p className="text-xs text-red-600 mt-1">{phoneError}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Coverage Area
            </label>
            <input
              type="text"
              placeholder="e.g. Metro Hyperlocal, National, Cross-border"
              value={formData.coverageArea || ''}
              onChange={(e) => setFormData({ ...formData, coverageArea: e.target.value })}
              className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-foreground placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-lg border border-border text-stone-700 hover:text-foreground hover:bg-surface-muted text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-sm"
            >
              {loading ? (
                <span>Saving...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{initialData ? 'Save Changes' : 'Add Partner'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
