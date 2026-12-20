"use client";

import { useState, useEffect, useCallback } from 'react';
import { Users, Search, Plus, Mail, Phone, Edit, Trash2, Package } from 'lucide-react';
import { SupplierFormDialog } from '@/components/suppliers/SupplierFormDialog';
import { SupplierProductsDialog } from '@/components/suppliers/SupplierProductsDialog';
import { apiFetch } from '@/lib/api';
import { useDebouncedValue } from '@/lib/hooks';

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [selectedSupplierName, setSelectedSupplierName] = useState('');

  const debouncedSearch = useDebouncedValue(search, 300);

  const fetchSuppliers = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ page: page.toString() });
      if (debouncedSearch) queryParams.append('search', debouncedSearch);

      const data = await apiFetch<{ suppliers: any[]; totalPages: number }>(
        `/suppliers?${queryParams.toString()}`,
        { signal }
      );
      setSuppliers(data.suppliers);
      setTotalPages(data.totalPages);
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        console.error('Failed to fetch suppliers:', error);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();
    fetchSuppliers(controller.signal);
    return () => controller.abort();
  }, [fetchSuppliers]);

  const handleSave = async (data: any) => {
    const path = editingSupplier ? `/suppliers/${editingSupplier._id}` : '/suppliers';
    await apiFetch(path, {
      method: editingSupplier ? 'PUT' : 'POST',
      body: JSON.stringify(data),
    });
    fetchSuppliers();
  };

  const handleDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await apiFetch(`/suppliers/${confirmDeleteId}`, { method: 'DELETE' });
      fetchSuppliers();
    } catch (error) {
      console.error('Failed to delete supplier', error);
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const openNewSupplierDialog = () => {
    setEditingSupplier(null);
    setIsFormOpen(true);
  };

  const openEditDialog = (supplier: any) => {
    setEditingSupplier(supplier);
    setIsFormOpen(true);
  };

  const openProductsDialog = (id: string, name: string) => {
    setSelectedSupplierId(id);
    setSelectedSupplierName(name);
    setIsProductsOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Suppliers</h1>
          <p className="text-base text-muted-foreground">Manage vendor details and view supplied inventory.</p>
        </div>
        <button 
          onClick={openNewSupplierDialog}
          className="bg-primary hover:bg-primary-hover text-white px-4.5 py-2.5 rounded-lg text-base font-medium transition-colors flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-5 h-5" /> Add Supplier
        </button>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden flex flex-col">
        <div className="p-5 border-b border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search by name or contact..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full bg-background border border-border rounded-lg pl-10 pr-4 py-2.5 text-foreground placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-base transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-base text-left">
            <thead className="text-sm font-semibold text-muted-foreground uppercase tracking-wider bg-surface-muted border-b border-border">
              <tr>
                <th className="px-5 py-4 font-semibold">Company Name</th>
                <th className="px-5 py-4 font-semibold">Contact Person</th>
                <th className="px-5 py-4 font-semibold">Contact Details</th>
                <th className="px-5 py-4 font-semibold text-center">Products</th>
                <th className="px-5 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border relative">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted-foreground text-base">Loading suppliers...</td>
                </tr>
              )}
              {!loading && suppliers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted-foreground text-base">No suppliers found.</td>
                </tr>
              )}
              {!loading && suppliers.map((supplier) => (
                <tr key={supplier._id} className="hover:bg-surface-muted/60 transition-colors group">
                  <td className="px-5 py-4 font-medium text-foreground flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border flex items-center justify-center shrink-0">
                      <Users className="w-4.5 h-4.5 text-primary" />
                    </div>
                    <span className="truncate font-medium text-foreground text-base">{supplier.name}</span>
                  </td>
                  <td className="px-5 py-4 text-stone-700 text-base">{supplier.contactPerson || '-'}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1.5">
                      {supplier.email && (
                        <div className="flex items-center gap-2 text-stone-700 text-sm">
                          <Mail className="w-3.5 h-3.5 text-muted-foreground" /> {supplier.email}
                        </div>
                      )}
                      {supplier.phone && (
                        <div className="flex items-center gap-2 text-stone-700 text-sm">
                          <Phone className="w-3.5 h-3.5 text-muted-foreground" /> {supplier.phone}
                        </div>
                      )}
                      {!supplier.email && !supplier.phone && <span className="text-stone-400 text-sm">-</span>}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-center">
                    <button 
                      onClick={() => openProductsDialog(supplier._id, supplier.name)}
                      className="px-3.5 py-1.5 bg-background border border-border rounded-lg text-sm font-medium text-stone-700 hover:text-foreground hover:bg-surface-muted transition-colors flex items-center justify-center gap-2 mx-auto"
                    >
                      <Package className="w-4 h-4" /> View
                    </button>
                  </td>
                  <td className="px-5 py-4 text-center">
                    <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEditDialog(supplier)} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-surface-muted rounded">
                        <Edit className="w-4.5 h-4.5" />
                      </button>
                      <button onClick={() => handleDelete(supplier._id)} className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded">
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

      <SupplierFormDialog 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        onSave={handleSave}
        initialData={editingSupplier}
      />

      <SupplierProductsDialog
        isOpen={isProductsOpen}
        onClose={() => setIsProductsOpen(false)}
        supplierId={selectedSupplierId}
        supplierName={selectedSupplierName}
      />

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <h3 className="text-xl font-semibold text-foreground mb-2">Confirm Delete</h3>
            <p className="text-muted-foreground mb-6 text-base">
              Are you sure you want to delete this supplier? This action cannot be undone.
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
