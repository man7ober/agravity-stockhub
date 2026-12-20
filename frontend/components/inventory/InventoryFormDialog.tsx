"use client";

import { useState, useEffect } from 'react';
import { X, Sparkles, Loader2 } from 'lucide-react';
import { getCategorySkuPrefix } from '@/lib/utils';
import { CategorySelect } from './CategorySelect';

interface InventoryFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  initialData?: any;
}

export function InventoryFormDialog({ isOpen, onClose, onSave, initialData }: InventoryFormDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
    SKU: '',
    category: '',
    description: '',
    quantity: 0,
    reorderThreshold: 10,
    unitCost: 0,
    supplierId: '',
  });
  const [loading, setLoading] = useState(false);
  const [skuLoading, setSkuLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        SKU: initialData.SKU || '',
        category: initialData.category || '',
        description: initialData.description || '',
        quantity: initialData.quantity || 0,
        reorderThreshold: initialData.reorderThreshold || 10,
        unitCost: initialData.unitCost || 0,
        supplierId: (typeof initialData.supplierId === 'object' && initialData.supplierId !== null)
          ? (initialData.supplierId._id || '')
          : (initialData.supplierId || ''),
      });
    } else {
      setFormData({
        name: '', SKU: '', category: '', description: '', quantity: 0, reorderThreshold: 10, unitCost: 0, supplierId: ''
      });
    }
    setSkuLoading(false);
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleCategoryChange = async (category: string) => {
    setError('');
    setFormData(prev => ({
      ...prev,
      category,
      SKU: initialData ? prev.SKU : `${getCategorySkuPrefix(category)}-...`,
    }));

    if (initialData) return;

    setSkuLoading(true);
    try {
      const res = await fetch(
        `http://localhost:5000/api/v1/inventory/next-sku?category=${encodeURIComponent(category)}`,
        { credentials: 'include' }
      );
      if (res.ok) {
        const data = await res.json();
        setFormData(prev => (
          prev.category === category ? { ...prev, SKU: data.sku } : prev
        ));
      } else {
        setFormData(prev => (
          prev.category === category ? { ...prev, SKU: `${getCategorySkuPrefix(category)}-1001` } : prev
        ));
      }
    } catch {
      setFormData(prev => (
        prev.category === category ? { ...prev, SKU: `${getCategorySkuPrefix(category)}-1001` } : prev
      ));
    } finally {
      setSkuLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.category.trim()) {
      setError('Please select a category.');
      return;
    }

    setLoading(true);
    setError('');
    
    // Clean data
    const submitData: any = { ...formData };
    submitData.supplierId = submitData.supplierId ? submitData.supplierId : null;

    // Convert numeric fields
    submitData.quantity = Number(submitData.quantity) || 0;
    submitData.reorderThreshold = Number(submitData.reorderThreshold) || 0;
    submitData.unitCost = Number(submitData.unitCost) || 0;

    try {
      await onSave(submitData);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save item');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-border rounded-t-2xl flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">{initialData ? 'Edit Item' : 'Add New Item'}</h2>
          <button onClick={onClose} className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-visible">
          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
          
          <form id="inventory-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Item Name</label>
                <input
                  required
                  name="name"
                  placeholder="e.g. Wireless Ergonomic Mouse"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={Boolean(initialData)}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:bg-surface-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Category</label>
                <CategorySelect
                  value={formData.category}
                  onChange={handleCategoryChange}
                  disabled={Boolean(initialData)}
                  placeholder="Select category..."
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-stone-700">SKU</label>
                  {!initialData && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                      <Sparkles className="w-3 h-3" />
                      Auto
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    required
                    readOnly={!initialData}
                    name="SKU"
                    placeholder="Select category first"
                    value={formData.SKU}
                    onChange={handleChange}
                    disabled={Boolean(initialData)}
                    className={`w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none ${
                      initialData
                        ? 'bg-surface-muted text-muted-foreground cursor-not-allowed'
                        : 'bg-surface-muted/60 text-foreground cursor-default placeholder:text-stone-400'
                    }`}
                  />
                  {skuLoading && (
                    <Loader2 className="w-4 h-4 text-primary animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Description</label>
                <textarea
                  name="description"
                  placeholder="Optional product details..."
                  value={formData.description}
                  onChange={handleChange}
                  disabled={Boolean(initialData)}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary h-20 resize-none disabled:bg-surface-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Quantity</label>
                <input type="number" min="0" required name="quantity" value={formData.quantity} onChange={handleChange} className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Unit Cost (₹)</label>
                <input type="number" min="0" step="0.01" required name="unitCost" value={formData.unitCost} onChange={handleChange} className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              </div>
            </div>
          </form>
        </div>
        
        <div className="px-6 py-4 border-t border-border rounded-b-2xl bg-surface-muted/50 flex justify-end gap-3 mt-auto">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 hover:text-foreground hover:bg-surface-muted transition-colors">
            Cancel
          </button>
          <button type="submit" form="inventory-form" disabled={loading || skuLoading} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Item'}
          </button>
        </div>
      </div>
    </div>
  );
}
