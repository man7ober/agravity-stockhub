import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string | undefined | null): string {
  const num = Number(amount ?? 0);
  const safeNum = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeNum);
}

export const INVENTORY_CATEGORIES = [
  'Beauty',
  'Electronics',
  'Accessories',
  'Components',
  'Audio',
  'Furniture',
  'Office Supplies',
  'Hardware',
  'Gaming',
  'Apparel',
  'Home & Kitchen',
  'Health & Wellness',
  'Sports & Outdoors',
  'Food & Beverages',
  'Toys & Games',
  'Books & Stationery',
  'Automotive',
] as const;

export const CATEGORY_SKU_PREFIXES: Record<string, string> = {
  'Beauty': 'BEA',
  'Electronics': 'ELC',
  'Accessories': 'ACC',
  'Components': 'CMP',
  'Audio': 'AUD',
  'Furniture': 'FRN',
  'Office Supplies': 'OFF',
  'Hardware': 'HRD',
  'Gaming': 'GAM',
  'Apparel': 'APP',
  'Home & Kitchen': 'HMK',
  'Health & Wellness': 'HLW',
  'Sports & Outdoors': 'SPT',
  'Food & Beverages': 'FDB',
  'Toys & Games': 'TOY',
  'Books & Stationery': 'BKS',
  'Automotive': 'AUT',
};

export function getCategorySkuPrefix(category: string): string {
  const trimmed = category.trim();
  if (!trimmed) return 'GEN';
  if (CATEGORY_SKU_PREFIXES[trimmed]) {
    return CATEGORY_SKU_PREFIXES[trimmed];
  }
  const alphanumeric = trimmed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return (alphanumeric.slice(0, 3) || 'GEN').padEnd(3, 'X');
}
