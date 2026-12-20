"use client";

import { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, X, Check, Package, AlertCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface InventoryItemOption {
  _id: string;
  name: string;
  SKU: string;
  category?: string;
  quantity: number;
  reservedQuantity: number;
  unitCost: number;
}

interface SearchableProductSelectProps {
  value: string;
  onChange: (selectedId: string) => void;
  inventory: InventoryItemOption[];
  placeholder?: string;
  disabled?: boolean;
}

export function SearchableProductSelect({
  value,
  onChange,
  inventory,
  placeholder = 'Select product...',
  disabled = false,
}: SearchableProductSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedItem = useMemo(() => {
    return inventory.find((item) => item._id === value);
  }, [inventory, value]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input whenever dropdown opens
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Filter items by name, SKU, or MongoDB _id (Product ID)
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return inventory;

    return inventory.filter((item) => {
      const name = (item.name || '').toLowerCase();
      const sku = (item.SKU || '').toLowerCase();
      const id = (item._id || '').toLowerCase();
      const category = (item.category || '').toLowerCase();
      return name.includes(q) || sku.includes(q) || id.includes(q) || category.includes(q);
    });
  }, [inventory, searchQuery]);

  const handleSelect = (item: InventoryItemOption) => {
    const available = item.quantity - item.reservedQuantity;
    if (available <= 0) return;
    onChange(item._id);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full bg-card border rounded-lg px-3 py-2 text-left flex items-center justify-between gap-2 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/30 ${isOpen ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-stone-300'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {selectedItem ? (
            <div className="flex items-center gap-2 min-w-0 truncate">
              <span className="text-foreground text-base font-medium truncate">
                {selectedItem.name}
              </span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-surface-muted border border-border text-muted-foreground shrink-0">
                {selectedItem.SKU}
              </span>
            </div>
          ) : (
            <span className="text-stone-400 text-base truncate">{placeholder}</span>
          )}
        </div>

        {/* Down Arrow with generous padding away from border */}
        <div className="pr-1 flex items-center justify-center shrink-0">
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180 text-primary' : ''
              }`}
          />
        </div>
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-full min-w-[320px] sm:min-w-[420px] bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden flex flex-col max-h-72 animate-in fade-in slide-in-from-top-1 duration-150">
          {/* Search Header */}
          <div className="p-2.5 border-b border-border bg-surface-muted/70 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-muted-foreground absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, SKU, or Product ID..."
                className="w-full bg-card border border-border rounded-lg pl-8 pr-8 py-1.5 text-xs text-foreground placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                onClick={(e) => e.stopPropagation()}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2 text-muted-foreground hover:text-foreground p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground px-0.5">
              <span>{filteredItems.length} product{filteredItems.length === 1 ? '' : 's'} available</span>
              {searchQuery && (
                <span className="text-primary text-[10px]">Filter active</span>
              )}
            </div>
          </div>

          {/* Product Items List */}
          <div className="overflow-y-auto custom-scrollbar p-1.5 space-y-1 flex-1">
            {filteredItems.length === 0 ? (
              <div className="py-6 px-4 text-center">
                <Package className="w-6 h-6 text-stone-400 mx-auto mb-1.5 opacity-60" />
                <p className="text-xs text-muted-foreground">
                  No products found matching &ldquo;<span className="text-foreground font-medium">{searchQuery}</span>&rdquo;
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Try searching by SKU, product ID, or another keyword
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const available = item.quantity - item.reservedQuantity;
                const isSelected = item._id === value;
                const isOutOfStock = available <= 0;

                return (
                  <button
                    key={item._id}
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => handleSelect(item)}
                    className={`w-full text-left p-2 rounded-lg transition-colors flex items-center justify-between gap-3 ${isSelected
                      ? 'bg-primary/10 border border-primary/30'
                      : isOutOfStock
                        ? 'opacity-40 cursor-not-allowed bg-transparent'
                        : 'hover:bg-surface-muted border border-transparent hover:border-border cursor-pointer'
                      }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-foreground truncate">
                          {item.name}
                        </span>
                        {isSelected && (
                          <span className="shrink-0 text-primary">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground flex-wrap">
                        <span className="bg-surface-muted px-1 py-0.5 rounded border border-border text-stone-700">
                          SKU: {item.SKU}
                        </span>
                        <span className="text-[10px] text-stone-400">
                          ID: {item._id.slice(-6)}
                        </span>
                        <span className="text-stone-700 font-medium">
                          {formatCurrency(item.unitCost)}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {isOutOfStock ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-medium flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Out of stock
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                          Avail: {available}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
