"use client";

import { useEffect, useState } from 'react';
import { 
  X, 
  ShoppingCart, 
  Calendar, 
  User, 
  Package, 
  IndianRupee, 
  Copy, 
  Check, 
  Phone, 
  Mail,
  XCircle,
  MapPin
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface OrderDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  onEdit?: (order: any) => void;
  onStatusChange?: (orderId: string, newStatus: string) => void;
}

export function OrderDetailsDialog({ 
  isOpen, 
  onClose, 
  order, 
  onEdit, 
  onStatusChange 
}: OrderDetailsDialogProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !order) return null;

  const handleCopyOrderId = () => {
    if (order?.orderNumber) {
      navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const statusStyles: Record<string, { badge: string; dot: string }> = {
    Processing: {
      badge: 'bg-blue-50 text-blue-700 border border-blue-200',
      dot: 'bg-blue-500'
    },
    Delivered: {
      badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      dot: 'bg-emerald-500'
    },
    Cancelled: {
      badge: 'bg-red-50 text-red-700 border border-red-200',
      dot: 'bg-red-500'
    },
  };

  const currentStatusStyle = statusStyles[order.status] || {
    badge: 'bg-stone-100 text-stone-700 border border-stone-200',
    dot: 'bg-stone-400'
  };

  const formattedDate = order.createdAt 
    ? new Date(order.createdAt).toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '-';

  const items = Array.isArray(order.items) ? order.items : [];
  const totalUnits = items.reduce((sum: number, item: any) => sum + (Number(item.quantity) || 0), 0);
  const totalAmount = Number(order.totalAmount || 0);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-card border border-border rounded-2xl w-full max-w-2xl lg:max-w-3xl shadow-2xl overflow-hidden flex flex-col my-8 transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-border flex items-start justify-between bg-surface-muted/60">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <ShoppingCart className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground tracking-wide">
                  {order.orderNumber}
                </h2>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  title="Copy Order ID"
                  className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${currentStatusStyle.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${currentStatusStyle.dot}`}></span>
                  {order.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-stone-400" />
                Placed on {formattedDate}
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
          {/* Customer & Delivery Address Card */}
          <div className="bg-surface-muted/60 border border-border rounded-xl p-3.5 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                <User className="w-4 h-4 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-1">Customer</p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-sm">
                  <span className="font-semibold text-foreground" title={order.customerName}>
                    {order.customerName || 'N/A'}
                  </span>
                  {order.customerEmail && (
                    <span className="text-xs sm:text-sm text-primary flex items-center gap-1.5" title={order.customerEmail}>
                      <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>{order.customerEmail}</span>
                    </span>
                  )}
                  {(order.phoneNumber || order.phone) && (
                    <span className="text-xs sm:text-sm text-primary tabular-nums flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>{order.phoneNumber || order.phone}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {(order.customerAddress || order.address || order.city || order.state || order.pincode || order.pinCode) && (
              <div className="pt-2.5 border-t border-border flex items-start gap-2.5 text-xs sm:text-sm text-stone-700">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <span className="font-medium text-muted-foreground mr-1.5">Delivery Address:</span>
                  <span className="text-foreground">{order.customerAddress || order.address || ''}</span>
                  {(order.city || order.state || order.pincode || order.pinCode) && (
                    <span className="text-muted-foreground">
                      {order.customerAddress || order.address ? ' • ' : ''}
                      {[order.city, order.state].filter(Boolean).join(', ')}
                      {(order.pincode || order.pinCode) ? ` - ${order.pincode || order.pinCode}` : ''}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2x1 Grid for Total Units & Total Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-surface-muted/60 border border-border rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                <Package className="w-4 h-4 text-amber-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Total Units</p>
                <p className="text-sm font-semibold text-foreground truncate">
                  {totalUnits} {totalUnits === 1 ? 'unit' : 'units'} ({items.length} {items.length === 1 ? 'item' : 'items'})
                </p>
              </div>
            </div>

            <div className="bg-surface-muted/60 border border-border rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                <IndianRupee className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Total Amount</p>
                <p className="text-sm font-bold text-emerald-700 truncate">
                  {formatCurrency(totalAmount)}
                </p>
              </div>
            </div>
          </div>


          {/* Order Items Table */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
                <span>Ordered Items</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-surface-muted border border-border text-stone-700">
                  {items.length}
                </span>
              </h3>
              <span className="text-xs text-muted-foreground">
                {totalUnits} total quantity
              </span>
            </div>

            <div className="border border-border rounded-xl overflow-hidden bg-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted text-xs font-medium uppercase text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Product Name / SKU</th>
                    <th className="px-4 py-3 text-right">Unit Price</th>
                    <th className="px-4 py-3 text-center">Quantity</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        No items found in this order.
                      </td>
                    </tr>
                  ) : (
                    items.map((item: any, idx: number) => {
                      const populated = typeof item.inventoryItemId === 'object' && item.inventoryItemId !== null;
                      const productName = populated ? item.inventoryItemId.name : (item.inventoryItemId || 'Item');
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
                          <td className="px-4 py-3 text-right text-stone-700 tabular-nums text-xs whitespace-nowrap">
                            {formatCurrency(unitPrice)}
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-surface-muted border border-border text-xs font-medium text-foreground">
                              {quantity}
                            </span>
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

              {/* Order Items Footer Total */}
              {items.length > 0 && (
                <div className="p-4 bg-surface-muted/70 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
                  <span className="text-xs text-muted-foreground">
                    Showing all {items.length} order line {items.length === 1 ? 'item' : 'items'}
                  </span>
                  <div className="flex items-center gap-4">
                    <span className="text-muted-foreground text-xs uppercase tracking-wider">Total Payable:</span>
                    <span className="text-lg font-bold text-foreground tabular-nums">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="p-5 border-t border-border bg-surface-muted/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {order.status === 'Processing' && onStatusChange && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStatusChange(order._id, 'Cancelled');
                }}
                className="px-3 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 border border-red-200 transition-colors flex items-center gap-1.5"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel Order
              </button>
            )}

            {order.status === 'Delivered' && (
              <span className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                Delivered — Completed
              </span>
            )}

            {order.status === 'Cancelled' && (
              <span className="text-xs text-red-700 bg-red-50 px-3 py-1.5 rounded-lg border border-red-200">
                Cancelled — Order & Shipment Cancelled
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
