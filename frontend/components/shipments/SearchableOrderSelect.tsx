"use client";

import { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, X, Check, ShoppingCart } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface OrderOption {
  _id: string;
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  phoneNumber?: string;
  phone?: string;
  totalAmount?: number;
  items?: any[];
}

interface SearchableOrderSelectProps {
  value: string;
  onChange: (selectedId: string) => void;
  orders: OrderOption[];
  placeholder?: string;
  disabled?: boolean;
}

export function SearchableOrderSelect({
  value,
  onChange,
  orders,
  placeholder = 'Select order...',
  disabled = false,
}: SearchableOrderSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOrder = useMemo(() => {
    return orders.find((order) => order._id === value);
  }, [orders, value]);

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

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;

    return orders.filter((order) => {
      const orderNumber = (order.orderNumber || '').toLowerCase();
      const customerName = (order.customerName || '').toLowerCase();
      const customerEmail = (order.customerEmail || '').toLowerCase();
      const phone = (order.phoneNumber || order.phone || '').toLowerCase();
      const id = (order._id || '').toLowerCase();
      return (
        orderNumber.includes(q) ||
        customerName.includes(q) ||
        customerEmail.includes(q) ||
        phone.includes(q) ||
        id.includes(q)
      );
    });
  }, [orders, searchQuery]);

  const handleSelect = (order: OrderOption) => {
    onChange(order._id);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full bg-background border rounded-lg px-3 py-2 text-left flex items-center justify-between gap-2 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/30 ${
          isOpen ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-stone-300'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {selectedOrder ? (
            <span className="text-foreground truncate">
              {selectedOrder.orderNumber} - {selectedOrder.customerName}
            </span>
          ) : (
            <span className="text-stone-400 truncate">{placeholder}</span>
          )}
        </div>

        <ChevronDown
          className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-primary' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-full bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden flex flex-col max-h-64 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="p-2.5 border-b border-border bg-surface-muted/70 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-muted-foreground absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by order number or customer..."
                className="w-full bg-card border border-border rounded-lg pl-8 pr-8 py-1.5 text-sm text-foreground placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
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
          </div>

          <div className="overflow-y-auto custom-scrollbar p-1.5 space-y-1 flex-1">
            {filteredOrders.length === 0 ? (
              <div className="py-6 px-4 text-center">
                <ShoppingCart className="w-6 h-6 text-stone-400 mx-auto mb-1.5 opacity-60" />
                <p className="text-xs text-muted-foreground">
                  {orders.length === 0
                    ? 'No orders currently in Processing state.'
                    : `No orders found matching "${searchQuery}"`}
                </p>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isSelected = order._id === value;
                return (
                  <button
                    key={order._id}
                    type="button"
                    onClick={() => handleSelect(order)}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-primary/10 border border-primary/30'
                        : 'hover:bg-surface-muted border border-transparent hover:border-border cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground truncate">
                          {order.orderNumber} - {order.customerName}
                        </span>
                      </div>
                      {(order.customerEmail || order.totalAmount !== undefined) && (
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground truncate">
                          {order.customerEmail && <span className="truncate">{order.customerEmail}</span>}
                          {order.totalAmount !== undefined && (
                            <span className="font-medium text-stone-700">
                              {formatCurrency(order.totalAmount)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-primary shrink-0" />
                    )}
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
