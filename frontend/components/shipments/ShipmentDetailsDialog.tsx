"use client";

import { useEffect, useState } from 'react';
import { 
  X, 
  Truck, 
  Calendar, 
  User, 
  Copy, 
  Check, 
  Navigation, 
  CheckCircle, 
  Clock, 
  XCircle, 
  ShoppingCart,
  Phone,
  Package
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface ShipmentDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: any;
  onStatusChange?: (shipmentId: string, newStatus: string) => void;
}

export function ShipmentDetailsDialog({ 
  isOpen, 
  onClose, 
  shipment, 
  onStatusChange 
}: ShipmentDetailsDialogProps) {
  const [copiedShipment, setCopiedShipment] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !shipment) return null;

  const handleCopyShipmentNumber = () => {
    if (shipment?.shipmentNumber) {
      navigator.clipboard.writeText(shipment.shipmentNumber);
      setCopiedShipment(true);
      setTimeout(() => setCopiedShipment(false), 2000);
    }
  };

  const statusStyles: Record<string, { badge: string; dot: string }> = {
    'Preparing': {
      badge: 'bg-blue-50 text-blue-700 border border-blue-200',
      dot: 'bg-blue-500'
    },
    'In Transit': {
      badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      dot: 'bg-emerald-500'
    },
    'Delivered': {
      badge: 'bg-stone-100 text-stone-700 border border-stone-200',
      dot: 'bg-stone-500'
    },
    'Delayed': {
      badge: 'bg-amber-50 text-amber-700 border border-amber-200',
      dot: 'bg-amber-500'
    },
    'Cancelled': {
      badge: 'bg-red-50 text-red-700 border border-red-200',
      dot: 'bg-red-500'
    },
  };

  const effectiveStatus = (shipment.status === 'Delayed' || shipment.status === 'delayed' || shipment.status === 'in-delayed')
    ? 'In Transit'
    : shipment.status;

  const currentStatusStyle = statusStyles[effectiveStatus] || {
    badge: 'bg-stone-100 text-stone-700 border border-stone-200',
    dot: 'bg-stone-400'
  };

  const formattedDate = shipment.createdAt 
    ? new Date(shipment.createdAt).toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '-';

  const order = shipment.orderId && typeof shipment.orderId === 'object' ? shipment.orderId : null;
  const orderNumber = order?.orderNumber || (typeof shipment.orderId === 'string' ? shipment.orderId : 'N/A');
  const customerName = order?.customerName || 'N/A';
  const customerPhone = order?.phoneNumber || order?.phone || '';
  const orderItems = Array.isArray(order?.items) ? order.items : [];

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-card border border-border rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col my-8 transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-border flex items-start justify-between bg-surface-muted/60">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <Truck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground tracking-wide">
                  {shipment.shipmentNumber}
                </h2>
                <button
                  type="button"
                  onClick={handleCopyShipmentNumber}
                  title="Copy Shipment Number"
                  className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-colors"
                >
                  {copiedShipment ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${currentStatusStyle.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${currentStatusStyle.dot}`}></span>
                  {effectiveStatus}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-stone-400" />
                Created on {formattedDate}
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-2 rounded-lg hover:bg-surface-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[calc(85vh-180px)] overflow-y-auto custom-scrollbar">
          {/* Key Information Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Card 1: Order ID */}
            <div className="bg-surface-muted/60 border border-border rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                <ShoppingCart className="w-4 h-4 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Order ID</p>
                <p className="text-sm font-semibold text-foreground truncate">{orderNumber}</p>
              </div>
            </div>

            {/* Card 2: Customer Name */}
            <div className="bg-surface-muted/60 border border-border rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                <User className="w-4 h-4 text-amber-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Customer Name</p>
                <p className="text-sm font-semibold text-foreground truncate">{customerName}</p>
              </div>
            </div>

            {/* Card 3: Customer Phone No */}
            <div className="bg-surface-muted/60 border border-border rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                <Phone className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Customer Phone No</p>
                <p className="text-sm font-semibold text-foreground truncate">{customerPhone || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Shipment Progress Timeline Bar */}
          <div className="bg-surface-muted/50 border border-border rounded-xl p-4">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">Fulfillment Journey</h3>
            <div className="relative">
              {/* Background Connecting Line - positioned precisely at top-4 to hit circle center */}
              <div className="absolute left-6 right-6 top-4 -translate-y-1/2 h-0.5 bg-border z-0"></div>
              
              {/* Active Progress Line */}
              <div 
                className={`absolute left-6 top-4 -translate-y-1/2 h-0.5 z-0 transition-all duration-300 ${
                  effectiveStatus === 'Delivered'
                    ? 'right-6 bg-emerald-500'
                    : effectiveStatus === 'In Transit'
                    ? 'right-1/2 bg-primary'
                    : 'w-0'
                }`}
              ></div>

              <div className="relative z-10 flex items-start justify-between">
                {/* Step 1: Preparing */}
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors bg-card ${
                    ['Preparing', 'In Transit', 'Delivered'].includes(effectiveStatus)
                      ? 'border-primary text-primary shadow-[0_0_12px_rgba(217,119,87,0.25)]'
                      : 'border-border text-stone-400'
                  }`}>
                    1
                  </div>
                  <span className="text-xs text-stone-700 mt-1.5 font-medium">Preparing</span>
                </div>

                {/* Step 2: In Transit */}
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors bg-card ${
                    ['In Transit', 'Delivered'].includes(effectiveStatus)
                      ? 'border-primary text-primary shadow-[0_0_12px_rgba(217,119,87,0.25)]'
                      : 'border-border text-stone-400'
                  }`}>
                    2
                  </div>
                  <span className="text-xs text-stone-700 mt-1.5 font-medium">
                    In Transit
                  </span>
                </div>

                {/* Step 3: Delivered */}
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors bg-card ${
                    shipment.status === 'Delivered'
                      ? 'border-emerald-500 text-emerald-700 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                      : shipment.status === 'Cancelled'
                      ? 'border-red-500 text-red-600'
                      : 'border-border text-stone-400'
                  }`}>
                    3
                  </div>
                  <span className="text-xs text-stone-700 mt-1.5 font-medium">
                    {shipment.status === 'Cancelled' ? 'Cancelled' : 'Delivered'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Associated Order Items Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
                <span>Shipment Package Contents</span>
                {orderItems.length > 0 && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-surface-muted border border-border text-stone-700">
                    {orderItems.length} {orderItems.length === 1 ? 'item' : 'items'}
                  </span>
                )}
              </h3>
              <span className="text-xs text-muted-foreground">
                Order #{orderNumber}
              </span>
            </div>

            <div className="border border-border rounded-xl overflow-hidden bg-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted text-xs font-medium uppercase text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Product Name / SKU</th>
                    <th className="px-4 py-3 text-center">Quantity</th>
                    <th className="px-4 py-3 text-right">Unit Price</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orderItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                        <div className="flex flex-col items-center justify-center gap-1">
                          <Package className="w-5 h-5 text-stone-400" />
                          <span>Standard warehouse dispatch package linked to {orderNumber}</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    orderItems.map((item: any, idx: number) => {
                      const populated = typeof item.inventoryItemId === 'object' && item.inventoryItemId !== null;
                      const productName = populated ? item.inventoryItemId.name : (item.name || 'Package Item');
                      const sku = populated ? item.inventoryItemId.SKU : '';
                      const category = populated ? item.inventoryItemId.category : '';
                      const unitPrice = Number(item.unitPrice || 0);
                      const quantity = Number(item.quantity || 1);
                      const lineTotal = unitPrice * quantity;

                      return (
                        <tr key={item._id || idx} className="hover:bg-surface-muted/50 transition-colors">
                          <td className="px-4 py-3 text-stone-400 text-xs tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-medium text-foreground">{productName}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                {sku && (
                                  <span className="text-[11px] text-muted-foreground bg-surface-muted px-1.5 py-0.5 rounded border border-border">
                                    SKU: {sku}
                                  </span>
                                )}
                                {category && (
                                  <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                                    {category}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-surface-muted border border-border text-xs font-medium text-foreground">
                              {quantity}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-stone-700 tabular-nums text-xs whitespace-nowrap">
                            {formatCurrency(unitPrice)}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-foreground tabular-nums text-xs whitespace-nowrap">
                            {formatCurrency(lineTotal)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>

              {order?.totalAmount && (
                <div className="p-4 bg-surface-muted/70 border-t border-border flex items-center justify-between text-sm">
                  <span className="text-xs text-muted-foreground">Total Order Valuation:</span>
                  <span className="text-base font-bold text-emerald-700 tabular-nums">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Actions Footer - Update status options at the bottom */}
        <div className="p-5 border-t border-border bg-surface-muted/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {shipment.status === 'Preparing' && onStatusChange && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'In Transit');
                  }}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors flex items-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Mark In Transit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Cancelled');
                  }}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 border border-red-200 transition-colors flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Shipment
                </button>
              </>
            )}

            {effectiveStatus === 'In Transit' && onStatusChange && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Delivered');
                  }}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors flex items-center gap-1.5"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Mark Delivered
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Cancelled');
                  }}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 border border-red-200 transition-colors flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Shipment
                </button>
              </>
            )}

            {shipment.status === 'Delivered' && (
              <span className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                Delivered — Completed
              </span>
            )}

            {shipment.status === 'Cancelled' && (
              <span className="text-xs text-red-700 bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5 text-red-600" />
                Cancelled — Shipment Terminated
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-lg text-sm font-medium bg-primary hover:bg-primary-hover text-white transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
