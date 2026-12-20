"use client";

import { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, Check, Tag, X } from 'lucide-react';
import { INVENTORY_CATEGORIES, getCategorySkuPrefix } from '@/lib/utils';

interface CategorySelectProps {
  value: string;
  onChange: (category: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function CategorySelect({
  value,
  onChange,
  disabled = false,
  placeholder = 'Select category...',
}: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return INVENTORY_CATEGORIES;
    return INVENTORY_CATEGORIES.filter((cat) => {
      const prefix = getCategorySkuPrefix(cat).toLowerCase();
      return cat.toLowerCase().includes(q) || prefix.includes(q);
    });
  }, [searchQuery]);

  const handleSelect = (category: string) => {
    onChange(category);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full rounded-lg px-3 py-2 text-left flex items-center justify-between gap-2 border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/30 ${
          disabled
            ? 'bg-surface-muted text-muted-foreground border-border cursor-not-allowed'
            : isOpen
              ? 'bg-background border-primary ring-2 ring-primary/20 cursor-pointer'
              : 'bg-background border-border hover:border-stone-300 cursor-pointer'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Tag className={`w-4 h-4 shrink-0 ${value ? 'text-primary' : 'text-stone-400'}`} />
          {value ? (
            <span className="text-sm font-medium text-foreground truncate">{value}</span>
          ) : (
            <span className="text-sm text-stone-400 truncate">{placeholder}</span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-primary' : ''
          }`}
        />
      </button>

      {isOpen && !disabled && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-100"
        >
          <div className="p-2 border-b border-border bg-surface-muted/40">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search category..."
                className="w-full bg-background border border-border rounded-lg pl-8 pr-7 py-1.5 text-sm text-foreground placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
            {filteredCategories.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                No categories match &ldquo;{searchQuery}&rdquo;
              </div>
            ) : (
              filteredCategories.map((category) => {
                const isSelected = value === category;
                const prefix = getCategorySkuPrefix(category);
                return (
                  <button
                    key={category}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(category)}
                    className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 text-sm transition-colors ${
                      isSelected
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-foreground hover:bg-surface-muted'
                    }`}
                  >
                    <span className="truncate">{category}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[11px] font-mono px-1.5 py-0.5 rounded border ${
                          isSelected
                            ? 'bg-primary/15 border-primary/30 text-primary'
                            : 'bg-surface-muted border-border text-muted-foreground'
                        }`}
                      >
                        {prefix}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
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
