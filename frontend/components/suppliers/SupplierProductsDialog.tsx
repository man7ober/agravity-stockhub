"use client";

import { useState, useEffect } from 'react';
import { X, Package } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface SupplierProductsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  supplierId: string | null;
  supplierName: string;
}

export function SupplierProductsDialog({ isOpen, onClose, supplierId, supplierName }: SupplierProductsDialogProps) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && supplierId) {
      setLoading(true);
      fetch(`http://localhost:5000/api/v1/suppliers/${supplierId}/products`, { credentials: 'include' })
        .then(res => {
          if (!res.ok) throw new Error('Failed to fetch products');
          return res.json();
        })
        .then(data => setProducts(data))
        .catch(err => setError(err.message))
        .finally(() => setLoading(false));
    } else {
      setProducts([]);
      setError('');
    }
  }, [isOpen, supplierId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Products from {supplierName}</h2>
          <button onClick={onClose} className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
          
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No products assigned to this supplier yet.</div>
          ) : (
            <div className="space-y-3">
              {products.map(product => (
                <div key={product._id} className="flex items-center justify-between p-4 bg-surface-muted/60 border border-border rounded-xl hover:border-stone-300 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-card border border-border flex items-center justify-center shrink-0">
                      <Package className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{product.name}</p>
                      <p className="text-xs text-muted-foreground">SKU: {product.SKU} • {product.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-foreground">{formatCurrency(product.unitCost)}</p>
                    <p className="text-xs text-muted-foreground">Stock: {product.quantity}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
