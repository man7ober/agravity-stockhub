"use client";

import { useState, useEffect } from 'react';
import { Package, Search, Plus, Filter, MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { InventoryFormDialog } from '@/components/inventory/InventoryFormDialog';
import { formatCurrency, INVENTORY_CATEGORIES } from '@/lib/utils';

export default function InventoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ page: page.toString() });
      if (search) queryParams.append('search', search);
      if (filterCategory) queryParams.append('category', filterCategory);
      
      const res = await fetch(`http://localhost:5000/api/v1/inventory?${queryParams.toString()}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items);
        setTotalPages(data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems();
    }, 300);
    return () => clearTimeout(timer);
  }, [page, search, filterCategory]);

  const handleSave = async (data: any) => {
    const url = editingItem 
      ? `http://localhost:5000/api/v1/inventory/${editingItem._id}`
      : `http://localhost:5000/api/v1/inventory`;
    
    const method = editingItem ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Error saving item');
    }

    fetchItems();
  };

  const handleDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      const res = await fetch(`http://localhost:5000/api/v1/inventory/${confirmDeleteId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        fetchItems();
      }
    } catch (error) {
      console.error('Failed to delete item', error);
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const openNewItemDialog = () => {
    setEditingItem(null);
    setIsDialogOpen(true);
  };

  const openEditDialog = (item: any) => {
    setEditingItem(item);
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Inventory</h1>
          <p className="text-base text-muted-foreground">Manage your warehouse stock, categories, and thresholds.</p>
        </div>
        <button 
          onClick={openNewItemDialog}
          className="bg-primary hover:bg-primary-hover text-white px-4.5 py-2.5 rounded-lg text-base font-medium transition-colors flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-5 h-5" /> Add Item
        </button>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden flex flex-col">
        <div className="p-5 border-b border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search by name or SKU..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full bg-background border border-border rounded-lg pl-10 pr-4 py-2.5 text-foreground placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-base transition-all"
            />
          </div>
          <div className="relative cursor-pointer">
            <select
              value={filterCategory}
              onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }}
              className="appearance-none flex items-center gap-2 text-base font-medium text-stone-700 bg-background border border-border px-4 py-2.5 pr-9 rounded-lg hover:bg-surface-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer"
            >
              <option className="bg-card text-foreground cursor-pointer" value="">All Categories</option>
              {INVENTORY_CATEGORIES.map((category) => (
                <option key={category} className="bg-card text-foreground cursor-pointer" value={category}>
                  {category}
                </option>
              ))}
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-base text-left">
            <thead className="text-sm font-semibold text-muted-foreground uppercase tracking-wider bg-surface-muted border-b border-border">
              <tr>
                <th className="px-5 py-4 font-semibold text-left">Product Name</th>
                <th className="px-5 py-4 font-semibold text-center">SKU</th>
                <th className="px-5 py-4 font-semibold text-center">Category</th>
                <th className="px-5 py-4 font-semibold text-center">Available Stock</th>
                <th className="px-5 py-4 font-semibold text-center">Unit Cost</th>
                <th className="px-5 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border relative">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground text-base">Loading inventory...</td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground text-base">No items found.</td>
                </tr>
              )}
              {!loading && items.map((item) => (
                <tr key={item._id} className="hover:bg-surface-muted/60 transition-colors group">
                  <td className="px-5 py-4 font-medium text-foreground flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border flex items-center justify-center shrink-0">
                      <Package className="w-4.5 h-4.5 text-primary" />
                    </div>
                    <span className="truncate block font-medium text-foreground text-base">{item.name}</span>
                  </td>
                  <td className="px-5 py-4 text-center text-foreground text-sm whitespace-nowrap">{item.SKU}</td>
                  <td className="px-5 py-4 text-center">
                    <span className="px-3 py-1 bg-surface-muted border border-border rounded-md text-sm font-medium text-stone-700">
                      {item.category}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-center">
                    <span className={`font-semibold text-base ${item.quantity <= item.reorderThreshold ? 'text-red-600' : 'text-emerald-700'}`}>
                      {item.quantity - item.reservedQuantity}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-center text-foreground whitespace-nowrap font-medium text-base">
                    {formatCurrency(item.unitCost)}
                  </td>
                  <td className="px-5 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => openEditDialog(item)} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-surface-muted rounded">
                        <Edit className="w-4.5 h-4.5" />
                      </button>
                      <button onClick={() => handleDelete(item._id)} className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded">
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-border flex items-center justify-between bg-surface-muted/50">
          <p className="text-base text-muted-foreground">
            Page <span className="font-semibold text-foreground">{page}</span> of <span className="font-semibold text-foreground">{totalPages || 1}</span>
          </p>
          <div className="flex gap-2">
            <button 
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="px-4 py-2 text-sm sm:text-base font-medium bg-card border border-border rounded-lg hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-foreground"
            >
              Previous
            </button>
            <button 
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="px-4 py-2 text-sm sm:text-base font-medium bg-card border border-border rounded-lg hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-foreground"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <InventoryFormDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
        onSave={handleSave}
        initialData={editingItem}
      />

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <h3 className="text-xl font-semibold text-foreground mb-2">Confirm Delete</h3>
            <p className="text-muted-foreground mb-6 text-base">
              Are you sure you want to delete this item? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg text-base font-medium text-stone-700 hover:text-foreground hover:bg-surface-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4.5 py-2 rounded-lg text-base font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
