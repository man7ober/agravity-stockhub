"use client";

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { SearchableOrderSelect } from './SearchableOrderSelect';

interface ShipmentFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export function ShipmentFormDialog({ isOpen, onClose, onSave }: ShipmentFormDialogProps) {
  const [orderId, setOrderId] = useState('');
  const [shipmentNumber, setShipmentNumber] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setOrderId('');
      setShipmentNumber('');
      setError('');

      // Fetch only Processing orders as they are ready to ship
      fetch(`${API_BASE_URL}/orders?status=Processing&limit=100`, { credentials: 'include' })
        .then(res => res.json())
        .then(data => setOrders(data.orders || []))
        .catch(() => setError('Failed to load orders for selection'));

      // Fetch auto-generated next shipment number
      fetch(`${API_BASE_URL}/shipments/next-shipment-number`, { credentials: 'include' })
        .then(res => res.json())
        .then(data => {
          if (data?.shipmentNumber) {
            setShipmentNumber(data.shipmentNumber);
          }
        })
        .catch(err => console.error('Failed to get next shipment number', err));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId) {
      setError('Please select an order');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await onSave({ orderId, ...(shipmentNumber ? { shipmentNumber } : {}) });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create shipment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-border rounded-t-2xl flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Create Shipment</h2>
          <button onClick={onClose} className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 flex-1 overflow-visible">
          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
          
          <form id="shipment-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-stone-700">Shipment Number</label>
                <span className="text-[11px] text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded font-medium">
                  Auto-assigned
                </span>
              </div>
              <input
                type="text"
                value={shipmentNumber}
                readOnly
                disabled
                placeholder="Auto-generated..."
                className="w-full bg-surface-muted border border-border rounded-lg px-3 py-2 text-muted-foreground cursor-not-allowed opacity-75 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Select Order</label>
              <SearchableOrderSelect
                value={orderId}
                onChange={setOrderId}
                orders={orders}
                placeholder="Select order..."
              />
              {orders.length === 0 && (
                <p className="text-xs text-amber-700 mt-1">No orders currently in Processing state.</p>
              )}
            </div>
          </form>
        </div>
        
        <div className="px-6 py-4 border-t border-border rounded-b-2xl bg-surface-muted/50 flex justify-end gap-3 shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 hover:text-foreground hover:bg-surface-muted transition-colors">
            Cancel
          </button>
          <button type="submit" form="shipment-form" disabled={loading || orders.length === 0} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
            {loading ? 'Creating...' : 'Create Shipment'}
          </button>
        </div>
      </div>
    </div>
  );
}
