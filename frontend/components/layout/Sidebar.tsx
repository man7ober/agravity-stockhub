"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Settings,
  LogOut
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiFetch } from '@/lib/api';

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Inventory', href: '/inventory', icon: Package },
  { name: 'Orders', href: '/orders', icon: ShoppingCart },
  { name: 'Shipments', href: '/shipments', icon: Truck },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    let controller: AbortController | null = null;

    const fetchUser = () => {
      controller?.abort();
      controller = new AbortController();
      apiFetch<any>('/auth/me', { signal: controller.signal })
        .then((data) => {
          if (data && data._id) {
            setUser(data);
          }
        })
        .catch((err) => {
          if (err?.name !== 'AbortError') {
            console.error(err);
          }
        });
    };

    fetchUser();

    window.addEventListener('profileUpdated', fetchUser);
    return () => {
      controller?.abort();
      window.removeEventListener('profileUpdated', fetchUser);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
      document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      localStorage.removeItem('token');
      window.location.href = '/login';
    } catch (error) {
      console.error('Failed to logout', error);
    }
  };

  return (
    <aside className="w-64 bg-sidebar h-screen flex flex-col border-r border-border text-stone-700">
      <div className="p-6 flex items-center gap-3">
        <div className="bg-primary p-2.5 rounded-lg shrink-0 shadow-sm">
          <Package className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground leading-tight">StockHub</h1>
          <p className="text-xs text-muted-foreground">Warehouse Management</p>
        </div>
      </div>

      <nav className="flex-1 px-4 mt-6 space-y-1.5">
        {navItems.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className={cn(
              "flex items-center gap-3.5 px-4 py-3 rounded-lg text-base font-medium transition-colors",
              (pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href)))
                ? "bg-primary text-white shadow-sm"
                : "text-stone-700 hover:bg-card/80 hover:text-foreground"
            )}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            <span>{item.name}</span>
          </Link>
        ))}
      </nav>

      <div className="px-4 py-6 border-t border-border">
        <div className="flex items-center justify-between group">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-card border border-border text-foreground rounded-full flex items-center justify-center text-sm font-bold shrink-0">
              {user?.firstName?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-base font-medium text-foreground truncate">{user?.firstName || user?.name || 'User'}</p>
              <p className="text-sm text-muted-foreground truncate" title={user?.email || ''}>{user?.email || ''}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-card rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
