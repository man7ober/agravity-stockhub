"use client";

import { X, Bike, Truck, Plane, Car, Phone, Mail, ShieldCheck } from 'lucide-react';
import { DeliveryPartnerData } from './DeliveryPartnerFormDialog';

interface DeliveryPartnerDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  partner: DeliveryPartnerData | null;
}

export function DeliveryPartnerDetailsDialog({
  isOpen,
  onClose,
  partner,
}: DeliveryPartnerDetailsDialogProps) {
  if (!isOpen || !partner) return null;

  const getVehicleIcon = (type?: string) => {
    switch (type) {
      case 'Bike':
        return <Bike className="w-5 h-5 text-emerald-600" />;
      case 'Truck':
        return <Truck className="w-5 h-5 text-indigo-600" />;
      case 'Flight':
        return <Plane className="w-5 h-5 text-sky-600" />;
      default:
        return <Car className="w-5 h-5 text-amber-600" />;
    }
  };

  const getStatusBadge = (status?: string) => {
    if (status === 'Active') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          Active
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-600 border border-stone-200">
        <span className="w-1.5 h-1.5 rounded-full bg-stone-400"></span>
        Inactive
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 border-b border-border flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              {getVehicleIcon(partner.vehicleType)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground">{partner.name}</h2>
                <span className="px-2 py-0.5 rounded text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                  {partner.code}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{partner.coverageArea || 'National Coverage'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-2 rounded-lg hover:bg-surface-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-surface-muted/70 border border-border p-3.5 rounded-xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                Fleet Mode
              </span>
              <span className="text-sm font-semibold text-foreground">{partner.vehicleType || 'Van'}</span>
            </div>
            <div className="bg-surface-muted/70 border border-border p-3.5 rounded-xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                Speed
              </span>
              <span className="text-sm font-semibold text-foreground">{partner.estimatedSpeed || '1-2 Days'}</span>
            </div>
            <div className="bg-surface-muted/70 border border-border p-3.5 rounded-xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                Status
              </span>
              <div className="flex justify-center mt-0.5">{getStatusBadge(partner.status)}</div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="bg-surface-muted/50 border border-border rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Partner Contact & Logistics
            </h3>

            {partner.contactPerson && (
              <div className="flex items-center gap-3 text-sm text-stone-700">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                <span className="text-muted-foreground">Contact:</span>
                <span className="font-medium text-foreground">{partner.contactPerson}</span>
              </div>
            )}

            {partner.email && (
              <div className="flex items-center gap-3 text-sm text-stone-700">
                <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground">Email:</span>
                <a href={`mailto:${partner.email}`} className="text-primary hover:underline truncate">
                  {partner.email}
                </a>
              </div>
            )}

            {partner.phone && (
              <div className="flex items-center gap-3 text-sm text-stone-700">
                <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground">Phone:</span>
                <a href={`tel:${partner.phone}`} className="text-foreground hover:underline">
                  {partner.phone}
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border flex justify-end bg-surface-muted/50">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
